import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { Readable, Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { BlobReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import { create, type Font } from "fontkit";
import tar from "tar-stream";
import { buildDynamicSubsetWoff2, renderSpecimenPng, summarizeCoverage } from "./subset-woff2.ts";

const origin = "https://font-assets.xiyo.dev/";
const zipDate = new Date(2000, 0, 1);
const specimenDir = fileURLToPath(new URL("../src/assets/community/", import.meta.url));
const snapshotFile = fileURLToPath(new URL("../src/fonts/community-korean.json", import.meta.url));

const naverOflFallbackUrl = "https://raw.githubusercontent.com/naver/d2codingfont/master/OFL.txt";

export interface CommunityFontSnapshot {
  id: string;
  name: string;
  family: string;
  cssFamily: string;
  publisher: string;
  script: string;
  style: string;
  aliases: string[];
  version: string;
  source: string;
  download: {
    url: string;
    kind: "file" | "page";
    formats: string[];
    provider?: string;
  };
  npmPackage?: string;
  weightRange?: { min: number; max: number };
  weights: { label: string; value: number }[];
  stylesheets: { weight: string; file: string; importPath?: string }[];
  codepoints: number;
  coverage: { label: string; detail: string; unsupported?: boolean }[];
}

const weightLabels: Record<number, string> = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
  800: "ExtraBold",
  900: "Black",
  950: "ExtraBlack",
};

const fetchCache = new Map<string, Promise<Buffer>>();
function fetchCached(url: string) {
  let promise = fetchCache.get(url);
  if (!promise) {
    promise = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return Buffer.from(await res.arrayBuffer());
    });
    fetchCache.set(url, promise);
  }
  return promise;
}

async function extractZipFiles(
  zipBuffer: Buffer,
  filter: (filename: string) => boolean,
): Promise<Map<string, Buffer>> {
  const reader = new ZipReader(new BlobReader(new Blob([new Uint8Array(zipBuffer)])), {
    useWebWorkers: false,
  });
  const entries = await reader.getEntries();
  const out = new Map<string, Buffer>();
  for (const entry of entries) {
    if (entry.directory) continue;
    if (entry.filename.startsWith("__MACOSX/") || basename(entry.filename).startsWith("._")) {
      continue;
    }
    if (!filter(entry.filename)) continue;
    const bytes = await entry.getData(new Uint8ArrayWriter());
    out.set(entry.filename, Buffer.from(bytes));
  }
  await reader.close();
  return out;
}

async function extractTarFiles(
  tgzBuffer: Buffer,
  filter: (filename: string) => boolean,
): Promise<Map<string, Buffer>> {
  const raw = gunzipSync(tgzBuffer);
  const extract = tar.extract();
  const out = new Map<string, Buffer>();
  extract.on("entry", (header, stream, next) => {
    const name = header.name.replace(/^package\//, "");
    if (header.type === "file" && filter(name)) {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk: unknown) => chunks.push(Buffer.from(chunk as Uint8Array)));
      stream.on("end", () => {
        out.set(name, Buffer.concat(chunks));
        next();
      });
    } else {
      stream.resume();
      stream.on("end", next);
    }
  });
  await new Promise<void>((res, rej) => {
    extract.on("finish", res);
    extract.on("error", rej);
    Readable.from([raw]).pipe(extract);
  });
  return out;
}

function openFont(buffer: Buffer): Font {
  const opened = create(buffer);
  if ("fonts" in opened) return opened.fonts[0];
  return opened;
}

function objectKey(root: string, path: string) {
  return relative(root, path).split(sep).join("/");
}

async function describeDownload(root: string, path: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return {
    url: origin + objectKey(root, path),
    name: basename(path),
    bytes: (await stat(path)).size,
    sha256: hash.digest("hex"),
  };
}

async function writeZip(path: string, root: string, files: string[]) {
  const stream = createWriteStream(path, { flags: "w" });
  const archive = new ZipWriter(Writable.toWeb(stream), {
    useWebWorkers: false,
    lastModDate: zipDate,
    extendedTimestamp: false,
  });
  try {
    for (const file of files.toSorted()) {
      await archive.add(objectKey(root, file), Readable.toWeb(createReadStream(file)), {
        level: extname(file) === ".woff2" ? 0 : 6,
      });
    }
    await archive.close();
  } catch (error) {
    stream.destroy();
    throw error;
  }
}

function assertOflLicense(text: string, id: string) {
  if (!/SIL OPEN FONT LICENSE/i.test(text)) {
    throw new Error(`Expected SIL Open Font License text for ${id}`);
  }
}

