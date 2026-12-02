import buriSpecimen from "./assets/arita-buri-kr.png";
import dotumSpecimen from "./assets/arita-dotum-kr.png";
import sansSpecimen from "./assets/arita-sans-ltn.png";
import heitiSpecimen from "./assets/arita-sans-sc.png";
import buriThumbnail from "./assets/arita-buri-kr-sample.png";
import dotumThumbnail from "./assets/arita-dotum-kr-sample.png";
import sansThumbnail from "./assets/arita-sans-ltn-sample.png";
import heitiThumbnail from "./assets/arita-sans-sc-sample.png";

export const fontImages = new Map([
  ["arita-dotum-kr", { specimen: dotumSpecimen, thumbnail: dotumThumbnail }],
  ["arita-buri-kr", { specimen: buriSpecimen, thumbnail: buriThumbnail }],
  ["arita-sans-ltn", { specimen: sansSpecimen, thumbnail: sansThumbnail }],
  ["arita-sans-sc", { specimen: heitiSpecimen, thumbnail: heitiThumbnail }],
]);

const fontsourceImages = import.meta.glob<string>("./assets/fontsource/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

for (const [path, image] of Object.entries(fontsourceImages)) {
  const id = path.slice("./assets/fontsource/".length, -".png".length);
  fontImages.set(id, { specimen: image, thumbnail: image });
}

const communityImages = import.meta.glob<string>("./assets/community/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

for (const [path, image] of Object.entries(communityImages)) {
  const id = path.slice("./assets/community/".length, -".png".length);
  fontImages.set(id, { specimen: image, thumbnail: image });
}
