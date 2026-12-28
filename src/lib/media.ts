import { useEffect, useRef, useState } from "react";
import type { Checkin, SyncConfig } from "@/types";
import { auth, ensureRepo, errText, hubs, makeFetch, repoId, SyncError, withFallback } from "./sync";
import { deletePhotos, enforceLimit, gcPhotos, getPhoto, markUp, putPhoto } from "./photoStore";
import { useStore } from "./store";

/* ───────── 编码:长边 ≤960,低质量 WebP(不支持就回退 JPEG) ───────── */

export const MAX_SIDE = 960;
export const QUALITY = 0.6;

export function canvasBlob(c: HTMLCanvasElement, type: string, q: number): Promise<Blob | null> {
  return new Promise((res) => c.toBlob((b) => res(b), type, q));
}

/** 把一帧视频编码成低分辨率照片。`mirror` 为 true 时水平翻转(前置摄像头预览是镜像的,保存默认不翻) */
export async function encodeFrame(
  video: HTMLVideoElement,
  mirror = false
): Promise<{ blob: Blob; w: number; h: number }> {
  const sw = video.videoWidth;
  const sh = video.videoHeight;
  if (!sw || !sh) throw new Error("摄像头还没准备好");
  return encodeSource(video, sw, sh, mirror);
}

/** 从相册图片文件压缩编码为与拍照一致的低分辨率照片 */
export async function encodeImageFile(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = () => rej(new Error("图片无法读取"));
      el.src = url;
    });
    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    if (!sw || !sh) throw new Error("图片尺寸异常");
    return await encodeSource(img, sw, sh, false);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function encodeSource(
  src: CanvasImageSource,
  sw: number,
  sh: number,
  mirror: boolean
): Promise<{ blob: Blob; w: number; h: number }> {
  const k = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const w = Math.round(sw * k);
  const h = Math.round(sh * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("无法处理图片");
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, 0, 0, w, h);
  let blob = await canvasBlob(c, "image/webp", QUALITY);
  if (!blob || blob.type !== "image/webp") blob = await canvasBlob(c, "image/jpeg", QUALITY); // Safari 不支持 WebP 编码
  if (!blob) throw new Error("图片编码失败");
  return { blob, w, h };
}

export const extOf = (mime: string) => (mime === "image/webp" ? "webp" : mime === "image/png" ? "png" : "jpg");
export const photoPath = (date: string, ts: number, mime: string) => `ootd/${date}-${ts}.${extOf(mime)}`;
const mimeOfPath = (p: string) => (p.endsWith(".webp") ? "image/webp" : p.endsWith(".png") ? "image/png" : "image/jpeg");

/* ───────── bucket 读写(复用 sync.ts 的中转/超时/回退) ───────── */

export const syncReady = (c: SyncConfig) => !!(c.enabled && c.token && c.owner && c.bucket);

const OP_TIMEOUT = 120000;
function guard<T>(p: Promise<T>, ms = OP_TIMEOUT): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  const g = new Promise<never>((_, rej) => {
    t = setTimeout(() => rej(new SyncError("network", "照片传输超时")), ms);
  });
  return Promise.race([p, g]).finally(() => clearTimeout(t));
}

function blobToBase64(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
}

async function commitOps(cfg: SyncConfig, ops: ({ op: "put"; path: string; blob: Blob } | { op: "del"; path: string })[]) {
  const f = makeFetch(cfg);
  const { write } = hubs(cfg);
  await ensureRepo(cfg, write);
  if (cfg.kind === "bucket") {
    const { commit } = await import("@huggingface/hub");
    await commit({
      repo: { type: "bucket", name: repoId(cfg) },
      accessToken: cfg.token,
      hubUrl: write,
      fetch: f,
      title: "colday ootd",
      operations: ops.map((o) =>
        o.op === "put"
          ? { operation: "addOrUpdate" as const, path: o.path, content: o.blob }
          : { operation: "delete" as const, path: o.path }
      ),
    });
    return;
  }
  const lines = [JSON.stringify({ key: "header", value: { summary: "colday ootd" } })];
  for (const o of ops) {
    if (o.op === "put") lines.push(JSON.stringify({ key: "file", value: { content: await blobToBase64(o.blob), path: o.path, encoding: "base64" } }));
    else lines.push(JSON.stringify({ key: "deletedFile", value: { path: o.path } }));
  }
  const res = await f(`${write}/api/datasets/${repoId(cfg)}/commit/main`, {
    method: "POST",
    headers: { ...auth(cfg), "Content-Type": "application/x-ndjson" },
    body: lines.join("\n"),
  });
  if (res.status === 401 || res.status === 403) throw new SyncError("token", "Token 没有写入权限");
  if (!res.ok) throw new SyncError("http", `写入失败 ${res.status}`);
}

