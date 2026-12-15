// 备注合并自测:node --experimental-strip-types scripts/test-notes.mjs
import assert from "node:assert/strict";
import { migrateNotes } from "../src/lib/notes.ts";

const act = (id, name, order) => ({ id, name, order, color: "#ff7a70", icon: { t: "emoji", v: "x" }, schedule: { kind: "daily" }, createdAt: "2025-01-01", updatedAt: 1 });
const db = {
  v: 1,
  activities: { a: act("a", "跑步", 0), b: act("b", "读书", 1) },
  logs: {
    "2025-02-01|b": { id: "2025-02-01|b", date: "2025-02-01", activityId: "b", count: 1, note: "第三章", updatedAt: 1 },
    "2025-02-01|a": { id: "2025-02-01|a", date: "2025-02-01", activityId: "a", count: 1, note: "5km", updatedAt: 1 },
    "2025-02-02|a": { id: "2025-02-02|a", date: "2025-02-02", activityId: "a", count: 0, note: "下雨没跑", updatedAt: 1 },
    "2025-02-03|a": { id: "2025-02-03|a", date: "2025-02-03", activityId: "a", count: 1, updatedAt: 1 },
  },
  expenses: {},
  days: { "2025-02-01": { id: "2025-02-01", date: "2025-02-01", note: "今天不错", mood: 3, updatedAt: 1 } },
  checkins: {},
};
const out = migrateNotes(db, 100);
assert.ok(out);
assert.equal(out.days["2025-02-01"].note, "今天不错\n跑步:5km\n读书:第三章"); // 按活动顺序追加
assert.equal(out.days["2025-02-01"].mood, 3); // 心情保留
assert.equal(out.days["2025-02-02"].note, "跑步:下雨没跑");
assert.equal(out.logs["2025-02-01|a"].note, undefined);
assert.equal(out.logs["2025-02-01|a"].count, 1);
assert.equal(out.logs["2025-02-02|a"].deleted, true); // 仅备注的空打卡作废
assert.equal(out.logs["2025-02-03|a"], db.logs["2025-02-03|a"]); // 无备注的不动
assert.equal(migrateNotes(out, 200), null); // 幂等
// 已含同一行时不重复
const db2 = { ...db, days: { "2025-02-01": { ...db.days["2025-02-01"], note: "跑步:5km" } } };
assert.equal(migrateNotes(db2, 1).days["2025-02-01"].note, "跑步:5km\n读书:第三章");
console.log("notes ok");
