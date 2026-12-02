import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { Readable, Writable } from "node:stream";
import { TextReader, ZipWriter } from "@zip.js/zip.js";
import {
  extractPackage,
  fetchRelease,
  inBatches,
  licenseFile,
  packageFile,
  woff2Url,
  type FontsourceSnapshot,
} from "./fontsource-release.ts";

const origin = "https://font-assets.xiyo.dev/";
const zipBudget = 500_000_000;
const packed = new Set([".tgz", ".woff2", ".zip"]);
const zipDate = new Date(2000, 0, 1);

function jsonText(data: unknown) {
  return JSON.stringify(data, null, 2) + "\n";
}

function objectKey(root: string, path: string) {
  return relative(root, path).split(sep).join("/");
}

async function describeDownload(root: string, path: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return {
    url: origin + objectKey(root, path),
    name: basename(path),
    bytes: (await stat(path)).size,
    sha256: hash.digest("hex"),
  };
}

async function writeZip(path: string, root: string, files: string[], manifest?: unknown) {
  await mkdir(dirname(path), { recursive: true });
  const stream = createWriteStream(path, { flags: "wx" });
  const archive = new ZipWriter(Writable.toWeb(stream), {
    useWebWorkers: false,
    lastModDate: zipDate,
    extendedTimestamp: false,
  });
  try {
    for (const file of files.toSorted()) {
      await archive.add(objectKey(root, file), Readable.toWeb(createReadStream(file)), {
        level: packed.has(extname(file)) ? 0 : 6,
      });
    }
    if (manifest)
      await archive.add("CATALOG.json", new TextReader(jsonText(manifest)), { level: 6 });
    await archive.close();
  } catch (error) {
    stream.destroy();
    throw error;
  }
}

async function stageFont(root: string, font: FontsourceSnapshot) {
  if (
    !/^[a-z0-9][a-z0-9-]*$/.test(font.id) ||
    !/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(font.version)
  ) {
    throw new Error(`Invalid font release: ${font.id}@${font.version}`);
  }
  const { payload, release } = await fetchRelease(font.package, font.version);
  if (release.dist.tarball !== font.archive)
    throw new Error(`Registry URL changed for ${font.package}`);
  const stylesheets = new Set(font.stylesheets.map(({ file }) => file));
  const files = await extractPackage(
    payload,
    (path) => path === "LICENSE" || stylesheets.has(path) || path.endsWith(".woff2"),
  );
  const prefix = join(root, font.id, font.version);
  await mkdir(join(prefix, "files"), { recursive: true });
  const sources = new Set<string>();

  const license = join(prefix, "LICENSE");
  await writeFile(license, licenseFile(files, font.package));
  const webFiles = [license];
  for (const file of stylesheets) {
    if (!/^(?:index|\d+)\.css$/.test(file))
      throw new Error(`Invalid stylesheet for ${font.package}`);
    const css = packageFile(files, file).toString("utf8");
    const published = css.replace(/\bsrc:\s*([^;]+);/g, (source: string) => {
      const paths = [...source.matchAll(woff2Url)].map((match) => match[1]);
      if (paths.length !== 1 || !/^files\/[a-zA-Z0-9_.-]+\.woff2$/.test(paths[0])) {
        throw new Error(`Unexpected font source in ${font.package}/${file}`);
      }
      sources.add(paths[0]);
      return `src: url('./${paths[0]}') format('woff2');`;
    });
    if (css === published && ![...css.matchAll(woff2Url)].length) {
      throw new Error(`No webfonts in ${font.package}/${file}`);
    }
    const path = join(prefix, file);
    await writeFile(path, published);
    webFiles.push(path);
  }
  await Promise.all(
    [...sources].map(async (source) => {
      const bytes = packageFile(files, source);
      if (bytes.toString("ascii", 0, 4) !== "wOF2") throw new Error(`Invalid WOFF2: ${source}`);
      const path = join(prefix, source);
      await writeFile(path, bytes);
      webFiles.push(path);
    }),
  );
  const packagePath = join(prefix, basename(new URL(font.archive).pathname));
  await writeFile(packagePath, payload);
  const webZip = join(prefix, `${font.id}-${font.version}-webfonts.zip`);
  await writeZip(webZip, root, webFiles);
  process.stdout.write(`${font.id} ${font.version} · ${webFiles.length} web files\n`);
  return {
    font,
    webFiles,
    originalFiles: [packagePath, license],
    links: {
      version: font.version,
      cssBaseUrl: origin + objectKey(root, prefix) + "/",
      original: await describeDownload(root, packagePath),
      webfonts: await describeDownload(root, webZip),
    },
  };
}

async function createBundles(
  root: string,
  release: string,
  staged: Awaited<ReturnType<typeof stageFont>>[],
  variant: "original" | "webfonts",
) {
  const groups: (typeof staged)[] = [];
  const sources = (font: (typeof staged)[number]) =>
    variant === "original" ? font.originalFiles : font.webFiles;
  let group: typeof staged = [];
  let bytes = 0;
  for (const font of staged) {
    const sizes = await Promise.all(
      sources(font).map(
        async (file) => (await stat(file)).size + 76 + 2 * Buffer.byteLength(objectKey(root, file)),
      ),
    );
    const size = sizes.reduce((total, file) => total + file, 0);
    if (group.length && bytes + size > zipBudget) {
      groups.push(group);
      group = [];
      bytes = 0;
    }
    group.push(font);
    bytes += size;
  }
  if (group.length) groups.push(group);

  const downloads = [];
  for (const [index, fonts] of groups.entries()) {
    const part = groups.length > 1 ? "-" + String(index + 1).padStart(2, "0") : "";
    const label = variant === "original" ? "npm-packages" : "webfonts";
    const path = join(root, "bundles", release, `bunny-holes-${label}${part}.zip`);
    const manifest = {
      release,
      fonts: fonts.map(({ font, links }) => ({
        id: font.id,
        version: font.version,
        source: `https://fontsource.org/fonts/${font.id}`,
        license: "OFL-1.1",
        package: links[variant],
      })),
    };
    await writeZip(path, root, fonts.flatMap(sources), manifest);
    downloads.push(await describeDownload(root, path));
  }
  return downloads;
}

const directory = process.argv[2];
if (!directory) throw new Error("Usage: vp run fonts:stage <empty-staging-directory>");
const output = resolve(directory);
await mkdir(output, { recursive: true });
if ((await readdir(output)).length) throw new Error(`Use an empty staging directory: ${output}`);
const objects = join(output, "objects");
const snapshot = new URL("../src/fonts/fontsource-korean.json", import.meta.url);
const entries = JSON.parse(await readFile(snapshot, "utf8")) as FontsourceSnapshot[];
const staged = await inBatches(entries, (font) => stageFont(objects, font));
const fonts = Object.fromEntries(staged.map(({ font, links }) => [font.id, links]));
const release = createHash("sha256").update(jsonText(fonts)).digest("hex").slice(0, 16);
const bundles = {
  webfonts: await createBundles(objects, release, staged, "webfonts"),
  original: await createBundles(objects, release, staged, "original"),
};
await writeFile(join(output, "manifest.json"), jsonText({ release, fonts, bundles }));
process.stdout.write(`Staged ${staged.length} fonts · release ${release} · ${output}\n`);
