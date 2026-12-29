// node scripts/test-groups.mjs
import assert from "node:assert/strict";
import { groupActs, groupOf, listGroups, matchFilter, moveGroupOrder } from "../src/lib/groups.ts";

const a = [{ id: "1", group: " 运动 " }, { id: "2" }, { id: "3", group: "学习" }, { id: "4", group: "运动" }, { id: "5", group: 7 }];
assert.equal(groupOf(a[0]), "运动");
assert.equal(groupOf(a[4]), "");
assert.equal(groupOf({ group: "一二三四五六七" }), "一二三四五六");
assert.deepEqual(listGroups(a), ["运动", "学习"]);
assert.deepEqual(groupActs(a).map((g) => [g.name, g.items.map((x) => x.id).join("")]), [["运动", "14"], ["学习", "3"], ["", "25"]]);
assert.equal(groupActs([{ id: "x" }]).length, 1);
assert.equal(matchFilter(a[0], "g:运动"), true);
assert.equal(matchFilter(a[1], "g:运动"), false);
assert.equal(matchFilter(a[1], "2"), true);
assert.equal(matchFilter(a[1], null), true);
const ids = (l) => l && l.map((x) => x.id).join("");
assert.equal(ids(moveGroupOrder(a, "学习", -1)), "31425");
assert.equal(ids(moveGroupOrder(a, "运动", 1)), "31425");
assert.equal(moveGroupOrder(a, "运动", -1), null); // 已在最前
assert.equal(moveGroupOrder(a, "学习", 1), null); // 后面只有未分组
assert.equal(moveGroupOrder(a, "", -1), null);
assert.equal(moveGroupOrder(a, "没有这组", 1), null);
console.log("test-groups ok");
