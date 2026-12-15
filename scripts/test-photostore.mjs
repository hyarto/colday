// 照片本地淘汰策略自测:node --experimental-strip-types scripts/test-photostore.mjs
import assert from "node:assert/strict";
import { pickEvictions, MAX_LOCAL } from "../src/lib/photoStore.ts";

assert.equal(MAX_LOCAL, 300);
const mk = (n, upFn) => Array.from({ length: n }, (_, i) => ({ key: "k" + i, used: i, up: upFn(i), bytes: 1, type: "image/webp" }));
assert.deepEqual(pickEvictions(mk(300, () => true)), []); // 刚好 300 不淘汰
const ev = pickEvictions(mk(303, () => true));
assert.deepEqual(ev, ["k0", "k1", "k2"]); // 最早的先淘汰
const ev2 = pickEvictions(mk(302, (i) => i >= 2)); // k0,k1 未上传受保护
assert.deepEqual(ev2, ["k2", "k3"]);
assert.deepEqual(pickEvictions(mk(305, () => false)), []); // 全是未上传:一张都不删
console.log("photostore ok");
