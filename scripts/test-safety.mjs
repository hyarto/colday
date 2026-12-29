// 数据安全自测(M37):node scripts/test-safety.mjs
import assert from "node:assert/strict";
import { build } from "esbuild";

let quota = Infinity;
const store = new Map();
const used = () => [...store].reduce((n, [k, v]) => n + k.length + v.length, 0);
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => {
    if (used() - (store.has(k) ? k.length + store.get(k).length : 0) + k.length + v.length > quota) throw new Error("quota");
    store.set(k, String(v));
  },
  removeItem: (k) => void store.delete(k),
};

const out = await build({
  stdin: { contents: 'export * from "./src/lib/snapshots"; export * from "./src/lib/parseDB";', resolveDir: ".", loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
});
const m = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

for (const bad of ["{oops", "null", "[]", '{"logs":1}', '{"logs":{"a":null}}']) assert.throws(() => m.parseDB(bad), bad);
assert.deepEqual(m.parseDB('{"activities":{}}').checkins, {});

const empty = { v: 1, activities: {}, logs: {}, expenses: {}, days: {}, checkins: {} };
const onlyCheckin = { ...empty, checkins: { d: { id: "d", updatedAt: 1 } } };
assert.equal(m.totalEntries(onlyCheckin), 1);
m.takeSnapshot(onlyCheckin);
assert.equal(m.readSnaps().length, 1, "只有天气打卡也要做快照");

const big = (n) => ({ ...empty, days: { d: { id: "d", note: "x".repeat(n), updatedAt: n } } });
m.takeSnapshot(big(400), true);
m.takeSnapshot(big(500), true);
quota = used() + 100;
assert.equal(m.persistDB(big(900)), true, "配额不足时快照让位");
assert.ok(m.readSnaps().length < 3);
assert.equal(m.persistDB(big(1e6)), false, "实在写不下要返回 false");
console.log("test-safety ok");
