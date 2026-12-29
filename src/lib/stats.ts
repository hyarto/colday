import type { Activity, DB, DayMeta, Expense, Log } from "@/types";
import {
  addDays,
  addMonths,
  cmp,
  daysInMonth,
  diffDays,
  dom,
  isLastDay,
  monthStart,
  weekStart,
  wd,
} from "./date";

/* ───────── 索引 ───────── */

export interface Index {
  all: Activity[]; // 未删除（含归档）
  acts: Activity[]; // 可见（未归档），按 order —— 交互视图用(快捷卡/待办/筛选/编辑器)
  histActs: Activity[]; // 未归档 + 有历史打卡的归档活动 —— 历史视图用(日历/日详情/趋势)
  byId: Map<string, Activity>;
  logsByDate: Map<string, Log[]>;
  datesByAct: Map<string, string[]>; // 升序
  cnt: Map<string, number>; // `${act}|${date}`
  expByDate: Map<string, Expense[]>;
  spendByDate: Map<string, number>;
  days: Map<string, DayMeta>;
}

export function buildIndex(db: DB): Index {
  const all = Object.values(db.activities)
    .filter((a) => !a.deleted)
    .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
  const byId = new Map(all.map((a) => [a.id, a]));
  const logsByDate = new Map<string, Log[]>();
  const datesByAct = new Map<string, string[]>();
  const cnt = new Map<string, number>();
  for (const l of Object.values(db.logs)) {
    if (l.deleted || l.count <= 0 || !byId.has(l.activityId)) continue;
    const arr = logsByDate.get(l.date) ?? [];
    arr.push(l);
    logsByDate.set(l.date, arr);
    const ds = datesByAct.get(l.activityId) ?? [];
    ds.push(l.date);
    datesByAct.set(l.activityId, ds);
    cnt.set(`${l.activityId}|${l.date}`, 1);
  }
  for (const ds of datesByAct.values()) ds.sort(cmp);
  const expByDate = new Map<string, Expense[]>();
  const spendByDate = new Map<string, number>();
  for (const e of Object.values(db.expenses)) {
    if (e.deleted) continue;
    const arr = expByDate.get(e.date) ?? [];
    arr.push(e);
    expByDate.set(e.date, arr);
    spendByDate.set(e.date, (spendByDate.get(e.date) ?? 0) + e.amount);
  }
  for (const arr of expByDate.values()) arr.sort((a, b) => a.updatedAt - b.updatedAt);
  const days = new Map<string, DayMeta>();
  for (const d of Object.values(db.days)) if (!d.deleted) days.set(d.date, d);
  return {
    all,
    // 规则(BUG-03):交互视图(快捷卡/待办/筛选 chips/编辑器)用 acts(不含归档);
    // 历史视图(日历、日详情明细、趋势图表)用 histActs(含归档)。
    acts: all.filter((a) => !a.archived),
    histActs: all.filter((a) => !a.archived || (datesByAct.get(a.id)?.length ?? 0) > 0),
    byId,
    logsByDate,
    datesByAct,
    cnt,
    expByDate,
    spendByDate,
    days,
  };
}

export const countOn = (idx: Index, actId: string, date: string) => idx.cnt.get(`${actId}|${date}`) ?? 0;

export function rangeCount(idx: Index, actId: string, from: string, to: string) {
  let s = 0;
  for (const d of idx.datesByAct.get(actId) ?? []) {
    if (d < from) continue;
    if (d > to) break;
    s += idx.cnt.get(`${actId}|${d}`) ?? 0;
  }
  return s;
}

export function rangeSpend(idx: Index, from: string, to: string) {
  let s = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) s += idx.spendByDate.get(d) ?? 0;
  return s;
}

export function rangeCatSpend(idx: Index, from: string, to: string) {
  const m = new Map<string, number>();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const e of idx.expByDate.get(d) ?? []) m.set(e.cat, (m.get(e.cat) ?? 0) + e.amount);
  }
  return m;
}

/* ───────── 排期 ───────── */

export function isDue(idx: Index, a: Activity, date: string): boolean {
  const s = a.schedule;
  switch (s.kind) {
    case "free":
      return false;
    case "daily":
      return true;
    case "weekly":
      return s.days.includes(wd(date));
    case "monthly": {
      const d = dom(date);
      if (s.dates.includes(d)) return true;
      if (isLastDay(date) && (s.dates.includes(0) || s.dates.some((x) => x > d))) return true;
      return false;
    }
    case "interval": {
      const ds = idx.datesByAct.get(a.id) ?? [];
      let prev: string | null = null;
      for (const d of ds) {
        if (d < date) prev = d;
        else break;
      }
      if (prev) return diffDays(date, prev) >= s.every;
      return diffDays(date, s.anchor || a.createdAt) >= 0;
    }
  }
}

