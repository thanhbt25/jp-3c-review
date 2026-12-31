const { createCanvas, loadImage } = require("@napi-rs/canvas"),
  fs = require("fs");
const boxes = {
  1: [90, 248, 408],
  3: [88, 335, 404],
  4: [88, 153, 218, 286],
  6: [101, 257, 408],
  7: [38, 115, 193, 273, 352],
  8: [112, 190, 269, 350],
  9: [38, 115, 192, 270],
  11: [100, 261, 419],
  12: [33, 194, 356],
};
(async () => {
  for (let q of require("./public/bank.json").bank.filter(
    (x) => boxes[x.page],
  )) {
    let c = await loadImage("public/10-" + q.page + ".jpg"),
      a = boxes[q.page],
      i =
        (+q.p.split(" · ")[1].match(/\d+/)[0] - 1 - (q.page === 7 ? 2 : 0)) %
        (a.length - 1),
      x = 10,
      w = 280;
    if (q.page === 3 && q.ref !== "45A") {
      i = 1;
      x = q.ref === "46A" ? 10 : 139;
      w = q.ref === "46A" ? 124 : 140;
    }
    let canvas = createCanvas(
      Math.round((w * c.width) / 300),
      Math.round(((a[i + 1] - a[i]) * c.height) / 445),
    );
    canvas
      .getContext("2d")
      .drawImage(c, (-x * c.width) / 300, (-a[i] * c.height) / 445);
    fs.writeFileSync(
      "public/q" + q.id + ".jpg",
      canvas.toBuffer("image/jpeg", 94),
    );
  }
})();
