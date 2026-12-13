import type { NextConfig } from "next";

// 本地/沙箱：普通 `next build` + `next start`
// Cloudflare Worker（静态资源）：STATIC_EXPORT=1 或 Workers Builds(WORKERS_CI=1) 时导出到 ./out
const staticExport = process.env.STATIC_EXPORT === "1" || process.env.WORKERS_CI === "1" || process.env.CF_PAGES === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const } : {}),
  images: { unoptimized: true },
  trailingSlash: false,
};

export default nextConfig;
