import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  useLayoutEffect,
} from "react";
import { useOnChange } from "./hooks";
import { setCustomTheme } from "./themes";
import { persistDB, readSnaps, takeSnapshot, totalEntries } from "./snapshots";
import { parseDB } from "./parseDB";
import type { Activity, Checkin, DB, DayMeta, Expense, Log, Prefs, Stamped, SyncConfig } from "@/types";
import { todayStr, uid } from "./date";
import { buildIndex, buildReminders, overallPace, type Index, type Overall, type Reminder } from "./stats";
import { emptyDB } from "./seed";
import { errText, mergeDB, syncWithTimeout, type SyncStats } from "./sync";
import { fixActivityColors, sanitizeCustomColors } from "./palette";
import { migrateNotes } from "./notes";
import { groupOf, moveGroupOrder } from "./groups";
import { KEYS, readJSON, safeGet, safeRemove, safeSet, writeJSON } from "./storage";

const WIPE_UNDO_MS = 24 * 3600 * 1000;

/** 清空前的快照(撤销用) */
interface Snapshot {
  at: number;
  db: DB;
}
export function wipeSnapshotAt(): number | null {
  const snap = readJSON<Snapshot | null>(KEYS.snap, null);
  return snap && typeof snap.at === "number" && Date.now() - snap.at < WIPE_UNDO_MS ? snap.at : null;
}

/** 清空用的瘦墓碑(BUG-18):只保留同步所需的 id/updatedAt/deleted 与少量索引字段,去掉 name/icon/note 等大字段 */
function tomb<T extends { updatedAt: number }>(x: T, keep: string[], now: number): T {
  const o: Record<string, unknown> = { deleted: true, updatedAt: now };
  for (const k of keep) if (k in x) o[k] = (x as Record<string, unknown>)[k];
  return o as unknown as T;
}

