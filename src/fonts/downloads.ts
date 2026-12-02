import release from "./hosted-assets.json";

export type DownloadKind = "webfonts" | "original";

export interface DownloadAsset {
  url: string;
  name: string;
  bytes: number;
  sha256: string;
}

export type FontDownloads = Record<DownloadKind, DownloadAsset>;

interface PublishedFont extends FontDownloads {
  version: string;
  cssBaseUrl: string;
}

interface Publication {
  release: string;
  fonts: Record<string, PublishedFont | undefined>;
  bundles: Record<DownloadKind, DownloadAsset[]>;
}

export const publication: Publication = release;
export const publishedFontCount = Object.keys(publication.fonts).length;

export function publishedFont(id: string, version: string) {
  const font = publication.fonts[id];
  return font?.version === version ? font : undefined;
}

export function downloadSize(bytes: number) {
  const size = bytes / 1024 ** 2;
  return size.toLocaleString("ko-KR", { maximumFractionDigits: size < 10 ? 1 : 0 }) + " MiB";
}
