/**
 * 构建后生成 Service Worker（postbuild 自动执行）。
 *
 * - 读取 scripts/sw.src.js 模板，注入「预缓存清单」与「构建版本号（内容哈希）」
 * - Node 模式（next start）：输出到 public/sw.js（已 gitignore，next start 启动时读取）
 * - 静态导出（STATIC_EXPORT / Workers Builds / Pages）：输出到 out/sw.js
 *
 * 版本号 = 文件清单 + 非哈希文件内容 + 首页 HTML 的哈希。Next 每次构建的 buildId 不同，所以每次重新部署都会被视为一个新版本（这是有意的）。
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.cwd();
const staticExport = process.env.STATIC_EXPORT === "1" || process.env.WORKERS_CI === "1" || process.env.CF_PAGES === "1";

const walk = (dir) => {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
};
const toUrl = (base, p) => "/" + relative(base, p).split(sep).join("/");
const skip = (u) => u.startsWith("/api/") || u.endsWith(".map") || u === "/sw.js" || u === "/_headers" || u.endsWith(".txt") || u.includes("/__next");

let files = []; // { url, abs, hashed }
let shellHtml;

if (staticExport) {
  const out = join(root, "out");
  if (!existsSync(join(out, "index.html"))) throw new Error("gen-sw: out/index.html 不存在（静态导出失败？）");
  for (const abs of walk(out)) {
    const url = toUrl(out, abs);
    if (skip(url)) continue;
    if (url === "/index.html") continue; // 导航统一用 "/"
    if (url.endsWith(".html")) continue; // SPA：只需要 "/" 壳
    files.push({ url, abs, hashed: url.startsWith("/_next/static/") });
  }
  shellHtml = join(out, "index.html");
} else {
  const next = join(root, ".next");
  const stat = join(next, "static");
  if (!existsSync(stat)) throw new Error("gen-sw: .next/static 不存在（请先 next build）");
  for (const abs of walk(stat)) {
    const url = "/_next/static/" + relative(stat, abs).split(sep).join("/");
    if (skip(url)) continue;
    files.push({ url, abs, hashed: true });
  }
  const pub = join(root, "public");
  for (const abs of walk(pub)) {
    const url = toUrl(pub, abs);
    if (skip(url)) continue;
    files.push({ url, abs, hashed: false });
  }
  // BUG-14:探测首页预渲染产物,不再硬编码 index.html
  const appDir = join(next, "server", "app");
  const candidates = ["index.html", "page.html", "index.body", "page.body"].map((n) => join(appDir, n));
  shellHtml = candidates.find((p) => existsSync(p));
  if (!shellHtml) {
    const listing = existsSync(appDir) ? readdirSync(appDir).join(", ") : "(目录不存在)";
    throw new Error(
      `gen-sw: 在 ${relative(root, appDir)} 下找不到首页预渲染产物(试过: ${candidates.map((p) => p.split(sep).pop()).join(", ")})。\n` +
        `目录内容: ${listing}\n` +
        "提示:首页是不是变成动态渲染了?SPA 壳需要静态预渲染;检查 src/app/page.tsx 是否用了 cookies()/headers()/dynamic='force-dynamic'。"
    );
  }
}

files.sort((a, b) => (a.url < b.url ? -1 : 1));

const h = createHash("sha256");
h.update("colday-sw-v1\n");
for (const f of files) {
  h.update(f.url + "\n");
  if (!f.hashed) h.update(readFileSync(f.abs));
}
h.update(readFileSync(shellHtml));
const build = h.digest("hex").slice(0, 10);

const precache = ["/", ...files.map((f) => f.url)];

let src = readFileSync(join(root, "scripts", "sw.src.js"), "utf8");
src = src
  .replace("__BUILD__", build)
  .replace("__PRECACHE__", JSON.stringify(precache))
  .replace("__IMMUTABLE_PREFIX__", "/_next/static/");

const target = staticExport ? join(root, "out", "sw.js") : join(root, "public", "sw.js");
mkdirSync(join(target, ".."), { recursive: true });
writeFileSync(target, src);

// 版本信息（页面可读，用于展示；不参与 SW 缓存）
console.log(`[gen-sw] ${staticExport ? "static" : "node"} build=${build} files=${precache.length} → ${relative(root, target)}`);
