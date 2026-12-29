# FEATURES — 新功能提案

> 状态：`[ ]` 待处理 · `[~]` 进行中 · `[x]` 已上线(回填里程碑/commit) · `[-]` 已否决(必须写理由)
> 工作量：`S` < 半天 · `M` 1–2 天 · `L` 3 天以上
> 排序即优先级（同组内）。编号 `F-xx` 永不复用。

---

## 组 A · 数据安全（与「防止进度丢失」直接相关，最高优先级）

### F-01 · 本地自动快照 + 一键恢复
- **为什么**：数据只有一份 `colday:db:v1`。浏览器「清除站点数据」、`wipe()` 误操作、同步把本地覆盖掉（BUG-19），任何一种都是永久丢失；HF 同步是可选的，大多数用户没有开。
- **做什么**：每次 `db` 变化后（防抖 3s）把上一版写入 `colday:snap:v1`，保留 5 份滚动快照（按 `updatedAt`）；设置页新增「备份与恢复」卡片：显示快照时间线（含条目数/记录天数/支出合计），可预览 diff（新增/删除/修改条目数）后恢复；`wipe()` 前强制写一份快照。
- **涉及**：`src/lib/store.tsx`、新建 `src/lib/snapshots.ts`、`src/views/Settings.tsx`、（配合 BUG-18）
- **工作量**：`M` ｜ **里程碑建议**：`M11.1`
- **状态**：`[x]`（M36）

### F-02 · 同步结果可见（上传/下载/被覆盖条数）
- **为什么**：现在的 LWW 合并是静默的（BUG-19），用户无从知道自己写的备注被云端更旧/更新的版本吃掉了——这是最隐蔽的「进度丢失」。
- **做什么**：`syncOnce` 返回统计；同步完成后 toast + 设置页同步卡片显示「⬆ 3 · ⬇ 5 · ⚠ 1 条被覆盖」；点「⚠」弹出被覆盖条目清单（活动名/日期/字段），并提供「用我的本地版本覆盖回去」按钮（写一个更晚的 `updatedAt` 再 push）。
- **涉及**：`src/lib/sync.ts`、`src/lib/store.tsx`、`src/views/Settings.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M11.1`（与 BUG-19 同一件）
- **状态**：`[x]`（M36 统计 + M38 盖回去;清单仅存内存,刷新后清空）

### F-03 · 导出/导入的「安全网」：CSV + 结构校验 + 版本号
- **为什么**：JSON 导出是机器格式，用户看不懂也没法二次利用；导入只校验 `activities/logs` 存在，坏文件会把合并结果搞乱。
- **做什么**：导出加 CSV（活动打卡明细、支出明细各一份，带 UTF-8 BOM 方便 Excel）；导入前先跑一个 `validateDB()`（条目类型、`updatedAt` 单调性、`id` 与 key 是否一致），不通过就列出具体错误而不是只弹「文件不对」；`DB.v` 从 `1` 升级路径写进 `loadDB` 的迁移表。
- **涉及**：`src/views/Settings.tsx`、`src/lib/sync.ts`（`normalize`）、`src/lib/store.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M11.1`
- **状态**：`[x]`（M22 CSV + M36 导入校验）

### F-04 · 存储健康检查（quota / 被清空检测）
- **为什么**：`localStorage.setItem` 的 `catch {}` 把 quota 错误吞掉了；某天浏览器清了存储，App 会当作「全新用户」直接进欢迎页，用户以为数据没了。
- **做什么**：启动时若 `idx.all.length === 0` 且 prefs 里有 `lastHadData: true`，弹「检测到数据不见了」→ 引导从快照（F-01）/ HF 同步/JSON 文件恢复；用 `navigator.storage.estimate()` 显示已用空间，>80% 时提醒。
- **涉及**：`src/lib/store.tsx`、`src/lib/pwa.ts`、`src/views/Settings.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M11.1`
- **状态**：`[x]`（M36 写入提醒+占用;M37 `RecoverBanner` 丢失引导;>80% 配额提醒未做,浏览器不给 localStorage 配额数值）

---

## 组 B · 中转 / Worker 加固

### F-05 · `/api/hf/*` 限流 + 方法白名单 + 同源校验
- **为什么**：现在是公开匿名代理（BUG-05），会被刷配额。
- **做什么**：方法白名单（`GET/HEAD/POST`）；`Origin` 同源校验；每 IP 每分钟 N 次滑动窗口，超限 429；Node 侧用内存 Map，CF 侧用 `caches.default` 做原子计数（免 Durable Object）；返回头加 `x-colday-ratelimit-remaining` 方便诊断。
- **涉及**：`src/lib/hfProxy.ts`、`src/worker.ts`、`src/app/api/hf/[...path]/route.node.ts`
- **工作量**：`M` ｜ **里程碑建议**：`M11.3`（与 BUG-05/BUG-06 同批）
- **状态**：`[x]`（M11 已实现:白名单/同源/限流）