export function scheduleShort(a: Activity): string {
  const s = a.schedule;
  switch (s.kind) {
    case "free":
      return "随心";
    case "daily":
      return "每天";
    case "weekly":
      return s.days.length === 7 ? "每天" : "周" + [...s.days].sort().map((d) => "一二三四五六日"[d]).join("");
    case "monthly":
      return "每月 " + [...s.dates].sort((a, b) => a - b).map((d) => (d === 0 ? "末" : d)).join("·");
    case "interval":
      return `每${s.every}天`;
  }
}

/* ───────── 周期 ───────── */

export type Gran = "week" | "month";
export const pStart = (d: string, g: Gran) => (g === "week" ? weekStart(d) : monthStart(d));
export const pAdd = (start: string, g: Gran, n: number) => (g === "week" ? addDays(start, 7 * n) : addMonths(start, n));
export const pEnd = (start: string, g: Gran) => (g === "week" ? addDays(start, 6) : addDays(addMonths(start, 1), -1));
export const pLen = (start: string, g: Gran) => (g === "week" ? 7 : daysInMonth(start));
export const pLabel = (start: string, g: Gran) =>
  g === "week" ? `${Number(start.slice(5, 7))}/${dom(start)}` : `${Number(start.slice(5, 7))}月`;

/* ───────── 与历史对比（未达标 / 整体追踪） ───────── */

export type PaceStatus = "none" | "behind" | "ok" | "ahead";

export interface Pace {
  act: Activity;
  g: Gran;
  periods: number;
  avg: number; // 历史每周期平均
  actual: number; // 本周期至今（含今天）
  actualY: number; // 本周期至昨天
  expected: number; // 按进度应有（含今天）
  expectedY: number;
  status: PaceStatus;
}

export function granFor(a: Activity): Gran {
  if (a.schedule.kind === "monthly") return "month";
  if (a.schedule.kind === "interval" && a.schedule.every >= 10) return "month";
  return "week";
}

export function paceOf(idx: Index, a: Activity, today: string): Pace {
  const g = granFor(a);
  const base: Pace = { act: a, g, periods: 0, avg: 0, actual: 0, actualY: 0, expected: 0, expectedY: 0, status: "none" };
  const ds = idx.datesByAct.get(a.id) ?? [];
  if (!ds.length) return base;
  const cur = pStart(today, g);
  const firstP = pStart(ds[0], g);
  const counts: number[] = [];
  for (let i = 1; i <= 12; i++) {
    const s = pAdd(cur, g, -i);
    if (s < firstP || (s === firstP && ds[0] !== firstP)) break; // 起始周期不完整，跳过（周一/1号起步则算完整）
    counts.push(rangeCount(idx, a.id, s, pEnd(s, g)));
  }
  if (counts.length < 2) return { ...base, periods: counts.length };
  const avg = counts.reduce((x, y) => x + y, 0) / counts.length;
  const total = pLen(cur, g);
  const elapsed = diffDays(today, cur); // 已过完整天数
  const actual = rangeCount(idx, a.id, cur, today);
  const actualY = actual - countOn(idx, a.id, today);
  const expected = (avg * (elapsed + 1)) / total;
  const expectedY = (avg * elapsed) / total;
  let status: PaceStatus = "ok";
  const minElapsed = g === "week" ? 2 : 6;
  if (elapsed >= minElapsed && expectedY >= 1 && actualY <= expectedY * 0.6 && expectedY - actualY >= 1) status = "behind";
  else if (actual >= expected * 1.35 && actual - expected >= 1.5) status = "ahead";
  return { act: a, g, periods: counts.length, avg, actual, actualY, expected, expectedY, status };
}

export interface Overall {
  paces: Pace[];
  tracked: Pace[];
  ratio: number; // 实际/应有
  behind: Pace[];
  ahead: Pace[];
}

export function overallPace(idx: Index, today: string): Overall {
  const paces = idx.acts.map((a) => paceOf(idx, a, today));
  const tracked = paces.filter((p) => p.status !== "none" && p.avg > 0);
  // 以“截至昨天应有”作分母、含今天实际作分子，避免清晨/周一全员落后，今日打卡也能即时补回
  const sa = tracked.reduce((s, p) => s + Math.min(p.actual, p.expectedY * 1.5), 0);
  const se = tracked.reduce((s, p) => s + p.expectedY, 0);
  return {
    paces,
    tracked,
    ratio: se > 0 ? sa / se : 1,
    behind: tracked.filter((p) => p.status === "behind"),
    ahead: tracked.filter((p) => p.status === "ahead"),
  };
}

/* ───────── 提醒 ───────── */

export type ReminderKind = "low" | "high" | "due" | "gap";
export interface Reminder {
  id: string;
  kind: ReminderKind;
  act: Activity;
  n?: number;
  inferred?: boolean;
}

