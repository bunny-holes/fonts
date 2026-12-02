import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { basename, join, relative, sep } from "node:path";
import { Readable, Writable } from "node:stream";
import { BlobReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";

const origin = "https://font-assets.xiyo.dev/";
const officialBase = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/";
const officialSource =
  "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
const gonguReference =
  "https://gongu.copyright.or.kr/gongu/bbs/B0000018/list.do?bbsSeCd=04&menuNo=200001";
const zipDate = new Date(2000, 0, 1);

export interface AritaSource {
  id: string;
  name: string;
  version: string;
  archive: string;
  copyright: string;
  prohibitIdentity: boolean;
}

export const aritaRedistributable: readonly AritaSource[] = [
  {
    id: "arita-dotum-kr",
    name: "아리따 돋움 KR",
    version: "4.00",
    archive: officialBase + "Arita_Dotum_KR.zip",
    copyright:
      "Copyright (c) AmorePacific & AhnSangSoo-HanJaeJoon-RyuYangHee. All rights reserved.",
    prohibitIdentity: true,
  },
  {
    id: "arita-buri-kr",
    name: "아리따 부리 KR",
    version: "1.000",
    archive: officialBase + "Arita_Buri_KR.zip",
    copyright:
      "Copyright (c) AmorePacific & AhnSangSoo-HanJaeJoon-RyuYangHee. All rights reserved.",
    prohibitIdentity: true,
  },
  {
    id: "arita-sans-ltn",
    name: "아리따 산스 LTN",
    version: "1.000",
    archive: officialBase + "Arita_Sans_LTN.zip",
    copyright: "Copyright (c) Amorepacific Corp. All rights reserved.",
    prohibitIdentity: false,
  },
  {
    id: "arita-sans-sc",
    name: "아리따 흑체 SC",
    version: "1.01",
    archive: officialBase + "Arita_Sans_SC.zip",
    copyright: "Copyright (c) Amorepacific Corp. All rights reserved.",
    prohibitIdentity: true,
  },
];

function aritaLicenseText(source: AritaSource) {
  const lines = [
    `${source.name} (${source.version}) 저작권자 안내 및 라이선스 규정`,
    "",
    "저작권자: 아모레퍼시픽 (Amorepacific Corp.)",
    source.copyright,
    `공식 배포처: ${officialSource}`,
    `한국저작권위원회 공유마당 공개 안내: ${gonguReference}`,
    "",
    "[이용 조건 및 제한 사항]",
    ...(source.prohibitIdentity ? ["- CI 및 BI로의 사용 금지"] : []),
    "- 아모레퍼시픽과 동종 사업 (화장품/생활용품/건강식품 등의 생산, 판매)을 영위하기 위한 사용 금지 (기업 사이트 및 제품 용기와 단상자, 사용설명서를 포함한 모든 패키지에 사용 등)",
    "- 불법, 반사회적 또는 비윤리적 콘텐츠 등 아모레퍼시픽의 이미지 훼손이 우려되는 사용 일체는 금지되며, 사용시 이에 대한 책임을 물을 수 있음",
    "- 아리따 글자체를 수정하거나 다른 포맷으로 변형하여 사용하는 것은 엄격하게 금지",
    "- 아리따 글자체는 폰트 소프트웨어 또는 개별 구성요소인 폰트 자체로 유료로 판매 금지",
    "- 아리따 글자체는 전체나 부분 여부에 상관없이 저작권자 안내와 본 라이선스 규정 내용을 포함하는 경우(독립 텍스트 파일, 가독성이 있는 헤더 혹은 유저가 용이하게 열람 가능한 텍스트 파일 혹은 이진파일, 내 기계가 읽을 수 있는 메타데이터 형태 등)에는 다른 소프트웨어와 함께 묶이거나 재배포가 가능",
    "- 아리따 글자체는 저작권자인 아모레퍼시픽의 명시적 서면 허가가 있는 경우를 제외하고는 아리따 글자체 명칭 또는 저작권자의 이름을 사용자의 홍보 및 마케팅을 위한 목적으로 사용할 수 없음",
    "- 아리따 글자체가 사용된 인쇄물, 광고물(온라인 포함) 이미지 등은 아모레퍼시픽이 홍보 목적을 위해 활용 가능하며 이를 원치 않는 사용자는 언제든지 당사에 요청",
    "",
    "본 패키지는 아모레퍼시픽 공식 배포 원본 TTF 파일을 수정·변형 없이 포함하며, 위 저작권자 안내 및 라이선스 규정을 함께 제공합니다.",
    "",
  ];
  return lines.join("\n");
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

export async function stageAritaFont(root: string, source: AritaSource) {
  const response = await fetch(source.archive);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${source.archive}`);
  }
  const zipBytes = new Uint8Array(await response.arrayBuffer());
  const reader = new ZipReader(new BlobReader(new Blob([zipBytes])), { useWebWorkers: false });
  const entries = await reader.getEntries();

  const prefix = join(root, source.id, source.version);
  await mkdir(prefix, { recursive: true });
  const zipPath = join(prefix, `${source.id}-${source.version}-original.zip`);
  const archive = new ZipWriter(Writable.toWeb(createWriteStream(zipPath, { flags: "wx" })), {
    useWebWorkers: false,
    lastModDate: zipDate,
    extendedTimestamp: false,
  });

  const licenseKey = `${source.id}/${source.version}/LICENSE.txt`;
  const licenseBytes = new TextEncoder().encode(aritaLicenseText(source));
  await archive.add(
    licenseKey,
    Readable.toWeb(Readable.from([licenseBytes])) as ReadableStream<Uint8Array>,
    { level: 6 },
  );

  const fontEntries = entries
    .filter(
      (entry) =>
        !entry.directory &&
        !entry.filename.startsWith("__MACOSX/") &&
        !basename(entry.filename).startsWith("._") &&
        entry.filename.toLowerCase().endsWith(".ttf"),
    )
    .toSorted((a, b) => basename(a.filename).localeCompare(basename(b.filename)));

  if (!fontEntries.length) {
    await reader.close();
    throw new Error(`No TTF files found in ${source.archive}`);
  }

  for (const entry of fontEntries) {
    if (entry.directory) continue;
    const data = await entry.getData(new Uint8ArrayWriter());
    const name = basename(entry.filename);
    await archive.add(
      `${source.id}/${source.version}/${name}`,
      Readable.toWeb(Readable.from([data])) as ReadableStream<Uint8Array>,
      { level: 6 },
    );
  }

  await archive.close();
  await reader.close();

  const original = await describeDownload(root, zipPath);
  process.stdout.write(
    `${source.id} ${source.version} · ${fontEntries.length} TTF + LICENSE.txt (${original.bytes} bytes)\n`,
  );
  return { version: source.version, original };
}

if (import.meta.main) {
  const [directory] = process.argv.slice(2);
  if (!directory) throw new Error("Usage: node scripts/arita-release.ts <staging-directory>");
  const objects = join(directory, "objects");
  const staged: Record<
    string,
    { version: string; original: Awaited<ReturnType<typeof describeDownload>> }
  > = {};
  for (const source of aritaRedistributable) {
    staged[source.id] = await stageAritaFont(objects, source);
  }
  await writeFile(join(directory, "arita-manifest.json"), JSON.stringify(staged, null, 2) + "\n");
}
