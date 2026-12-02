import { arita } from "./fonts/arita";
import { communityKorean } from "./fonts/community";
import { fontsourceKorean } from "./fonts/fontsource";
import type { FontFamily } from "./fonts/types";

export const sorts = [
  "recommended",
  "name-asc",
  "name-desc",
  "weights-desc",
  "codepoints-desc",
] as const;

export type SortKey = (typeof sorts)[number];

export const sortLabels: Record<SortKey, string> = {
  recommended: "기본순",
  "name-asc": "이름순 (가나다·A–Z)",
  "name-desc": "이름 역순",
  "weights-desc": "굵기 많은 순",
  "codepoints-desc": "지원 문자 많은 순",
};

export const catalogPageSize = 12;

export interface CatalogFilters {
  query: string;
  script: string;
  style: string;
  kind: string;
  weight: number | "";
  license: string;
  sort: SortKey;
}

export const emptyCatalogFilters: CatalogFilters = {
  query: "",
  script: "",
  style: "",
  kind: "",
  weight: "",
  license: "",
  sort: "recommended",
};

export const catalog: readonly FontFamily[] = [...communityKorean, ...fontsourceKorean, ...arita];
export const scripts = [...new Set(catalog.map((font) => font.script))];
export const styles = [...new Set(catalog.map((font) => font.style))];
export const kinds = ["static", "variable"] as const;
export const weights = [
  ...new Set(catalog.flatMap((font) => font.weights.map(({ value }) => value))),
].sort((a, b) => a - b);
export const licenses = [...new Set(catalog.map(licenseOf))].sort();

const nameCollator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });

export function fontKind(font: FontFamily) {
  return font.webfont?.weightRange ? "variable" : "static";
}

export interface FontSpec {
  variable: boolean;
  dynamicSubset: boolean;
  desktopFormats: string[];
  weightSummary: string;
}

export interface WeightGuide {
  value: number;
  label: string;
  ko: string;
  description: string;
}

const weightGuideTable: Record<number, { label: string; ko: string; description: string }> = {
  100: { label: "Thin", ko: "씬", description: "가장 가는 굵기 · 큰 제목과 섬세한 강조" },
  200: {
    label: "ExtraLight",
    ko: "엑스트라라이트",
    description: "아주 가는 굵기 · 여백이 넓은 문구와 장식",
  },
  250: { label: "Thin", ko: "씬", description: "아주 가는 굵기 · 섬세한 큰 제목과 부제" },
  300: { label: "Light", ko: "라이트", description: "가는 굵기 · 부제, 보조 설명, 가벼운 본문" },
  400: { label: "Regular", ko: "레귤러", description: "표준 본문 굵기 · 일반 문단 읽기의 기본" },
  500: {
    label: "Medium",
    ko: "미디엄",
    description: "약간 두꺼운 중간 굵기 · 버튼, 라벨, 강조 본문",
  },
  600: {
    label: "SemiBold",
    ko: "세미볼드",
    description: "중간 강조 굵기 · 소제목과 UI 핵심 텍스트",
  },
  700: { label: "Bold", ko: "볼드", description: "굵은 강조 굵기 · 제목과 중요 키워드" },
  800: { label: "ExtraBold", ko: "엑스트라볼드", description: "아주 굵은 굵기 · 헤드라인과 배너" },
  900: { label: "Black", ko: "블랙", description: "가장 두꺼운 굵기 · 강렬한 디스플레이 타이틀" },
  950: { label: "ExtraBlack", ko: "엑스트라블랙", description: "초극굵기 · 임팩트 타이틀" },
};

export function describeWeight(value: number, explicitLabel?: string): WeightGuide {
  const entry = weightGuideTable[value];
  const label = explicitLabel || entry?.label || String(value);
  if (explicitLabel === "HairLine") {
    return {
      value,
      label: "HairLine",
      ko: "헤어라인",
      description: "머리카락처럼 아주 가는 굵기 · 큰 디스플레이 제목",
    };
  }
  return {
    value,
    label,
    ko: entry?.ko ?? label,
    description: entry?.description ?? `CSS font-weight: ${value}`,
  };
}

export function fontDetailSummary(font: FontFamily): string {
  const spec = fontSpec(font);
  const weightNames = font.weights
    .slice(0, 5)
    .map(({ value, label }) => `${value} ${label}`)
    .join(" · ");
  if (font.webfont?.weightRange) {
    const { min, max } = font.webfont.weightRange;
    return `WOFF2 동적 서브셋으로 페이지에 쓰인 글자만 분할 로드하며, ${min}–${max} 범위의 모든 굵기를 파일 한 벌로 조절할 수 있습니다.`;
  }
  if (font.webfont) {
    return font.weights.length === 1
      ? `WOFF2 동적 서브셋으로 필요한 글자만 분할 로드하며, 단일 고정 굵기(${weightNames})를 제공합니다.`
      : `WOFF2 동적 서브셋으로 필요한 글자만 분할 로드하며, 제공되는 ${font.weights.length}개 고정 굵기 중 필요한 굵기만 골라 적용할 수 있습니다.`;
  }
  const orig = spec.desktopFormats.join("·") || "원본";
  return `웹폰트(WOFF2) 변환 없이 ${orig} 원본 파일(${weightNames}${font.weights.length > 5 ? " 등" : ""})을 제공합니다.`;
}

