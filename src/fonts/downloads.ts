import release from "./hosted-assets.json";

export type DownloadKind = "webfonts" | "npm";

export interface DownloadAsset {
  url: string;
  name: string;
  bytes: number;
  sha256: string;
}

export type FontDownloads = Record<DownloadKind, DownloadAsset>;

interface PublishedFont {
  version: string;
  cssBaseUrl: string;
  webfonts: DownloadAsset;
  original: DownloadAsset;
}

const fonts: Record<string, PublishedFont | undefined> = release.fonts;

export function publishedFont(id: string, version: string) {
  const font = fonts[id];
  return font?.version === version ? font : undefined;
}

export function downloadSize(bytes: number) {
  const size = bytes / 1024 ** 2;
  return size.toLocaleString("ko-KR", { maximumFractionDigits: size < 10 ? 1 : 0 }) + " MiB";
}
