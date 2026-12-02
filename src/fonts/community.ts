import data from "./community-korean.json";
import { publishedFont } from "./downloads";
import type { FontFamily, UsageTerms } from "./types";

interface CommunityEntry {
  id: string;
  name: string;
  family: string;
  cssFamily: string;
  publisher: string;
  script: string;
  style: string;
  aliases: readonly string[];
  version: string;
  source: string;
  download: {
    url: string;
    kind: "file" | "page";
    formats: readonly string[];
    provider?: string;
  };
  npmPackage?: string;
  weightRange?: { min: number; max: number };
  weights: readonly { label: string; value: number }[];
  stylesheets: readonly { weight: string; file: string; importPath?: string }[];
  codepoints: number;
  coverage: readonly { label: string; detail: string; unsupported?: boolean }[];
}

const oflSummary: UsageTerms["summary"] = [
  { topic: "commercial", text: "상업용 무료", status: "allowed" },
  { topic: "modification", text: "OFL 조건에 따라 수정·변환 가능", status: "conditional" },
  { topic: "sale", text: "글꼴 파일 단독 판매 금지", status: "prohibited" },
  { topic: "copyright", text: "재배포 시 저작권·OFL 유지", status: "required" },
];

const oflRules: UsageTerms["rules"] = [
  { status: "required", text: "원본과 수정본을 재배포할 때 저작권 고지와 OFL 전문 동봉" },
  {
    status: "prohibited",
    text: "예약 이름이 선언된 글꼴의 수정본에는 서면 허가 없이 해당 이름 사용 금지",
  },
];

const entries = data as readonly CommunityEntry[];

export const communityKorean: readonly FontFamily[] = entries.map((entry) => {
  const hosted = publishedFont(entry.id, entry.version);
  const cdn = hosted?.cssBaseUrl ?? `https://font-assets.xiyo.dev/${entry.id}/${entry.version}/`;
  const isNpmTarball = hosted?.original.name.endsWith(".tgz");

  return {
    id: entry.id,
    name: entry.name,
    family: entry.family,
    publisher: entry.publisher,
    source: entry.source,
    download: entry.download,
    script: entry.script,
    style: entry.style,
    aliases: entry.aliases,
    version: entry.version,
    ...(hosted?.webfonts
      ? {
          downloads: {
            webfonts: hosted.webfonts,
            ...(isNpmTarball ? { npm: hosted.original } : { original: hosted.original }),
          },
        }
      : {}),
    weights: entry.weights,
    codepoints: entry.codepoints,
    coverage: entry.coverage,
    usageTerms: {
      spdx: "OFL-1.1",
      summary: oflSummary,
      rules: oflRules,
      reference: { name: "SIL OFL 1.1 원문", href: cdn + "LICENSE" },
    },
    webfont: {
      family: entry.cssFamily,
      ...(entry.npmPackage ? { package: entry.npmPackage } : {}),
      ...(entry.weightRange ? { weightRange: entry.weightRange } : {}),
      stylesheets: entry.stylesheets.map(({ file, weight, importPath }) => ({
        weight,
        url: cdn + file,
        ...(importPath ? { importPath } : {}),
      })),
    },
  };
});
