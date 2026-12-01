import buriSpecimen from "../assets/arita-buri-kr.png";
import dotumSpecimen from "../assets/arita-dotum-kr.png";
import sansSpecimen from "../assets/arita-sans-ltn.png";
import heitiSpecimen from "../assets/arita-sans-sc.png";

import buriThumbnail from "../assets/arita-buri-kr-sample.png";
import dotumThumbnail from "../assets/arita-dotum-kr-sample.png";
import sansThumbnail from "../assets/arita-sans-ltn-sample.png";
import heitiThumbnail from "../assets/arita-sans-sc-sample.png";
import type { FontFamily, UsageTerms } from "./types";

const officialSource =
  "https://www.apgroup.com/int/ko/about-us/visual-identity/arita-typeface/arita-typeface.html";
const downloads = "https://www.apgroup.com/int/ko/resource/attach/dam/about-us/visual-identity/";

const credits = { publisher: "아모레퍼시픽", source: officialSource };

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
  label: "상업 이용",
  value: "조건부 무료",
  status: "conditional",
} as const;
const verifiedUsageSummary: UsageTerms["summary"] = [
  commercialUse,
  { topic: "modification", label: "글꼴 수정·변환", value: "불가", status: "prohibited" },
  { topic: "sale", label: "글꼴 파일 판매", value: "불가", status: "prohibited" },
  { topic: "copyright", label: "저작권 표기", value: "재배포 시 유지", status: "required" },
];
const heitiUsageSummary: UsageTerms["summary"] = [
  commercialUse,
  { topic: "modification", label: "글꼴 수정·변환", value: "미확인", status: "unverified" },
  { topic: "sale", label: "글꼴 파일 판매", value: "미확인", status: "unverified" },
  { topic: "copyright", label: "저작권 표기", value: "미확인", status: "unverified" },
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
    ...credits,
    name: "아리따 돋움 KR",
    family: "Arita Dotum KR",
    script: "한글",
    style: "고딕",
    aliases: ["Amorepacific", "돋움체", "한국어", "산세리프"],
    version: "4.00",
    build: "240904",
    archive: downloads + "Arita_Dotum_KR.zip",
    usageTerms: publishedUsageTerms("아리따 돋움", koreanUsage),
    specimen: dotumSpecimen,
    thumbnail: dotumThumbnail,
    weights: fiveWeights,
    codepoints: "12,277",
    coverage: koreanCoverage,
  },
  {
    id: "arita-buri-kr",
    ...credits,
    name: "아리따 부리 KR",
    family: "Arita Buri KR",
    script: "한글",
    style: "명조",
    aliases: ["Amorepacific", "부리체", "한국어", "세리프"],
    version: "1.000",
    build: "240904",
    archive: downloads + "Arita_Buri_KR.zip",
    usageTerms: publishedUsageTerms("아리따 부리", koreanUsage),
    specimen: buriSpecimen,
    thumbnail: buriThumbnail,
    weights: [{ label: "HairLine", value: 250 }, ...fiveWeights.slice(1)],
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
    version: "1.000",
    archive: downloads + "Arita_Sans_LTN.zip",
    usageTerms: publishedUsageTerms("아리따 산스", {
      summary: verifiedUsageSummary,
      rules: [...useRestrictions, ...fileRestrictions],
    }),
    specimen: sansSpecimen,
    thumbnail: sansThumbnail,
    weights: fiveWeights,
    codepoints: "244",
    coverage: [
      ascii,
      { label: "라틴 문자 보충", detail: "U+00A0–U+00FF 중 95자 · é, ñ, ü, Æ 등" },
      { label: "라틴 확장", detail: "11개 코드포인트" },
      { label: "미지원 예", detail: "한글, 한자, Č, 원화 기호 ₩, 이모지", unsupported: true },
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
    version: "1.01",
    archive: downloads + "Arita_Sans_SC.zip",
    usageTerms: publishedUsageTerms("아리따 흑체", {
      summary: heitiUsageSummary,
      rules: [identityRestriction, ...useRestrictions],
    }),
    specimen: heitiSpecimen,
    thumbnail: heitiThumbnail,
    weights: [
      { label: "Light", value: 300 },
      { label: "Medium", value: 500 },
      { label: "Bold", value: 700 },
    ],
    codepoints: "10,415",
    coverage: [
      { label: "CJK 통합 한자", detail: "U+4E00–U+9FFF 중 8,931자" },
      { label: "CJK 호환 한자", detail: "U+F900–U+FAFF 중 393자" },
      ascii,
      { label: "미지원 예", detail: "한글 음절과 자모, 확장 A 한자, 이모지", unsupported: true },
    ],
  },
];
