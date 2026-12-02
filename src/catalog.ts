import { arita } from "./fonts/arita";
import { fontsourceKorean } from "./fonts/fontsource";
import type { FontFamily } from "./fonts/types";

export interface CatalogFilters {
  query: string;
  script: string;
  style: string;
}

export const catalog: readonly FontFamily[] = [...arita, ...fontsourceKorean];
export const scripts = [...new Set(catalog.map((font) => font.script))];
export const styles = [...new Set(catalog.map((font) => font.style))];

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

export function searchFonts({ query, script, style }: CatalogFilters) {
  const terms = query.split(/\s+/u).map(toSearchKey).filter(Boolean);
  return searchIndex
    .filter(
      ({ font, keys, aliases }) =>
        (!script || font.script === script) &&
        (!style || font.style === style) &&
        terms.every((term) => aliases.includes(term) || keys.some((key) => key.includes(term))),
    )
    .map(({ font }) => font);
}

export function readCatalogFilters(params: URLSearchParams): CatalogFilters {
  const script = params.get("script") ?? "";
  const style = params.get("style") ?? "";
  return {
    query: params.get("q") ?? "",
    script: scripts.includes(script) ? script : "",
    style: styles.includes(style) ? style : "",
  };
}

export function catalogHref({ query, script, style }: CatalogFilters, fontId?: string) {
  const params = new URLSearchParams();
  if (fontId) params.set("font", fontId);
  if (query.trim()) params.set("q", query.trim());
  if (script) params.set("script", script);
  if (style) params.set("style", style);
  return params.size ? "?" + params.toString() : "./";
}