export const uploadPhoto = (cfg: SyncConfig, path: string, blob: Blob) =>
  guard(withFallback(cfg, (c) => commitOps(c, [{ op: "put", path, blob }])));

export const deleteRemote = (cfg: SyncConfig, path: string) =>
  guard(withFallback(cfg, (c) => commitOps(c, [{ op: "del", path }])));

export async function downloadPhoto(cfg: SyncConfig, path: string): Promise<Blob | null> {
  const run = async (c: SyncConfig): Promise<Blob | null> => {
    const f = makeFetch(c);
    const { read } = hubs(c);
    const url =
      c.kind === "bucket"
        ? `${read}/buckets/${repoId(c)}/resolve/${path}`
        : `${read}/datasets/${repoId(c)}/resolve/main/${path}`;
    const res = await f(url, { headers: auth(c), cache: "no-store" });
    if (res.status === 404) return null;
    if (res.status === 401 || res.status === 403) throw new SyncError("token", "Token 无权访问");
    if (!res.ok) throw new SyncError("http", `读取失败 ${res.status}`);
    const b = await res.blob();
    return b.type ? b : new Blob([b], { type: mimeOfPath(path) });
  };
  return guard(withFallback(cfg, run));
}

/** 丢掉一张打卡的照片:本地缓存 + (已上传的)云端文件。云端删除尽力而为 */
export function discardPhoto(c: Checkin | undefined, cfg: SyncConfig) {
  if (!c?.file) return;
  void deletePhotos([c.file]);
  if (c.up && syncReady(cfg)) void deleteRemote(cfg, c.file).catch(() => {});
}

/* ───────── 回看:一张打卡对应的图片 URL ───────── */

/**
 * 照片 objectURL 内存缓存(引用计数 + LRU)。
 * M33:以前每次挂载都重读 IndexedDB,网格→大图、左右翻页、打开弹层都会先闪一下占位再出图(安卓上尤其明显)。
 */
const URL_CACHE_MAX = 48;
const urlCache = new Map<string, { url: string; refs: number }>();

function touchUrl(key: string) {
  const e = urlCache.get(key);
  if (e) {
    urlCache.delete(key);
    urlCache.set(key, e);
  }
  return e;
}

function trimUrls() {
  for (const [k, e] of urlCache) {
    if (urlCache.size <= URL_CACHE_MAX) break;
    if (e.refs > 0) continue;
    URL.revokeObjectURL(e.url);
    urlCache.delete(k);
  }
}

