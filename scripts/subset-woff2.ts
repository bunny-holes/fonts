import { Resvg } from "@resvg/resvg-js";
import type { Font } from "fontkit";
import subsetFont from "subset-font";

const eucKr = new TextDecoder("euc-kr", { fatal: true });

function buildKsx1001Hangul() {
  const set = new Set<number>();
  for (let lead = 0xb0; lead <= 0xc8; lead++) {
    for (let trail = 0xa1; trail <= 0xfe; trail++) {
      try {
        const ch = eucKr.decode(new Uint8Array([lead, trail]));
        const cp = ch.codePointAt(0);
        if (cp && cp >= 0xac00 && cp <= 0xd7a3) set.add(cp);
      } catch {
        // Skip unassigned EUC-KR code points.
      }
    }
  }
  return set;
}

const ksx1001Hangul = buildKsx1001Hangul();

function isLatinOrCommon(cp: number) {
  return (
    (cp >= 0x0020 && cp <= 0x00ff) ||
    (cp >= 0x2000 && cp <= 0x206f) ||
    (cp >= 0x20a0 && cp <= 0x20cf) ||
    (cp >= 0x2100 && cp <= 0x214f)
  );
}

function isHangulJamoOrPunct(cp: number) {
  return (
    (cp >= 0x1100 && cp <= 0x11ff) ||
    (cp >= 0x3000 && cp <= 0x303f) ||
    (cp >= 0x3130 && cp <= 0x318f) ||
    (cp >= 0xff00 && cp <= 0xffef)
  );
}

function chunkArray<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function formatUnicodeRange(codepoints: readonly number[]) {
  const sorted = [...codepoints].sort((a, b) => a - b);
  const ranges: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    const start = sorted[i];
    let end = start;
    while (i + 1 < sorted.length && sorted[i + 1] === end + 1) {
      end = sorted[++i];
    }
    const startHex = start.toString(16).toUpperCase().padStart(4, "0");
    if (end === start) {
      ranges.push(`U+${startHex}`);
    } else {
      const endHex = end.toString(16).toUpperCase().padStart(4, "0");
      ranges.push(`U+${startHex}-${endHex}`);
    }
    i++;
  }
  return ranges.join(", ");
}

export interface SubsetSlice {
  name: string;
  codepoints: number[];
}

export function partitionCodepoints(points: Iterable<number>): SubsetSlice[] {
  const latin: number[] = [];
  const jamo: number[] = [];
  const hangulCommon: number[] = [];
  const hangulRare: number[] = [];
  const other: number[] = [];

  for (const cp of points) {
    if (cp < 0x20 || cp === 0x7f) continue;
    if (isLatinOrCommon(cp)) latin.push(cp);
    else if (isHangulJamoOrPunct(cp)) jamo.push(cp);
    else if (cp >= 0xac00 && cp <= 0xd7a3) {
      if (ksx1001Hangul.has(cp)) hangulCommon.push(cp);
      else hangulRare.push(cp);
    } else {
      other.push(cp);
    }
  }

  latin.sort((a, b) => a - b);
  jamo.sort((a, b) => a - b);
  hangulCommon.sort((a, b) => a - b);
  hangulRare.sort((a, b) => a - b);
  other.sort((a, b) => a - b);

  const slices: SubsetSlice[] = [];
  if (latin.length) slices.push({ name: "latin", codepoints: latin });
  if (jamo.length) slices.push({ name: "jamo", codepoints: jamo });
  for (const [index, group] of chunkArray(hangulCommon, 300).entries()) {
    slices.push({ name: `kr-common-${index}`, codepoints: group });
  }
  for (const [index, group] of chunkArray(hangulRare, 1120).entries()) {
    slices.push({ name: `kr-ext-${index}`, codepoints: group });
  }
  for (const [index, group] of chunkArray(other, 2000).entries()) {
    slices.push({ name: `other-${index}`, codepoints: group });
  }
  return slices;
}

