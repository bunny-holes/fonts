import buriSpecimen from "./assets/arita-buri-kr.png";
import dotumSpecimen from "./assets/arita-dotum-kr.png";
import sansSpecimen from "./assets/arita-sans-ltn.png";
import heitiSpecimen from "./assets/arita-sans-sc.png";

export const officialSource =
  "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
export const usageTerms =
  "https://gongu.copyright.or.kr/gongu/bbs/B0000018/list.do?bbsSeCd=04&menuNo=200196";
const downloads = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/";

interface Coverage {
  label: string;
  detail: string;
}

interface FontFamily {
  id: string;
  name: string;
  variant: string;
  family: string;
  script: string;
  language: string;
  version: string;
  build?: string;
  description: string;
  archive: string;
  specimen: string;
  sample: string;
  fallback: string;
  weights: { label: string; value: number; file: string }[];
  codepoints: string;
  coverage: readonly Coverage[];
  repository?: string;
}

const fiveWeights = [
  ["Thin", 250],
  ["Light", 300],
  ["Medium", 500],
  ["SemiBold", 600],
  ["Bold", 700],
] as const;

function weightFiles(prefix: string, weights: readonly (readonly [string, number])[]) {
  return weights.map(([label, value]) => ({ label, value, file: prefix + "-" + label + ".ttf" }));
}

const ascii = {
  label: "기본 영문·숫자·기호",
  detail: "공백을 포함한 ASCII 인쇄 가능 문자 95개",
};

const koreanCoverage = [
  { label: "현대 한글 음절", detail: "U+AC00–U+D7A3의 11,172자 전체" },
  { label: "한글 호환 자모", detail: "U+3131–U+318E의 94자" },
  ascii,
  { label: "대체 글꼴이 필요한 예", detail: "결합형 자모 ᄀ, 한자 漢, 악센트 문자 é, 이모지" },
] as const;

export const catalog: [FontFamily, ...FontFamily[]] = [
  {
    id: "arita-dotum-kr",
    name: "아리따 돋움",
    variant: "KR",
    family: "Arita Dotum KR",
    script: "한글 돋움",
    language: "ko",
    version: "4.00",
    build: "240904",
    description: "현대 한글 11,172자와 다섯 굵기를 담은 본문용 돋움체입니다.",
    archive: downloads + "Arita_Dotum_KR.zip",
    specimen: dotumSpecimen,
    sample: "한글의 결을 읽다.\nArita Dotum KR · 0123456789",
    fallback: "system-ui, sans-serif",
    weights: weightFiles("AritaDotumKR", fiveWeights),
    codepoints: "12,277",
    coverage: koreanCoverage,
    repository: "https://github.com/bunny-holes/arita-dotum-kr",
  },
  {
    id: "arita-buri-kr",
    name: "아리따 부리",
    variant: "KR",
    family: "Arita Buri KR",
    script: "한글 부리",
    language: "ko",
    version: "1.000",
    build: "240904",
    description: "긴 문장에 쓰기 좋은 한글 부리체로, HairLine부터 Bold까지 다섯 굵기를 담았습니다.",
    archive: downloads + "Arita_Buri_KR.zip",
    specimen: buriSpecimen,
    sample: "한글의 결을 읽다.\nArita Buri KR · 0123456789",
    fallback: "serif",
    weights: weightFiles("AritaBuriKR", [["HairLine", 250], ...fiveWeights.slice(1)]),
    codepoints: "12,312",
    coverage: koreanCoverage,
  },
  {
    id: "arita-sans-ltn",
    name: "아리따 산스",
    variant: "LTN",
    family: "Arita Sans LTN",
    script: "로마자",
    language: "en",
    version: "1.000",
    description:
      "로마자용 산세리프 글꼴입니다. 기본 영문과 숫자, 일부 확장 라틴 문자를 다섯 굵기로 제공합니다.",
    archive: downloads + "Arita_Sans_LTN.zip",
    specimen: sansSpecimen,
    sample: "Forms with a human touch.\nArita Sans LTN · 0123456789",
    fallback: "system-ui, sans-serif",
    weights: weightFiles("AritaSansLTN", fiveWeights),
    codepoints: "244",
    coverage: [
      ascii,
      { label: "라틴 문자 보충", detail: "U+00A0–U+00FF 중 95개. é, ñ, ü, Æ 등" },
      { label: "라틴 확장", detail: "라틴 확장 블록의 11개 코드포인트" },
      { label: "대체 글꼴이 필요한 예", detail: "한글, 한자, Č, 원화 기호 ₩, 이모지" },
    ],
  },
  {
    id: "arita-sans-sc",
    name: "아리따 흑체",
    variant: "SC",
    family: "Arita Sans SC",
    script: "중국어 간체",
    language: "zh-Hans",
    version: "1.01",
    description: "중국어 간체 본문용 흑체로, Light·Medium·Bold 세 굵기를 제공합니다.",
    archive: downloads + "Arita_Sans_SC.zip",
    specimen: heitiSpecimen,
    sample: "让文字传递温度。\nArita Sans SC · 0123456789",
    fallback: "system-ui, sans-serif",
    weights: weightFiles("AritaSansSC", [
      ["Light", 300],
      ["Medium", 500],
      ["Bold", 700],
    ]),
    codepoints: "10,415",
    coverage: [
      { label: "CJK 통합 한자", detail: "U+4E00–U+9FFF 중 8,931자" },
      { label: "CJK 호환 한자", detail: "U+F900–U+FAFF 중 393자" },
      ascii,
      { label: "대체 글꼴이 필요한 예", detail: "한글 음절과 자모, 확장 A 한자, 이모지" },
    ],
  },
];
