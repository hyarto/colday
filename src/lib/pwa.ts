/* PWA：Service Worker、清单兜底、安装提示、更新与离线状态 */

import { useSyncExternalStore } from "react";
import { KEYS, safeGet, safeSet } from "./storage";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();

export const canInstall = () => !!deferred;

/** iOS/iPadOS 从不触发 beforeinstallprompt,只能手动「分享 → 添加到主屏幕」(BUG-07) */
export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
/** 已经以独立 App 方式运行(已安装) */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export const onInstallChange = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const r = await deferred.userChoice;
  deferred = null;
  listeners.forEach((f) => f());
  return r.outcome === "accepted";
}

let started = false;
export function setupPWA() {
  if (started) return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    listeners.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((f) => f());
  });

  // 若只部署了单个 index.html（清单文件缺失），用内联清单兜底
  fetch("/manifest.webmanifest", { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error("no manifest");
    })
    .catch(() => {
      const svg =
        "data:image/svg+xml," +
        encodeURIComponent(
          `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='#ffd23f'/><rect x='22' y='24' width='56' height='54' rx='9' fill='#fff' stroke='#2b2a33' stroke-width='4'/><rect x='22' y='24' width='56' height='16' rx='9' fill='#ff7a70' stroke='#2b2a33' stroke-width='4'/><circle cx='38' cy='56' r='5' fill='#4ed8a8'/><circle cx='50' cy='56' r='5' fill='#55b8ff'/><circle cx='62' cy='56' r='5' fill='#a78bfa'/></svg>`
        );
      const m = {
        name: "ColDay 彩日",
        short_name: "ColDay",
        start_url: location.href.split("#")[0],
        display: "standalone",
        background_color: "#fff8e8",
        theme_color: "#ffd23f",
        icons: [{ src: svg, sizes: "any", type: "image/svg+xml", purpose: "any" }],
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: "application/manifest+json" }));
      let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "manifest";
        document.head.appendChild(link);
      }
      link.href = url;
    });

  void setupUpdates();
}

/* ───────────── 更新 / 离线 ─────────────
 * 流程：SW 在后台下载新版本 → waiting（已完整缓存，断网也不会丢）→ 用户点「更新」→ skipWaiting → controllerchange → 刷新。
 */

export type UpdatePhase =
  | "unsupported" // 浏览器/环境不支持（file://、预览 iframe 等）
  | "idle" // 还没检查过
  | "checking" // 正在检查
  | "downloading" // 新版本下载中
  | "ready" // 新版本已下载完，等待应用
  | "uptodate" // 已是最新
  | "error"; // 检查/下载失败（多半是断网），稍后自动重试

export interface UpdateState {
  phase: UpdatePhase;
  /** 当前运行的版本（构建哈希） */
  current: string | null;
  /** 已下载、等待应用的版本 */
  next: string | null;
  /** 已完整缓存，断网可用 */
  offlineReady: boolean;
  /** 浏览器已授予持久存储（缓存不会被清理） */
  persisted: boolean | null;
  online: boolean;
  checkedAt: number | null;
  error?: string;
}

const supported = () => typeof navigator !== "undefined" && "serviceWorker" in navigator && location.protocol !== "file:";

let state: UpdateState = {
  phase: "idle",
  current: null,
  next: null,
  offlineReady: false,
  persisted: null,
  online: true,
  checkedAt: null,
};
const subs = new Set<() => void>();
let since = Date.now();
const phaseSince = () => since;
const emit = (p: Partial<UpdateState>) => {
  if (p.phase && p.phase !== state.phase) since = Date.now();
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
const SERVER_STATE: UpdateState = state;

export const getUpdateState = () => state;
export const onUpdateChange = (fn: () => void) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};
export function useUpdate(): UpdateState {
  return useSyncExternalStore(onUpdateChange, getUpdateState, () => SERVER_STATE);
}

let reg: ServiceWorkerRegistration | null = null;
let hadController = false;
let reloading = false;
let lastAuto = 0;

function askVersion(sw: ServiceWorker | null | undefined): Promise<string | null> {
  if (!sw) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(null), 2500);
    ch.port1.onmessage = (e) => {
      clearTimeout(t);
      resolve((e.data as { build?: string })?.build ?? null);
    };
    try {
      sw.postMessage({ type: "GET_VERSION" }, [ch.port2]);
    } catch {
      clearTimeout(t);
      resolve(null);
    }
  });
}

async function refreshVersions() {
  if (!reg) return;
  const [cur, nxt] = await Promise.all([askVersion(navigator.serviceWorker.controller ?? reg.active), askVersion(reg.waiting)]);
  emit({ current: cur ?? state.current, next: reg.waiting ? nxt : null, offlineReady: !!(reg.active || navigator.serviceWorker.controller) });
}

/* 阶段永远从 registration 的真实状态推导，避免「事件漏了/顺序不对 → 一直停在下载中/检查中」 */
const CHECK_TIMEOUT = 20000;
const DOWNLOAD_TIMEOUT = 3 * 60 * 1000;
let watchdog: ReturnType<typeof setTimeout> | null = null;
const tracked = new WeakSet<ServiceWorker>();

