import { HF_PROXY_PREFIX, proxyHF } from "./lib/hfProxy";

/**
 * Cloudflare Worker 入口：/api/hf/* 走 HF 中转，其余全部交给静态资源（SPA）。
 * wrangler.jsonc 里 assets.run_worker_first 只让 /api/hf/* 先进 Worker。
 */
interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
}

const worker = {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname.startsWith(HF_PROXY_PREFIX)) return proxyHF(req);
    return env.ASSETS.fetch(req);
  },
};

export default worker;