### F-06 · 中转诊断升级：把「哪一步慢」显示出来
- **为什么**：`diagnose()` 现在只有 网络/Token/桶/读取 四步，且每步没有耗时；用户反馈「同步慢」时无法定位是中转机房出海慢还是 xet 慢。
- **做什么**：每步记录 `ms`，条形图显示；加第五步「写入(可选)」的 dry-run（HEAD 一个不存在的路径）；显示所用 endpoint/中转响应头 `x-colday-relay`。
- **涉及**：`src/lib/sync.ts`、`src/views/Settings.tsx`
- **工作量**：`S` ｜ **里程碑建议**：`M11.3`
- **状态**：`[x]`（M36 分步耗时;写入 dry-run 未做）

---

## 组 C · 可回归性（把 AGENTS 里的口头经验变成脚本）

### F-07 · Playwright 冒烟脚本入库（`scripts/smoke.mjs`）
- **为什么**：AGENTS.md 里记了一大段「沙箱 Chromium 缺库怎么装、别用 pkill」的测试经验，但**这些经验没有落成可执行脚本**，每个新对话都要重踩一遍；M7 的 e2e 验证也是一次性的。
- **做什么**：一个 `npm run smoke` 脚本：起 `next start` → 装 SW → 断网重载 → 打卡/记账/切主题/切页 → 断言 localStorage 数据在 → 输出 PASS/FAIL 与截图；缺 Chromium 时自动 `apt-get download + dpkg-deb -x` 到 `/tmp/libs` 并设 `LD_LIBRARY_PATH`（把 AGENTS 里的经验代码化）。
- **涉及**：新建 `scripts/smoke.mjs`、`package.json`（只加 script，不改依赖版本）
- **工作量**：`L` ｜ **里程碑建议**：`M11.4`（做完之后每个里程碑都能跑）
- **状态**：`[x]`（M35 截图审计 + M41 `scripts/smoke.mjs`,含断网断言）

### F-08 · 静态检查：禁止裸 `localStorage`、禁止无超时 `fetch`
- **为什么**：AGENTS 明确写了「网络相关代码必须有超时」，但没有任何机制阻止下次手滑写一个裸 `fetch`（BUG-06 就是这么来的）。
- **做什么**：`scripts/lint-arch.mjs`，`npm run build` 前置钩子：① `src/` 里搜 `fetch(` 且同函数内无 `AbortController|signal|timeout` → 报错（白名单 `hfProxy`/`sync`/`pwa` 里已包 `timed()` 的文件）；② `src/components|src/views` 里裸 `localStorage.` → 报错（配合 BUG-17）；③ 检查 `feat/*.md` 里状态计数与 `README.md` 总览表一致（防止进度表失真）。
- **涉及**：新建 `scripts/lint-arch.mjs`
- **工作量**：`M` ｜ **里程碑建议**：`M11.4`
- **状态**：`[x]`（M36 scripts/check-arch.mjs）

---

## 组 D · 主页 / 打卡体验

### F-09 · 打卡的正反馈：连击、音效开关、今日完成环
- **为什么**：现在点一下只有 `animate-pop`；「少文字多视觉」的定位下，打卡这个最高频动作应该有更强的情绪回报。
- **做什么**：今日卡片右侧加一个「今日完成率」手绘环（`Ring` 组件已有）；连续 N 天全勤时在卡片上贴一张贴纸（沿用 doodle 风格）；可选的轻音效（WebAudio 合成，不引资源）+ 设置里的开关；尊重 `prefers-reduced-motion`。
- **涉及**：`src/components/TodayCard.tsx`、`src/components/ActivityTile.tsx`、`src/lib/themes.ts`（贴纸配色）
- **工作量**：`M` ｜ **里程碑建议**：`M13`
- **状态**：`[x]`（M36 全勤撒花;M35 月历星星;音效 M28）

### F-10 · 活动分组 / 标签
- **为什么**：活动一多（>15）快捷区、筛选 chips、日详情网格都会拥挤；「更多」弹层只是平铺。
- **做什么**：活动可选一个 `group`（如「宠物」「健康」「学习」，颜色沿用 `COLORS`）；快捷区与「更多」弹层按组分节；筛选 chips 首位加组 chip；设置页列表按组折叠。**注意同步兼容**：新字段可选，`loadDB` 不需要迁移。
- **涉及**：`src/types.ts`、`src/lib/store.tsx`、`src/components/QuickTiles.tsx`、`src/views/Records.tsx`、`src/components/ActivityEditor.tsx`
- **工作量**：`L` ｜ **里程碑建议**：`M13`
- **状态**：`[x]` M40（`lib/groups.ts`;上移/下移改为组内）

### F-11 · 图标选择器搜索（100+ doodle 只能翻分组）
- **为什么**：`DOODLE_KEYS` 已过百，用户记得「有个遛狗的图标」却要一个分组翻。
- **做什么**：选择器顶部加搜索框，按 key 前缀 + 中文别名匹配（给每个 doodle 加 `alias: ["遛狗","狗绳"]`），搜索时跨分组平铺并高亮命中；支持直接搜 emoji。
- **涉及**：`src/lib/doodles*.tsx`（加别名表）、`src/components/ActivityEditor.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M13`
- **状态**：`[x]`（M22）