export interface DynamicSubsetResult {
  css: string;
  files: { fileName: string; bytes: Buffer }[];
}

export async function buildDynamicSubsetWoff2(options: {
  fontBuffer: Buffer;
  font: Font;
  id: string;
  cssFamily: string;
  weightCss: string;
  weightSlug: string;
  isVariable: boolean;
  licenseComment?: string;
}): Promise<DynamicSubsetResult> {
  const { fontBuffer, font, id, cssFamily, weightCss, weightSlug, isVariable, licenseComment } =
    options;
  const slices = partitionCodepoints(font.characterSet);
  const files: { fileName: string; bytes: Buffer }[] = [];
  const rules: string[] = [];
  if (licenseComment) rules.push(`/* ${licenseComment} */`);

  for (const slice of slices) {
    const text = slice.codepoints.map((cp) => String.fromCodePoint(cp)).join("");
    const woff2 = await subsetFont(fontBuffer, text, {
      targetFormat: "woff2",
      preserveNameIds: [0, 1, 2, 4, 5, 6, 13, 14],
    });
    if (woff2.toString("ascii", 0, 4) !== "wOF2") {
      throw new Error(`Invalid WOFF2 generated for ${id}/${weightSlug}/${slice.name}`);
    }
    const fileName = `files/${id}-${weightSlug}-${slice.name}.woff2`;
    files.push({ fileName, bytes: woff2 });
    const format = isVariable ? "woff2-variations" : "woff2";
    rules.push(
      `/* ${slice.name} */\n@font-face {\n  font-family: "${cssFamily}";\n  font-style: normal;\n  font-display: swap;\n  font-weight: ${weightCss};\n  src: url("./${fileName}") format("${format}");\n  unicode-range: ${formatUnicodeRange(slice.codepoints)};\n}`,
    );
  }

  return { css: rules.join("\n\n") + "\n", files };
}

export function renderSpecimenPng(font: Font) {
  const lines = [
    { text: "한글의 결을 읽다", size: 68, baseline: 118 },
    { text: "Aa 012345", size: 42, baseline: 212 },
  ];
  const paths: string[] = [];
  for (const { text, size, baseline } of lines) {
    const scale = size / font.unitsPerEm;
    const run = font.layout(text);
    let x = 44;
    for (const [index, glyph] of run.glyphs.entries()) {
      const pos = run.positions[index];
      const svgPath = glyph.path.toSVG();
      if (svgPath) {
        paths.push(
          `<path transform="translate(${x + pos.xOffset * scale} ${baseline - pos.yOffset * scale}) scale(${scale} ${-scale})" d="${svgPath}"/>`,
        );
      }
      x += pos.xAdvance * scale;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="270">
  <rect width="820" height="270" fill="#1d1d1c"/>
  <g fill="#eeeae5">${paths.join("")}</g>
</svg>`;
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
}

export function summarizeCoverage(points: Set<number>) {
  const groups = [
    { label: "현대 한글 음절", first: 0xac00, last: 0xd7a3 },
    { label: "한글 호환 자모", first: 0x3131, last: 0x318e },
    { label: "기본 영문·숫자·기호", first: 0x0020, last: 0x007e },
    { label: "CJK 통합 한자", first: 0x4e00, last: 0x9fff },
  ];
  const hex = (code: number) => "U+" + code.toString(16).toUpperCase().padStart(4, "0");
  return groups.map(({ label, first, last }) => {
    const total = last - first + 1;
    let supported = 0;
    for (let code = first; code <= last; code++) {
      if (points.has(code)) supported++;
    }
    const range = `${hex(first)}–${hex(last)}`;
    return {
      label,
      detail:
        supported === total
          ? `${total.toLocaleString("ko-KR")}자 전체 · ${range}`
          : `${supported.toLocaleString("ko-KR")} / ${total.toLocaleString("ko-KR")}자 · ${range}`,
      ...(supported === 0 ? { unsupported: true } : {}),
    };
  });
}
