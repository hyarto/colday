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

function fail(status: number, msg: string) {
  return new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-colday-relay": "1" },
  });
}

export async function proxyHF(req: Request): Promise<Response> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith(HF_PROXY_PREFIX)) return fail(404, "not found");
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

  let up: Response;
  try {
    up = await fetch(`https://${host}${path}${url.search}`, init);
  } catch (e) {
    return fail(502, `relay upstream failed: ${e instanceof Error ? e.message : "unknown"}`);
  }

  const out = new Headers();
  up.headers.forEach((v, k) => {
    if (!DROP_RES.has(k.toLowerCase())) out.set(k, v);
  });
  out.set("cache-control", "no-store");
  out.set("x-colday-relay", "1"); // 客户端据此判断中转是否真的存在
  return new Response(up.body, { status: up.status, statusText: up.statusText, headers: out });
}