### F-12 · 归档活动的历史入口（补 BUG-03 的产品面）
- **为什么**：归档后趋势里彻底消失，用户想知道「我坚持了 3 个月的晨跑最后怎么样了」。
- **做什么**：趋势页活动筛选里加一个「已归档 ▸」折叠段；归档活动的曲线用虚线画；点开可一键「恢复显示」。
- **涉及**：`src/views/Trends.tsx`、`src/lib/stats.ts`（`Index.histActs`）
- **工作量**：`S` ｜ **里程碑建议**：`M11.2`（和 BUG-03 一起）
- **状态**：`[x]`（M36 + M38 趋势页一键恢复）

---

## 组 E · 记账

### F-13 · 月预算 + 超支提醒
- **为什么**：记账数据已经在了，但只在趋势页显示「花了多少」，没有闭环提醒；正好复用 `Reminders` 的四类提醒体系。
- **做什么**：设置里设每月预算（按分类可选）；主页提醒新增 `over` 类型「本月餐饮已超 80%」；趋势页支出卡加一条预算刻度线（复用 `PaceRow` 的 expected 标记画法）。
- **涉及**：`src/types.ts`（prefs 加 `budget`）、`src/lib/stats.ts`、`src/components/Reminders.tsx`、`src/views/Trends.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M14`
- **状态**：`[x]`（M22）

### F-14 · 记账键盘输入 + 常用金额
- **为什么**：`ExpensePad` 只有屏幕数字键，桌面端没法用物理键盘输入；也没有「上次同分类金额」的快捷。
- **做什么**：监听 `keydown` 输入 `0-9 . Backspace Enter(Esc)`；分类按钮下方显示最近 3 笔同分类金额 chips，点一下填入。
- **涉及**：`src/components/ExpensePad.tsx`
- **工作量**：`S` ｜ **里程碑建议**：`M14`
- **状态**：`[x]`（M22）

---

## 组 F · 主题 / 视觉

### F-15 · 自定义主题（用户自选 paper / bar / 底纹）
- **为什么**：`TODO.md` 的候选清单里已经写了「更多主题 / 自定义主题色」；6 套主题是固定的，用户想要自己的应援色。
- **做什么**：设置里新增「自定义」主题卡：3 个取色器（页面底色 / 强调色 / 底纹色）+ 6 种底纹图案选择 + 实时预览；存 `prefs.theme = "custom"` 与 `prefs.custom`；`themeOf()` 支持合成。**注意**：`Backdrop` 的 pattern 是 SVG data-URI，取色要参与拼接（当前是按主题取固定色）。
- **涉及**：`src/lib/themes.ts`、`src/components/Backdrop.tsx`、`src/views/Settings.tsx`、`src/types.ts`
- **工作量**：`L` ｜ **里程碑建议**：`M14`
- **状态**：`[x]`（M36）

### F-16 · 图标/主题切换的「无障碍主题色」联动
- **为什么**：切主题后 `<meta name="theme-color">`、PWA 状态栏、`system-ui` 的 `color-scheme` 都不跟（BUG-04）。
- **做什么**：主题变更时同步这三处；同时在 `globals.css` 里按主题写 `color-scheme: light`（保证表单控件、滚动条配色一致）。
- **涉及**：`src/app/layout.tsx`、`src/components/Backdrop.tsx`、`src/app/globals.css`
- **工作量**：`S` ｜ **里程碑建议**：`M11.2`（与 BUG-04 同一件）
- **状态**：`[x]`（M11 + M23）

---

## 组 G · 平台 / 分发

### F-17 · iOS 安装引导 + 安装后首次运行提示
- **为什么**：BUG-07 —— iOS 上完全没有安装入口。
- **做什么**：检测 iOS Safari → 显示「添加到主屏幕」两步图解（纯 CSS/SVG 画 Safari 分享按钮）；检测 `display-mode: standalone` 后，设置页把该按钮换成「已安装 ✓」；首次以 standalone 打开时提示一句「数据存在 App 里，记得开同步」。
- **涉及**：`src/lib/pwa.ts`、`src/views/Settings.tsx`
- **工作量**：`M` ｜ **里程碑建议**：`M11.3`
- **状态**：`[x]`（M11 iOS 图解;首次 standalone 提示未做）

### F-18 · 版本/变更日志面板
- **为什么**：`UpdateBtn` 只显示构建哈希，用户点了「更新」却不知道改了什么；里程碑做完也没有对用户可见的记录。
- **做什么**：构建时把 `TODO.md` 里 `## ✅ Mxx` 的标题抽成 `CHANGELOG`（`scripts/gen-changelog.mjs`，走 postbuild），设置页「更新」卡片点开可看「本次更新：M10 宠物图标…」；离线也用得上（随包预缓存）。
- **涉及**：新建 `scripts/gen-changelog.mjs`、`src/lib/pwa.ts`、`src/views/Settings.tsx`
- **工作量**：`S` ｜ **里程碑建议**：`M13`
- **状态**：`[x]`（M36 src/lib/changelog.ts 手写）

---

## 已否决

（暂无。否决请写 `### F-xx · 标题` + `[-] 理由：…`，避免下次对话重复提。）