interface HostedEntry {
  version: string;
  cssBaseUrl: string;
  original: { url: string; name: string; bytes: number; sha256: string };
  webfonts: { url: string; name: string; bytes: number; sha256: string };
}

interface PrebuiltNpmSpec {
  kind: "prebuilt-npm";
  id: string;
  name: string;
  family: string;
  cssFamily: string;
  publisher: string;
  style: string;
  aliases: string[];
  version: string;
  source: string;
  download: CommunityFontSnapshot["download"];
  npmPackage: string;
  tarballUrl: string;
  cssPathInTar: string;
  importPath: string;
  woff2DirInTar: string;
  ttfPathInTar: string;
  licensePathInTar: string;
  weightRange: { min: number; max: number };
  weights: number[];
}

interface DynamicSubsetSpec {
  kind: "subset";
  id: string;
  name: string;
  family: string;
  cssFamily: string;
  publisher: string;
  style: string;
  aliases: string[];
  version: string;
  source: string;
  download: CommunityFontSnapshot["download"];
  npmPackage?: string;
  npmImportPath?: string;
  licenseUrl?: string;
  weightRange?: { min: number; max: number };
  loadSources: () => Promise<{
    license: string;
    fonts: { weight: number; buffer: Buffer; originalName: string }[];
  }>;
}

type FontSpec = PrebuiltNpmSpec | DynamicSubsetSpec;

