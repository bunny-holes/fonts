import { arita } from "./fonts/arita";
import { fontsourceKorean } from "./fonts/fontsource";
import type { FontFamily } from "./fonts/types";

export interface CatalogFilters {
  query: string;
  script: string;
  style: string;
  kind: string;
  weight: number | "";
  license: string;
}

export const emptyCatalogFilters: CatalogFilters = {
  query: "",
  script: "",
  style: "",
  kind: "",
  weight: "",
  license: "",
};

export const catalog: readonly FontFamily[] = [...arita, ...fontsourceKorean];
export const scripts = [...new Set(catalog.map((font) => font.script))];
export const styles = [...new Set(catalog.map((font) => font.style))];
export const kinds = ["static", "variable"] as const;
export const weights = [
  ...new Set(catalog.flatMap((font) => font.weights.map(({ value }) => value))),
].sort((a, b) => a - b);
export const licenses = [...new Set(catalog.map(licenseOf))].sort();

export function fontKind(font: FontFamily) {
  return font.webfont?.weightRange ? "variable" : "static";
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
}: Pick<CatalogFilters, "query"> & Partial<CatalogFilters>) {
  const terms = query.split(/\s+/u).map(toSearchKey).filter(Boolean);
  return searchIndex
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
}

export function readCatalogFilters(params: URLSearchParams): CatalogFilters {
  const script = params.get("script") ?? "";
  const style = params.get("style") ?? "";
  const kind = kinds.find((kind) => kind === params.get("kind"));
  const weight = Number(params.get("weight"));
  const license = params.get("license") ?? "";
  return {
    query: params.get("q") ?? "",
    script: scripts.includes(script) ? script : "",
    style: styles.includes(style) ? style : "",
    kind: kind ?? "",
    weight: weight >= 1 && weight <= 1000 ? weight : "",
    license: licenses.includes(license) ? license : "",
  };
}

export function catalogHref(
  { query, script, style, kind, weight, license }: CatalogFilters,
  fontId?: string,
) {
  const params = new URLSearchParams();
  if (fontId) params.set("font", fontId);
  if (query.trim()) params.set("q", query.trim());
  if (script) params.set("script", script);
  if (style) params.set("style", style);
  if (kind) params.set("kind", kind);
  if (weight) params.set("weight", String(weight));
  if (license) params.set("license", license);
  return params.size ? "?" + params.toString() : "./";
}
