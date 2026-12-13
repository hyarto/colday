/* ColDay service worker —— 由 scripts/gen-sw.mjs 生成，请改 scripts/sw.src.js
 *
 * 设计要点（保证「断网也能用」+「下载过的更新不丢」）：
 * 1. 每个构建一个独立缓存 colday-<BUILD>；安装时把整套文件预缓存进去（HTML 与 JS/CSS 同一版本，不会混用）。
 * 2. 安装是原子的：任何文件失败 → 安装失败 → 旧版本继续工作、什么都不会被删。已下载的文件保留，下次重试只补缺的。
 * 3. 新版本装好后进入 waiting，不自动抢占；页面里用户点「更新」才 skipWaiting（或关掉所有窗口后下次打开自然生效）。
 * 4. 只有新版本「激活」后才清理旧缓存 —— 所以离线时永远有一套完整可用的版本。
 * 5. 导航请求永远返回当前版本缓存里的 "/" 壳（SPA），离线秒开；数据在 localStorage，不依赖网络。
 */
const BUILD = "__BUILD__";
const PRECACHE = __PRECACHE__;
const IMMUTABLE_PREFIX = "__IMMUTABLE_PREFIX__";
const PREFIX = "colday-";
const CACHE = PREFIX + BUILD;
const READY_KEY = "/__colday_ready__";

const isImmutable = (u) => u.startsWith(IMMUTABLE_PREFIX);

// 带超时的下载：网络半死不活时让安装尽快失败（旧版本不受影响，已下载的文件保留，下次重试只补缺的），而不是一直卡在「下载中」
async function fetchT(url, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: "reload", credentials: "same-origin", signal: ctl.signal });
    if (!r.ok) return r;
    // 连 body 一起在超时内读完（防止响应头到了、body 卡住）
    return new Response(await r.arrayBuffer(), { status: r.status, statusText: r.statusText, headers: r.headers });
  } finally {
    clearTimeout(t);
  }
}

async function precache() {
  const cache = await caches.open(CACHE);
  const others = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);

  // 哈希文件（/_next/static/…）内容不可变：优先从旧版本缓存里复制，省流量也支持离线时安装
  const reuse = async (url) => {
    for (const k of others) {
      const hit = await (await caches.open(k)).match(url);
      if (hit) return hit;
    }
    return null;
  };

  const queue = PRECACHE.slice();
  const worker = async () => {
    for (;;) {
      const url = queue.shift();
      if (!url) return;
      if (await cache.match(url)) continue; // 上次中断时已下载好的，不重复下载
      let res = isImmutable(url) ? await reuse(url) : null;
      if (!res) {
        res = await fetchT(url, 45000);
        if (!res.ok) throw new Error("precache failed: " + url + " " + res.status);
      }
      await cache.put(url, res);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await cache.put(READY_KEY, new Response(BUILD));
}

self.addEventListener("install", (e) => {
  // 注意：这里故意不调用 skipWaiting()
  e.waitUntil(precache());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      // 只在自己的缓存完整时才清理别的版本；否则宁可多留
      const ok = await (await caches.open(CACHE)).match(READY_KEY);
      if (ok) await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "SKIP_WAITING") self.skipWaiting();
  else if (d.type === "GET_VERSION") {
    const msg = { type: "VERSION", build: BUILD };
    if (e.ports && e.ports[0]) e.ports[0].postMessage(msg);
    else if (e.source) e.source.postMessage(msg);
  }
});

async function fromCache(req) {
  const c = await caches.open(CACHE);
  const own = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
  if (own) return own;
  // BUG-15:跨版本兜底只允许内容哈希的不可变文件;favicon/icon/manifest 等非哈希文件只认本版本缓存,否则走网络
  return isImmutable(new URL(req.url).pathname) ? caches.match(req) : undefined;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // HF 同步等跨域请求一律直连
  if (url.pathname.startsWith("/api/")) return; // 同步中转绝不缓存
  if (url.pathname === "/sw.js") return;

  // 页面导航：返回本版本的 "/" 壳（SPA），缓存缺失才走网络
  if (req.mode === "navigate") {
    e.respondWith(
      (async () => {
        const c = await caches.open(CACHE);
        const hit = (await c.match("/")) || (await caches.match("/"));
        if (hit) return hit;
        try {
          return await fetch(req);
        } catch {
          return new Response("offline", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
        }
      })()
    );
    return;
  }

  // 其它同源资源：缓存优先；未命中走网络，成功后顺手放进本版本缓存
  e.respondWith(
    (async () => {
      const hit = await fromCache(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      } catch {
        return Response.error();
      }
    })()
  );
});
