import type { DB } from "@/types";
import { KEYS, readJSON, safeSet } from "./storage";

/** F-01:本地滚动快照(最多 5 份);F-03:导入前的结构校验 */
export interface Snap {
  at: number;
  db: DB;
}

const MAX = 5;
const GAP = 6 * 3600_000;
const TABLES = ["activities", "logs", "expenses", "days", "checkins"] as const;

export const readSnaps = (): Snap[] => {
  const s = readJSON<Snap[]>(KEYS.snaps, []);
  return Array.isArray(s) ? s.filter((x) => x && typeof x.at === "number" && x.db) : [];
};

export function countDB(db: DB) {
  const live = (m: Record<string, { deleted?: boolean }> | undefined) => Object.values(m ?? {}).filter((x) => !x.deleted).length;
  return { acts: live(db.activities), logs: live(db.logs), expenses: live(db.expenses), notes: live(db.days) };
}

/** 空库不存(避免把好快照挤掉);默认 6 小时最多一份,force 用于导入/恢复之前 */
export function takeSnapshot(db: DB, force = false) {
  const c = countDB(db);
  if (c.acts + c.logs + c.expenses + c.notes === 0) return;
  const list = readSnaps();
  if (!force && list.length && Date.now() - list[0].at < GAP) return;
  if (list.length && JSON.stringify(list[0].db) === JSON.stringify(db)) return;
  const next = [{ at: Date.now(), db }, ...list].slice(0, MAX);
  // 空间不够就从最旧的丢起;快照绝不能挤占主数据
  while (next.length && !safeSet(KEYS.snaps, JSON.stringify(next))) next.pop();
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 丢掉删除标记与坏条目。整体结构不对返回 null */
export function cleanImport(raw: unknown): { db: DB; skipped: number } | null {
  if (!isObj(raw) || !isObj(raw.activities) || !isObj(raw.logs)) return null;
  let skipped = 0;
  const valid: Record<(typeof TABLES)[number], (v: Record<string, unknown>) => boolean> = {
    activities: (v) => typeof v.name === "string" && typeof v.color === "string" && isObj(v.icon) && isObj(v.schedule),
    logs: (v) => typeof v.activityId === "string" && DATE.test(String(v.date)),
    expenses: (v) => Number.isFinite(v.amount) && DATE.test(String(v.date)),
    days: (v) => DATE.test(String(v.date)),
    checkins: (v) => DATE.test(String(v.date)),
  };
  const out: Record<string, unknown> = { v: 1 };
  for (const t of TABLES) {
    const m: Record<string, unknown> = {};
    const src = raw[t];
    for (const [k, v] of Object.entries(isObj(src) ? src : {})) {
      if (isObj(v) && v.deleted) continue;
      if (isObj(v) && v.id === k && valid[t](v)) m[k] = v;
      else skipped++;
    }
    out[t] = m;
  }
  return { db: out as unknown as DB, skipped };
}
