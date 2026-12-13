# AGENTS.md — ColDay 彩日(跨对话记忆)

> 新对话开始时先读本文件和 `TODO.md`。每完成一小步就 commit + push,并更新 TODO.md 里程碑。

## 项目是什么
PWA 活动打卡 + 每日记账应用。多彩卡通/简笔画风,少文字多视觉引导。移动竖屏 + 横版/宽屏两种布局。
- 活动类型可自定义(图标:涂鸦 doodle / emoji / 上传 PNG 半透明图)
- 活动有日程:每天/每周几/每月几号/每隔 N 天/自由;**每天只有"做了/没做"两种状态**(不再多次计数)
- 记账绑定**每日卡片**,与活动无关
- 页面:今日(主页) / 记录(周·月视图+日历) / 趋势 / 设置
- 主页提醒:频率高于/低于历史、今天该做什么
- 多主题动态背景(设置里切换)
- 数据本地 localStorage(`colday:db:v1`, `colday:prefs:v1`),可经 Hugging Face bucket 同步(token + 直连/hf-mirror)

## 技术栈 / 结构
- Next.js 16 App Router,**纯客户端 SPA**(`src/app/page.tsx` 动态加载 `src/App.tsx`, ssr:false)
- Tailwind v4(`src/app/globals.css` 含 @theme 与自定义 doodle 样式)
- `src/views/*` 四个分页(注意:不要叫 `src/pages`,会被 Next 当 Pages Router)
- `src/lib/store.tsx` 全局状态;`stats.ts` 统计/预测/提醒;`sync.ts` HF 同步;`pwa.ts` + `public/sw.js`
- `src/db`、drizzle 是沙箱模板遗留,应用不使用 Postgres。

## HF 同步(重要)
- 端点:`relay`(默认,同源 `/api/hf/<host>/…` 中转)/ `direct` / `mirror` / `custom`。
- **hf-mirror 不支持 Bucket 且会 308 回主站**;国内用户请用 relay。bucket 写入走 xet(CAS 另一个域名),所以必须把
  *所有* HF 域名都经 `makeFetch` 改写,不能只改 hubUrl。
- Node: `route.node.ts`(仅非静态构建);CF: `src/worker.ts`。二者共用 `src/lib/hfProxy.ts`。
- 验证脚本思路:`next start` 后用 `node --experimental-strip-types` 跑 `syncOnce`(见 TODO M6),测完务必删掉写进用户 bucket 的测试数据。
- 用户的 HF 账号/桶:owner 来自 token(whoami),默认桶 `owner/colday`,文件 `colday.json`。

## 部署
- 沙箱/Node:`npm run build && npm start`,`/api/health` 返回 ok。
- **Cloudflare Worker**:`wrangler.jsonc` 使用静态资源 `./out`;其 `build.command` 为 `STATIC_EXPORT=1 npx next build`
  (`next.config.ts` 在 STATIC_EXPORT / WORKERS_CI / CF_PAGES 时 `output: "export"`)。
  直接在 Cloudflare 里 Import repo → 部署命令 `npx wrangler deploy` 即可。
- 所有路径用根绝对路径(`/favicon.png`),不要用 `./`。

## 约定
- 不要往仓库提交任何 token。GitHub 推送使用用户当次提供的 PAT,通过
  `git push https://x-access-token:$GH_TOKEN@github.com/hyarto/colday.git main` 一次性使用,不写入 remote/文件。
- 数据结构带 `updatedAt` + 墓碑 `deleted`,同步按条目 last-write-wins;改结构要保持向后兼容(loadDB 里迁移)。
- 不要重新引入示例数据功能(已按需求移除)。
- 修改后跑:`npx next typegen && npx tsc --noEmit && npm run build`。
