// Số thứ tự câu trong ngân hàng. Mỗi đề giữ nguyên câu, thứ tự và phương án.
const papers = [
  ["Tan ca và hỗ trợ đồng nghiệp", 11, [34, 35, 36, 37, 38]],
  ["Nhận điện thoại và chuyển lời", 1, [23, 24, 25, 26, 27]],
  ["Báo cáo với cấp trên", 2, [3, 4, 5, 6, 7]],
  ["Xin ý kiến tiền bối", 5, [12, 13, 14, 15, 16]],
  ["Xác nhận lịch hẹn", 8, [22, 23, 24, 25, 26]],
  ["Phân công và thời hạn", 12, [40, 41, 42, 43, 44]],
  ["Liên hệ giữa hai công ty", 6, [41, 42, 43, 44, 45]],
  ["Giới thiệu nhân viên", 9, [35, 36, 37, 38, 39]],
  ["Báo tin khẩn", 13, [3, 4, 5, 6, 7]],
  ["Xử lý cuộc gọi đến", 15, [12, 13, 14, 15, 16]],
];
function make(bank, index, nums) {
  const [, reading, dialogue] = papers[index];
  return nums.flatMap((n, i) => {
    let qs = bank.filter((q) => q.k === i + 1);
    const rotate = (offset) =>
      qs.slice(offset % qs.length).concat(qs.slice(0, offset % qs.length));
    let pool = rotate(
      index * [11, 11, 5, 7, 17, 4, 5, 5, 5, 2, 4][i] + (i === 1 ? 5 : 0),
    );
    if (i === 4)
      pool = Array.from(
        { length: 240 },
        (_, j) =>
          qs[((index * 3 + j) % 30) * 8 + ((index + Math.floor(j / 30)) % 8)],
      );
    if (i === 6) pool = rotate((reading - 1) * 5);
    if (i === 7) pool = dialogue.map((j) => qs[j]);
    return pool.slice(0, n).map((q) => q.id);
  });
}
function options(a, seed) {
  let out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
module.exports = { papers, make, options };