const specs: FontSpec[] = [
  {
    kind: "prebuilt-npm",
    id: "pretendard",
    name: "Pretendard",
    family: "Pretendard",
    cssFamily: "Pretendard Variable",
    publisher: "길형진 (Orioncactus)",
    style: "고딕",
    aliases: ["프리텐다드", "프리텐다드 가변", "Pretendard Variable", "UI 고딕"],
    version: "1.3.9",
    source: "https://github.com/orioncactus/pretendard",
    download: {
      url: "https://github.com/orioncactus/pretendard/releases/download/v1.3.9/Pretendard-1.3.9.zip",
      kind: "file",
      formats: ["otf", "ttf", "woff2"],
      provider: "GitHub",
    },
    npmPackage: "pretendard@1.3.9",
    tarballUrl: "https://registry.npmjs.org/pretendard/-/pretendard-1.3.9.tgz",
    cssPathInTar: "dist/web/variable/pretendardvariable-dynamic-subset.css",
    importPath: "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css",
    woff2DirInTar: "dist/web/variable/woff2-dynamic-subset/",
    ttfPathInTar: "dist/public/variable/PretendardVariable.ttf",
    licensePathInTar: "dist/LICENSE.txt",
    weightRange: { min: 45, max: 920 },
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
  },
  {
    kind: "prebuilt-npm",
    id: "wanted-sans",
    name: "Wanted Sans",
    family: "Wanted Sans",
    cssFamily: "Wanted Sans Variable",
    publisher: "원티드랩",
    style: "고딕",
    aliases: ["원티드 산스", "원티드산스", "Wanted Sans Variable"],
    version: "1.0.3",
    source: "https://github.com/wanteddev/wanted-sans",
    download: {
      url: "https://github.com/wanteddev/wanted-sans/releases/download/v1.0.3/WantedSans-1.0.3.zip",
      kind: "file",
      formats: ["otf", "ttf", "woff2"],
      provider: "GitHub",
    },
    npmPackage: "wanted-sans@1.0.3",
    tarballUrl: "https://registry.npmjs.org/wanted-sans/-/wanted-sans-1.0.3.tgz",
    cssPathInTar: "fonts/webfonts/variable/split/WantedSansVariable.css",
    importPath: "wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css",
    woff2DirInTar: "fonts/webfonts/variable/split/woff2/",
    ttfPathInTar: "fonts/variable/WantedSansVariable.ttf",
    licensePathInTar: "fonts/OFL.txt",
    weightRange: { min: 400, max: 1000 },
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    kind: "subset",
    id: "freesentation",
    name: "Freesentation",
    family: "Freesentation",
    cssFamily: "Freesentation",
    publisher: "프리젠테이션",
    style: "고딕",
    aliases: ["프리젠테이션", "프리젠테이션 가변", "Freesentation VF"],
    version: "2.001",
    source: "https://github.com/freesentation/freesentation",
    download: {
      url: "https://raw.githubusercontent.com/freesentation/freesentation/main/FreesentationVF-2.001.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    weightRange: { min: 100, max: 900 },
    loadSources: async () => {
      const [zip, lic] = await Promise.all([
        fetchCached(
          "https://raw.githubusercontent.com/freesentation/freesentation/main/FreesentationVF-2.001.zip",
        ),
        fetchCached(
          "https://raw.githubusercontent.com/freesentation/freesentation/main/OFL%20license.txt",
        ),
      ]);
      const files = await extractZipFiles(zip, (f) => f.endsWith(".ttf"));
      const [name, buffer] = [...files.entries()][0];
      return {
        license: lic.toString("utf8"),
        fonts: [{ weight: 400, buffer, originalName: basename(name) }],
      };
    },
  },
  {
    kind: "subset",
    id: "nanumsquare-neo",
    name: "나눔스퀘어 네오",
    family: "NanumSquare Neo",
    cssFamily: "NanumSquare Neo",
    publisher: "네이버",
    style: "고딕",
    aliases: ["NanumSquare Neo", "나눔스퀘어네오", "Naver"],
    version: "1.00",
    source: "https://hangeul.naver.com/font",
    download: {
      url: "https://hangeul.pstatic.net/hangeul_static/webfont/zips/nanum-square-neo.zip",
      kind: "file",
      formats: ["ttf", "otf"],
      provider: "네이버",
    },
    weightRange: { min: 100, max: 900 },
    loadSources: async () => {
      const [zip, lic] = await Promise.all([
        fetchCached("https://hangeul.pstatic.net/hangeul_static/webfont/zips/nanum-square-neo.zip"),
        fetchCached(naverOflFallbackUrl),
      ]);
      const files = await extractZipFiles(zip, (f) => f.endsWith("NanumSquareNeo-Variable.ttf"));
      const [name, buffer] = [...files.entries()][0];
      return {
        license: "Copyright (c) NAVER Corp. (https://hangeul.naver.com)\n\n" + lic.toString("utf8"),
        fonts: [{ weight: 400, buffer, originalName: basename(name) }],
      };
    },
  },
  {
    kind: "subset",
    id: "spoqa-han-sans-neo",
    name: "Spoqa Han Sans Neo",
    family: "Spoqa Han Sans Neo",
    cssFamily: "Spoqa Han Sans Neo",
    publisher: "스포카",
    style: "고딕",
    aliases: ["스포카 한 산스 네오", "스포카한산스", "Spoqa"],
    version: "3.3.0",
    source: "https://github.com/spoqa/spoqa-han-sans",
    download: {
      url: "https://github.com/spoqa/spoqa-han-sans/releases/download/v3.3.0/SpoqaHanSansNeo_TTF_original.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/spoqa/spoqa-han-sans/releases/download/v3.3.0/SpoqaHanSansNeo_TTF_original.zip",
      );
      const files = await extractZipFiles(
        zip,
        (f) => f.endsWith(".ttf") || basename(f) === "LICENSE",
      );
      const map: Record<string, number> = {
        "SpoqaHanSansNeo-Thin.ttf": 100,
        "SpoqaHanSansNeo-Light.ttf": 300,
        "SpoqaHanSansNeo-Regular.ttf": 400,
        "SpoqaHanSansNeo-Medium.ttf": 500,
        "SpoqaHanSansNeo-Bold.ttf": 700,
      };
      let license = "";
      const fonts: { weight: number; buffer: Buffer; originalName: string }[] = [];
      for (const [path, buffer] of files) {
        const base = basename(path);
        if (base === "LICENSE") license = buffer.toString("utf8");
        else if (map[base]) fonts.push({ weight: map[base], buffer, originalName: base });
      }
      return { license, fonts: fonts.sort((a, b) => a.weight - b.weight) };
    },
  },
  {
    kind: "subset",
    id: "paperlogy",
    name: "Paperlogy",
    family: "Paperlogy",
    cssFamily: "Paperlogy",
    publisher: "프리젠테이션",
    style: "장식체",
    aliases: ["페이퍼로지", "제목용", "타이틀"],
    version: "1.001",
    source: "https://github.com/freesentation/paperlogy",
    download: {
      url: "https://raw.githubusercontent.com/freesentation/paperlogy/main/Paperlogy-1.001.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const [zip, lic] = await Promise.all([
        fetchCached(
          "https://raw.githubusercontent.com/freesentation/paperlogy/main/Paperlogy-1.001.zip",
        ),
        fetchCached(
          "https://raw.githubusercontent.com/freesentation/paperlogy/main/OFL%20license.txt",
        ),
      ]);
      const files = await extractZipFiles(zip, (f) => f.endsWith(".ttf"));
      const map: Record<string, number> = {
        "Paperlogy-1Thin.ttf": 100,
        "Paperlogy-2ExtraLight.ttf": 200,
        "Paperlogy-3Light.ttf": 300,
        "Paperlogy-4Regular.ttf": 400,
        "Paperlogy-5Medium.ttf": 500,
        "Paperlogy-6SemiBold.ttf": 600,
        "Paperlogy-7Bold.ttf": 700,
        "Paperlogy-8ExtraBold.ttf": 800,
        "Paperlogy-9Black.ttf": 900,
      };
      const fonts = [...files.entries()]
        .flatMap(([path, buffer]) => {
          const base = basename(path);
          return map[base] ? [{ weight: map[base], buffer, originalName: base }] : [];
        })
        .sort((a, b) => a.weight - b.weight);
      return { license: lic.toString("utf8"), fonts };
    },
  },
  {
    kind: "subset",
    id: "maruburi",
    name: "마루 부리",
    family: "MaruBuri",
    cssFamily: "MaruBuri",
    publisher: "네이버",
    style: "명조",
    aliases: ["MaruBuri", "마루부리", "Naver", "화면용 명조"],
    version: "1.00",
    source: "https://hangeul.naver.com/font",
    download: {
      url: "https://hangeul.naver.com/hangeul_static/webfont/zips/maruburi.zip",
      kind: "file",
      formats: ["ttf", "otf"],
      provider: "네이버",
    },
    loadSources: async () => {
      const [outer, lic] = await Promise.all([
        fetchCached("https://hangeul.naver.com/hangeul_static/webfont/zips/maruburi.zip"),
        fetchCached(naverOflFallbackUrl),
      ]);
      const outerFiles = await extractZipFiles(outer, (f) => f.endsWith("MaruBuriTTF.zip"));
      const innerZip = [...outerFiles.values()][0];
      const files = await extractZipFiles(innerZip, (f) => f.endsWith(".ttf"));
      const map: Record<string, number> = {
        "MaruBuri-ExtraLight.ttf": 200,
        "MaruBuri-Light.ttf": 300,
        "MaruBuri-Regular.ttf": 400,
        "MaruBuri-SemiBold.ttf": 600,
        "MaruBuri-Bold.ttf": 700,
      };
      const fonts = [...files.entries()]
        .flatMap(([path, buffer]) => {
          const base = basename(path);
          return map[base] ? [{ weight: map[base], buffer, originalName: base }] : [];
        })
        .sort((a, b) => a.weight - b.weight);
      return {
        license: "Copyright (c) NAVER Corp. (https://hangeul.naver.com)\n\n" + lic.toString("utf8"),
        fonts,
      };
    },
  },
  {
    kind: "subset",
    id: "galmuri11",
    name: "Galmuri11",
    family: "Galmuri11",
    cssFamily: "Galmuri11",
    publisher: "Quiple",
    style: "픽셀",
    aliases: ["갈무리11", "갈무리", "픽셀", "레트로", "도트", "비트맵", "Galmuri"],
    version: "2.40.4",
    source: "https://github.com/quiple/galmuri",
    download: {
      url: "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    npmPackage: "galmuri@2.40.3",
    npmImportPath: "galmuri/dist/galmuri.css",
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      );
      const files = await extractZipFiles(
        zip,
        (f) => f === "Galmuri11.ttf" || f === "Galmuri11-Bold.ttf" || f === "LICENSE.txt",
      );
      return {
        license: files.get("LICENSE.txt")!.toString("utf8"),
        fonts: [
          { weight: 400, buffer: files.get("Galmuri11.ttf")!, originalName: "Galmuri11.ttf" },
          {
            weight: 700,
            buffer: files.get("Galmuri11-Bold.ttf")!,
            originalName: "Galmuri11-Bold.ttf",
          },
        ],
      };
    },
  },
  {
    kind: "subset",
    id: "galmuri9",
    name: "Galmuri9",
    family: "Galmuri9",
    cssFamily: "Galmuri9",
    publisher: "Quiple",
    style: "픽셀",
    aliases: ["갈무리9", "갈무리", "픽셀", "레트로", "도트", "비트맵", "Galmuri"],
    version: "2.40.4",
    source: "https://github.com/quiple/galmuri",
    download: {
      url: "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    npmPackage: "galmuri@2.40.3",
    npmImportPath: "galmuri/dist/galmuri.css",
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      );
      const files = await extractZipFiles(zip, (f) => f === "Galmuri9.ttf" || f === "LICENSE.txt");
      return {
        license: files.get("LICENSE.txt")!.toString("utf8"),
        fonts: [{ weight: 400, buffer: files.get("Galmuri9.ttf")!, originalName: "Galmuri9.ttf" }],
      };
    },
  },
  {
    kind: "subset",
    id: "galmuri14",
    name: "Galmuri14",
    family: "Galmuri14",
    cssFamily: "Galmuri14",
    publisher: "Quiple",
    style: "픽셀",
    aliases: ["갈무리14", "갈무리", "픽셀", "레트로", "도트", "비트맵", "Galmuri"],
    version: "2.40.4",
    source: "https://github.com/quiple/galmuri",
    download: {
      url: "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    npmPackage: "galmuri@2.40.3",
    npmImportPath: "galmuri/dist/galmuri.css",
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      );
      const files = await extractZipFiles(zip, (f) => f === "Galmuri14.ttf" || f === "LICENSE.txt");
      return {
        license: files.get("LICENSE.txt")!.toString("utf8"),
        fonts: [
          { weight: 400, buffer: files.get("Galmuri14.ttf")!, originalName: "Galmuri14.ttf" },
        ],
      };
    },
  },
  {
    kind: "subset",
    id: "galmuri-mono11",
    name: "GalmuriMono11",
    family: "GalmuriMono11",
    cssFamily: "GalmuriMono11",
    publisher: "Quiple",
    style: "고정폭",
    aliases: ["갈무리 모노11", "갈무리", "픽셀", "코딩", "레트로", "도트", "Galmuri"],
    version: "2.40.4",
    source: "https://github.com/quiple/galmuri",
    download: {
      url: "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    npmPackage: "galmuri@2.40.3",
    npmImportPath: "galmuri/dist/galmuri.css",
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/quiple/galmuri/releases/download/v2.40.4/Galmuri-v2.40.4.zip",
      );
      const files = await extractZipFiles(
        zip,
        (f) => f === "GalmuriMono11.ttf" || f === "LICENSE.txt",
      );
      return {
        license: files.get("LICENSE.txt")!.toString("utf8"),
        fonts: [
          {
            weight: 400,
            buffer: files.get("GalmuriMono11.ttf")!,
            originalName: "GalmuriMono11.ttf",
          },
        ],
      };
    },
  },
  {
    kind: "subset",
    id: "neodgm",
    name: "Neo둥근모",
    family: "NeoDunggeunmo",
    cssFamily: "NeoDunggeunmo",
    publisher: "Eunbin Jeong (Dalgona.)",
    style: "픽셀",
    aliases: ["네오둥근모", "둥근모", "NeoDunggeunmo", "픽셀", "레트로", "도트", "비트맵"],
    version: "1.601",
    source: "https://github.com/Dalgona/neodgm",
    download: {
      url: "https://github.com/Dalgona/neodgm/releases/download/v1.601/neodgm.ttf",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const [ttf, lic] = await Promise.all([
        fetchCached("https://github.com/Dalgona/neodgm/releases/download/v1.601/neodgm.ttf"),
        fetchCached("https://raw.githubusercontent.com/Dalgona/neodgm/main/LICENSE.txt"),
      ]);
      return {
        license: lic.toString("utf8"),
        fonts: [{ weight: 400, buffer: ttf, originalName: "neodgm.ttf" }],
      };
    },
  },
  {
    kind: "subset",
    id: "neodgm-pro",
    name: "Neo둥근모 Pro",
    family: "NeoDunggeunmo Pro",
    cssFamily: "NeoDunggeunmo Pro",
    publisher: "Eunbin Jeong (Dalgona.)",
    style: "픽셀",
    aliases: ["네오둥근모 프로", "둥근모", "NeoDunggeunmo Pro", "픽셀", "레트로", "도트"],
    version: "1.020",
    source: "https://github.com/Dalgona/neodgm-pro",
    download: {
      url: "https://github.com/Dalgona/neodgm-pro/releases/download/v1.020/NeoDunggeunmoPro-Regular.ttf",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const [ttf, lic] = await Promise.all([
        fetchCached(
          "https://github.com/Dalgona/neodgm-pro/releases/download/v1.020/NeoDunggeunmoPro-Regular.ttf",
        ),
        fetchCached("https://raw.githubusercontent.com/Dalgona/neodgm-pro/main/LICENSE.txt"),
      ]);
      return {
        license: lic.toString("utf8"),
        fonts: [{ weight: 400, buffer: ttf, originalName: "NeoDunggeunmoPro-Regular.ttf" }],
      };
    },
  },
  {
    kind: "subset",
    id: "neodgm-code",
    name: "Neo둥근모 Code",
    family: "NeoDunggeunmo Code",
    cssFamily: "NeoDunggeunmo Code",
    publisher: "Eunbin Jeong (Dalgona.)",
    style: "고정폭",
    aliases: ["네오둥근모 코드", "NeoDunggeunmo Code", "픽셀", "코딩", "터미널", "합자"],
    version: "1.601",
    source: "https://github.com/Dalgona/neodgm",
    download: {
      url: "https://github.com/Dalgona/neodgm/releases/download/v1.601/neodgm_code.ttf",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const [ttf, lic] = await Promise.all([
        fetchCached("https://github.com/Dalgona/neodgm/releases/download/v1.601/neodgm_code.ttf"),
        fetchCached("https://raw.githubusercontent.com/Dalgona/neodgm/main/LICENSE.txt"),
      ]);
      return {
        license: lic.toString("utf8"),
        fonts: [{ weight: 400, buffer: ttf, originalName: "neodgm_code.ttf" }],
      };
    },
  },
  {
    kind: "subset",
    id: "d2coding",
    name: "D2Coding",
    family: "D2Coding",
    cssFamily: "D2Coding",
    publisher: "네이버",
    style: "고정폭",
    aliases: ["D2 코딩", "디투코딩", "네이버 코딩", "코딩", "개발자", "터미널", "Naver"],
    version: "1.4.0",
    source: "https://github.com/naver/d2codingfont",
    download: {
      url: "https://github.com/naver/d2codingfont/releases/download/VER1.4.0/D2Coding-Ver1.4.0-20261003.zip",
      kind: "file",
      formats: ["ttf"],
      provider: "GitHub",
    },
    loadSources: async () => {
      const zip = await fetchCached(
        "https://github.com/naver/d2codingfont/releases/download/VER1.4.0/D2Coding-Ver1.4.0-20261003.zip",
      );
      const files = await extractZipFiles(
        zip,
        (f) =>
          f === "D2Coding/D2Coding-Ver1.4.0-20261003.ttf" ||
          f === "D2Coding/D2CodingBold-Ver1.4.0-20261003.ttf" ||
          f === "OFL.txt",
      );
      return {
        license: files.get("OFL.txt")!.toString("utf8"),
        fonts: [
          {
            weight: 400,
            buffer: files.get("D2Coding/D2Coding-Ver1.4.0-20261003.ttf")!,
            originalName: "D2Coding-Ver1.4.0-20261003.ttf",
          },
          {
            weight: 700,
            buffer: files.get("D2Coding/D2CodingBold-Ver1.4.0-20261003.ttf")!,
            originalName: "D2CodingBold-Ver1.4.0-20261003.ttf",
          },
        ],
      };
    },
  },
];

