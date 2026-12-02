import { publishedFont } from "./downloads";
import type { FontFamily, OfficialDownload, UsageTerms } from "./types";

const officialSource =
  "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
const downloads = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/";

const distribution = { publisher: "아모레퍼시픽", source: officialSource };

function original(filename: string): OfficialDownload {
  return { url: downloads + filename, kind: "file", formats: ["ttf"] };
}

function hostedOriginal(id: string, version: string) {
  const hosted = publishedFont(id, version);
  return hosted ? { downloads: { original: hosted.original } } : {};
}

const identityRestriction = {
  status: "prohibited",
  text: "기업·브랜드 아이덴티티(CI·BI) 사용 금지",
} as const;
const useRestrictions = [
  {
    status: "prohibited",
    text: "아모레퍼시픽 동종 사업 금지 (화장품·생활용품·건강식품 등)",
  },
  {
    status: "prohibited",
    text: "아모레퍼시픽 이미지 훼손 우려가 있는 불법·반사회적·비윤리적 콘텐츠 금지",
  },
] as const;
const fileRestrictions = [
  { status: "required", text: "원본 재배포 시 저작권자 안내·라이선스 전문 동봉" },
  {
    status: "required",
    text: "글꼴·저작권자 이름을 홍보에 쓸 때 아모레퍼시픽 서면 허가 필요",
  },
] as const;

const commercialUse = {
  topic: "commercial",
  text: "상업용 조건부 무료",
  status: "conditional",
} as const;
const verifiedUsageSummary: UsageTerms["summary"] = [
  commercialUse,
  { topic: "modification", text: "수정·변환 금지", status: "prohibited" },
  { topic: "sale", text: "글꼴 파일 판매 금지", status: "prohibited" },
  { topic: "copyright", text: "재배포 시 저작권 표기 필수", status: "required" },
];
const heitiUsageSummary: UsageTerms["summary"] = [
  commercialUse,
  {
    topic: "unverified",
    text: "수정·변환, 파일 판매, 저작권 표기 미확인",
    status: "unverified",
  },
];
const koreanUsage = {
  summary: verifiedUsageSummary,
  rules: [identityRestriction, ...useRestrictions, ...fileRestrictions],
};

function publishedUsageTerms(name: string, terms: Omit<UsageTerms, "reference">): UsageTerms {
  const params = new URLSearchParams({
    bbsSeCd: "04",
    menuNo: "200001",
    searchCnd: "1",
    searchWrd: name,
  });

  return {
    ...terms,
    reference: {
      name: "한국저작권위원회 공개 안내",
      href: "https://gongu.copyright.or.kr/gongu/bbs/B0000018/list.do?" + params,
    },
  };
}

const fiveWeights = [
  { label: "Thin", value: 250 },
  { label: "Light", value: 300 },
  { label: "Medium", value: 500 },
  { label: "SemiBold", value: 600 },
  { label: "Bold", value: 700 },
] as const;

const ascii = {
  label: "기본 영문·숫자·기호",
  detail: "ASCII 95자 · 공백 포함",
};

const koreanCoverage = [
  { label: "현대 한글 음절", detail: "11,172자 전체 · U+AC00–U+D7A3" },
  { label: "한글 호환 자모", detail: "94자 · U+3131–U+318E" },
  ascii,
  {
    label: "미지원 예",
    detail: "결합형 자모 ᄀ, 한자 漢, 악센트 문자 é, 이모지",
    unsupported: true,
  },
] as const;

export const arita: readonly FontFamily[] = [
  {
    id: "arita-dotum-kr",
    ...distribution,
    name: "아리따 돋움 KR",
    family: "Arita Dotum KR",
    script: "한글",
    style: "고딕",
    aliases: ["Amorepacific", "돋움체", "한국어", "산세리프"],
    version: "4.00",
    build: "240904",
    download: original("Arita_Dotum_KR.zip"),
    ...hostedOriginal("arita-dotum-kr", "4.00"),
    usageTerms: publishedUsageTerms("아리따 돋움", koreanUsage),
    weights: fiveWeights,
    codepoints: 12_277,
    coverage: koreanCoverage,
  },
  {
    id: "arita-buri-kr",
    ...distribution,
    name: "아리따 부리 KR",
    family: "Arita Buri KR",
    script: "한글",
    style: "명조",
    aliases: ["Amorepacific", "부리체", "한국어", "세리프"],
    version: "1.000",
    build: "240904",
    download: original("Arita_Buri_KR.zip"),
    ...hostedOriginal("arita-buri-kr", "1.000"),
    usageTerms: publishedUsageTerms("아리따 부리", koreanUsage),
    weights: [{ label: "HairLine", value: 250 }, ...fiveWeights.slice(1)],
    codepoints: 12_312,
    coverage: koreanCoverage,
  },
  {
    id: "arita-sans-ltn",
    ...distribution,
    name: "아리따 산스 LTN",
    family: "Arita Sans LTN",
    script: "로마자",
    style: "고딕",
    aliases: ["Amorepacific", "영문", "라틴", "산세리프"],
    version: "1.000",
    download: original("Arita_Sans_LTN.zip"),
    ...hostedOriginal("arita-sans-ltn", "1.000"),
    usageTerms: publishedUsageTerms("아리따 산스", {
      summary: verifiedUsageSummary,
      rules: [...useRestrictions, ...fileRestrictions],
    }),
    weights: fiveWeights,
    codepoints: 244,
    coverage: [
      ascii,
      { label: "라틴 문자 보충", detail: "U+00A0–U+00FF 중 95자 · é, ñ, ü, Æ 등" },
      { label: "라틴 확장", detail: "11개 코드포인트" },
      { label: "미지원 예", detail: "한글, 한자, Č, 원화 기호 ₩, 이모지", unsupported: true },
    ],
  },
  {
    id: "arita-sans-sc",
    ...distribution,
    name: "아리따 흑체 SC",
    family: "Arita Sans SC",
    script: "중국어 간체",
    style: "고딕",
    aliases: ["Amorepacific", "흑체", "간체자", "산세리프"],
    version: "1.01",
    download: original("Arita_Sans_SC.zip"),
    ...hostedOriginal("arita-sans-sc", "1.01"),
    usageTerms: publishedUsageTerms("아리따 흑체", {
      summary: heitiUsageSummary,
      rules: [identityRestriction, ...useRestrictions],
    }),
    weights: [
      { label: "Light", value: 300 },
      { label: "Medium", value: 500 },
      { label: "Bold", value: 700 },
    ],
    codepoints: 10_415,
    coverage: [
      { label: "CJK 통합 한자", detail: "U+4E00–U+9FFF 중 8,931자" },
      { label: "CJK 호환 한자", detail: "U+F900–U+FAFF 중 393자" },
      ascii,
      { label: "미지원 예", detail: "한글 음절과 자모, 확장 A 한자, 이모지", unsupported: true },
    ],
  },
];
