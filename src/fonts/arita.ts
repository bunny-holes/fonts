import buriSpecimen from "../assets/arita-buri-kr.png";
import dotumSpecimen from "../assets/arita-dotum-kr.png";
import sansSpecimen from "../assets/arita-sans-ltn.png";
import heitiSpecimen from "../assets/arita-sans-sc.png";

import buriThumbnail from "../assets/arita-buri-kr-sample.png";
import dotumThumbnail from "../assets/arita-dotum-kr-sample.png";
import sansThumbnail from "../assets/arita-sans-ltn-sample.png";
import heitiThumbnail from "../assets/arita-sans-sc-sample.png";
import type { FontFamily } from "./types";

const officialSource =
  "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
const usageTerms =
  "https://gongu.copyright.or.kr/gongu/bbs/B0000018/list.do?bbsSeCd=04&menuNo=200196";
const downloads = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/";

const credits = { publisher: "아모레퍼시픽", source: officialSource, usageTerms };
const dotumRepository = "https://github.com/bunny-holes/arita-dotum-kr";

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

export const arita: readonly FontFamily[] = [
  {
    id: "arita-dotum-kr",
    ...credits,
    name: "아리따 돋움 KR",
    family: "Arita Dotum KR",
    script: "한글",
    style: "고딕",
    aliases: ["Amorepacific", "돋움체", "한국어", "산세리프"],
    language: "ko",
    version: "4.00",
    build: "240904",
    description: "현대 한글 11,172자와 다섯 굵기를 담은 본문용 돋움체입니다.",
    archive: downloads + "Arita_Dotum_KR.zip",
    specimen: dotumSpecimen,
    thumbnail: dotumThumbnail,
    sample: "한글의 결을 읽다.\nArita Dotum KR · 0123456789",
    fallback: "system-ui, sans-serif",
    weights: weightFiles("AritaDotumKR", fiveWeights),
    codepoints: "12,277",
    coverage: koreanCoverage,
    repository: dotumRepository,
    guides: {
      coverage: dotumRepository + "#지원-문자",
      frameworks: dotumRepository + "#프레임워크별-적용",
      release: { label: "4.0.0 릴리스 노트", href: dotumRepository + "/releases/tag/v4.0.0" },
    },
  },
  {
    id: "arita-buri-kr",
    ...credits,
    name: "아리따 부리 KR",
    family: "Arita Buri KR",
    script: "한글",
    style: "명조",
    aliases: ["Amorepacific", "부리체", "한국어", "세리프"],
    language: "ko",
    version: "1.000",
    build: "240904",
    description: "긴 문장에 쓰기 좋은 한글 부리체로, HairLine부터 Bold까지 다섯 굵기를 담았습니다.",
    archive: downloads + "Arita_Buri_KR.zip",
    specimen: buriSpecimen,
    thumbnail: buriThumbnail,
    sample: "한글의 결을 읽다.\nArita Buri KR · 0123456789",
    fallback: "serif",
    weights: weightFiles("AritaBuriKR", [["HairLine", 250], ...fiveWeights.slice(1)]),
    codepoints: "12,312",
    coverage: koreanCoverage,
  },
  {
    id: "arita-sans-ltn",
    ...credits,
    name: "아리따 산스 LTN",
    family: "Arita Sans LTN",
    script: "로마자",
    style: "고딕",
    aliases: ["Amorepacific", "영문", "라틴", "산세리프"],
    language: "en",
    version: "1.000",
    description:
      "로마자용 산세리프 글꼴입니다. 기본 영문과 숫자, 일부 확장 라틴 문자를 다섯 굵기로 제공합니다.",
    archive: downloads + "Arita_Sans_LTN.zip",
    specimen: sansSpecimen,
    thumbnail: sansThumbnail,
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
    ...credits,
    name: "아리따 흑체 SC",
    family: "Arita Sans SC",
    script: "중국어 간체",
    style: "고딕",
    aliases: ["Amorepacific", "흑체", "간체자", "산세리프"],
    language: "zh-Hans",
    version: "1.01",
    description: "중국어 간체 본문용 흑체로, Light·Medium·Bold 세 굵기를 제공합니다.",
    archive: downloads + "Arita_Sans_SC.zip",
    specimen: heitiSpecimen,
    thumbnail: heitiThumbnail,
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
