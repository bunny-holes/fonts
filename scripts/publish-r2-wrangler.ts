import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { extname, join, relative, resolve, sep } from "node:path";

const bucket = "bunny-holes-font-assets";
const publicOrigin = "https://font-assets.xiyo.dev/";
const contentTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".tgz": "application/gzip",
  ".zip": "application/zip",
};

const [directory] = process.argv.slice(2);
if (!directory) throw new Error("Usage: node scripts/publish-r2-wrangler.ts <staging-directory>");

const root = resolve(directory, "objects");
const files = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .toSorted();

if (!files.length) throw new Error(`No files found in ${root}`);

function runWranglerPut(key: string, filePath: string, contentType: string) {
  return new Promise<void>((res, rej) => {
    const child = spawn(
      "vp",
      [
        "exec",
        "wrangler",
        "r2",
        "object",
        "put",
        `${bucket}/${key}`,
        "--file",
        filePath,
        "--content-type",
        contentType,
        "--cache-control",
        "public, max-age=31536000, immutable",
        "--remote",
      ],
      { stdio: ["ignore", "pipe", "pipe"], env: process.env },
    );
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("close", (code) => {
      if (code === 0) res();
      else rej(new Error(`wrangler put failed (${code}) for ${key}: ${stderr.trim()}`));
    });
  });
}

let uploaded = 0;
let skipped = 0;
let next = 0;
const concurrency = 8;

async function worker() {
  while (next < files.length) {
    const filePath = files[next++];
    const key = relative(root, filePath).split(sep).join("/");
    const head = await fetch(publicOrigin + key, { method: "HEAD" });
    if (head.ok) {
      skipped++;
      continue;
    }
    const contentType = contentTypes[extname(filePath)] ?? "text/plain; charset=utf-8";
    let attempt = 0;
    while (true) {
      try {
        await runWranglerPut(key, filePath, contentType);
        uploaded++;
        if ((uploaded + skipped) % 25 === 0 || uploaded + skipped === files.length) {
          process.stdout.write(
            `R2 progress: ${uploaded + skipped}/${files.length} (uploaded ${uploaded}, skipped ${skipped})\n`,
          );
        }
        break;
      } catch (error) {
        if (++attempt >= 3) throw error;
        await new Promise((r) => setTimeout(r, attempt * 1000));
      }
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));
process.stdout.write(
  `R2 publish complete: ${uploaded} uploaded, ${skipped} already present, ${files.length} total\n`,
);
