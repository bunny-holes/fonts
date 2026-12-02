import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { create, type Font } from "fontkit";
import {
  extractPackage,
  fetchRelease,
  fetchSource,
  inBatches,
  licenseFile,
  packageFile,
  woff2Url,
  type FontsourceSnapshot,
} from "./fontsource-release.ts";

interface FontFamily {
  id: string;
  variable: boolean;
}

interface PackageMetadata {
  id: string;
  family: string;
  category: string;
  subsets: string[];
  weights: number[];
}

const specDir = fileURLToPath(new URL("../src/assets/fontsource/", import.meta.url));
const snapshot = new URL("../src/fonts/fontsource-korean.json", import.meta.url);
const title = "한글의 결을 읽다";
const fallbackTitle = "가나다라마바사";
const latin = "Aa 012345";
const specimenCharacters = [...new Set(title + fallbackTitle + latin)].filter(
  (char) => char !== " ",
);

function loadFont(bytes: Buffer) {
  const font = create(bytes);
  if (!("glyphForCodePoint" in font)) throw new Error("Expected a single WOFF2 font");
  return font;
}

function faceCoverage(face: string, points: Set<number>) {
  const ranges = /unicode-range:\s*([^;]+)/i.exec(face);
  if (!ranges) return points;
  const intervals = ranges[1].split(",").map((range): [number, number] => {
    const code = range.trim().toLowerCase().replace(/^u\+/, "");
    if (code.includes("?")) {
      return [parseInt(code.replaceAll("?", "0"), 16), parseInt(code.replaceAll("?", "f"), 16)];
    }
    const [first, last = first] = code.split("-");
    return [parseInt(first, 16), parseInt(last, 16)];
  });
  return new Set(
    [...points].filter((point) => intervals.some(([lo, hi]) => lo <= point && point <= hi)),
  );
}

