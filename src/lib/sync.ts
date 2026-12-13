import type { DB, Stamped, SyncConfig } from "@/types";

export const HUB_DIRECT = "https://huggingface.co";
export const HUB_MIRROR = "https://hf-mirror.com";
export const REMOTE_FILE = "colday.json";

export class SyncError extends Error {
  code: "token" | "network" | "http" | "format";
  constructor(code: SyncError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export function errText(e: unknown): string {
  if (e instanceof SyncError) return e.message;
  if (e instanceof TypeError) return "网络不通";
  if (e instanceof Error) {
    const m = /status (\d{3})/.exec(e.message);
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

export function hubs(cfg: SyncConfig) {
  const read =
    cfg.endpoint === "direct"
      ? HUB_DIRECT
      : cfg.endpoint === "mirror"
        ? HUB_MIRROR
        : (cfg.customUrl || HUB_DIRECT).replace(/\/+$/, "");
  const write = cfg.endpoint === "mirror" && cfg.writeDirect ? HUB_DIRECT : read;
  return { read, write };
}

const auth = (cfg: SyncConfig) => ({ Authorization: `Bearer ${cfg.token}` });

/** 用 token 查询持有者名，用于默认桶 `持有者/colday` */
export async function whoami(cfg: SyncConfig): Promise<string> {
  const { read, write } = hubs(cfg);
  const urls = Array.from(new Set([write, read, HUB_DIRECT]));
  let lastErr: unknown = null;
  for (const u of urls) {
    try {
      const r = await fetch(`${u}/api/whoami-v2`, { headers: auth(cfg), cache: "no-store" });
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
  };
}

const repoId = (cfg: SyncConfig) => `${cfg.owner}/${cfg.bucket}`;

export async function pull(cfg: SyncConfig): Promise<DB | null> {
  const { read } = hubs(cfg);
  const url =
    cfg.kind === "bucket"
      ? `${read}/buckets/${repoId(cfg)}/resolve/${REMOTE_FILE}`
      : `${read}/datasets/${repoId(cfg)}/resolve/main/${REMOTE_FILE}`;
  const res = await fetch(url, { headers: auth(cfg), cache: "no-store" });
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

async function ensureRepo(cfg: SyncConfig, write: string) {
  const key = `${write}|${cfg.kind}|${repoId(cfg)}`;
  if (ensured.has(key)) return;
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

export async function push(cfg: SyncConfig, db: DB): Promise<void> {
  const { write } = hubs(cfg);
  await ensureRepo(cfg, write);
  const body = JSON.stringify(db);
  if (cfg.kind === "bucket") {
    const { commit } = await import("@huggingface/hub");
    await commit({
      repo: { type: "bucket", name: repoId(cfg) },
      accessToken: cfg.token,
      hubUrl: write,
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
  const res = await fetch(`${write}/api/datasets/${repoId(cfg)}/commit/main`, {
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
  if (!(c1 || c2 || c3 || c4)) return a;
  return { v: 1, activities, logs, expenses, days };
}

function newerThan(remote: Record<string, Stamped>, merged: Record<string, Stamped>) {
  for (const k in merged) if (!remote[k] || remote[k].updatedAt < merged[k].updatedAt) return true;
  return false;
}

export async function syncOnce(cfg: SyncConfig, local: DB): Promise<{ merged: DB; pushed: boolean }> {
  const remote = await pull(cfg);
  const merged = remote ? mergeDB(local, remote) : local;
  const need =
    !remote ||
    newerThan(remote.activities, merged.activities) ||
    newerThan(remote.logs, merged.logs) ||
    newerThan(remote.expenses, merged.expenses) ||
    newerThan(remote.days, merged.days);
  if (need) await push(cfg, merged);
  return { merged, pushed: need };
}
