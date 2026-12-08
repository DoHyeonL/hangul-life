// 원본 그림(assets/originals, PNG)을 사이트용 webp로 줄여요. 원본은 사이트에 올라가지 않아요.
// 그림을 바꾸면: assets/originals에 같은 이름으로 넣고 `npm run images`
import sharp from "sharp";
import { readdirSync } from "node:fs";

const SRC = "assets/originals";
const CATS = ["food", "work", "hobby", "school", "hospital", "office", "transport", "home"];

for (const id of CATS) {
  const img = sharp(`${SRC}/${id}.png`);
  // 카테고리 목록 카드(약 350px)용 640, 카테고리 화면 큰 그림(최대 820px)용 1254(원본 크기)
  await img.clone().resize(640).webp({ quality: 80 }).toFile(`public/img/cat/${id}.webp`);
  await img.clone().webp({ quality: 78 }).toFile(`public/img/cat/${id}@2x.webp`);
}
// 홈 배경 (원본 1024×1536 그대로)
await sharp(`${SRC}/main.png`).webp({ quality: 82 }).toFile("public/img/home.webp");
console.log("done:", readdirSync("public/img/cat").join(" "));
