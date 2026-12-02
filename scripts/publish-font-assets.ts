import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { setTimeout } from "node:timers/promises";
import { AwsClient } from "aws4fetch";
import { inBatches } from "./fontsource-release.ts";

const bucket = "bunny-holes-font-assets";
const types: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".tgz": "application/gzip",
  ".zip": "application/zip",
};

const [directory] = process.argv.slice(2);
const { CLOUDFLARE_ACCOUNT_ID, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN } =
  process.env;
const endpoint =
  process.env.FONT_ASSETS_R2_ENDPOINT ??
  (CLOUDFLARE_ACCOUNT_ID && `https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`);
if (!directory) throw new Error("Usage: vp run fonts:publish <staging-directory>");
if (!endpoint || !AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY) {
  throw new Error("Set CLOUDFLARE_ACCOUNT_ID, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY for R2");
}

const client = new AwsClient({
  service: "s3",
  region: "auto",
  accessKeyId: AWS_ACCESS_KEY_ID,
  secretAccessKey: AWS_SECRET_ACCESS_KEY,
  sessionToken: AWS_SESSION_TOKEN,
});
const root = resolve(directory, "objects");
const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8")) as {
  release: string;
};
const paths = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .sort(
    (a, b) =>
      Number(a.startsWith(join(root, "bundles") + sep)) -
      Number(b.startsWith(join(root, "bundles") + sep)),
  );
if (!paths.length) throw new Error("No files in the staging directory");

async function upload(path: string) {
  const key = relative(root, path).split(sep).join("/");
  const url =
    endpoint!.replace(/\/$/, "") +
    "/" +
    bucket +
    "/" +
    key.split("/").map(encodeURIComponent).join("/");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  const digest = hash.digest("hex");
  const { size } = await stat(path);
  const extension = extname(path);
  const headers = new Headers({
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Type": types[extension] ?? "text/plain; charset=utf-8",
    "Content-Length": String(size),
    "If-None-Match": "*",
    "x-amz-content-sha256": digest,
    "x-amz-meta-sha256": digest,
  });
  if (extension === ".tgz" || extension === ".zip") {
    headers.set("Content-Disposition", 'attachment; filename="' + basename(path) + '"');
  }

  for (let attempt = 1; ; attempt++) {
    const signed = await client.sign(url, { method: "PUT", headers });
    const stream = createReadStream(path);
    const options: RequestInit & { duplex: "half" } = {
      method: signed.method,
      headers: signed.headers,
      body: Readable.toWeb(stream),
      duplex: "half",
      signal: AbortSignal.timeout(180_000),
    };
    try {
      const response = await fetch(signed.url, options);
      await response.body?.cancel();
      if (response.ok) return true;
      if (response.status === 412) {
        const existing = await client.fetch(url, {
          method: "HEAD",
          signal: AbortSignal.timeout(20_000),
        });
        if (
          existing.ok &&
          existing.headers.get("x-amz-meta-sha256") === digest &&
          Number(existing.headers.get("content-length")) === size
        )
          return false;
        throw new Error(`R2 key already exists with different content: ${key}`);
      }
      if (attempt === 3 || (response.status < 500 && response.status !== 429)) {
        throw new Error(`R2 upload failed for ${key} (HTTP ${response.status})`);
      }
    } catch (error) {
      if (attempt === 3 || !(error instanceof TypeError || error instanceof DOMException))
        throw error;
    } finally {
      stream.destroy();
    }
    await setTimeout(400 * 2 ** attempt);
  }
}

let completed = 0;
let uploaded = 0;
await inBatches(paths, async (path) => {
  if (await upload(path)) uploaded++;
  completed++;
  if (completed % 250 === 0 || completed === paths.length) {
    process.stdout.write(`R2 ${completed}/${paths.length} · ${uploaded} uploaded\n`);
  }
});
process.stdout.write(
  `Published assets for ${manifest.release}. Verify the public URLs before updating the catalog.\n`,
);
