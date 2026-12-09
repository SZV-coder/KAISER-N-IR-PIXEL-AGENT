import { test } from "node:test";
import assert from "node:assert/strict";
import { askMind } from "../src/minds.js";

const req = { question: "Should I?", options: ["A", "B", "C"] };
function withReply(content, status = 200) {
  process.env.GEMINI_API_KEY = "test-key-not-real";
  globalThis.fetch = async () => new Response(JSON.stringify(content === undefined ? {} : { choices: [{ message: { content } }] }), { status });
}

test("valid reply is live", async () => {
  withReply(JSON.stringify({ scores: [80, 40, 10], argument: "go", vetoes: [2, 9, "x"] }));
  const m = await askMind("Kaiser Zero", req, "high");
  assert.equal(m.live, true);
  assert.deepEqual(m.vetoes, [2]);
});

for (const [name, content] of [
  ["empty answer", undefined],
  ["non-numeric scores", JSON.stringify({ scores: ["high", null, 3], argument: "x" })],
  ["too few scores", JSON.stringify({ scores: [90], argument: "x" })],
  ["out-of-range score", JSON.stringify({ scores: [90, 140, 3], argument: "x" })],
  ["missing argument", JSON.stringify({ scores: [1, 2, 3] })],
  ["truncated JSON", '{"scores":[8'],
]) {
  test(`${name} falls back to the offline mind, not "ai"`, async () => {
    withReply(content);
    const m = await askMind("Kaiser Zero", req, "medium");
    assert.equal(m.live, undefined);
    assert.ok(m.aiError);
    assert.equal(m.scores.length, 3);
  });
}