const defaultPrefs = (): Prefs => ({
  layout: "auto",
  currency: "¥",
  welcomed: false,
  theme: "candy",
  bgAnim: true,
  sound: false,
  customColors: [],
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
  const raw = safeGet(KEYS.db);
  if (!raw) return emptyDB();
  try {
    const db = parseDB(raw);
    db.activities = fixActivityColors(db.activities); // M17:颜色统一成 #rrggbb(旧数据/外来数据防御)
    // 清理过期墓碑
    const cutoff = Date.now() - 120 * 864e5;
    for (const k of ["activities", "logs", "expenses", "days", "checkins"] as const) {
      const m = db[k] as Record<string, { deleted?: boolean; updatedAt: number }>;
      for (const id in m) if (m[id].deleted && m[id].updatedAt < cutoff) delete m[id];
    }
    return db;
  } catch {
    // BUG-21:解析失败时,持久化 effect 会用空库覆盖原文 → 先把原文另存;空间不够就丢掉清空快照腾地方
    if (!safeSet(KEYS.corrupt, raw)) {
      safeRemove(KEYS.snap);
      safeSet(KEYS.corrupt, raw);
    }
    safeSet(KEYS.lost, "1");
    return emptyDB();
  }
}

/** F-04:主库整个不见了,但本机还留着快照或「曾经有数据」的标记 */
function detectLost(): void {
  if (safeGet(KEYS.db) != null) return;
  const p = readJSON<Partial<Prefs> | null>(KEYS.prefs, null);
  if (p?.hadData || readSnaps().length) safeSet(KEYS.lost, "1");
}

function loadPrefs(): Prefs {
  try {
    const raw = safeGet(KEYS.prefs);
    if (raw) {
      const o = JSON.parse(raw) as Partial<Prefs>;
      const d = defaultPrefs();
      const sync = { ...d.sync, ...(o.sync ?? {}) };
      // 旧版默认是直连；从没成功同步过的，迁移到更稳的「中转」
      if (sync.endpoint === "direct" && !sync.lastSync) sync.endpoint = "relay";
      return { ...d, ...o, customColors: sanitizeCustomColors(o.customColors), sync };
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
  leaving?: boolean;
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
  moveGroup: (name: string, dir: -1 | 1) => void;
  /** 改组名;空串 = 解散该组;改成已有组名 = 合并 */
  renameGroup: (from: string, to: string) => void;
  addExpense: (e: Pick<Expense, "date" | "amount" | "cat" | "note">) => void;
  updateExpense: (id: string, patch: Partial<Pick<Expense, "amount" | "cat" | "note" | "date">>) => void;
  removeExpense: (id: string) => void;
  setDay: (date: string, patch: Partial<Pick<DayMeta, "mood" | "note">>) => void;
  /** 天气打卡 + OOTD:每天一条,重拍覆盖 */
  saveCheckin: (date: string, data: Omit<Checkin, "id" | "date" | "updatedAt" | "deleted">) => void;
  removeCheckin: (date: string) => void;
  /** 照片上传完成后标记(让别的设备知道可以下载) */
  markCheckinUp: (date: string, file: string) => void;
  replaceDB: (db: DB) => void;
  wipe: () => void;
  /** 24h 内撤销最近一次清空;返回是否成功 */
  undoWipe: () => boolean;
  /** 最近一次同步的摘要(上传/下载/被云端覆盖) */
  syncInfo: (SyncStats & { at: number }) | null;
  /** F-02:把被云端覆盖掉的本地版本盖回去(随后自动推送);返回条数 */
  restoreLost: () => number;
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
  const [db, setDB] = useState<DB>(() => {
    detectLost();
    return loadDB();
  });
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [today, setToday] = useState(todayStr());
  const [vp, setVp] = useState(() => ({ w: typeof window === "undefined" ? 1024 : window.innerWidth, h: typeof window === "undefined" ? 768 : window.innerHeight }));
  const [rev, setRev] = useState(0);
  const [syncSt, setSyncSt] = useState<{ status: SyncStatus; error?: string }>({ status: "idle" });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [syncInfo, setSyncInfo] = useState<(SyncStats & { at: number }) | null>(null);

  setCustomTheme(prefs.custom); // 子组件 themeOf() 之前登记

  const dbRef = useRef(db);
  const prefsRef = useRef(prefs);
  // layout effect:早于任何组件的普通 effect,下面读 ref 的地方拿到的都是本次提交的值
  useLayoutEffect(() => {
    dbRef.current = db;
    prefsRef.current = prefs;
  }, [db, prefs]);

  const toastRef = useRef<(text: string, emoji?: string) => void>(() => {});

  /* 持久化 */
  useEffect(() => {
    if (!persistDB(db)) toastRef.current("存储写入失败,请尽快导出备份", "⚠️");
    else {
      takeSnapshot(db);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 必须等落盘成功才记「有过数据」(丢失找回的依据)
      if (totalEntries(db) > 0) setPrefsState((p) => (p.hadData ? p : { ...p, hadData: true }));
    }
  }, [db]);
  useEffect(() => {
    writeJSON(KEYS.prefs, prefs);
  }, [prefs]);

  /* BUG-22:多开(标签页 + 桌面 PWA)时合并对方的写入,否则后写的一方会整库覆盖先写的 */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      if (e.key === KEYS.prefs) return setPrefsState(loadPrefs());
      if (e.key !== KEYS.db) return;
      try {
        const other = parseDB(e.newValue);
        setDB((cur) => mergeDB(cur, other)); // 对方没有更新的内容时返回原引用,不会来回写
      } catch {
        /* 对方写坏了:保留本窗口数据 */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* 日期滚动 + 视口 */
  useEffect(() => {
    const tick = () => setToday((t) => (t === todayStr() ? t : todayStr()));
    const iv = setInterval(tick, 20000);
    const onVis = () => document.visibilityState === "visible" && tick();
    const onResize = () =>
      setVp((v) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        // M32:部分安卓浏览器弹软键盘会压缩 innerHeight,若因此切换横版布局会把正在输入的页面整个重挂(闪屏+键盘收起)
        const el = document.activeElement;
        if (w === v.w && h < v.h && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return v;
        return w === v.w && h === v.h ? v : { w, h };
      });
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
        checkins: { ...(prev.checkins ?? {}) },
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
          prev?.order ?? Object.values(d.activities).reduce((m, x) => Math.max(m, x.order ?? -1), -1) + 1;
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
        if (i < 0) return;
        // 列表按组分节展示,所以只和同组的相邻项交换
        let j = i + dir;
        while (list[j] && groupOf(list[j]) !== groupOf(list[i])) j += dir;
        if (!list[j]) return;
        [list[i], list[j]] = [list[j], list[i]];
        list.forEach((a, n) => {
          if (a.order !== n) d.activities[a.id] = { ...a, order: n, updatedAt: now };
        });
      }),
    [mutate]
  );

  const moveGroup = useCallback(
    (name: string, dir: -1 | 1) =>
      mutate((d, now) => {
        const list = Object.values(d.activities)
          .filter((a) => !a.deleted)
          .sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        moveGroupOrder(list, name, dir)?.forEach((a, n) => {
          if (a.order !== n) d.activities[a.id] = { ...a, order: n, updatedAt: now };
        });
      }),
    [mutate]
  );

  const renameGroup = useCallback(
    (from: string, to: string) =>
      mutate((d, now) => {
        const next = groupOf({ group: to }) || undefined;
        if (!from || next === from) return;
        for (const a of Object.values(d.activities)) {
          if (!a.deleted && groupOf(a) === from) d.activities[a.id] = { ...a, group: next, updatedAt: now };
        }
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

  const saveCheckin = useCallback<Store["saveCheckin"]>(
    (date, data) =>
      mutate((d, now) => {
        d.checkins[date] = { ...data, id: date, date, updatedAt: now };
      }),
    [mutate]
  );
  const removeCheckin = useCallback(
    (date: string) =>
      mutate((d, now) => {
        const c = d.checkins[date];
        if (c) d.checkins[date] = tomb(c, ["id", "date", "ts"], now);
      }),
    [mutate]
  );
  const markCheckinUp = useCallback(
    (date: string, file: string) =>
      mutate((d, now) => {
        const c = d.checkins[date];
        // 只在还是同一张照片时标记(上传期间用户可能已经重拍)
        if (c && !c.deleted && c.file === file && !c.up) d.checkins[date] = { ...c, up: true, updatedAt: now };
      }),
    [mutate]
  );

  const replaceDB = useCallback((next: DB) => {
    // 导入：按条目合并（导入的当作较新）
    const now = Date.now();
    takeSnapshot(dbRef.current, true);
    const stamp = <T extends { updatedAt: number }>(m: Record<string, T>) => {
      const o: Record<string, T> = {};
      // 备份里的删除标记不参与:否则重新盖章后会把现在还在的记录删掉
      for (const k in m) if (!(m[k] as { deleted?: boolean }).deleted) o[k] = { ...m[k], updatedAt: now };
      return o;
    };
    setDB((prev) =>
      mergeDB(prev, {
        v: 1,
        activities: stamp(next.activities ?? {}),
        logs: stamp(next.logs ?? {}),
        expenses: stamp(next.expenses ?? {}),
        days: stamp(next.days ?? {}),
        checkins: stamp(next.checkins ?? {}),
      })
    );
    setRev((r) => r + 1);
  }, []);

  const wipe = useCallback(() => {
    // BUG-18:① 先把当前数据存成快照 ② 墓碑瘦身 ③ 记录 wipedAt,24h 内可撤销
    const saved = writeJSON(KEYS.snap, { at: Date.now(), db: dbRef.current } satisfies Snapshot);
    mutate((d, now) => {
      const keep = {
        activities: ["id", "order", "createdAt"],
        logs: ["id", "date", "activityId", "count"],
        expenses: ["id", "date"],
        days: ["id", "date"],
        checkins: ["id", "date", "ts"],
      } as const;
      for (const k of ["activities", "logs", "expenses", "days", "checkins"] as const) {
        const m = d[k] as Record<string, { deleted?: boolean; updatedAt: number }>;
        for (const id in m) m[id] = tomb(m[id], [...keep[k]], now);
      }
    });
    setPrefsState((p) => ({ ...p, wipedAt: saved ? Date.now() : undefined }));
    if (!saved) safeRemove(KEYS.snap);
  }, [mutate]);

  const undoWipe = useCallback(() => {
    const snap = readJSON<Snapshot | null>(KEYS.snap, null);
    if (!snap || Date.now() - snap.at >= WIPE_UNDO_MS) return false;
    replaceDB(snap.db); // 快照条目按「现在」重新盖章,压过清空时的墓碑;清空之后新建的数据保留
    safeRemove(KEYS.snap);
    setPrefsState((p) => ({ ...p, wipedAt: undefined }));
    return true;
  }, [replaceDB]);

  const lostList = syncInfo?.lost;
  const restoreLost = useCallback(() => {
    const list = lostList ?? [];
    if (!list.length) return 0;
    takeSnapshot(dbRef.current, true);
    mutate((d, now) => {
      for (const { table, key, item } of list) (d[table] as Record<string, Stamped>)[key] = { ...item, updatedAt: now };
    });
    setSyncInfo((p) => (p ? { ...p, lost: [], overwritten: [] } : p));
    return list.length;
  }, [lostList, mutate]);

  // M19:历史活动备注 → 每日综合备注(有活动备注才会动;同步下来旧数据时也会再跑一次)
  useEffect(() => {
    if (!migrateNotes(db, 0)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 迁移要盖当前时间戳,不能放进渲染期
    setDB((cur) => migrateNotes(cur, Date.now()) ?? cur);
    setRev((r) => r + 1);
  }, [db]);

  // 过期的清空快照直接丢掉,释放存储
  useEffect(() => {
    if (!wipeSnapshotAt()) safeRemove(KEYS.snap);
  }, []);

  /* ───── 同步 ───── */
  const busy = useRef(false);
  const again = useRef(false);
  const lastRun = useRef(0);

  const rerun = useRef<() => void>(() => {});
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
    const startedAt = Date.now();
    lastRun.current = startedAt;
    // 后台自动同步不转圈（已有状态保持不变）；手动点击或首次/出错后才显示「同步中」
    setSyncSt((cur) => (manual || cur.status !== "ok" ? { status: "syncing" } : cur));
    try {
      const { merged, stats } = await syncWithTimeout(c, dbRef.current);
      setDB((cur) => mergeDB(cur, merged));
      // 被覆盖清单跨轮累积,否则两分钟后的后台同步就把它刷没了
      setSyncInfo((prev) => {
        const fresh = new Set(stats.lost.map((x) => `${x.table}|${x.key}`));
        const lost = [...(prev?.lost ?? []).filter((x) => !fresh.has(`${x.table}|${x.key}`)), ...stats.lost];
        return { ...stats, lost, overwritten: lost.map((x) => x.label), at: Date.now() };
      });
      // BUG-19:本地未同步的改动被云端较新的版本覆盖时,明确告诉用户
      if (stats.overwritten.length > 0) toastRef.current(`${stats.overwritten.length} 条改动被云端更新覆盖(设置 → 同步可查看)`, "⚠️");
      setPrefsState((s) => ({ ...s, sync: { ...s.sync, lastSync: startedAt } }));
      setSyncSt({ status: "ok" });
    } catch (e) {
      setSyncSt({ status: "error", error: errText(e) });
    } finally {
      busy.current = false;
      if (again.current) {
        again.current = false;
        setTimeout(() => rerun.current(), 800);
      }
    }
  }, []);
  useLayoutEffect(() => {
    rerun.current = () => void runSync();
  }, [runSync]);
  const runManual = useCallback(() => runSync(true), [runSync]);

  const syncOn = prefs.sync.enabled && !!prefs.sync.token && !!prefs.sync.owner;

  // 关掉同步时丢掉上次的 ok/error,重新开启后从头显示「同步中」
  useOnChange(syncOn, () => setSyncSt({ status: "idle" }));

  useEffect(() => {
    if (!syncOn) return;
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
    setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 2000);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2200);
  }, []);
  useLayoutEffect(() => {
    toastRef.current = toast;
  }, [toast]);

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
    moveGroup,
    renameGroup,
    addExpense,
    updateExpense,
    removeExpense,
    setDay,
    saveCheckin,
    removeCheckin,
    markCheckinUp,
    replaceDB,
    wipe,
    undoWipe,
    syncInfo,
    restoreLost,
    sync: { status: syncOn ? syncSt.status : "off", error: syncOn ? syncSt.error : undefined, run: runManual },
    toast,
    toasts,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