function median(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function buildReminders(idx: Index, today: string, overall: Overall): Reminder[] {
  const out: Reminder[] = [];
  const push = (r: Reminder) => out.push(r);
  for (const p of overall.behind) push({ id: `low-${p.act.id}`, kind: "low", act: p.act, n: Math.max(1, Math.round(p.expectedY - p.actualY)) });

  for (const a of idx.acts) {
    const doneToday = countOn(idx, a.id, today) > 0;
    if (doneToday) continue;
    if (a.schedule.kind !== "free") {
      if (isDue(idx, a, today)) push({ id: `due-${a.id}`, kind: "due", act: a });
      continue;
    }
    // 随心活动：根据历史规律推测
    const ds = idx.datesByAct.get(a.id) ?? [];
    if (ds.length < 4) continue;
    const since = diffDays(today, ds[0]);
    if (since >= 21) {
      const w = wd(today);
      let hit = 0;
      let seenWeeks = 0;
      for (let i = 1; i <= 8; i++) {
        const d = addDays(weekStart(today), -7 * i + w);
        if (d < ds[0]) break;
        seenWeeks++;
        if (countOn(idx, a.id, d) > 0) hit++;
      }
      if (seenWeeks >= 4 && hit / seenWeeks >= 0.6) {
        push({ id: `due-${a.id}`, kind: "due", act: a, inferred: true });
        continue;
      }
    }
    const gaps: number[] = [];
    for (let i = 1; i < ds.length; i++) gaps.push(diffDays(ds[i], ds[i - 1]));
    const since2 = diffDays(today, ds[ds.length - 1]);
    if (since2 >= Math.max(5, median(gaps) * 2.2)) push({ id: `gap-${a.id}`, kind: "gap", act: a, n: since2 });
  }

  for (const p of overall.ahead) push({ id: `high-${p.act.id}`, kind: "high", act: p.act, n: Math.max(1, Math.round(p.actual - p.expected)) });

  const order: Record<ReminderKind, number> = { low: 0, due: 1, high: 2, gap: 3 };
  // BUG-20:同一活动最多一条提醒,按 low < due < high < gap 的优先级先到先得
  const seen = new Set<string>();
  return out
    .sort((a, b) => order[a.kind] - order[b.kind])
    .filter((r) => (seen.has(r.act.id) ? false : (seen.add(r.act.id), true)))
    .slice(0, 8);
}

/* ───────── 趋势预测 ───────── */

/** 加权线性回归 + 指数平滑 的混合预测（非负） */
export function forecast(series: number[], steps: number): number[] {
  const n = series.length;
  if (!n) return Array(steps).fill(0);
  const mean = series.reduce((a, b) => a + b, 0) / n;
  if (n < 3) return Array(steps).fill(mean);
  const s = series.slice(-8);
  const m = s.length;
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  s.forEach((y, i) => {
    const w = i + 1;
    sw += w;
    sx += w * i;
    sy += w * y;
    sxx += w * i * i;
    sxy += w * i * y;
  });
  const den = sw * sxx - sx * sx;
  const sm = s.reduce((a, b) => a + b, 0) / m;
  let b = den ? (sw * sxy - sx * sy) / den : 0;
  b = Math.max(-0.3 * sm, Math.min(0.3 * sm, b));
  const a = sy / sw - (b * sx) / sw;
  let ema = s[0];
  for (const y of s) ema = 0.5 * y + 0.5 * ema;
  return Array.from({ length: steps }, (_, k) => Math.max(0, 0.5 * (a + b * (m + k)) + 0.5 * ema));
}

/** 近 N 个完整周期 + 本周期至今，已去掉首次记录之前的空白周期 */
export function seriesFor(
  starts: string[], // 升序，含当前周期（最后一个）
  first: string | null,
  g: Gran,
  value: (from: string, to: string) => number
) {
  const vals = starts.map((s) => value(s, pEnd(s, g)));
  let skip = 0;
  if (first) {
    const fp = pStart(first, g);
    skip = starts.findIndex((s) => s >= fp);
    if (skip < 0) skip = starts.length;
  } else skip = starts.length;
  return { vals, skip };
}

/** 预测拟合用的序列:首条记录落在周期中途时,该不完整周期会把趋势拉偏,剔除;至少 2 个完整周期才预测 */
export function fitSeries(completed: number[], first: string | null, g: Gran, windowStart: string) {
  // 首周期早于图表窗口时,completed 里第一项本来就是完整周期,不能剔
  const partial = !!first && pStart(first, g) !== first && pStart(first, g) >= windowStart;
  const fit = partial ? completed.slice(1) : completed;
  return { fit, ready: fit.length >= 2 };
}

export function weekdayTotals(idx: Index, today: string, weeks = 12) {
  const from = addDays(weekStart(today), -7 * (weeks - 1));
  const out = Array(7).fill(0) as number[];
  for (const [d, ls] of idx.logsByDate) {
    if (d < from || d > today) continue;
    out[wd(d)] += ls.length;
  }
  return out;
}

export function streakOf(idx: Index, actId: string, today: string) {
  const ds = new Set(idx.datesByAct.get(actId) ?? []);
  let d = ds.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (ds.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const monthGrid = (anchor: string) => {
  const first = monthStart(anchor);
  const start = weekStart(first);
  const weeks = Math.ceil((wd(first) + daysInMonth(first)) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
};
