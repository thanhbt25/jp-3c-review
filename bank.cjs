const fs = require("fs"),
  { doc, sheets, files } = require("./public/source.json");
const bank = [],
  lessons = doc[2][1].split(/Bài \d+\s+/).slice(1),
  vocab = sheets[0].slice(1),
  grammar = sheets[1].slice(4);
const notes = doc[3][1]
  .split("Bài tập")[0]
  .split(/^～/m)
  .slice(1)
  .map((t) => t.trim().split("\n"));
notes.splice(18, 0, [
  "ことにした",
  "V辞書形 / Vない形 + ことにした",
  "Đã quyết định làm gì (bổ sung)",
  "毎日歩くことにした。",
  "Tôi đã quyết định đi bộ mỗi ngày.",
]);
function add(k, l, p, a, ex, o = [], extra = {}) {
  bank.push({
    id: k + "-" + bank.filter((q) => q.k === k).length,
    k,
    l,
    p,
    a,
    ex,
    o,
    ...extra,
  });
}
const readingOptions = require("./readings.cjs");
// Ưu tiên từ có chung Kanji và ít khác biệt về cách đọc.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const ch of a) {
    const next = [row[0] + 1];
    for (let j = 0; j < b.length; j++)
      next.push(
        Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(ch !== b[j])),
      );
    row = next;
  }
  return row[b.length];
}
function wordOptions(w, r, m, kanjiOnly) {
  const chars = [...new Set(w.match(/\p{Script=Han}/gu) || [])];
  const ranked = vocab
    .filter(
      ([, word, reading, meaning]) =>
        word !== w &&
        meaning !== m &&
        (!kanjiOnly ||
          (reading !== r &&
            /\p{Script=Han}/u.test(word) &&
            !word.includes("（"))),
    )
    .map(([, word, reading]) => ({
      word,
      score:
        distance(r, reading) +
        Math.abs(word.length - w.length) -
        2 * chars.filter((c) => word.includes(c)).length,
    }))
    .sort((a, b) => a.score - b.score);
  return [w, ...ranked.slice(0, 3).map((t) => t.word)];
}
function sample(a, n) {
  return [...new Set(a)]
    .map((x) => [x, (seed = (seed * 16807) % 2147483647)])
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map((t) => t[0]);
}
for (let [i, w, r, m] of vocab) {
  let ex = w + " 【" + r + "】 · " + m;
  for (let [k, p, a] of [
    [1, w, r],
    [2, r, w],
    [12, m, w],
  ]) {
    if (
      k !== 12 &&
      (!/\p{Script=Han}/u.test(w) ||
        w.includes("（") ||
        vocab.filter((t) => t[2] === r).length > 1)
    )
      continue;
    add(
      k,
      0,
      p,
      a,
      ex,
      k === 1 ? readingOptions(a) : wordOptions(w, r, m, k === 2),
      { ref: "BJT · " + i },
    );
  }
}
// Giữ nguyên phương án của các phần sau khi thay đổi phần từ vựng.
let seed = 1489090548;
const endings =
  "ませんか たいです らしいです のに かもしれません ほうがいいでしょうか のほうが からですか ても んじゃないでしょうか って くらい なんて とか とおり によって おかげで からこそ ことにした といえば かねません うちに たびに さえ がきっかけで というわけです だけに ことに ところで わけにはいきません".split(
    " ",
  );
