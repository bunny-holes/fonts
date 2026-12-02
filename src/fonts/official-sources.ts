import type { FontFamily, OfficialDownload } from "./types";

type Origin = Pick<FontFamily, "publisher"> & { source: string; download: OfficialDownload };

function file(
  publisher: string,
  source: string,
  url: string,
  formats: readonly string[] = ["ttf"],
): Origin {
  return { publisher, source, download: { url, kind: "file", formats } };
}

function page(
  publisher: string,
  source: string,
  url: string,
  formats: readonly string[] = ["ttf"],
): Origin {
  return { publisher, source, download: { url, kind: "page", formats } };
}

function repositoryFile(publisher: string, repo: string, ref: string, path: string) {
  const asset = path.split("/").map(encodeURIComponent).join("/");
  return file(
    publisher,
    `https://github.com/${repo}`,
    `https://raw.githubusercontent.com/${repo}/${ref}/${asset}`,
  );
}

function repositoryFolder(publisher: string, repo: string, ref: string, folder: string) {
  const source = `https://github.com/${repo}`;
  return page(publisher, source, `${source}/tree/${ref}/${folder}`);
}

function jamo(designer: string, repo: string, font: string) {
  return repositoryFile(
    `${designer} · JAMO`,
    `JAMO-TYPEFACE/${repo}`,
    "main",
    `Fonts/ttf/${font}.ttf`,
  );
}

function woowa(filename: string) {
  return file(
    "우아한형제들",
    "https://www.woowahan.com/fonts",
    `https://woowahan-cdn.woowahan.com/static/fonts/${filename}.ttf`,
  );
}

function naver(filename: string) {
  return file(
    "네이버",
    "https://hangeul.naver.com/fonts/search?f=nanum",
    `https://hangeul.naver.com/hangeul_static/webfont/zips/${filename}.zip`,
    ["ttf", "otf"],
  );
}

function googleFont(publisher: string, slug: string, filename?: string) {
  const source = `https://github.com/google/fonts/tree/main/ofl/${slug}`;
  const origin = filename
    ? file(
        publisher,
        source,
        `https://raw.githubusercontent.com/google/fonts/main/ofl/${slug}/${filename}.ttf`,
      )
    : page(publisher, source, source);
  return { ...origin, download: { ...origin.download, provider: "Google Fonts" } };
}

const asta = "42dot/Asta-Sans";
const former42dot = "d23e87fe44d5b4f5afaa9dca9d5926d7c414d625";

export const officialSources: Readonly<Record<string, Origin | undefined>> = {
  "42dot-sans": {
    ...repositoryFile("42dot", asta, former42dot, "fonts/variable/42dotSans[wght].ttf"),
    source: `https://github.com/${asta}/tree/${former42dot}`,
  },
  "asta-sans": repositoryFile("42dot", asta, "main", "fonts/variable/AstaSans[wght].ttf"),
  "bagel-fat-one": jamo("Kyungwon Kim", "BagelFat", "BagelFatOne-Regular"),
  "black-and-white-picture": googleFont(
    "아시아소프트",
    "blackandwhitepicture",
    "BlackAndWhitePicture-Regular",
  ),
  "black-han-sans": repositoryFile(
    "Zess Type",
    "zesstype/Black-Han-Sans",
    "master",
    "BlackHanSans.ttf",
  ),
  "cute-font": googleFont("타이포디자인연구소", "cutefont", "CuteFont-Regular"),
  diphylleia: jamo("Minha Hyung", "Diphylleia", "Diphylleia-Regular"),
  "do-hyeon": woowa("BMDOHYEON_ttf"),
  dokdo: googleFont("폰트릭스", "dokdo", "Dokdo-Regular"),
  dongle: repositoryFolder("류양희", "yangheeryu/Dongle", "master", "fonts/ttf"),
  "east-sea-dokdo": googleFont("윤디자인", "eastseadokdo", "EastSeaDokdo-Regular"),
  gaegu: googleFont("직지소프트", "gaegu"),
  "gamja-flower": googleFont("윤디자인", "gamjaflower", "GamjaFlower-Regular"),
  "gasoek-one": jamo("Jiashuo Zhang", "Gasoek", "GasoekOne-Regular"),
  "gothic-a1": repositoryFolder("한양정보통신", "hanyangfont/Gothic", "master", "fonts/ttf"),
  "gowun-batang": repositoryFolder("류양희", "yangheeryu/Gowun-Batang", "master", "fonts/ttf"),
  "gowun-dodum": repositoryFile(
    "류양희",
    "yangheeryu/Gowun-Dodum",
    "master",
    "fonts/ttf/GowunDodum-Regular.ttf",
  ),
  "grandiflora-one": jamo("Haesung Cho", "Grandiflora", "GrandifloraOne-Regular"),
  gugi: googleFont("태시스템", "gugi", "Gugi-Regular"),
  hahmlet: repositoryFile(
    "Hypertype",
    "hyper-type/hahmlet",
    "master",
    "fonts/variable/Hahmlet[wght].ttf",
  ),
  "hi-melody": googleFont("윤디자인", "himelody", "HiMelody-Regular"),
  "ibm-plex-sans-kr": file(
    "IBM",
    "https://github.com/IBM/plex",
    "https://github.com/IBM/plex/releases/download/%40ibm/plex-sans-kr%401.1.0/ibm-plex-sans-kr.zip",
    ["ttf", "otf"],
  ),
  jua: woowa("BMJUA_ttf"),
  "kirang-haerang": woowa("BMKIRANGHAERANG-TTF"),
  "moirai-one": jamo("Jiyeon Park", "Moirai", "MoiraiOne-Regular"),
  "nanum-brush-script": naver("nanum-brush"),
  "nanum-gothic": naver("nanum-gothic"),
  "nanum-gothic-coding": file(
    "네이버",
    "https://github.com/naver/nanumfont",
    "https://github.com/naver/nanumfont/releases/download/VER2.5/NanumGothicCoding-2.5.zip",
  ),
  "nanum-myeongjo": naver("nanum-myeongjo"),
  "nanum-pen-script": naver("nanum-pen"),
  "noto-sans-kr": file(
    "Google · Adobe",
    "https://github.com/notofonts/noto-cjk/tree/main/Sans",
    "https://github.com/notofonts/noto-cjk/releases/download/Sans2.004/17_NotoSansKR.zip",
    ["otf"],
  ),
  "noto-serif-kr": file(
    "Google · Adobe",
    "https://github.com/notofonts/noto-cjk/tree/main/Serif",
    "https://github.com/notofonts/noto-cjk/releases/download/Serif2.003/13_NotoSerifKR.zip",
    ["otf"],
  ),
  orbit: jamo("Sooun Cho", "Orbit", "Orbit-Regular"),
  "poor-story": googleFont("윤디자인", "poorstory", "PoorStory-Regular"),
  "single-day": googleFont("DXKorea", "singleday", "SingleDay-Regular"),
  "song-myung": googleFont("직지소프트", "songmyung", "SongMyung-Regular"),
  stylish: googleFont("아시아소프트", "stylish", "Stylish-Regular"),
  sunflower: googleFont("직지소프트", "sunflower"),
  "yeon-sung": woowa("BMYEONSUNG_ttf"),
};
