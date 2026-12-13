import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Activity, DB, DayMeta, Expense, Log, Prefs, SyncConfig } from "@/types";
import { todayStr, uid } from "./date";
import { buildIndex, buildReminders, overallPace, type Index, type Overall, type Reminder } from "./stats";
import { emptyDB } from "./seed";
import { errText, mergeDB, syncWithTimeout } from "./sync";

const DB_KEY = "colday:db:v1";
const PREF_KEY = "colday:prefs:v1";

const defaultPrefs = (): Prefs => ({
  layout: "auto",
  currency: "¥",
  welcomed: false,
  theme: "candy",
  bgAnim: true,
  sync: {
    enabled: false,
    token: "",
    endpoint: "relay",
    customUrl: "",
    writeDirect: false,
    owner: "",
    bucket: "colday",
    kind: "bucket",
  },
});

function loadDB(): DB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const o = JSON.parse(raw) as Partial<DB>;
      const db: DB = { ...emptyDB(), ...o, v: 1 };
      // 清理过期墓碑
      const cutoff = Date.now() - 120 * 864e5;
      for (const k of ["activities", "logs", "expenses", "days"] as const) {
        const m = db[k] as Record<string, { deleted?: boolean; updatedAt: number }>;
        for (const id in m) if (m[id].deleted && m[id].updatedAt < cutoff) delete m[id];
      }
      return db;
    }
  } catch {
    /* ignore */
  }
  return emptyDB();
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) {
      const o = JSON.parse(raw) as Partial<Prefs>;
      const d = defaultPrefs();
      const sync = { ...d.sync, ...(o.sync ?? {}) };
      // 旧版默认是直连；从没成功同步过的，迁移到更稳的「中转」
      if (sync.endpoint === "direct" && !sync.lastSync) sync.endpoint = "relay";
      return { ...d, ...o, sync };
    }
  } catch {
    /* ignore */
  }
  return defaultPrefs();
}

export type SyncStatus = "off" | "idle" | "syncing" | "ok" | "error";
export interface Toast {
  id: number;
  text: string;
  emoji: string;
}