/** 放进缓存并先解码,保证 <img> 挂上去第一帧就能画出来(解码最多等 400ms) */
async function adoptBlob(key: string, blob: Blob): Promise<void> {
  if (urlCache.has(key)) return;
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  await Promise.race([img.decode?.().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  if (urlCache.has(key)) URL.revokeObjectURL(url);
  else urlCache.set(key, { url, refs: 0 });
}

/** 预读相邻照片(只读本地缓存,不下载) */
export async function prefetchPhoto(key: string | undefined) {
  if (!key || urlCache.has(key)) return;
  const b = await getPhoto(key);
  if (!b) return;
  await adoptBlob(key, b);
  trimUrls();
}

export type PhotoStatus = "none" | "loading" | "ready" | "cloud" | "error";

/**
 * 读本地缓存;没有且 `remote` 为 true 时从 bucket 下载并缓存(再按 300 张上限淘汰)。
 * `remote=false`(网格)只读本地,不会一口气下载几百张。
 */
export function usePhoto(c: Checkin | undefined, remote: boolean): { url: string | null; status: PhotoStatus; err?: string; retry: () => void } {
  const { prefs } = useStore();
  const cfg = prefs.sync;
  const [st, setSt] = useState<{ key: string; url: string | null; status: PhotoStatus; err?: string }>({ key: "", url: null, status: "none" });
  const [tick, setTick] = useState(0);
  const key = c && !c.deleted ? c.file : undefined;
  const up = !!c?.up;

  useEffect(() => {
    let dead = false;
    let held = false;
    if (!key) return;
    const set = (v: Omit<typeof st, "key">) => !dead && setSt({ key, ...v });
    /** 占用缓存条目(卸载时归还) */
    const hold = () => {
      const e = touchUrl(key);
      if (!e || dead) return false;
      e.refs++;
      held = true;
      set({ url: e.url, status: "ready" });
      trimUrls();
      return true;
    };
    (async () => {
      if (hold()) return;
      const local = await getPhoto(key);
      if (local) {
        await adoptBlob(key, local);
        hold();
        return;
      }
      if (!up || !syncReady(cfg)) return set({ url: null, status: up ? "cloud" : "none" });
      if (!remote) return set({ url: null, status: "cloud" });
      set({ url: null, status: "loading" });
      try {
        const b = await downloadPhoto(cfg, key);
        if (!b) return set({ url: null, status: "error", err: "云端找不到这张照片" });
        await putPhoto(key, b, true);
        void enforceLimit();
        await adoptBlob(key, b);
        hold();
      } catch (e) {
        set({ url: null, status: "error", err: errText(e) });
      }
    })();
    return () => {
      dead = true;
      const e = held ? urlCache.get(key) : undefined;
      if (e) e.refs--;
    };
    // cfg 只关心能否访问 bucket 的那几项
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, up, remote, tick, cfg.enabled, cfg.token, cfg.owner, cfg.bucket, cfg.kind, cfg.endpoint]);

  if (!key) return { url: null, status: "none", retry: () => {} };
  const hit = touchUrl(key);
  // 缓存命中:首帧直接出图,不经过占位
  const cur = hit ? { url: hit.url, status: "ready" as PhotoStatus } : st.key === key && st.status !== "ready" ? st : { url: null, status: "loading" as PhotoStatus };
  return { url: cur.url, status: cur.status, err: "err" in cur ? cur.err : undefined, retry: () => setTick((n) => n + 1) };
}

/* ───────── 后台:补传 + 清理(App 里挂一个 <MediaSync/>) ───────── */

export function useMediaSync() {
  const { db, prefs, markCheckinUp, toast } = useStore();
  const cfg = prefs.sync;
  const busy = useRef(false);
  const warned = useRef(false);
  const [online, setOnline] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setOnline(navigator.onLine !== false);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // 启动时:清孤儿照片 + 按 300 上限淘汰
  const gcDone = useRef(false);
  useEffect(() => {
    if (gcDone.current) return;
    gcDone.current = true;
    const valid = new Set<string>();
    for (const c of Object.values(db.checkins ?? {})) if (!c.deleted && c.file) valid.add(c.file);
    void gcPhotos(valid).then(() => enforceLimit()).then((r) => {
      if (r.over > 0 && !warned.current) {
        warned.current = true;
        toast(`本地照片超过上限,${r.over} 张未上传的先保留(开启同步后自动腾出空间)`, "📷");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 补传:同步开着且在线时,把还没 up 的照片逐张传上去
  const pending = Object.values(db.checkins ?? {}).filter((c) => !c.deleted && c.file && !c.up);
  const sig = pending.map((c) => c.file).join("|");
  useEffect(() => {
    if (!sig || !online || !syncReady(cfg) || busy.current) return;
    busy.current = true;
    let failed = false;
    let sent = 0;
    (async () => {
      for (const c of pending) {
        const blob = await getPhoto(c.file!);
        if (!blob) continue;
        try {
          await uploadPhoto(cfg, c.file!, blob);
          await markUp(c.file!);
          markCheckinUp(c.date, c.file!);
          sent++;
        } catch {
          failed = true;
          break;
        }
      }
    })().finally(() => {
      busy.current = false;
      if (failed) setTimeout(() => setRetry((n) => n + 1), 60000); // 一分钟后重试
      else {
        void enforceLimit();
        if (sent > 0) setRetry((n) => n + 1); // 上传期间若又拍了新的,再跑一轮(本轮一张没传就不再触发,避免死循环)
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, online, retry, cfg.enabled, cfg.token, cfg.owner, cfg.bucket, cfg.kind, cfg.endpoint]);
}
