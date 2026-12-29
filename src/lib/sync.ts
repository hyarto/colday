import type { DB, Stamped, SyncConfig } from "@/types";
import { fixActivityColors } from "./palette";

export const HUB_DIRECT = "https://huggingface.co";
export const HUB_MIRROR = "https://hf-mirror.com";
export const REMOTE_FILE = "colday.json";

export class SyncError extends Error {
  code: "token" | "network" | "http" | "format" | "relay";
  constructor(code: SyncError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export function errText(e: unknown): string {
  if (e instanceof SyncError) return e.message;
  if (e instanceof TypeError) return "网络不通（浏览器连不上，试试「中转」或检查网络）";
  if (e instanceof Error) {
    const sc = (e as { statusCode?: number }).statusCode;
    const m = /status (\d{3})/.exec(e.message) ?? (sc ? [e.message, String(sc)] : null);
    if (m) {
      const c = Number(m[1]);
      if (c === 401 || c === 403) return "Token 没有写入权限";
      if (c === 404) return "找不到桶/仓库，请检查名称与权限";
      if (c === 429) return "请求太频繁，稍后再试";
      return `服务器返回 ${c}`;
    }
    return e.message.slice(0, 100);
  }
  return "同步失败";
}

const HF_HOST = /^(?:[a-z0-9-]+\.)*(?:huggingface\.co|hf\.co)$/i;
const RELAY = "/api/hf/";

/**
 * 统一的 fetch：中转模式下把所有 HF 域名（含 xet CAS / 下载桥）改写到同源 /api/hf/<host>/…，
 * 并检查响应是否真的来自中转（静态托管没有中转时给出明确错误，而不是莫名其妙的 404）。
 * `base` 仅用于 Node 测试（浏览器里留空即同源）。
 */
/** 单个请求的超时（只覆盖到响应头；读 body 的卡死由 runSync 的总超时兜底） */
export const REQUEST_TIMEOUT = 30000;

function timed(raw: typeof fetch, ms = REQUEST_TIMEOUT): typeof fetch {
  return async (input, init) => {
    const ctl = new AbortController();
    let hit = false;
    const t = setTimeout(() => {
      hit = true;
      ctl.abort();
    }, ms);
    const outer = init?.signal;
    if (outer) {
      if (outer.aborted) ctl.abort();
      else outer.addEventListener("abort", () => ctl.abort(), { once: true });
    }
    try {
      return await raw(input, { ...init, signal: ctl.signal });
    } catch (e) {
      if (hit) throw new SyncError("network", "连接超时（网络太慢或不通）");
      throw e;
    } finally {
      clearTimeout(t);
    }
  };
}

export function makeFetch(cfg: SyncConfig, base = ""): typeof fetch {
  if (cfg.endpoint !== "relay") return timed((i, init) => fetch(i, init));
  const rewrite = (u: string) => {
    const m = /^https:\/\/([^/?#]+)(.*)$/i.exec(u);
    return m && HF_HOST.test(m[1]) ? `${base}${RELAY}${m[1]}${m[2] || "/"}` : u;
  };
  const check = async (p: Promise<Response>) => {
    const res = await p;
    if (res.headers.get("x-colday-relay")) {
      if (res.status === 502) throw new SyncError("network", "服务器访问 Hugging Face 失败（中转所在机房也连不上）");
      if (res.status === 504) throw new SyncError("network", "中转访问 Hugging Face 超时");
      if (res.status === 429) throw new SyncError("network", "同步请求太频繁,请稍后再试");
      return res;
    }
    // 没带标识：多半是静态托管里没有 /api/hf
    if (res.url.includes(RELAY) && (res.status === 404 || res.status === 405 || res.headers.get("content-type")?.includes("text/html")))
      throw new SyncError("relay", "当前部署没有同步中转（/api/hf）");
    return res;
  };
  return timed((input, init) => {
    if (typeof input === "string") return check(fetch(rewrite(input), init));
    if (input instanceof URL) return check(fetch(rewrite(input.href), init));
    return check(fetch(new Request(rewrite(input.url), input), init));
  });
}

/** 中转不可用时自动退回直连 */
export async function withFallback<T>(cfg: SyncConfig, fn: (c: SyncConfig) => Promise<T>): Promise<T> {
  try {
    return await fn(cfg);
  } catch (e) {
    if (cfg.endpoint === "relay" && e instanceof SyncError && e.code === "relay") return fn({ ...cfg, endpoint: "direct" });
    throw e;
  }
}

export function hubs(cfg: SyncConfig) {
  const read =
    cfg.endpoint === "direct" || cfg.endpoint === "relay"
      ? HUB_DIRECT
      : cfg.endpoint === "mirror"
        ? HUB_MIRROR
        : (cfg.customUrl || HUB_DIRECT).replace(/\/+$/, "");
  const write = cfg.endpoint === "mirror" && cfg.writeDirect ? HUB_DIRECT : read;
  return { read, write };
}

export const auth = (cfg: SyncConfig) => ({ Authorization: `Bearer ${cfg.token}` });

/** 用 token 查询持有者名，用于默认桶 `持有者/colday` */
export function whoami(cfg: SyncConfig): Promise<string> {
  return withFallback(cfg, whoamiRaw);
}

async function whoamiRaw(cfg: SyncConfig): Promise<string> {
  const f = makeFetch(cfg);
  const { read, write } = hubs(cfg);
  const urls = Array.from(new Set([write, read, HUB_DIRECT]));
  let lastErr: unknown = null;
  for (const u of urls) {
    try {
      const r = await f(`${u}/api/whoami-v2`, { headers: auth(cfg), cache: "no-store" });
      if (r.status === 401 || r.status === 403) throw new SyncError("token", "Token 无效");
      if (!r.ok) continue;
      const j = await r.json();
      if (j?.name) return String(j.name);
    } catch (e) {
      if (e instanceof SyncError) throw e;
      lastErr = e;
    }
  }
  throw lastErr ?? new SyncError("network", "网络不通");
}

function normalize(x: unknown): DB {
  const o = (x ?? {}) as Partial<DB>;
  if (typeof o !== "object" || !o.activities || !o.logs) throw new SyncError("format", "云端数据格式不对");
  return {
    v: 1,
    activities: o.activities ?? {},
    logs: o.logs ?? {},
    expenses: o.expenses ?? {},
    days: o.days ?? {},
    checkins: o.checkins ?? {},
  };
}

export const repoId = (cfg: SyncConfig) => `${cfg.owner}/${cfg.bucket}`;

export function pull(cfg: SyncConfig): Promise<DB | null> {
  return withFallback(cfg, pullRaw);
}

async function pullRaw(cfg: SyncConfig): Promise<DB | null> {
  const f = makeFetch(cfg);
  const { read } = hubs(cfg);
  const url =
    cfg.kind === "bucket"
      ? `${read}/buckets/${repoId(cfg)}/resolve/${REMOTE_FILE}`
      : `${read}/datasets/${repoId(cfg)}/resolve/main/${REMOTE_FILE}`;
  const res = await f(url, { headers: auth(cfg), cache: "no-store" });
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) throw new SyncError("token", "Token 无权访问");
  if (!res.ok) throw new SyncError("http", `读取失败 ${res.status}`);
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return normalize(JSON.parse(text));
  } catch (e) {
    if (e instanceof SyncError) throw e;
    throw new SyncError("format", "云端数据无法解析");
  }
}

const ensured = new Set<string>();

export async function ensureRepo(cfg: SyncConfig, write: string) {
  const key = `${write}|${cfg.kind}|${repoId(cfg)}`;
  if (ensured.has(key)) return;
  const fetch = makeFetch(cfg);
  try {
    if (cfg.kind === "bucket") {
      await fetch(`${write}/api/buckets/${cfg.owner}/${cfg.bucket}`, {
        method: "POST",
        headers: { ...auth(cfg), "Content-Type": "application/json" },
        body: JSON.stringify({ private: true }),
      });
    } else {
      await fetch(`${write}/api/repos/create`, {
        method: "POST",
        headers: { ...auth(cfg), "Content-Type": "application/json" },
        body: JSON.stringify({ type: "dataset", name: cfg.bucket, organization: cfg.owner, private: true }),
      });
    }
  } catch {
    /* 已存在或网络问题，交给后续提交报错 */
  }
  ensured.add(key);
}

function toBase64(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function push(cfg: SyncConfig, db: DB): Promise<void> {
  return withFallback(cfg, pushRaw.bind(null, db));
}

async function pushRaw(db: DB, cfg: SyncConfig): Promise<void> {
  const f = makeFetch(cfg);
  const { write } = hubs(cfg);
  await ensureRepo(cfg, write);
  const body = JSON.stringify(db);
  if (cfg.kind === "bucket") {
    const { commit } = await import("@huggingface/hub");
    await commit({
      repo: { type: "bucket", name: repoId(cfg) },
      accessToken: cfg.token,
      hubUrl: write,
      fetch: f,
      title: "colday sync",
      operations: [
        { operation: "addOrUpdate", path: REMOTE_FILE, content: new Blob([body], { type: "application/json" }) },
      ],
    });
    return;
  }
  const lines =
    JSON.stringify({ key: "header", value: { summary: "colday sync" } }) +
    "\n" +
    JSON.stringify({ key: "file", value: { content: toBase64(body), path: REMOTE_FILE, encoding: "base64" } });
  const res = await f(`${write}/api/datasets/${repoId(cfg)}/commit/main`, {
    method: "POST",
    headers: { ...auth(cfg), "Content-Type": "application/x-ndjson" },
    body: lines,
  });
  if (res.status === 401 || res.status === 403) throw new SyncError("token", "Token 没有写入权限");
  if (!res.ok) throw new SyncError("http", `写入失败 ${res.status}`);
}

/* ───────── 合并：逐条 last-write-wins ───────── */

function mergeMap<T extends Stamped>(a: Record<string, T>, b: Record<string, T>): [Record<string, T>, boolean] {
  let out = a;
  let changed = false;
  for (const k in b) {
    const x = out[k];
    if (!x || b[k].updatedAt > x.updatedAt) {
      if (!changed) out = { ...a };
      out[k] = b[k];
      changed = true;
    }
  }
  return [out, changed];
}

/** 若 b 没有任何更新则返回同一个 a 引用 */
export function mergeDB(a: DB, b: DB): DB {
  const [activities, c1] = mergeMap(a.activities, b.activities);
  const [logs, c2] = mergeMap(a.logs, b.logs);
  const [expenses, c3] = mergeMap(a.expenses, b.expenses);
  const [days, c4] = mergeMap(a.days, b.days);
  const [checkins, c5] = mergeMap(a.checkins ?? {}, b.checkins ?? {});
  if (!(c1 || c2 || c3 || c4 || c5)) return a.checkins ? a : { ...a, checkins };
  return { v: 1, activities: fixActivityColors(activities), logs, expenses, days, checkins };
}

function newerThan(remote: Record<string, Stamped>, merged: Record<string, Stamped>) {
  for (const k in merged) if (!remote[k] || remote[k].updatedAt < merged[k].updatedAt) return true;
  return false;
}

/** 整次同步的总超时：无论哪一步卡住，都会结束（不会让界面一直转圈） */
export const SYNC_TIMEOUT = 90000;
export function syncWithTimeout(cfg: SyncConfig, local: DB, ms = SYNC_TIMEOUT) {
  let t: ReturnType<typeof setTimeout>;
  const guard = new Promise<never>((_, rej) => {
    t = setTimeout(() => rej(new SyncError("network", "同步超时，稍后自动重试")), ms);
  });
  return Promise.race([syncOnce(cfg, local), guard]).finally(() => clearTimeout(t));
}

/** 一次同步的结果摘要(BUG-19:合并不再静默) */
export interface SyncStats {
  pulled: number; // 云端较新、被采用的条目数
  pushed: number; // 本地较新、需上传的条目数
  /** 本地有「上次同步之后」的改动、却被云端更新的版本覆盖了的条目(给人看的名称) */
  overwritten: string[];
  /** 与 overwritten 一一对应的本地版本,用于「用本地版本盖回去」(F-02) */
  lost: LostItem[];
}

export interface LostItem {
  table: keyof Omit<DB, "v">;
  key: string;
  label: string;
  item: Stamped;
}

/** 除 updatedAt 外内容是否一致(一致就不算「被覆盖」,避免噪音) */
const sameContent = (a: Stamped, b: Stamped) => {
  const strip = (x: Stamped) => JSON.stringify(Object.entries(x).filter(([k]) => k !== "updatedAt").sort(([p], [q]) => p.localeCompare(q)));
  return strip(a) === strip(b);
};

type AnyMap = Record<string, Stamped & { deleted?: boolean }>;

/** 对比本地与云端,统计谁赢了;lastSync 之后的本地改动被云端覆盖才算「被覆盖」 */
export function diffStats(local: DB, remote: DB | null, lastSync = 0): SyncStats {
  const st: SyncStats = { pulled: 0, pushed: 0, overwritten: [], lost: [] };
  const actName = (id: string) => (local.activities[id] as { name?: string } | undefined)?.name || "";
  const cols: { key: keyof Omit<DB, "v">; label: (x: Record<string, unknown>) => string }[] = [
    { key: "activities", label: (x) => `活动 ${x.name ?? ""}`.trim() },
    { key: "logs", label: (x) => `${x.date} ${actName(String(x.activityId))}`.trim() },
    { key: "expenses", label: (x) => `${x.date} 记账 ${x.amount ?? ""}`.trim() },
    { key: "days", label: (x) => `${x.date} 日记` },
    { key: "checkins", label: (x) => `${x.date} 天气打卡` },
  ];
  for (const { key, label } of cols) {
    const l = (local[key] ?? {}) as unknown as AnyMap;
    const r = (remote?.[key] ?? {}) as unknown as AnyMap;
    for (const k in l) if (!r[k] || r[k].updatedAt < l[k].updatedAt) st.pushed++;
    for (const k in r) {
      if (l[k] && l[k].updatedAt >= r[k].updatedAt) continue;
      st.pulled++;
      if (lastSync > 0 && l[k] && l[k].updatedAt > lastSync && !l[k].deleted && !sameContent(l[k], r[k])) {
        const text = label(l[k] as unknown as Record<string, unknown>);
        st.overwritten.push(text);
        st.lost.push({ table: key, key: k, label: text, item: l[k] });
      }
    }
  }
  return st;
}

export async function syncOnce(cfg: SyncConfig, local: DB): Promise<{ merged: DB; pushed: boolean; stats: SyncStats }> {
  const remote = await pull(cfg);
  const merged = remote ? mergeDB(local, remote) : local;
  const need =
    !remote ||
    newerThan(remote.activities, merged.activities) ||
    newerThan(remote.logs, merged.logs) ||
    newerThan(remote.expenses, merged.expenses) ||
    newerThan(remote.days, merged.days) ||
    newerThan(remote.checkins ?? {}, merged.checkins ?? {});
  const stats = diffStats(local, remote, cfg.lastSync ?? 0);
  if (need) await push(cfg, merged);
  return { merged, pushed: need, stats };
}

/* ───────── 连接诊断 ───────── */

export interface DiagStep {
  id: "net" | "token" | "bucket" | "read";
  ok: boolean;
  /** 这一步耗时(毫秒) */
  ms?: number;
  /** 简短说明（失败原因 / 结果） */
  note: string;
}

async function probe(cfg: SyncConfig, base = ""): Promise<DiagStep[]> {
  const f = makeFetch(cfg, base);
  const { read } = hubs(cfg);
  const steps: DiagStep[] = [];
  let me = "";
  let t0 = Date.now();
  const add = (st: DiagStep) => {
    steps.push({ ...st, ms: Date.now() - t0 });
    t0 = Date.now();
  };

  try {
    const r = await f(`${read}/api/whoami-v2`, { headers: auth(cfg), cache: "no-store" });
    if (r.status === 401 || r.status === 403) {
      add({ id: "net", ok: true, note: "已连通" });
      add({ id: "token", ok: false, note: "Token 无效或没有权限" });
      return steps;
    }
    if (!r.ok) {
      add({ id: "net", ok: false, note: `服务器返回 ${r.status}` });
      return steps;
    }
    add({ id: "net", ok: true, note: "已连通" });
    me = String((await r.json())?.name ?? "");
    add({ id: "token", ok: !!me, note: me ? `账号 ${me}` : "无法识别账号" });
  } catch (e) {
    add({ id: "net", ok: false, note: errText(e) });
    return steps;
  }

  try {
    const api = cfg.kind === "bucket" ? "buckets" : "datasets";
    const r = await f(`${read}/api/${api}/${cfg.owner || me}/${cfg.bucket}`, { headers: auth(cfg), cache: "no-store" });
    add({
      id: "bucket",
      ok: r.ok,
      note: r.ok ? `${cfg.owner || me}/${cfg.bucket}` : r.status === 404 ? "桶不存在（首次同步会自动创建）" : `服务器返回 ${r.status}`,
    });
  } catch (e) {
    add({ id: "bucket", ok: false, note: errText(e) });
    return steps;
  }

  try {
    const db = await pullRaw({ ...cfg, owner: cfg.owner || me });
    add({ id: "read", ok: true, note: db ? `云端有 ${Object.keys(db.activities).length} 个活动` : "云端还没有数据" });
  } catch (e) {
    add({ id: "read", ok: false, note: errText(e) });
  }
  return steps;
}

/** 依次检查：网络 → Token → 桶 → 读取。中转不可用时自动换直连再测一次。 */
export async function diagnose(cfg: SyncConfig, base = ""): Promise<{ steps: DiagStep[]; usedDirect: boolean }> {
  const steps = await probe(cfg, base);
  const relayDown = cfg.endpoint === "relay" && steps[0]?.id === "net" && !steps[0].ok && /中转/.test(steps[0].note);
  if (relayDown) return { steps: await probe({ ...cfg, endpoint: "direct" }, base), usedDirect: true };
  return { steps, usedDirect: false };
}
