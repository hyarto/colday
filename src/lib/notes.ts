import type { DB, DayMeta } from "@/types";

/**
 * M19:活动级备注 → 每日综合备注。
 * 把每条打卡(Log)上的 note 以「活动名:备注」追加进当天 DayMeta.note,并清掉 Log.note。
 * 纯函数、幂等:没有任何活动备注时返回 null(调用方不必更新状态);
 * 同一行已经在综合备注里时不会重复追加(多设备同时迁移也安全)。
 */
export function migrateNotes(db: DB, now: number): DB | null {
  const byDate = new Map<string, { order: number; line: string }[]>();
  const touched: string[] = [];
  for (const l of Object.values(db.logs)) {
    const note = l.note?.trim();
    if (l.deleted || !note) continue;
    touched.push(l.id);
    const a = db.activities[l.activityId];
    const name = a && !a.deleted ? a.name : "";
    const line = name ? `${name}:${note}` : note;
    const arr = byDate.get(l.date) ?? [];
    arr.push({ order: a?.order ?? 1e9, line });
    byDate.set(l.date, arr);
  }
  // 只剩空白备注的也要清掉
  for (const l of Object.values(db.logs)) if (!l.deleted && l.note !== undefined && !l.note.trim() && !touched.includes(l.id)) touched.push(l.id);
  if (touched.length === 0) return null;

  const logs = { ...db.logs };
  for (const id of touched) {
    const l = logs[id];
    if (l.count > 0) logs[id] = { ...l, note: undefined, updatedAt: now };
    else logs[id] = { ...l, note: undefined, count: 0, deleted: true, updatedAt: now }; // 仅有备注的空打卡:整条作废
  }

  const days = { ...db.days };
  for (const [date, items] of byDate) {
    items.sort((x, y) => x.order - y.order);
    const prev: DayMeta | undefined = days[date] && !days[date].deleted ? days[date] : undefined;
    const have = (prev?.note ?? "").split("\n").map((s) => s.trim());
    const add = items.map((i) => i.line).filter((line) => !have.includes(line));
    if (add.length === 0) continue;
    const note = [prev?.note?.trimEnd(), ...add].filter(Boolean).join("\n");
    days[date] = { ...prev, id: date, date, note, updatedAt: now };
  }
  return { ...db, logs, days };
}
