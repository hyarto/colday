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

## 🔲 下一步候选
- [ ] 日卡片/周月视图细节打磨、提醒文案
- [ ] HF 同步实机验证(token + hf-mirror)
- [ ] 更多主题 / 自定义主题色
