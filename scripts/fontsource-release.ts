import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { extract } from "tar-stream";

const registry = "https://registry.npmjs.org";
export const woff2Url = /url\(\s*['"]?\.\/(files\/[^'")\s]+\.woff2)['"]?\s*\)/g;

export interface FontsourceSnapshot {
  id: string;
  family: string;
  category: string;
  version: string;
  package: string;
  archive: string;
  formats: string[];
  weights: number[];
  cssFamily: string;
  stylesheets: { file: string; weight: string }[];
  codepoints: number;
  coverage: { label: string; detail: string; unsupported?: boolean }[];
}

interface Release {
  name: string;
  license: string;
  version: string;
  dist: { tarball: string; integrity: string };
}

export async function fetchSource(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "Bunny-Holes-Fonts/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return response;
}

export async function fetchRelease(name: string, version: string) {
  const url = `${registry}/${encodeURIComponent(name)}/${encodeURIComponent(version)}`;
  const release = (await (await fetchSource(url)).json()) as Release;
  if (release.name !== name || release.license !== "OFL-1.1") {
    throw new Error(`${name} does not declare the expected OFL 1.1 license`);
  }
  if (version !== "latest" && release.version !== version) {
    throw new Error(`Unexpected version for ${name}: ${release.version}`);
  }
  if (new URL(release.dist.tarball).origin !== registry) {
    throw new Error(`Unexpected download domain for ${name}`);
  }
  const payload = Buffer.from(await (await fetchSource(release.dist.tarball)).arrayBuffer());
  const digest = createHash("sha512").update(payload).digest("base64");
  if (release.dist.integrity !== "sha512-" + digest) {
    throw new Error(`Integrity check failed for ${name}`);
  }
  return { release, payload };
}

export async function extractPackage(payload: Buffer, include: (path: string) => boolean) {
  const files = new Map<string, Buffer>();
  const archive = extract();
  archive.on("entry", (header, stream, next) => {
    const path = header.name.slice("package/".length);
    if (header.type !== "file" || !header.name.startsWith("package/") || !include(path)) {
      stream.once("end", next);
      stream.resume();
      return;
    }
    const chunks: Buffer[] = [];
    stream.on("data", (chunk) => {
      chunks.push(chunk as Buffer);
    });
    stream.once("end", () => {
      files.set(path, Buffer.concat(chunks));
      next();
    });
  });
  await pipeline(Readable.from([payload]), createGunzip(), archive);
  return files;
}

export function packageFile(files: Map<string, Buffer>, path: string) {
  const file = files.get(path);
  if (!file) throw new Error(`Package file missing: ${path}`);
  return file;
}

export function licenseFile(files: Map<string, Buffer>, name: string) {
  const bytes = packageFile(files, "LICENSE");
  if (!/SIL OPEN FONT LICENSE\s+Version 1\.1/i.test(bytes.toString("utf8"))) {
    throw new Error(`${name} does not contain the OFL 1.1 text`);
  }
  return bytes;
}

export async function inBatches<T, U>(items: readonly T[], handle: (item: T) => Promise<U>) {
  const results: U[] = [];
  for (let offset = 0; offset < items.length; offset += 6) {
    results.push(...(await Promise.all(items.slice(offset, offset + 6).map(handle))));
  }
  return results;
}
