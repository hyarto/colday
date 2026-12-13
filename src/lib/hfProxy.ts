/**
 * Hugging Face 同源中转（反向代理）。Node 路由与 Cloudflare Worker 共用。
 * 约定：  /api/hf/<host>/<path...>  →  https://<host>/<path...>
 * 浏览器只访问自己的域名，没有 CORS，也不用直连被墙的 huggingface.co。
 * 只放行 HF 自己的域名（含 xet 的 CAS / bridge 域名），不是开放代理。
 */

export const HF_PROXY_PREFIX = "/api/hf/";

const HOST_OK = /^(?:[a-z0-9-]+\.)*(?:huggingface\.co|hf\.co)$/i;

const DROP_REQ = new Set([
  "host",
  "origin",
  "referer",
  "cookie",
  "connection",
  "content-length",
  "accept-encoding",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-real-ip",
  "forwarded",
]);

const DROP_RES = new Set(["content-encoding", "content-length", "transfer-encoding", "connection", "set-cookie", "alt-svc"]);

/** 同步只需要读文件 + commit(POST);PUT 留给 xet/LFS 预签名上传,PATCH/DELETE 一律拒绝 */
const METHOD_OK = new Set(["GET", "HEAD", "POST", "PUT", "OPTIONS"]);
/** 上游等响应头的超时(BUG-06) */
const UPSTREAM_TIMEOUT_MS = 60_000;
/** 每 IP 每分钟最多请求数(BUG-05);一次完整同步约 10~30 个请求 */
const RATE_LIMIT = 240;
const RATE_WINDOW_MS = 60_000;

function fail(status: number, msg: string, extra?: Record<string, string>) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-colday-relay": "1", ...extra },
  });
}

/** 只放行本站页面发来的请求:Origin 与本站一致,或浏览器声明 Sec-Fetch-Site: same-origin,或 Referer 属于本站 */
function sameOrigin(req: Request, url: URL): boolean {
  const hosts = new Set(
    [url.host, req.headers.get("host"), req.headers.get("x-forwarded-host")]
      .filter((h): h is string => !!h)
      .map((h) => h.split(",")[0].trim().toLowerCase())
  );
  const hostOf = (u: string) => {
    try {
      return new URL(u).host.toLowerCase();
    } catch {
      return null;
    }
  };
  const origin = req.headers.get("origin");
  if (origin) {
    const h = hostOf(origin);
    return !!h && hosts.has(h);
  }
  if (req.headers.get("sec-fetch-site") === "same-origin") return true;
  const ref = req.headers.get("referer");
  if (ref) {
    const h = hostOf(ref);
    return !!h && hosts.has(h);
  }
  return false; // curl 等非浏览器匿名请求
}

// 滑动窗口限流:内存实现,每个 Node 进程 / Worker isolate 各算各的(尽力而为,足以挡住匿名刷量)
const hits = new Map<string, number[]>();
function limited(req: Request): number {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_LIMIT) {
    hits.set(ip, arr);
    return Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - arr[0])) / 1000));
  }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);
  return 0;
}

export async function proxyHF(req: Request): Promise<Response> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith(HF_PROXY_PREFIX)) return fail(404, "not found");
  if (!METHOD_OK.has(req.method)) return fail(405, "method not allowed", { allow: [...METHOD_OK].join(", ") });
  if (!sameOrigin(req, url)) return fail(403, "cross-origin relay use is not allowed");
  const wait = limited(req);
  if (wait) return fail(429, "too many requests", { "retry-after": String(wait) });
  const rest = url.pathname.slice(HF_PROXY_PREFIX.length);
  const slash = rest.indexOf("/");
  const host = (slash < 0 ? rest : rest.slice(0, slash)).toLowerCase();
  const path = slash < 0 ? "/" : rest.slice(slash);
  if (!HOST_OK.test(host)) return fail(403, "host not allowed");

  const headers = new Headers();
  req.headers.forEach((v, k) => {
    const key = k.toLowerCase();
    if (DROP_REQ.has(key) || key.startsWith("cf-") || key.startsWith("sec-")) return;
    headers.set(k, v);
  });
  headers.set("user-agent", "colday-relay/1");

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers,
    redirect: "follow", // 例如 resolve → cas-bridge 的签名地址；跨域跳转时 fetch 会自动去掉 Authorization
  };
  if (hasBody) {
    init.body = req.body;
    init.duplex = "half";
  }

  // BUG-06:上游必须有超时,否则连接会一直挂在服务端
  const ctl = new AbortController();
  init.signal = ctl.signal;
  const timer = setTimeout(() => ctl.abort(), UPSTREAM_TIMEOUT_MS);
  let up: Response;
  try {
    up = await fetch(`https://${host}${path}${url.search}`, init);
  } catch (e) {
    if (ctl.signal.aborted) return fail(504, "relay upstream timeout");
    return fail(502, `relay upstream failed: ${e instanceof Error ? e.message : "unknown"}`);
  } finally {
    clearTimeout(timer); // 响应头已到;body 流由客户端的 30s 超时兜底
  }

  const out = new Headers();
  up.headers.forEach((v, k) => {
    if (!DROP_RES.has(k.toLowerCase())) out.set(k, v);
  });
  out.set("cache-control", "no-store");
  out.set("x-colday-relay", "1"); // 客户端据此判断中转是否真的存在
  return new Response(up.body, { status: up.status, statusText: up.statusText, headers: out });
}
