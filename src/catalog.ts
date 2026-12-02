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