export function fontSpec(font: FontFamily): FontSpec {
  const range = font.webfont?.weightRange;
  const values = font.weights.map(({ value }) => value);
  let weightSummary: string;
  if (range) {
    weightSummary = `가변 ${range.min}–${range.max}`;
  } else if (values.length <= 1) {
    weightSummary = `고정 ${values[0] ?? 400}`;
  } else if (values.length <= 5) {
    weightSummary = `고정 ${values.join("·")}`;
  } else {
    weightSummary = `고정 ${values[0]}–${values[values.length - 1]} (${values.length}종)`;
  }

  const desktopFormats = [
    ...new Set(
      (font.download?.formats ?? [])
        .map((format) => format.toUpperCase())
        .filter((format) => format !== "WOFF2"),
    ),
  ];

  return {
    variable: Boolean(range),
    dynamicSubset: Boolean(font.webfont),
    desktopFormats,
    weightSummary,
  };
}

function licenseOf(font: FontFamily) {
  return font.usageTerms?.spdx ?? (font.usageTerms ? "publisher" : "unverified");
}

function supportsWeight(font: FontFamily, weight: number) {
  const range = font.webfont?.weightRange;
  return range
    ? weight >= range.min && weight <= range.max
    : font.weights.some(({ value }) => value === weight);
}

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase();
}

function toSearchKey(value: string) {
  return normalize(value).replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

function weightScore(font: FontFamily) {
  const range = font.webfont?.weightRange;
  if (range) return 1000 + (range.max - range.min);
  return font.weights.length;
}

export function sortFonts(fonts: readonly FontFamily[], sort: SortKey = "recommended") {
  if (sort === "recommended") return [...fonts];
  return [...fonts].sort((a, b) => {
    switch (sort) {
      case "name-asc":
        return nameCollator.compare(a.name, b.name);
      case "name-desc":
        return nameCollator.compare(b.name, a.name);
      case "weights-desc":
        return weightScore(b) - weightScore(a) || nameCollator.compare(a.name, b.name);
      case "codepoints-desc":
        return b.codepoints - a.codepoints || nameCollator.compare(a.name, b.name);
    }
  });
}

const searchIndex = catalog.map((font) => ({
  font,
  keys: [font.id, font.name, font.family, font.publisher, font.script, font.style].map(toSearchKey),
  aliases: (font.aliases ?? []).flatMap((alias) => [
    toSearchKey(alias),
    ...alias.split(/\s+/u).map(toSearchKey),
  ]),
}));

export function searchFonts({
  query,
  script,
  style,
  kind,
  weight,
  license,
  sort = "recommended",
}: Pick<CatalogFilters, "query"> & Partial<CatalogFilters>) {
  const terms = query.split(/\s+/u).map(toSearchKey).filter(Boolean);
  const matched = searchIndex
    .filter(
      ({ font, keys, aliases }) =>
        (!script || font.script === script) &&
        (!style || font.style === style) &&
        (!kind || fontKind(font) === kind) &&
        (!weight || supportsWeight(font, weight)) &&
        (!license || licenseOf(font) === license) &&
        terms.every((term) => aliases.includes(term) || keys.some((key) => key.includes(term))),
    )
    .map(({ font }) => font);
  return sortFonts(matched, sort);
}

export function readCatalogPage(params: URLSearchParams) {
  const raw = Number(params.get("page"));
  if (!Number.isInteger(raw) || raw < 1) return 1;
  return Math.min(raw, Math.ceil(catalog.length / catalogPageSize));
}

export function readCatalogFilters(params: URLSearchParams): CatalogFilters {
  const script = params.get("script") ?? "";
  const style = params.get("style") ?? "";
  const kind = kinds.find((item) => item === params.get("kind"));
  const weight = Number(params.get("weight"));
  const license = params.get("license") ?? "";
  const sort = sorts.find((item) => item === params.get("sort")) ?? "recommended";
  return {
    query: params.get("q") ?? "",
    script: scripts.includes(script) ? script : "",
    style: styles.includes(style) ? style : "",
    kind: kind ?? "",
    weight: weight >= 1 && weight <= 1000 ? weight : "",
    license: licenses.includes(license) ? license : "",
    sort,
  };
}

export function catalogHref(
  { query, script, style, kind, weight, license, sort }: CatalogFilters,
  fontId?: string,
  page?: number,
) {
  const params = new URLSearchParams();
  if (fontId) params.set("font", fontId);
  if (query.trim()) params.set("q", query.trim());
  if (script) params.set("script", script);
  if (style) params.set("style", style);
  if (kind) params.set("kind", kind);
  if (weight) params.set("weight", String(weight));
  if (license) params.set("license", license);
  if (sort !== "recommended") params.set("sort", sort);
  if (!fontId && page && page > 1) params.set("page", String(page));
  return params.size ? "?" + params.toString() : "./";
}
