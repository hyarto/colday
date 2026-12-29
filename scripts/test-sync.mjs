// 同步统计自测(F-02):node scripts/test-sync.mjs
import assert from "node:assert/strict";
import { build } from "esbuild";

const out = await build({ entryPoints: ["src/lib/sync.ts"], bundle: true, write: false, format: "esm", external: ["@huggingface/hub"] });
const { diffStats, mergeDB } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

const db = (days) => ({ v: 1, activities: {}, logs: {}, expenses: {}, days, checkins: {} });
const day = (note, updatedAt) => ({ id: "2026-01-01", date: "2026-01-01", note, updatedAt });
const local = db({ "2026-01-01": day("我的", 20) });
const remote = db({ "2026-01-01": day("云端", 30) });

const st = diffStats(local, remote, 10);
assert.equal(st.lost.length, 1);
assert.equal(st.lost[0].item.note, "我的");
assert.equal(mergeDB(local, remote).days["2026-01-01"].note, "云端");
assert.equal(diffStats(local, remote, 25).lost.length, 0, "上次同步前的改动不算被覆盖");
assert.equal(diffStats(local, db({ "2026-01-01": day("我的", 30) }), 10).lost.length, 0, "内容相同不算覆盖");
console.log("test-sync ok");
