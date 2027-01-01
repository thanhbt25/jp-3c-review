const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { bank, notes, lessons } = require("./public/bank.json"),
  { files, sheets } = require("./public/source.json");
const { make, weight, session, basic, review, total } = require("./engine.cjs");
const map = Object.fromEntries(bank.map((q) => [q.id, q]));
assert.equal(Object.keys(map).length, 846);
assert.equal(notes.length, 30);
assert.equal(lessons.length, 15);
assert.equal(sheets[1].length - 4, 240);
assert.equal(sheets[0].length - 1, 137);
assert.equal(files.length, 49);
files.forEach((f, i) => {
  let pdf = [0, 1, 10].includes(i),
    b = fs.readFileSync("public/" + i + (pdf ? ".pdf" : ".mp3"));
  if (i !== 1) assert.equal(b.length, +f.size);
  if (pdf) assert.equal(b.subarray(0, 4).toString(), "%PDF");
  else assert(b.toString("ascii", 0, 3) === "ID3" || b[0] === 255);
});
for (let q of bank) {
  assert(q.p && q.a && q.ex, q.id);
  if (q.o.length) {
    assert(q.o.includes(q.a));
    assert.equal(new Set(q.o).size, q.o.length);
  }
  if (q.audio) {
    assert(files[q.audio].title.includes("Track " + q.ref + ".mp3"));
    assert(fs.existsSync("public/" + q.key + ".jpg"));
    if (![2, 5, 10, 13].includes(q.page))
      assert(fs.existsSync("public/q" + q.id + ".jpg"));
  }
  if (q.blank) assert.equal(q.p.match(/【./g).join(""), "【1【2【3【4【5");
}
const readings = bank.filter((q) => q.k === 1);
assert.equal(readings.length, 121);
for (const q of readings) {
  assert.equal(q.o.length, 4);
  assert.deepEqual(q.o, require("./readings.cjs")(q.a));
}
assert.deepEqual(readings.find((q) => q.p === "交渉").o, [
  "こうしょう",
  "こしょう",
  "こうしょ",
  "こしょ",
]);
assert(readings.find((q) => q.p === "早速").o.includes("さそく"));
assert(readings.find((q) => q.p === "会議").o.includes("かいき"));
let prev = [];
for (let i = 0; i < 100; i++) {
  let ids = make(bank, i % 10, require("./engine.cjs").counts),
    s = session(ids, "Test", map, 60, "paper:" + (i % 10));
  assert.deepEqual(
    s.orders,
    session(
      make(bank, i % 10, require("./engine.cjs").counts),
      "Test",
      map,
      60,
      "paper:" + (i % 10),
    ).orders,
  );
  assert.equal(new Set(ids).size, 63);
  assert.equal(
    new Set(ids.filter((id) => map[id].k === 8).map((id) => map[id].l)).size,
    1,
  );
  assert.equal(ids.filter((id) => !map[id].o.length).length, 15);
  assert.equal(
    new Set(ids.filter((id) => map[id].blank).map((id) => map[id].l)).size,
    1,
  );
  assert.equal(total(s, map).max, 100);
  for (let id of ids) {
    let q = map[id];
    s.grades[id] = basic(q, q.a.split("（→")[0].trim());
  }
  assert.equal(total(s, map).point, 10);
  s.grades[ids[0]] = basic(map[ids[0]], "");
  assert.equal(total(s, map).point, 9.9);
  prev = [s];
}
let r = review(null, false, 0);
for (let days of [1, 3, 7, 14, 0]) {
  r = review(r, true, 0);
  assert.equal(r.due, days * 86400000);
}
assert.equal(r.stage, 5);
assert.equal(review(r, false, 0).stage, 0);
console.log(
  "PASS · 49 sources, 846 questions, 10 fixed papers × 10 repetitions, 10-point scoring, spaced repetition",
);
