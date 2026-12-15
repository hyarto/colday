import type { NextConfig } from "next";

// 本地/沙箱：普通 `next build` + `next start`
// Cloudflare Worker（静态资源）：STATIC_EXPORT=1 或 Workers Builds(WORKERS_CI=1) 时导出到 ./out
const staticExport = process.env.STATIC_EXPORT === "1" || process.env.WORKERS_CI === "1" || process.env.CF_PAGES === "1";

const nextConfig: NextConfig = {
  ...(staticExport ? { output: "export" as const } : {}),
  // Node 模式额外启用 *.node.ts（HF 中转路由）；静态导出时由 src/worker.ts 提供同样的中转
  pageExtensions: ["tsx", "ts", "jsx", "js", ...(staticExport ? [] : ["node.ts"])],
  images: { unoptimized: true },
  trailingSlash: false,
  // 天气打卡 + OOTD 需要摄像头与定位;静态导出的 headers 由 public/_headers 提供
  ...(staticExport
    ? {}
    : {
        async headers() {
          return [{ source: "/:path*", headers: [{ key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=()" }] }];
        },
      }),
};

export default nextConfig;
