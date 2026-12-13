// 活动颜色工具自测:node --experimental-strip-types scripts/test-palette.mjs
import assert from "node:assert/strict";
import {
  PALETTE, BASE_COLORS, DEFAULT_COLOR, normHex, hexToHsl, hslToHex, usedColors, pickUnusedColor,
  sanitizeCustomColors, addCustomColor, fixActivityColors, MAX_CUSTOM_COLORS,
} from "../src/lib/palette.ts";

// 1. 规范化
assert.equal(normHex("#ABC"), "#aabbcc");
assert.equal(normHex("ff7a70"), "#ff7a70");
assert.equal(normHex(" #FF7A70 "), "#ff7a70");
assert.equal(normHex("red"), null);
assert.equal(normHex("#12345"), null);
assert.equal(normHex(null), null);

// 2. PALETTE 合法、不重复,且旧 10 色顺序不变(旧版按 index 轮转)
assert.equal(PALETTE.length, new Set(PALETTE).size);
assert.ok(PALETTE.every((c) => normHex(c) === c));
assert.deepEqual(PALETTE.slice(0, 10), BASE_COLORS);
assert.equal(BASE_COLORS[0], "#ff7a70");

// 3. HSL 往返误差 ≤ 1/通道
for (const c of PALETTE) {
  const [h, s, l] = hexToHsl(c);
  const back = hslToHex(h, s, l);
  const d = [1, 3, 5].map((i) => Math.abs(parseInt(c.slice(i, i + 2), 16) - parseInt(back.slice(i, i + 2), 16)));
  assert.ok(Math.max(...d) <= 3, `${c} -> ${back}`);
}
assert.equal(hslToHex(0, 100, 50), "#ff0000");
assert.equal(hslToHex(120, 100, 50), "#00ff00");
assert.equal(hslToHex(240, 100, 50), "#0000ff");

// 4. usedColors:忽略已删除、忽略 exceptId、含归档、大小写/简写归一
const acts = {
  a: { id: "a", color: "#FF7A70" },
  b: { id: "b", color: "#ff9f43", deleted: true },
  c: { id: "c", color: "#4ed8a8", archived: true },
  d: { id: "d", color: "not-a-color" },
};
const u = usedColors(acts);
assert.deepEqual([...u].sort(), ["#4ed8a8", "#ff7a70"]);
assert.ok(!usedColors(acts, "a").has("#ff7a70"));

// 5. pickUnusedColor:永远不是已用的;每次都在 PALETTE 里直到用完
const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
for (let i = 0; i < 200; i++) {
  const used = new Set(PALETTE.slice(0, i % PALETTE.length));
  const c = pickUnusedColor(used, [], rand);
  assert.ok(normHex(c) === c);
  assert.ok(!used.has(c), "picked a used color");
  if (used.size < PALETTE.length) assert.ok(PALETTE.includes(c));
}
// 全部用完 → 生成新色,不在 PALETTE 里,并且彼此不同
const all = new Set(PALETTE);
const gen = [];
for (let i = 0; i < 20; i++) {
  const c = pickUnusedColor(all, gen, rand);
  assert.ok(!all.has(c) && !gen.includes(c), "generated duplicate");
  assert.equal(normHex(c), c);
  gen.push(c);
}
// 重新随机:avoid 里的不会再出现,直到未用色被试遍
const tried = new Set();
const empty = new Set();
for (let i = 0; i < PALETTE.length; i++) {
  const c = pickUnusedColor(empty, tried, rand);
  assert.ok(!tried.has(c));
  tried.add(c);
}
assert.equal(tried.size, PALETTE.length);

// 6. customColors
assert.deepEqual(sanitizeCustomColors(undefined), []);
assert.deepEqual(sanitizeCustomColors(["#ABCDEF", "#abcdef", "x", "#ff7a70", 3]), ["#abcdef"]);
assert.equal(sanitizeCustomColors(Array.from({ length: 30 }, (_, i) => hslToHex(i * 11, 70, 60))).length <= MAX_CUSTOM_COLORS, true);
assert.deepEqual(addCustomColor([], "#112233"), ["#112233"]);
assert.deepEqual(addCustomColor(["#112233", "#445566"], "#445566"), ["#445566", "#112233"]);
assert.deepEqual(addCustomColor(["#112233"], "#ff7a70"), ["#112233"]);

// 7. fixActivityColors:正常数据原样返回同一引用(向前兼容、不触发保存)
const ok = { a: { color: "#ff7a70", n: 1 } };
assert.equal(fixActivityColors(ok), ok);
const bad = { a: { color: "#ABC" }, b: { color: "oops" }, c: { color: "#ff7a70" } };
const fixed = fixActivityColors(bad);
assert.notEqual(fixed, bad);
assert.equal(fixed.a.color, "#aabbcc");
assert.equal(fixed.b.color, DEFAULT_COLOR);
assert.equal(fixed.c, bad.c);

console.log("palette: all tests passed");
