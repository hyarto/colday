import type { Activity, DB, DayMeta, Expense, Log } from "@/types";
import { addDays, diffDays, dom, wd, weekStart } from "./date";

export const emptyDB = (): DB => ({ v: 1, activities: {}, logs: {}, expenses: {}, days: {} });

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function starterActivities(today: string, now = Date.now()): Activity[] {
  const mk = (i: number, p: Partial<Activity> & Pick<Activity, "id" | "name" | "color" | "icon" | "schedule">): Activity => ({
    multi: false,
    order: i,
    createdAt: today,
    updatedAt: now,
    ...p,
  });
  return [
    mk(0, { id: "a-run", name: "跑步", color: "#ff7a70", icon: { t: "doodle", v: "run" }, schedule: { kind: "weekly", days: [0, 2, 4] } }),
    mk(1, { id: "a-read", name: "阅读", color: "#55b8ff", icon: { t: "doodle", v: "book" }, schedule: { kind: "daily" } }),
    mk(2, { id: "a-plant", name: "浇花", color: "#4ed8a8", icon: { t: "doodle", v: "plant" }, schedule: { kind: "interval", every: 3, anchor: today } }),
    mk(3, { id: "a-yoga", name: "瑜伽", color: "#a78bfa", icon: { t: "emoji", v: "🧘" }, schedule: { kind: "weekly", days: [1, 3] } }),
    mk(4, { id: "a-coffee", name: "咖啡", color: "#ff9f43", icon: { t: "doodle", v: "coffee" }, schedule: { kind: "free" }, multi: true }),
    mk(5, { id: "a-clean", name: "大扫除", color: "#ffd23f", icon: { t: "doodle", v: "sparkle" }, schedule: { kind: "monthly", dates: [1, 15] } }),
  ];
}

/** 约 12 周的示例数据，近期的阅读偏少、跑步偏多，用来展示提醒与趋势 */
export function demoDB(today: string): DB {
  const now = Date.now();
  const db = emptyDB();
  const acts = starterActivities(addDays(today, -84), now);
  acts.forEach((a) => {
    if (a.schedule.kind === "interval") a.schedule = { ...a.schedule, anchor: addDays(today, -84) };
    db.activities[a.id] = a;
  });
  const rnd = mulberry32(20240613);
  const wkStart = weekStart(today);
  const addLog = (date: string, activityId: string, count = 1) => {
    const id = `${date}|${activityId}`;
    const l: Log = { id, date, activityId, count, updatedAt: now };
    db.logs[id] = l;
  };
  let lastPlant: string | null = null;
  for (let i = 84; i >= 0; i--) {
    const d = addDays(today, -i);
    const w = wd(d);
    const recent = i < 21;
    const thisWeek = d >= wkStart;
    const weekend = w >= 5;
    // 跑步
    if ([0, 2, 4].includes(w)) {
      if (rnd() < (thisWeek ? 1 : 0.72)) addLog(d, "a-run");
    } else if (thisWeek && i > 0 && rnd() < 0.8) addLog(d, "a-run");
    // 阅读：越来越少
    const pRead = recent ? 0.62 : 0.88;
    if (i > 0 && !(thisWeek && i <= 4) && rnd() < pRead) addLog(d, "a-read");
    // 浇花
    if (i > 0) {
      const gap = lastPlant ? diffDays(d, lastPlant) : 9;
      if (gap >= 4 || (gap >= 3 && rnd() < 0.8)) {
        addLog(d, "a-plant");
        lastPlant = d;
      }
    }
    // 瑜伽
    if ([1, 3].includes(w) && i > 0 && rnd() < (recent ? 0.35 : 0.7)) addLog(d, "a-yoga");
    // 咖啡
    if (i > 0 && rnd() < 0.78) addLog(d, "a-coffee", 1 + Math.floor(rnd() * (weekend ? 2 : 3)));
    // 大扫除
    if ((dom(d) === 1 || dom(d) === 15) && i > 0 && rnd() < 0.92) addLog(d, "a-clean");

    // 记账
    const exps: [string, number, string][] = [];
    const growth = 1 + (84 - i) / 84 * 0.18;
    exps.push(["food", Math.round((14 + rnd() * 28) * growth), weekend ? "聚餐" : "午饭"]);
    if (rnd() < 0.55) exps.push(["drink", Math.round(12 + rnd() * 18), "奶茶"]);
    if (!weekend && rnd() < 0.8) exps.push(["move", Math.round(4 + rnd() * 8), "地铁"]);
    if (rnd() < (weekend ? 0.3 : 0.08)) exps.push(["shop", Math.round(40 + rnd() * 260), ""]);
    if (weekend && rnd() < 0.35) exps.push(["fun", Math.round(30 + rnd() * 100), "电影"]);
    if (rnd() < 0.04) exps.push(["home", Math.round(30 + rnd() * 120), ""]);
    if (rnd() < 0.03) exps.push(["health", Math.round(20 + rnd() * 60), ""]);
    if (i > 0 || rnd() < 0.5) {
      exps.forEach(([cat, amount, note], k) => {
        const id = `e-${d}-${k}`;
        const e: Expense = { id, date: d, amount, cat, note: note || undefined, updatedAt: now + k };
        db.expenses[id] = e;
      });
    }
    // 心情
    if (i > 0 && rnd() < 0.6) {
      const m: DayMeta = { id: d, date: d, mood: Math.floor(rnd() * rnd() * 4), updatedAt: now };
      db.days[d] = m;
    }
  }
  return db;
}