function renderSpecimen(sample: Map<string, Font>) {
  const heading = Array.from(title).every((char) => char === " " || sample.has(char))
    ? title
    : fallbackTitle;
  const paths = [];
  for (const { line, size, baseline } of [
    { line: heading, size: 64, baseline: 111 },
    { line: latin, size: 49, baseline: 209 },
  ]) {
    let x = 38;
    for (const char of line) {
      if (char === " ") {
        x += size * 0.31;
        continue;
      }
      const font = sample.get(char);
      if (!font) throw new Error(`Missing specimen character: ${char}`);
      const glyph = font.glyphForCodePoint(char.codePointAt(0)!);
      const scale = size / font.unitsPerEm;
      paths.push(
        `<path transform="translate(${x} ${baseline}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}"/>`,
      );
      x += glyph.advanceWidth * scale;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="270">
    <rect width="820" height="270" fill="#1d1d1c"/>
    <g fill="#eeeae5">${paths.join("")}</g>
  </svg>`;
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
}

function summarizeCoverage(points: Set<number>) {
  const groups = [
    { label: "현대 한글 음절", first: 0xac00, last: 0xd7a3 },
    { label: "한글 호환 자모", first: 0x3131, last: 0x318e },
    { label: "기본 영문·숫자·기호", first: 0x0020, last: 0x007e },
    { label: "CJK 통합 한자", first: 0x4e00, last: 0x9fff },
  ];
  const hex = (value: number) => value.toString(16).toUpperCase().padStart(4, "0");
  return groups.map(({ label, first, last }) => {
    const count = [...points].filter((point) => first <= point && point <= last).length;
    const total = last - first + 1;
    const ratio =
      count === total
        ? `${count.toLocaleString("en-US")}자 전체`
        : `${count.toLocaleString("en-US")} / ${total.toLocaleString("en-US")}자`;
    return {
      label,
      detail: `${ratio} · U+${hex(first)}–U+${hex(last)}`,
      ...(!count ? { unsupported: true } : {}),
    };
  });
}

async function inspect(font: FontFamily, previous: FontsourceSnapshot | undefined) {
  const packageName = `${font.variable ? "@fontsource-variable" : "@fontsource"}/${font.id}`;
  const { payload, release } = await fetchRelease(packageName, "latest");
  const files = await extractPackage(
    payload,
    (path) =>
      path === "LICENSE" ||
      path === "metadata.json" ||
      /^(?:\d+|index)\.css$/.test(path) ||
      path.endsWith(".woff2"),
  );
  licenseFile(files, packageName);
  const meta = JSON.parse(packageFile(files, "metadata.json").toString("utf8")) as PackageMetadata;
  if (meta.id !== font.id || !meta.subsets.includes("korean")) {
    throw new Error(`${packageName} has no verified Korean subset`);
  }
  const weights = meta.weights;
  const sheets = font.variable ? ["index.css"] : weights.map((weight) => `${weight}.css`);
  const specimenSheet = font.variable
    ? "index.css"
    : `${weights.reduce((best, weight) => (Math.abs(weight - 400) < Math.abs(best - 400) ? weight : best))}.css`;
  const imagePath = join(specDir, font.id + ".png");
  const hasImage = await access(imagePath).then(
    () => true,
    () => false,
  );
  const needsImage =
    !hasImage || previous?.version !== release.version || previous.package !== packageName;
  const formats = new Set(["woff2"]);
  const families = new Set<string>();
  const codepoints = new Map<string, Set<number>>();
  const samples = new Map<string, Font>();
  const coverages: Set<number>[] = [];

  const stylesheets = sheets.map((file) => {
    const css = packageFile(files, file).toString("utf8");
    for (const match of css.matchAll(/font-family:\s*['"]([^'"]+)['"]/g)) families.add(match[1]);
    const weight = font.variable
      ? `${Math.min(...weights)} ${Math.max(...weights)}`
      : file.slice(0, -4);
    const declared = new Set(
      [...css.matchAll(/font-weight:\s*(\d+(?:\s+\d+)?)\s*;/g)].map((match) => match[1]),
    );
    if (declared.size !== 1 || !declared.has(weight))
      throw new Error(`Unexpected CSS weight in ${packageName}/${file}`);
    if (/\.woff['"]?\)/.test(css)) formats.add("woff");
    const supported = new Set<number>();
    for (const [face] of css.matchAll(/@font-face\s*\{[^}]+\}/g)) {
      const path = [...face.matchAll(woff2Url)][0]?.[1];
      if (!path) throw new Error(`Missing WOFF2 source in ${packageName}/${file}`);
      let available = codepoints.get(path);
      let decoded: Font | undefined;
      if (!available) {
        decoded = loadFont(packageFile(files, path));
        available = new Set(
          decoded.characterSet.filter((point) => decoded!.glyphForCodePoint(point).id !== 0),
        );
        codepoints.set(path, available);
      }
      const coverage = faceCoverage(face, available);
      for (const point of coverage) supported.add(point);
      if (needsImage && file === specimenSheet) {
        for (const char of specimenCharacters) {
          if (!coverage.has(char.codePointAt(0)!)) continue;
          decoded ??= loadFont(packageFile(files, path));
          samples.set(char, decoded);
        }
      }
    }
    if (!supported.size) throw new Error(`No WOFF2 glyphs in ${packageName}/${file}`);
    coverages.push(supported);
    return { file, weight };
  });
  const cssFamily = families.values().next().value;
  if (families.size !== 1 || !cssFamily)
    throw new Error(`Unexpected CSS families in ${packageName}`);
  const common = new Set(
    [...coverages[0]].filter((point) => coverages.every((coverage) => coverage.has(point))),
  );
  if (!Array.from(fallbackTitle + "Aa012345").every((char) => common.has(char.codePointAt(0)!))) {
    throw new Error(`${packageName} lacks required specimen glyphs`);
  }
  const row: FontsourceSnapshot = {
    id: font.id,
    family: meta.family,
    category: meta.category,
    version: release.version,
    package: packageName,
    archive: release.dist.tarball,
    formats: [...formats].sort().reverse(),
    weights,
    cssFamily,
    stylesheets,
    codepoints: common.size,
    coverage: summarizeCoverage(common),
  };
  process.stdout.write(
    `${row.id} ${row.version} (${row.codepoints.toLocaleString("en-US")} codepoints)\n`,
  );
  return { row, imagePath, specimen: needsImage ? renderSpecimen(samples) : undefined };
}

const source = await fetchSource("https://api.fontsource.org/v1/fonts?subsets=korean");
const families = (await source.json()) as FontFamily[];
const previous = JSON.parse(await readFile(snapshot, "utf8")) as FontsourceSnapshot[];
const byId = new Map(previous.map((font) => [font.id, font]));
await mkdir(specDir, { recursive: true });
const rows = await inBatches(
  families.sort((a, b) => a.id.localeCompare(b.id, "en")),
  (font) => inspect(font, byId.get(font.id)),
);
for (const { imagePath, specimen } of rows) {
  if (specimen) await writeFile(imagePath, specimen);
}
await writeFile(
  snapshot,
  JSON.stringify(
    rows.map(({ row }) => row),
    null,
    2,
  ) + "\n",
);
process.stdout.write(`Recorded ${rows.length} licensed Korean families\n`);