export interface Store {
  db: DB;
  prefs: Prefs;
  idx: Index;
  today: string;
  layout: "mobile" | "wide";
  overall: Overall;
  reminders: Reminder[];
  currency: string;
  setPrefs: (p: Partial<Prefs>) => void;
  setSyncCfg: (p: Partial<SyncConfig>) => void;
  tap: (actId: string, date: string) => void;
  setLog: (actId: string, date: string, patch: Partial<Pick<Log, "count" | "note">>) => void;
  saveActivity: (a: Partial<Activity> & Pick<Activity, "name" | "color" | "icon" | "schedule">) => string;
  setArchived: (id: string, archived: boolean) => void;
  deleteActivity: (id: string) => void;
  moveActivity: (id: string, dir: -1 | 1) => void;
  addExpense: (e: Pick<Expense, "date" | "amount" | "cat" | "note">) => void;
  updateExpense: (id: string, patch: Partial<Pick<Expense, "amount" | "cat" | "note" | "date">>) => void;
  removeExpense: (id: string) => void;
  setDay: (date: string, patch: Partial<Pick<DayMeta, "mood" | "note">>) => void;
  replaceDB: (db: DB) => void;
  wipe: () => void;
  sync: { status: SyncStatus; error?: string; run: () => Promise<void> };
  toast: (text: string, emoji?: string) => void;
  toasts: Toast[];
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDB] = useState<DB>(loadDB);
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [today, setToday] = useState(todayStr());
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [rev, setRev] = useState(0);
  const [syncSt, setSyncSt] = useState<{ status: SyncStatus; error?: string }>({ status: "idle" });
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dbRef = useRef(db);
  dbRef.current = db;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  /* 持久化 */
  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      /* quota */
    }
  }, [db]);
  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch {
      /* quota */
    }
  }, [prefs]);

  /* 日期滚动 + 视口 */
  useEffect(() => {
    const tick = () => setToday((t) => (t === todayStr() ? t : todayStr()));
    const iv = setInterval(tick, 20000);
    const onVis = () => document.visibilityState === "visible" && tick();
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  const autoWide = vp.w >= 900 || (vp.w > vp.h && vp.w >= 640 && vp.h < 640);
  const layout: "mobile" | "wide" =
    prefs.layout === "auto" ? (autoWide ? "wide" : "mobile") : prefs.layout === "wide" ? "wide" : "mobile";

  const idx = useMemo(() => buildIndex(db), [db]);
  const overall = useMemo(() => overallPace(idx, today), [idx, today]);
  const reminders = useMemo(() => buildReminders(idx, today, overall), [idx, today, overall]);

  /* 变更辅助 */
  const mutate = useCallback((fn: (d: DB, now: number) => void) => {
    setDB((prev) => {
      const next: DB = {
        v: 1,
        activities: { ...prev.activities },
        logs: { ...prev.logs },
        expenses: { ...prev.expenses },
        days: { ...prev.days },
      };
      fn(next, Date.now());
      return next;
    });
    setRev((r) => r + 1);
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => setPrefsState((s) => ({ ...s, ...p })), []);
  const setSyncCfg = useCallback(
    (p: Partial<SyncConfig>) => setPrefsState((s) => ({ ...s, sync: { ...s.sync, ...p } })),
    []
  );

  const writeLog = (d: DB, now: number, actId: string, date: string, count: number, note?: string) => {
    const id = `${date}|${actId}`;
    const prev = d.logs[id];
    if (count <= 0 && !note) {
      if (prev && !prev.deleted) d.logs[id] = { ...prev, count: 0, note: undefined, deleted: true, updatedAt: now };
      return;
    }
    d.logs[id] = { id, date, activityId: actId, count: count > 0 ? 1 : 0, note, updatedAt: now };
  };

  /** 每天只有“做了 / 没做”：点击切换 */
  const tap = useCallback(
    (actId: string, date: string) =>
      mutate((d, now) => {
        const a = d.activities[actId];
        if (!a) return;
        const cur = d.logs[`${date}|${actId}`];
        const done = !!cur && !cur.deleted && cur.count > 0;
        if (done) writeLog(d, now, actId, date, 0);
        else writeLog(d, now, actId, date, 1, cur && !cur.deleted ? cur.note : undefined);
      }),
    [mutate]
  );

  const setLog = useCallback(
    (actId: string, date: string, patch: Partial<Pick<Log, "count" | "note">>) =>
      mutate((d, now) => {
        const cur = d.logs[`${date}|${actId}`];
        const base = cur && !cur.deleted ? cur : undefined;
        const count = patch.count !== undefined ? Math.min(patch.count, 1) : base?.count ?? 1;
        const note = "note" in patch ? patch.note || undefined : base?.note;
        writeLog(d, now, actId, date, count, note);
      }),
    [mutate]
  );

  const saveActivity = useCallback<Store["saveActivity"]>(
    (a) => {
      const id = a.id ?? "a-" + uid();
      mutate((d, now) => {
        const prev = d.activities[id];
        const order =
          prev?.order ?? Object.values(d.activities).reduce((m, x) => Math.max(m, x.order), -1) + 1;
        d.activities[id] = {
          ...prev,
          ...a,
          id,
          order,
          createdAt: prev?.createdAt ?? a.createdAt ?? todayStr(),
          deleted: false,
          updatedAt: now,
        };
      });
      return id;
    },
    [mutate]
  );

  const setArchived = useCallback(
    (id: string, archived: boolean) =>
      mutate((d, now) => {
        const a = d.activities[id];
        if (a) d.activities[id] = { ...a, archived, updatedAt: now };
      }),
    [mutate]
  );

  const deleteActivity = useCallback(
    (id: string) =>
      mutate((d, now) => {
        const a = d.activities[id];
        if (a) d.activities[id] = { ...a, deleted: true, updatedAt: now };
        for (const k in d.logs) {
          const l = d.logs[k];
          if (l.activityId === id && !l.deleted) d.logs[k] = { ...l, deleted: true, updatedAt: now };
        }
      }),
    [mutate]
  );

  const moveActivity = useCallback(
    (id: string, dir: -1 | 1) =>
      mutate((d, now) => {
        const list = Object.values(d.activities)
          .filter((a) => !a.deleted)
          .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        const i = list.findIndex((a) => a.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        [list[i], list[j]] = [list[j], list[i]];
        list.forEach((a, n) => {
          if (a.order !== n) d.activities[a.id] = { ...a, order: n, updatedAt: now };
        });
      }),
    [mutate]
  );

  const addExpense = useCallback<Store["addExpense"]>(
    (e) =>
      mutate((d, now) => {
        const id = "e-" + uid();
        d.expenses[id] = { id, ...e, note: e.note || undefined, updatedAt: now };
      }),
    [mutate]
  );
  const updateExpense = useCallback<Store["updateExpense"]>(
    (id, patch) =>
      mutate((d, now) => {
        const e = d.expenses[id];
        if (e) d.expenses[id] = { ...e, ...patch, updatedAt: now };
      }),
    [mutate]
  );
  const removeExpense = useCallback(
    (id: string) =>
      mutate((d, now) => {
        const e = d.expenses[id];
        if (e) d.expenses[id] = { ...e, deleted: true, updatedAt: now };
      }),
    [mutate]
  );
  const setDay = useCallback<Store["setDay"]>(
    (date, patch) =>
      mutate((d, now) => {
        const prev = d.days[date];
        const base = prev && !prev.deleted ? prev : undefined;
        d.days[date] = { ...base, id: date, date, ...patch, updatedAt: now };
      }),
    [mutate]
  );

  const replaceDB = useCallback((next: DB) => {
    // 导入：按条目合并（导入的当作较新）
    const now = Date.now();
    const stamp = <T extends { updatedAt: number }>(m: Record<string, T>) => {
      const o: Record<string, T> = {};
      for (const k in m) o[k] = { ...m[k], updatedAt: now };
      return o;
    };
    setDB((prev) =>
      mergeDB(prev, {
        v: 1,
        activities: stamp(next.activities ?? {}),
        logs: stamp(next.logs ?? {}),
        expenses: stamp(next.expenses ?? {}),
        days: stamp(next.days ?? {}),
      })
    );
    setRev((r) => r + 1);
  }, []);

  const wipe = useCallback(() => {
    mutate((d, now) => {
      for (const k of ["activities", "logs", "expenses", "days"] as const) {
        const m = d[k] as Record<string, { deleted?: boolean; updatedAt: number }>;
        for (const id in m) m[id] = { ...m[id], deleted: true, updatedAt: now };
      }
    });
  }, [mutate]);

  /* ───── 同步 ───── */
  const busy = useRef(false);
  const again = useRef(false);
  const lastRun = useRef(0);

  const runSync = useCallback(async (manual = false) => {
    const c = prefsRef.current.sync;
    if (!c.enabled || !c.token || !c.owner || !c.bucket) return;
    // 离线：本地数据照常保存，等网络恢复（online 事件）再同步，不报错
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setSyncSt({ status: "idle" });
      return;
    }
    if (busy.current) {
      again.current = true;
      if (manual) setSyncSt((cur) => (cur.status === "ok" ? { status: "syncing" } : cur));
      return;
    }
    busy.current = true;
    lastRun.current = Date.now();
    // 后台自动同步不转圈（已有状态保持不变）；手动点击或首次/出错后才显示「同步中」
    setSyncSt((cur) => (manual || cur.status !== "ok" ? { status: "syncing" } : cur));
    try {
      const { merged } = await syncWithTimeout(c, dbRef.current);
      setDB((cur) => mergeDB(cur, merged));
      setPrefsState((s) => ({ ...s, sync: { ...s.sync, lastSync: Date.now() } }));
      setSyncSt({ status: "ok" });
    } catch (e) {
      setSyncSt({ status: "error", error: errText(e) });
    } finally {
      busy.current = false;
      if (again.current) {
        again.current = false;
        setTimeout(() => void runSync(), 800);
      }
    }
  }, []);
  const runManual = useCallback(() => runSync(true), [runSync]);

  const syncOn = prefs.sync.enabled && !!prefs.sync.token && !!prefs.sync.owner;

  useEffect(() => {
    if (!syncOn) {
      setSyncSt({ status: "off" });
      return;
    }
    const t = setTimeout(() => void runSync(), rev === 0 ? 300 : 2500);
    return () => clearTimeout(t);
  }, [rev, syncOn, prefs.sync.owner, prefs.sync.bucket, prefs.sync.kind, prefs.sync.endpoint, runSync]);

  useEffect(() => {
    if (!syncOn) return;
    const onVis = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRun.current > 20000) void runSync();
    };
    const onOnline = () => void runSync();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    const iv = setInterval(() => {
      if (document.visibilityState === "visible") void runSync();
    }, 120000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      clearInterval(iv);
    };
  }, [syncOn, runSync]);

  const toast = useCallback((text: string, emoji = "✨") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, emoji }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2200);
  }, []);

  const value: Store = {
    db,
    prefs,
    idx,
    today,
    layout,
    overall,
    reminders,
    currency: prefs.currency,
    setPrefs,
    setSyncCfg,
    tap,
    setLog,
    saveActivity,
    setArchived,
    deleteActivity,
    moveActivity,
    addExpense,
    updateExpense,
    removeExpense,
    setDay,
    replaceDB,
    wipe,
    sync: { status: syncOn ? syncSt.status : "off", error: syncSt.error, run: runManual },
    toast,
    toasts,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
