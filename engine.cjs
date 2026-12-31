const counts = [5, 5, 5, 10, 10, 5, 5, 5, 5, 2, 6],
  weight = [1, 1, 1, 1, 2, 2, 2, 3, 2, 2, 1, 1, 1];
function mix(a) {
  let b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
function make(bank, history, nums = counts) {
  let recent = new Set(history.find((h) => h.exam)?.ids || []);
  return nums.flatMap((n, i) => {
    let qs = mix(bank.filter((q) => q.k === i + 1)).sort(
      (a, b) => Number(recent.has(a.id)) - Number(recent.has(b.id)),
    );
    if (i === 6) {
      let ls = [...new Set(qs.map((x) => x.l))];
      qs = ls.flatMap((l) =>
        qs.filter((q) => q.l === l).sort((a, b) => a.blank - b.blank),
      );
    }
    return qs.slice(0, n).map((q) => q.id);
  });
}
function session(ids, title, map, minutes = 0, mode = "quiz") {
  let groups = {},
    orders = {};
  for (let id of ids) {
    let q = map[id];
    orders[id] = q.audio
      ? q.o
      : q.blank
        ? (groups[q.l] ??= mix(q.o))
        : mix(q.o);
  }
  return {
    ids,
    title,
    mode,
    exam: minutes > 0,
    end: minutes ? Date.now() + minutes * 60000 : 0,
    i: 0,
    answers: {},
    marks: {},
    played: {},
    grades: {},
    orders,
  };
}
function norm(s) {
  return s.normalize("NFKC").replace(/[\s。、！？,.!？?…・／/「」]/g, "");
}
function basic(q, v) {
  let max = weight[q.k - 1];
  if (q.o.length) return { score: v === q.a ? max : 0 };
  let variants = q.a.split(/\s*（→\s*/).map((t) => norm(t.replace(/）$/, "")));
  variants.push(
    norm(q.a),
    norm(q.a.replace(/（[^）]*）/g, "").replace(/^[ABC]:|[ABC]:/g, "")),
  );
  let hit = norm(v) && variants.includes(norm(v));
  return {
    score: hit ? max : 0,
    feedback: !v
      ? "Chưa trả lời."
      : hit
        ? "Khớp đáp án mẫu."
        : "Khác đáp án mẫu. Điểm tạm tính, hãy tự đối chiếu hoặc chấm bằng AI.",
    pending: !!v && !hit,
  };
}
function total(s, map) {
  let got = 0,
    max = 0,
    wrong = [],
    pending = 0;
  for (let id of s.ids) {
    let m = weight[map[id].k - 1],
      g = s.grades[id];
    max += m;
    got += g?.score || 0;
    if (g?.score !== m) wrong.push(id);
    if (g?.pending) pending++;
  }
  return { got, max, wrong, pending, point: +((10 * got) / max).toFixed(2) };
}
function review(prev, ok, now) {
  if (ok && !prev) return;
  let stage = ok ? prev.stage + 1 : 0;
  return {
    miss: (prev?.miss || 0) + Number(!ok),
    stage,
    due: now + ([0, 1, 3, 7, 14, 0][stage] || 0) * 86400000,
  };
}
module.exports = { counts, weight, mix, make, session, basic, total, review };