notes.forEach((n, i) => {
  let a = endings[i],
    e = n.at(-2);
  if (!e.includes(a)) throw Error(e);
  add(
    4,
    1 + (i >> 1),
    e.replaceAll(a, "（　）") + "\n" + n.at(-1),
    a,
    "～" + n.join("\n"),
    [
      a,
      ...sample(
        endings.filter((x) => x !== a),
        3,
      ),
    ],
    { made: true },
  );
});
for (let [l, g, num, p, a, ex] of grammar) {
  let n = notes.find((t) => "～" + t[0] === g);
  add(
    5,
    +l.slice(-2),
    p.replaceAll(" / ", "\n"),
    a,
    ex + "\n\n～" + n.join("\n"),
    [],
    { g, ref: num },
  );
}
const tips = [
  "Đề nghị gọi lại, không cần kể lý do vắng mặt.|取引先から同僚に電話。本人は休憩中です。|ただ今席を外しております。|休憩ですから無理です。|休憩中です。自分で探してください。",
  "Xin phép trước khi báo cáo.|上司に報告を始めます。|今、お時間をいただいてもよろしいでしょうか。|今すぐ聞け。|忙しくても聞いてよ。",
  "Không để đầu dây chờ lâu.|確認に10分かかります。|確認後、こちらからお電話いたしましょうか。|そのまま10分待って。|電話を切らないでずっと待ってください。",
  "Lần đầu liên lạc nên tự giới thiệu.|初めて取引先にメールを書きます。|初めてメールいたします。|久しぶりだね。|昨日もありがとう。",
  "Nêu mục đích và xin thời gian.|先輩に相談したいときは？|ご相談したいことがあるのですが、今よろしいですか。|すぐ教えて。|こっちに来て。",
  "Không thêm kính xưng cho người bên mình khi nói với khách.|社外の人に自社の部長の不在を伝えます。|部長の佐藤は外出しております。|佐藤様はいらっしゃいません。|佐藤部長様はお出かけです。",
  "Ghi lại rồi chuyển lời chính xác.|電話で伝言を頼まれました。|メモを取り、すぐ担当者に伝える。|覚えているつもりで何も書かない。|来週まで待つ。",
  "Nhắc lại giờ để tránh nhầm lẫn.|午後3時の約束を24時間制で確認します。|15時ですね。|13時ですね。|3時ちょうどの朝ですね。",
  "Giới thiệu người trong công ty mình trước.|取引先に自社の新人を紹介します。|こちらは新入社員の山田です。|こちらは山田様でございます。|こいつは山田だよ。",
  "Trao đổi trước với cấp trên khi xin nghỉ lúc bận.|繁忙期に休暇を取りたいです。|あらかじめ上司に相談する。|何も言わずに休む。|当日同僚にだけ知らせる。",
  "Đề nghị giúp trước khi ra về.|仕事が終わりましたが、同僚はまだ忙しそうです。|何かお手伝いしましょうか。|仕事が遅いね。|早くやれよ。",
  "Kiểm tra công việc và thời hạn.|新しい仕事を頼まれました。|内容と期限を確認する。|期限を聞かずに放置する。|内容を確認せずに断る。",
  "Xin phép khi phải ngắt lời.|来客対応中の上司に緊急の伝言です。|お話し中に失礼いたします。|ちょっと、話をやめて。|そのお客様はもう帰ってください。",
  "Chuẩn bị trước theo chủ đề.|会議のテーマが事前に分かりました。|資料や意見を準備する。|何も読まずに参加する。|会議が終わってから考える。",
  "Xin lỗi vì đã để khách chờ.|電話を取るのが遅れました。|たいへんお待たせいたしました。|何度も鳴らさないで。|待って当然です。",
];
const words = [
  "社外 社員 休憩中 相手 必要",
  "報告 職場 重要 相手 内容",
  "受話器 ストレス 限度 電話 保留",
  "仕事 宛名 あいさつ 取引先 初めて",
  "山積み 自分 解決 上司 確認",
  "社外 名前 上司 敬称 役職名",
  "担当者 不在 伝言 用件 記憶力",
  "時刻 単位 種類 併用 午後",
  "初対面 紹介 目下 基本 取引先",
  "有給休暇 権利 周囲 迷惑 繁忙期",
  "就業時間 自分 区切り 周囲 無意味",
  "仕事 信頼 期限 内容 確認",
  "来客 社員 伝言 緊急 お客様",
  "会議 貴重 時間 有意義 資料",
  "電話 マナー 仕事 相手 場合",
];
const why = [
  "",
  "Bế tắc mọi phía",
  "Rất tiếc, không đúng lúc",
  "Cảm ơn vì được giúp đỡ",
  "要領を得ない là không rõ trọng tâm",
  "Khiêm nhường khi thuật lời cấp trên với đối tác",
  "Thuật lại thông tin nhận được",
  "Nếu chẳng may nhầm giờ",
  "礼を尽くす là cư xử đúng lễ",
  "面倒をかける là gây phiền hà",
  "Cứ tự nhiên yêu cầu bất cứ điều gì",
  "猫の手も借りたい là vô cùng bận",
  "不測の事態 là tình huống bất ngờ",
  "ご覧になる là kính ngữ của 見る",
  "長らく là trong thời gian dài",
];
lessons.forEach((t, i) => {
  let l = i + 1,
    [tip, p, ...o] = tips[i].split("|"),
    para = t.split(/使ってみよう|メールの例/)[0].trim();
  add(6, l, p, o[0], tip + "\n" + para, o, { made: true });
  let ws = words[i].split(" "),
    pool = [
      ...ws,
      ...sample(
        ["申請", "契約書", "電車", "利益", "出張", "研修"].filter(
          (x) => !para.includes(x),
        ),
        3,
      ),
    ];
  ws.forEach((a, j) => {
    if (!para.includes(a)) throw Error(a);
    para = para.replace(a, "【" + (j + 1) + "】");
  });
  ws.forEach((a, j) =>
    add(
      7,
      l,
      para,
      a,
      tip + "\n" + t.split(/使ってみよう|メールの例/)[0],
      pool,
      { blank: j + 1, made: true },
    ),
  );
  let lines =
      t
        .split("会話を作ろう")
        .at(1)
        ?.split("\n")
        .filter((x) => /^[ABC]:/.test(x)) || [],
    ctx = t.match(/〔.*?〕|設定:.*/)?.[0] || "";
  for (let j = 0; j < lines.length; j += 2) {
    let a = lines[j + 1].slice(2).trim().replace("(hazu)", "");
    add(8, l, ctx + "\n" + lines[j], a, tip, [], { context: ctx });
    ctx += "\n" + lines[j + 1];
  }
  if (i) {
    let arr = t
        .split("チャレンジ！")[1]
        .split(/[\n\v]/)
        .map((x) => x.trim())
        .filter((x) => x && !x.startsWith("（正解")),
      o = arr.slice(-4);
    add(
      3,
      l,
      arr.slice(1, -4).join(""),
      o[+"33443214312434"[i - 1] - 1],
      why[i],
      o,
    );
  }
});
const tracks = files.map((f) => f.title.match(/Track (\w+)/)?.[1]);
function listen(tr, a, page, key, no, k = 9, n = 4) {
  let audio = tracks.indexOf(tr);
  if (audio < 0) throw Error(tr);
  add(
    k,
    0,
    "Track " + tr + " · " + no,
    String(a),
    "Đối chiếu lời thoại trong trang đáp án bên dưới.",
    Array.from({ length: n }, (_, i) => String(i + 1)),
    { page, key, audio, ref: tr },
  );
}
for (let [start, ans, p, key, k] of [
  [49, "424124", [6, 6, 7, 7, 7, 7], [1, 1, 2, 2, 2, 3], 9],
  [56, "133342", [8, 8, 8, 9, 9, 9], [3, 4, 4, 5, 5, 5], 9],
  [63, "342", [10, 10, 10], [6, 6, 7], 13],
  [67, "3231", [11, 11, 12, 12], [7, 8, 8, 8], 10],
  [72, "123213212", Array(9).fill(13), [8, 8, 9, 9, 9, 9, 9, 10, 10], 11],
])
  [...ans].forEach((a, i) =>
    listen(
      String(start + i),
      a,
      p[i],
      "0-" + key[i],
      i + 1 + "番",
      k,
      k >= 10 && k <= 11 ? 3 : 4,
    ),
  );
