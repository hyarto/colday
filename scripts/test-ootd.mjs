// 穿搭推荐自测:node --experimental-strip-types scripts/test-ootd.mjs
import assert from "node:assert/strict";
import { candidates, pickOutfit, wxDistance, wxKind } from "../src/lib/ootd.ts";

const ck = (date, w, file = `ootd/${date}.webp`) => ({ id: date, date, ts: 1, file, weather: w, updatedAt: 1 });
const W = (code, temp, extra = {}) => ({ code, temp, ...extra });

assert.equal(wxKind(0), "clear");
assert.equal(wxKind(3), "cloud");
assert.equal(wxKind(63), "rain");
assert.equal(wxKind(75), "snow");
assert.equal(wxKind(95), "storm");

const today = W(1, 20, { hi: 24, lo: 16, pop: 0 });
// 同温晴天 << 同温下雨 << 差 10 度
assert.ok(wxDistance(today, W(0, 20, { hi: 24, lo: 16 })) < wxDistance(today, W(63, 20, { hi: 24, lo: 16, pop: 90 })));
assert.ok(wxDistance(today, W(63, 20, { hi: 24, lo: 16, pop: 90 })) < wxDistance(today, W(0, 10, { hi: 14, lo: 6 })));

const db = {
  a: ck("2025-03-01", W(0, 21, { hi: 25, lo: 17 })),
  b: ck("2025-03-02", W(2, 19, { hi: 23, lo: 15 })),
  c: ck("2025-03-03", W(0, 5, { hi: 8, lo: 2 })), // 太冷
  d: ck("2025-03-04", W(0, 20, { hi: 24, lo: 16 }), ""), // 没照片
  e: { ...ck("2025-03-05", W(0, 20)), deleted: true },
  f: ck("2025-03-06", W(63, 20, { hi: 24, lo: 16, pop: 90 })), // 下雨
  t: ck("2025-03-10", W(0, 20, { hi: 24, lo: 16 })), // 今天自己
};
const list = candidates(db, "2025-03-10");
assert.deepEqual(list.map((c) => c.date).sort(), ["2025-03-01", "2025-03-02", "2025-03-03", "2025-03-06"]);

// 随机:rnd=0 / 0.99 能分别挑到 a、b(都在阈值内),永远不会挑 c/f
const seen = new Set();
for (const r of [0, 0.3, 0.6, 0.99]) {
  const p = pickOutfit(today, list, { rnd: () => r });
  assert.ok(p && !p.loose && p.pool === 2);
  seen.add(p.match.c.date);
}
assert.deepEqual([...seen].sort(), ["2025-03-01", "2025-03-02"]);

// exclude:避开刚展示过的
for (const r of [0, 0.5, 0.99]) assert.equal(pickOutfit(today, list, { exclude: ["2025-03-01"], rnd: () => r }).match.c.date, "2025-03-02");
// 全被排除时仍返回(不至于空)
assert.ok(pickOutfit(today, list, { exclude: ["2025-03-01", "2025-03-02"] }));

// 没有接近的:放宽;连放宽都没有:null
const cold = W(0, 5, { hi: 8, lo: 2 });
const only = [ck("x", W(0, 9, { hi: 12, lo: 6 }))];
const lp = pickOutfit(cold, only);
assert.ok(lp && lp.loose);
assert.equal(pickOutfit(W(0, -10), only), null);
assert.equal(pickOutfit(today, []), null);
console.log("ootd ok");

{
  const { inBand } = await import("../src/lib/ootd.ts");
  const w = (t, code = 0, pop) => ({ code, temp: t, pop });
  assert.deepEqual(["cold", "cool", "warm", "hot"].map((b) => inBand(w(10), b)), [false, true, false, false]);
  assert.equal(inBand(w(26), "hot"), true);
  assert.equal(inBand(w(20, 61), "wet"), true);
  assert.equal(inBand(w(-2, 73), "wet"), true);
  assert.equal(inBand(w(20), "wet"), false);
  assert.equal(inBand(undefined, "cold"), false);
}