async function processPrebuiltNpm(
  root: string,
  spec: PrebuiltNpmSpec,
): Promise<{ snapshot: CommunityFontSnapshot; hosted: HostedEntry }> {
  const tgz = await fetchCached(spec.tarballUrl);
  const files = await extractTarFiles(
    tgz,
    (name) =>
      name === spec.cssPathInTar ||
      name === spec.ttfPathInTar ||
      name === spec.licensePathInTar ||
      (name.startsWith(spec.woff2DirInTar) && name.endsWith(".woff2")),
  );

  const license = files.get(spec.licensePathInTar)?.toString("utf8") ?? "";
  assertOflLicense(license, spec.id);

  const ttf = files.get(spec.ttfPathInTar);
  if (!ttf) throw new Error(`Missing TTF ${spec.ttfPathInTar} in ${spec.id}`);
  const font = openFont(ttf);
  const points = new Set(font.characterSet);
  await writeFile(join(specimenDir, `${spec.id}.png`), renderSpecimenPng(font));

  const prefix = join(root, spec.id, spec.version);
  await mkdir(join(prefix, "files"), { recursive: true });

  const licensePath = join(prefix, "LICENSE");
  await writeFile(licensePath, license);
  const webFiles = [licensePath];

  let css = files.get(spec.cssPathInTar)?.toString("utf8") ?? "";
  if (!css) throw new Error(`Missing CSS ${spec.cssPathInTar} in ${spec.id}`);
  css = css.replace(/url\((['"]?)([^)'"]+\.woff2)\1\)/g, (_match, _q: string, ref: string) => {
    const fileName = basename(ref);
    return `url("./files/${fileName}")`;
  });
  const indexCssPath = join(prefix, "index.css");
  await writeFile(indexCssPath, css);
  webFiles.push(indexCssPath);

  let woff2Count = 0;
  for (const [name, bytes] of files) {
    if (!name.startsWith(spec.woff2DirInTar) || !name.endsWith(".woff2")) continue;
    if (bytes.toString("ascii", 0, 4) !== "wOF2") throw new Error(`Invalid WOFF2: ${name}`);
    const outPath = join(prefix, "files", basename(name));
    await writeFile(outPath, bytes);
    webFiles.push(outPath);
    woff2Count++;
  }

  const tgzPath = join(prefix, basename(new URL(spec.tarballUrl).pathname));
  await writeFile(tgzPath, tgz);
  const webZip = join(prefix, `${spec.id}-${spec.version}-webfonts.zip`);
  await writeZip(webZip, root, webFiles);

  process.stdout.write(
    `${spec.id} ${spec.version} · official dynamic-subset (${woff2Count} woff2)\n`,
  );

  return {
    snapshot: {
      id: spec.id,
      name: spec.name,
      family: spec.family,
      cssFamily: spec.cssFamily,
      publisher: spec.publisher,
      script: "한글",
      style: spec.style,
      aliases: spec.aliases,
      version: spec.version,
      source: spec.source,
      download: spec.download,
      npmPackage: spec.npmPackage,
      weightRange: spec.weightRange,
      weights: spec.weights.map((value) => ({
        value,
        label: weightLabels[value] ?? String(value),
      })),
      stylesheets: [
        {
          weight: `${spec.weightRange.min} ${spec.weightRange.max}`,
          file: "index.css",
          importPath: spec.importPath,
        },
      ],
      codepoints: points.size,
      coverage: summarizeCoverage(points),
    },
    hosted: {
      version: spec.version,
      cssBaseUrl: origin + objectKey(root, prefix) + "/",
      original: await describeDownload(root, tgzPath),
      webfonts: await describeDownload(root, webZip),
    },
  };
}

async function processDynamicSubset(
  root: string,
  spec: DynamicSubsetSpec,
): Promise<{ snapshot: CommunityFontSnapshot; hosted: HostedEntry }> {
  const { license, fonts } = await spec.loadSources();
  assertOflLicense(license, spec.id);
  if (!fonts.length) throw new Error(`No fonts extracted for ${spec.id}`);

  const regular =
    fonts.find((item) => item.weight === 400) ??
    fonts.toSorted((a, b) => Math.abs(a.weight - 400) - Math.abs(b.weight - 400))[0];
  const specimenFont = openFont(regular.buffer);
  const points = new Set(specimenFont.characterSet);
  await writeFile(join(specimenDir, `${spec.id}.png`), renderSpecimenPng(specimenFont));

  const prefix = join(root, spec.id, spec.version);
  await mkdir(join(prefix, "files"), { recursive: true });
  const licensePath = join(prefix, "LICENSE");
  await writeFile(licensePath, license);
  const webFiles = [licensePath];

  const stylesheets: CommunityFontSnapshot["stylesheets"] = [];
  const combinedCss: string[] = [];
  let totalWoff2 = 0;

  if (spec.weightRange) {
    const { min, max } = spec.weightRange;
    const weightCss = `${min} ${max}`;
    const result = await buildDynamicSubsetWoff2({
      fontBuffer: regular.buffer,
      font: specimenFont,
      id: spec.id,
      cssFamily: spec.cssFamily,
      weightCss,
      weightSlug: "variable",
      isVariable: true,
      licenseComment: `${spec.name} ${spec.version} · SIL OFL 1.1 · ${spec.source}`,
    });
    const cssPath = join(prefix, "index.css");
    await writeFile(cssPath, result.css);
    webFiles.push(cssPath);
    for (const file of result.files) {
      const outPath = join(prefix, file.fileName);
      await writeFile(outPath, file.bytes);
      webFiles.push(outPath);
      totalWoff2++;
    }
    stylesheets.push({
      weight: weightCss,
      file: "index.css",
      ...(spec.npmImportPath ? { importPath: spec.npmImportPath } : {}),
    });
  } else {
    for (const item of fonts) {
      const parsed = openFont(item.buffer);
      const weightStr = String(item.weight);
      const result = await buildDynamicSubsetWoff2({
        fontBuffer: item.buffer,
        font: parsed,
        id: spec.id,
        cssFamily: spec.cssFamily,
        weightCss: weightStr,
        weightSlug: weightStr,
        isVariable: false,
        licenseComment: `${spec.name} ${weightStr} (${spec.version}) · SIL OFL 1.1 · ${spec.source}`,
      });
      const cssFile = `${weightStr}.css`;
      const cssPath = join(prefix, cssFile);
      await writeFile(cssPath, result.css);
      webFiles.push(cssPath);
      combinedCss.push(result.css);
      for (const file of result.files) {
        const outPath = join(prefix, file.fileName);
        await writeFile(outPath, file.bytes);
        webFiles.push(outPath);
        totalWoff2++;
      }
      stylesheets.push({
        weight: weightStr,
        file: cssFile,
        ...(spec.npmImportPath ? { importPath: spec.npmImportPath } : {}),
      });
    }
    const indexCssPath = join(prefix, "index.css");
    await writeFile(indexCssPath, combinedCss.join("\n"));
    webFiles.push(indexCssPath);
  }

  // Also stage original TTF ZIP (with LICENSE) for clean self-hosted original packaging.
  const origStaging = join(prefix, "_orig");
  await mkdir(origStaging, { recursive: true });
  const origFiles: string[] = [];
  const origLicense = join(origStaging, "LICENSE");
  await writeFile(origLicense, license);
  origFiles.push(origLicense);
  for (const item of fonts) {
    const out = join(origStaging, item.originalName);
    await writeFile(out, item.buffer);
    origFiles.push(out);
  }
  const origZip = join(prefix, `${spec.id}-${spec.version}-original.zip`);
  await writeZip(origZip, origStaging, origFiles);

  const webZip = join(prefix, `${spec.id}-${spec.version}-webfonts.zip`);
  await writeZip(webZip, root, webFiles);

  const weightList = spec.weightRange
    ? [100, 200, 300, 400, 500, 600, 700, 800, 900].filter(
        (w) => w >= spec.weightRange!.min && w <= spec.weightRange!.max,
      )
    : fonts.map((f) => f.weight);

  process.stdout.write(
    `${spec.id} ${spec.version} · dynamic-subset (${totalWoff2} woff2, ${points.size} glyphs)\n`,
  );

  return {
    snapshot: {
      id: spec.id,
      name: spec.name,
      family: spec.family,
      cssFamily: spec.cssFamily,
      publisher: spec.publisher,
      script: "한글",
      style: spec.style,
      aliases: spec.aliases,
      version: spec.version,
      source: spec.source,
      download: spec.download,
      ...(spec.npmPackage ? { npmPackage: spec.npmPackage } : {}),
      ...(spec.weightRange ? { weightRange: spec.weightRange } : {}),
      weights: weightList.map((value) => ({ value, label: weightLabels[value] ?? String(value) })),
      stylesheets,
      codepoints: points.size,
      coverage: summarizeCoverage(points),
    },
    hosted: {
      version: spec.version,
      cssBaseUrl: origin + objectKey(root, prefix) + "/",
      original: await describeDownload(root, origZip),
      webfonts: await describeDownload(root, webZip),
    },
  };
}

const [stageDir] = process.argv.slice(2);
if (!stageDir) throw new Error("Usage: node scripts/sync-community-fonts.ts <staging-directory>");
const output = resolve(stageDir);
const objects = join(output, "objects");
await mkdir(objects, { recursive: true });
await mkdir(specimenDir, { recursive: true });

const snapshots: CommunityFontSnapshot[] = [];
const hosted: Record<string, HostedEntry> = {};

for (const spec of specs) {
  const result =
    spec.kind === "prebuilt-npm"
      ? await processPrebuiltNpm(objects, spec)
      : await processDynamicSubset(objects, spec);
  snapshots.push(result.snapshot);
  hosted[spec.id] = result.hosted;
}

await writeFile(snapshotFile, JSON.stringify(snapshots, null, 2) + "\n");
await writeFile(join(output, "community-hosted.json"), JSON.stringify(hosted, null, 2) + "\n");

// Clean up temporary _orig folders so only R2-uploadable files remain in objects/
for (const spec of specs) {
  await rm(join(objects, spec.id, spec.version, "_orig"), { recursive: true, force: true });
}

// Merge into hosted-assets.json
const hostedFile = fileURLToPath(new URL("../src/fonts/hosted-assets.json", import.meta.url));
const existingHosted = JSON.parse(await readFile(hostedFile, "utf8")) as {
  release: string;
  fonts: Record<string, unknown>;
};
const mergedFonts = { ...existingHosted.fonts, ...hosted };
const release = createHash("sha256")
  .update(JSON.stringify(mergedFonts, null, 2) + "\n")
  .digest("hex")
  .slice(0, 16);
await writeFile(hostedFile, JSON.stringify({ release, fonts: mergedFonts }, null, 2) + "\n");
process.stdout.write(
  `Done: ${snapshots.length} community fonts staged in ${output} · total hosted ${Object.keys(mergedFonts).length}\n`,
);