for (let [track, ans, p, key] of [
  ["19A", "23", 1, 1],
  ["26A", "211", 2, 1],
  ["45A", "2", 3, 2],
  ["46A", "1", 3, 3],
  ["47A", "2", 3, 4],
  ["16B", "2", 4, 4],
  ["17B", "4", 4, 5],
  ["18B", "4", 4, 5],
  ["46B", "2", 5, 6],
  ["47B", "3", 5, 7],
])
  [...ans].forEach((a, i) =>
    listen(
      track,
      a,
      p,
      "1-" + key,
      "(" +
        (ans.length > 1
          ? i + 1
          : 1 +
            ["45A 46A 47A", "16B 17B 18B", "46B 47B"]
              .find((x) => x.includes(track))
              .split(" ")
              .indexOf(track)) +
        ")",
      13,
      p <= 2 ? 3 : 4,
    ),
  );
bank
  .filter((q) => q.audio)
  .forEach((q, i) => (q.ex = require("./listening.json")[i]));
for (let k = 1; k <= 13; k++)
  console.log(k, bank.filter((q) => q.k === k).length);
require("kuromoji")
  .builder({ dicPath: "node_modules/kuromoji/dict" })
  .build((err, t) => {
    if (err) throw err;
    for (let q of bank)
      if (q.k >= 3 && q.k <= 8)
        q.ruby = t
          .tokenize(q.p)
          .map((x) => [
            x.surface_form,
            /\p{Script=Han}/u.test(x.surface_form)
              ? x.reading?.replace(/[ァ-ヶ]/g, (c) =>
                  String.fromCharCode(c.charCodeAt(0) - 96),
                )
              : null,
          ]);
    fs.writeFileSync(
      "public/bank.json",
      JSON.stringify({ bank, notes, lessons }),
    );
  });
