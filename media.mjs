import fs from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
const files = JSON.parse(fs.readFileSync("public/source.json")).files;
for (let [i, f] of files.entries()) {
  if (!fs.existsSync("raw/" + i + ".base64")) continue;
  let pdf = [0, 1, 10].includes(i),
    b = Buffer.from(fs.readFileSync("raw/" + i + ".base64", "utf8"), "base64");
  if (i !== 1 && b.length != f.size) throw Error(i);
  fs.writeFileSync("public/" + i + (pdf ? ".pdf" : ".mp3"), b);
  if (!pdf || process.argv[2] == "fast") continue;
  const d = await getDocument({ data: new Uint8Array(b), useSystemFonts: true })
    .promise;
  console.log(i, d.numPages);
  let sheet = createCanvas(960, Math.ceil(d.numPages / 6) * 210),
    ctx = sheet.getContext("2d");
  for (let j = 1; j <= d.numPages; j++) {
    let p = await d.getPage(j),
      v = p.getViewport({ scale: 950 / p.getViewport({ scale: 1 }).width }),
      c = createCanvas(950, Math.ceil(v.height));
    await p.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
    fs.writeFileSync(
      "public/" + i + "-" + j + ".jpg",
      c.toBuffer("image/jpeg", 87),
    );
    ctx.drawImage(
      c,
      ((j - 1) % 6) * 160,
      Math.floor((j - 1) / 6) * 210,
      159,
      209,
    );
  }
  fs.writeFileSync(i + ".jpg", sheet.toBuffer("image/jpeg", 85));
}
