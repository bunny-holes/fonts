import type { DownloadAsset, DownloadKind } from "./fonts/downloads";

export interface SelectedDownload {
  id: string;
  version: string;
  source?: string;
  kind: DownloadKind;
  asset: DownloadAsset;
}

const memoryLimit = 32 * 1024 ** 2;
const temporaryLifetime = 24 * 60 * 60 * 1000;

async function temporaryDirectory() {
  if (
    typeof navigator.storage?.getDirectory !== "function" ||
    typeof globalThis.FileSystemFileHandle?.prototype.createWritable !== "function"
  )
    return undefined;

  try {
    const storage = await navigator.storage.getDirectory();
    const parent = await storage.getDirectoryHandle("fonts-xiyo-downloads", { create: true });
    const now = Date.now();
    for await (const name of parent.keys()) {
      const timestamp = /^(\d+)-[0-9a-f-]+$/.exec(name);
      if (timestamp && now - Number(timestamp[1]) > temporaryLifetime) {
        await parent.removeEntry(name, { recursive: true }).catch(() => {});
      }
    }
    const name = `${now}-${crypto.randomUUID()}`;
    const directory = await parent.getDirectoryHandle(name, { create: true });
    return {
      directory,
      remove: () => parent.removeEntry(name, { recursive: true }).catch(() => {}),
    };
  } catch {
    return undefined;
  }
}

async function fetchAsset(asset: DownloadAsset, signal: AbortSignal) {
  const response = await fetch(asset.url, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`${asset.name}을 받지 못했습니다. 다시 시도해 주세요.`);
  }
  let bytes = 0;
  return response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        if (bytes > asset.bytes) throw new Error(`${asset.name}의 파일 크기가 바뀌었습니다.`);
        controller.enqueue(chunk);
      },
      flush() {
        if (bytes !== asset.bytes) throw new Error(`${asset.name} 다운로드가 중간에 끝났습니다.`);
      },
    }),
    { signal },
  );
}

export async function buildSelectionZip(
  files: readonly SelectedDownload[],
  signal: AbortSignal,
  update: (completed: number) => void,
) {
  const { BlobReader, BlobWriter, TextReader, ZipWriter } = await import("@zip.js/zip.js");
  signal.throwIfAborted();
  const workspace = await temporaryDirectory();
  const total = files.reduce((sum, { asset }) => sum + asset.bytes, 0);
  if (!workspace && total > memoryLimit) {
    throw new Error(
      "이 브라우저에서는 큰 ZIP을 만들 수 없습니다. 아래에서 파일을 개별 저장할 수 있어요.",
    );
  }
  let outputStream: FileSystemWritableFileStream | undefined;
  try {
    signal.throwIfAborted();
    const output = await workspace?.directory.getFileHandle("bundle.zip", { create: true });
    outputStream = await output?.createWritable();
    const buffer = new BlobWriter("application/zip");
    const archive = new ZipWriter(outputStream ?? buffer, { useWebWorkers: false });
    const needsScratch = files.some(({ kind }) => kind !== "npm");
    const scratch = needsScratch
      ? await workspace?.directory.getFileHandle("input.zip", { create: true })
      : undefined;

    for (const [index, { id, version, kind, asset }] of files.entries()) {
      signal.throwIfAborted();
      const stream = await fetchAsset(asset, signal);
      if (kind === "npm") {
        await archive.add(`${id}/${version}/${asset.name}`, stream, { level: 0, signal });
      } else if (scratch) {
        await stream.pipeTo(await scratch.createWritable(), { signal });
        await archive.appendZip(new BlobReader(await scratch.getFile()));
      } else {
        await archive.appendZip(new BlobReader(await new Response(stream).blob()));
      }
      signal.throwIfAborted();
      update(index + 1);
    }
    await archive.add(
      "CATALOG.json",
      new TextReader(
        JSON.stringify(
          {
            fonts: files.map(({ id, version, kind, source, asset }) => ({
              id,
              version,
              kind,
              source,
              package: asset,
            })),
          },
          null,
          2,
        ),
      ),
      { signal },
    );
    await archive.close();
    signal.throwIfAborted();
    if (scratch) await workspace?.directory.removeEntry("input.zip");
    const blob = output ? await output.getFile() : await buffer.getData();
    return { blob, remove: workspace?.remove };
  } catch (error) {
    await outputStream?.abort().catch(() => {});
    await workspace?.remove();
    if (error instanceof DOMException && error.name === "QuotaExceededError") {
      throw new Error(
        "이 기기의 브라우저 저장 공간이 부족합니다. 아래 파일을 개별 저장할 수 있어요.",
      );
    }
    throw error;
  }
}
