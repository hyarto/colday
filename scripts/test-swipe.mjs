// 滑动翻页判定自测:node --experimental-strip-types scripts/test-swipe.mjs
import assert from "node:assert/strict";
import { decidePage, lockAxis } from "../src/lib/swipe.ts";

// 方向锁定
assert.equal(lockAxis(3, 4), null); // 抖动 = 点击
assert.equal(lockAxis(-20, 5), "x");
assert.equal(lockAxis(5, 20), "y");
assert.equal(lockAxis(12, 11), "y"); // 斜着划让给滚动

// 距离够 → 翻页(左滑下一页,右滑上一页)
assert.equal(decidePage(-100, 0, 360), 1);
assert.equal(decidePage(100, 0, 360), -1);
// 宽屏阈值封顶 110px
assert.equal(decidePage(-111, 0, 900), 1);
// 距离不够且慢 → 回弹
assert.equal(decidePage(-50, -0.1, 360), 0);
// 快速轻扫 → 翻页;太短不算
assert.equal(decidePage(-30, -0.8, 360), 1);
assert.equal(decidePage(30, 0.8, 360), -1);
assert.equal(decidePage(-12, -0.8, 360), 0);
// 往回甩 → 取消
assert.equal(decidePage(-150, 0.9, 360), 0);

console.log("swipe ok");