function armWatchdog() {
  if (watchdog) clearTimeout(watchdog);
  watchdog = setTimeout(() => {
    watchdog = null;
    if (state.phase === "downloading" || state.phase === "checking") {
      emit({ phase: "error", error: "下载超时，稍后自动重试" });
    }
  }, DOWNLOAD_TIMEOUT);
}
function clearWatchdog() {
  if (watchdog) clearTimeout(watchdog);
  watchdog = null;
}

/** 按 registration 实际情况更新阶段。busyIsDone：检查已结束，若仍在 checking/downloading 但没有任何进行中的安装 → 视为已是最新 */
function reconcile(failed = false) {
  if (!reg) return;
  const ctl = !!navigator.serviceWorker.controller;
  if (reg.waiting && ctl) {
    clearWatchdog();
    emit({ phase: "ready", error: undefined });
  } else if (reg.installing) {
    watch(reg.installing);
    if (state.phase !== "downloading") armWatchdog();
    emit({ phase: "downloading", error: undefined });
  } else if (state.phase === "downloading" || state.phase === "checking") {
    clearWatchdog();
    if (failed) emit({ phase: "error", error: navigator.onLine ? "下载失败，稍后重试" : "离线中" });
    else emit({ phase: "uptodate", error: undefined });
  }
  void refreshVersions();
}

function watch(sw: ServiceWorker) {
  if (tracked.has(sw)) return;
  tracked.add(sw);
  sw.addEventListener("statechange", () => {
    // redundant = 安装失败（多半是下载一半断网）：旧版本不受影响，下载过的文件保留，下次接着补
    reconcile(sw.state === "redundant" && !reg?.waiting);
  });
}

async function setupUpdates() {
  emit({ online: navigator.onLine });
  window.addEventListener("online", () => {
    emit({ online: true });
    void checkForUpdate(true);
  });
  window.addEventListener("offline", () => emit({ online: false }));

  try {
    const t = Number(safeGet(KEYS.updateChecked));
    if (t) emit({ checkedAt: t });
  } catch {
    /* ignore */
  }

  if (!supported()) {
    emit({ phase: "unsupported" });
    return;
  }

  // 请求持久存储，防止浏览器在空间紧张时清掉离线缓存
  try {
    if (navigator.storage?.persist) {
      const already = await navigator.storage.persisted?.();
      emit({ persisted: already || (await navigator.storage.persist()) });
    }
  } catch {
    /* ignore */
  }

  hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // 首次安装 claim 不刷新；真正换版本时所有窗口一起刷新，避免旧页面请求到已清理的旧文件
    if (!hadController) {
      hadController = true;
      void refreshVersions();
      return;
    }
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  const register = async () => {
    try {
      reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    } catch {
      emit({ phase: "unsupported" });
      return;
    }
    reg.addEventListener("updatefound", () => reconcile());
    reconcile();
    void refreshVersions();
    void navigator.serviceWorker.ready.then(() => refreshVersions());

    // 自动检查：启动后、回到前台、每 30 分钟（至少间隔 10 分钟）
    setTimeout(() => void checkForUpdate(true), 3000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void checkForUpdate(true);
    });
    setInterval(() => void checkForUpdate(true), 30 * 60 * 1000);
  };

  if (document.readyState === "complete") void register();
  else window.addEventListener("load", () => void register(), { once: true });
}

/** 检查更新。auto=true 为后台自动检查（节流、静默）；手动检查会给出明确状态。 */
export async function checkForUpdate(auto = false): Promise<void> {
  if (!reg) return;
  const stale = Date.now() - phaseSince() > DOWNLOAD_TIMEOUT;
  if (state.phase === "checking" && !stale) return;
  // 正在下载（且 SW 确实还在 installing）时不重复检查；否则（卡住的假「下载中」）允许重新检查
  if (state.phase === "downloading" && reg.installing && !stale) return;
  if (auto && Date.now() - lastAuto < 10 * 60 * 1000) return;
  if (!navigator.onLine) {
    if (!auto) emit({ phase: state.phase === "ready" ? "ready" : "error", error: "离线中" });
    return;
  }
  if (auto) lastAuto = Date.now();
  const keep = state.phase === "ready";
  if (!auto && !keep) emit({ phase: "checking", error: undefined });
  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, rej) => {
      timer = setTimeout(() => rej(new Error("timeout")), CHECK_TIMEOUT);
    });
    try {
      await Promise.race([reg.update(), timeout]);
    } finally {
      clearTimeout(timer);
    }
    const now = Date.now();
    try {
      safeSet(KEYS.updateChecked, String(now));
    } catch {
      /* ignore */
    }
    emit({ checkedAt: now });
    // 以 registration 的真实状态收尾：有 waiting → ready；有 installing → downloading；否则 → 已是最新
    if (state.phase === "checking") emit({ phase: "uptodate" });
    reconcile();
  } catch (e) {
    const timedOut = e instanceof Error && e.message === "timeout";
    if (!keep && (!auto || state.phase === "checking")) emit({ phase: auto ? "idle" : "error", error: timedOut ? "检查超时" : "网络不通" });
    else if (state.phase === "checking") emit({ phase: "idle" });
  }
}

/** 应用已下载好的新版本（会刷新页面）。 */
export function applyUpdate(): boolean {
  const w = reg?.waiting;
  if (!w) return false;
  w.postMessage({ type: "SKIP_WAITING" });
  return true;
}
