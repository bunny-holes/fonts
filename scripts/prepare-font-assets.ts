import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { Readable, Writable } from "node:stream";
import { ZipWriter } from "@zip.js/zip.js";
import { aritaRedistributable, stageAritaFont } from "./arita-release.ts";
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

async function writeZip(path: string, root: string, files: string[]) {
  const stream = createWriteStream(path, { flags: "wx" });
  const archive = new ZipWriter(Writable.toWeb(stream), {
    useWebWorkers: false,
    lastModDate: zipDate,
    extendedTimestamp: false,
  });
  try {
    for (const file of files.toSorted()) {
      await archive.add(objectKey(root, file), Readable.toWeb(createReadStream(file)), {
        level: extname(file) === ".woff2" ? 0 : 6,
      });
    }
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
    version: font.version,
    cssBaseUrl: origin + objectKey(root, prefix) + "/",
    original: await describeDownload(root, packagePath),
    webfonts: await describeDownload(root, webZip),
  };
}

const directory = process.argv[2];
if (!directory) throw new Error("Usage: vp run fonts:stage <empty-staging-directory>");
const output = resolve(directory);
await mkdir(output, { recursive: true });
if ((await readdir(output)).length) throw new Error(`Use an empty staging directory: ${output}`);
const objects = join(output, "objects");
const snapshot = new URL("../src/fonts/fontsource-korean.json", import.meta.url);
const entries = JSON.parse(await readFile(snapshot, "utf8")) as FontsourceSnapshot[];
const staged = await inBatches(
  entries,
  async (font) => [font.id, await stageFont(objects, font)] as const,
);
const stagedArita = await inBatches(
  aritaRedistributable,
  async (font) => [font.id, await stageAritaFont(objects, font)] as const,
);
const fonts = Object.fromEntries([...staged, ...stagedArita]);
const release = createHash("sha256").update(jsonText(fonts)).digest("hex").slice(0, 16);
await writeFile(join(output, "manifest.json"), jsonText({ release, fonts }));
process.stdout.write(
  `Staged ${staged.length + stagedArita.length} fonts · release ${release} · ${output}\n`,
);
