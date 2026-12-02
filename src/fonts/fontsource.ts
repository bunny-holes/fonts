import data from "./fontsource-korean.json";
import { publishedFont } from "./downloads";
import { officialSources } from "./official-sources";
import type { FontFamily, UsageTerms } from "./types";

const styles: Record<string, string> = {
  "sans-serif": "고딕",
  serif: "명조",
  display: "장식체",
  handwriting: "손글씨",
  monospace: "고정폭",
};

const aliases: Record<string, readonly string[]> = {
  "black-han-sans": ["검은고딕"],
  "black-and-white-picture": ["흑백사진"],
  "do-hyeon": ["도현체", "배민 도현"],
  dokdo: ["독도체"],
  dongle: ["동글"],
  "east-sea-dokdo": ["동해독도"],
  gaegu: ["개구"],
  "gamja-flower": ["감자꽃"],
  "gothic-a1": ["고딕 A1"],
  "gowun-batang": ["고운바탕"],
  "gowun-dodum": ["고운돋움"],
  gugi: ["구기"],
  hahmlet: ["함렛"],
  "hi-melody": ["하이멜로디"],
  jua: ["주아체", "배민 주아"],
  "kirang-haerang": ["기랑해랑"],
  "nanum-brush-script": ["나눔손글씨 붓"],
  "nanum-gothic": ["나눔고딕"],
  "nanum-gothic-coding": ["나눔고딕코딩"],
  "nanum-myeongjo": ["나눔명조"],
  "nanum-pen-script": ["나눔손글씨 펜"],
  "noto-sans-kr": ["노토 산스 KR", "본고딕"],
  "noto-serif-kr": ["노토 세리프 KR", "본명조"],
  "song-myung": ["송명체"],
  sunflower: ["해바라기"],
  "yeon-sung": ["연성체", "배민 연성"],
};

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
};

const oflSummary: UsageTerms["summary"] = [
  { topic: "commercial", text: "상업용 무료", status: "allowed" },
  { topic: "modification", text: "OFL 조건에 따라 수정·변환 가능", status: "conditional" },
  { topic: "sale", text: "글꼴 파일 단독 판매 금지", status: "prohibited" },
  { topic: "copyright", text: "재배포 시 저작권·OFL 유지", status: "required" },
];
const oflRules: UsageTerms["rules"] = [
  { status: "required", text: "원본과 수정본을 재배포할 때 저작권 고지와 OFL 전문 동봉" },
  {
    status: "prohibited",
    text: "예약 이름이 선언된 글꼴의 수정본에는 서면 허가 없이 해당 이름 사용 금지",
  },
];

export const fontsourceKorean: readonly FontFamily[] = data.map((entry) => {
  const pinned = `${entry.package}@${entry.version}`;
  const hosted = publishedFont(entry.id, entry.version);
  const origin = officialSources[entry.id];
  const cdn = hosted?.cssBaseUrl ?? `https://cdn.jsdelivr.net/npm/${pinned}/`;
  const range = entry.stylesheets.find(({ weight }) => weight.includes(" "));
  const [min, max] = range?.weight.split(" ").map(Number) ?? [];
  return {
    id: entry.id,
    name: entry.family,
    family: entry.family,
    publisher: origin?.publisher ?? "제작자 미확인",
    source: origin?.source,
    download: origin?.download,
    script: "한글",
    style:
      entry.id === "nanum-gothic-coding" ? "고정폭" : (styles[entry.category] ?? entry.category),
    aliases: [...(aliases[entry.id] ?? []), "Fontsource"],
    version: entry.version,
    ...(hosted?.webfonts ? { downloads: { npm: hosted.original, webfonts: hosted.webfonts } } : {}),
    weights: entry.weights.map((value) => ({ value, label: weightLabels[value] })),
    codepoints: entry.codepoints,
    coverage: entry.coverage,
    usageTerms: {
      spdx: "OFL-1.1",
      summary: oflSummary,
      rules: oflRules,
      reference: { name: "SIL OFL 1.1 원문", href: cdn + "LICENSE" },
    },
    webfont: {
      family: entry.cssFamily,
      package: pinned,
      ...(range ? { weightRange: { min, max } } : {}),
      stylesheets: entry.stylesheets.map(({ file, weight }) => ({
        weight,
        url: cdn + file,
        importPath: `${entry.package}/${file}`,
      })),
    },
  };
});
