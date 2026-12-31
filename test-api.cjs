const assert = require("node:assert/strict");
const sql = require("node:sqlite");
sql.DatabaseSync = class extends sql.DatabaseSync {
  constructor() {
    super(":memory:");
  }
};
process.env.OPENAI_API_KEY = "mock";
process.env.PORT = "3191";
const http = require("node:http");
let handle, request;
const create = http.createServer;
http.createServer = (fn) => {
  request = fn;
  handle = create(fn);
  handle.listen = () => handle;
  return handle;
};
global.fetch = async (url, opts) => {
  assert.equal(url, "https://api.openai.com/v1/chat/completions");
  const prompt = JSON.parse(JSON.parse(opts.body).messages[1].content);
  return {
    ok: true,
    json: async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              score: prompt.answer === "invalid" ? 5 : prompt.max,
              feedback: "mocked",
            }),
          },
        },
      ],
    }),
  };
};
require("./server.cjs");
async function call(url, data) {
  let req = {
    url,
    method: data ? "POST" : "GET",
    headers: { host: "127.0.0.1:3191", "content-type": "application/json" },
    async *[Symbol.asyncIterator]() {
      yield Buffer.from(JSON.stringify(data));
    },
  };
  let res = {
    status: 200,
    setHeader() {},
    writeHead(code) {
      this.status = code;
    },
    end(v) {
      this.data = JSON.parse(v);
    },
  };
  await request(req, res);
  return res;
}
(async () => {
  let saved = {
    version: 1,
    history: [],
    active: { answers: { "1-0": "漢字" } },
  };
  await call("/api/data", saved);
  assert.deepEqual((await call("/api/data")).data.data, saved);
  for (let [id, score] of [
    ["5-0", 2],
    ["8-0", 3],
  ])
    assert.equal(
      (await call("/api/grade", { id, answer: "テスト" })).data.score,
      score,
    );
  assert.equal(
    (await call("/api/grade", { id: "5-0", answer: "invalid" })).status,
    503,
  );
  console.log("PASS · SQLite round trip and simulated AI responses");
})();
