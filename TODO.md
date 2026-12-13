# TODO / 里程碑

## ✅ M0 — 基线导入 
- [x] 解压 zip 得到 Vite 版项目,迁入 Next.js 16 静态 SPA 外壳
- [x] wrangler.jsonc(Cloudflare Worker 静态资源)+ 条件 static export
- [x] AGENTS.md / TODO.md

## ✅ M1 — 规则简化:只有"做了/没做"
- [x] 移除 `multi` 多次计数(tap = 切换;兼容旧数据 count>1 视为 1)
- [x] 编辑器去掉"一天多次";卡片/详情/统计同步调整

## ✅ M2 — 移除示例数据
- [x] 删除 seed demo、欢迎页示例入口、设置里的示例按钮

## ✅ M3 — 主题 + 动态背景
- [x] 多套主题(糖果/海洋/森林/夜空/日落…),设置里可切换,持久化
- [x] 动态背景(漂浮云/星/气泡等 CSS 动画,尊重 prefers-reduced-motion)

## ✅ M4 — 更多、更精致的图标 (90 个 doodle + 8 组 emoji 分类选择器)
- [x] 扩充 doodle 图标库(60+),更精致;扩充 emoji 与图标分类选择器

## ✅ M5 — 打磨与验证
- [x] Cloudflare 导入验证(STATIC_EXPORT=1 build → out/ 含 index.html、manifest、sw.js)
- [x] 类型检查 / build / build_and_start 全过

## ✅ M6 — HF 同步「网络不通」修复(同源中转)
- 根因:hf-mirror.com 对 `/buckets/*`、`/api/*` 一律 308 跳回 huggingface.co(镜像不托管 Bucket);国内直连主站被墙;
  bucket 写入还要访问 xet CAS 域名(cas-server.xethub.hf.co 等),浏览器直连同样不通。
- [x] `src/lib/hfProxy.ts`:`/api/hf/<host>/<path>` 反向代理,只放行 *.huggingface.co / *.hf.co
- [x] Node 路由 `src/app/api/hf/[...path]/route.node.ts`(仅 Node 构建启用,见 next.config pageExtensions)
- [x] CF Worker 入口 `src/worker.ts` + wrangler `main`/`ASSETS`/`run_worker_first: ["/api/hf/*"]`
- [x] sync.ts:新增 endpoint `relay`(默认),`makeFetch` 把所有 HF 域名改写到同源中转并传给 @huggingface/hub;
  中转不存在(纯静态托管)时自动回退直连;`diagnose()` 分步诊断(网络→token→桶→读取)
- [x] 设置页:🚀 中转 选项 + 🎯 诊断按钮;SW 不再缓存 `/api/*`
- [x] 实测(真实 token + bucket `kelinslovk/colday`):Node 与 wrangler dev 两条路径 读/写(xet)/读回 全通过,测试数据已清理

## 🔲 下一步候选
- [ ] 真机(国内网络)验证:部署到 CF 后用自定义域名(workers.dev 在部分地区不稳)
- [ ] 日卡片/周月视图细节打磨、提醒文案
- [ ] 更多主题 / 自定义主题色
