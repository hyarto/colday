# BUGS — 代码审查发现的缺陷台账

> 严重级：`P0` 数据丢失/安全 · `P1` 功能错误/明显体验破损 · `P2` 边界场景 · `P3` 打磨/一致性
> 状态：`[ ]` 待处理 · `[~]` 进行中 · `[x]` 已修复(回填 commit) · `[-]` 已否决(必须写理由)
> 行号基于审查当时的 `main`（`b7da309`，M10 之后）。修的时候以代码为准，别只信行号。

---

## P1

### BUG-01 · 备注只在 `blur` 保存，按 `Esc` 关弹层会丢掉刚打的字
- **位置**：`src/components/DayDetail.tsx:30`（`NoteInput.onBlur`）、`src/components/ui.tsx:23`（`Sheet` 的 `Escape → onClose`）
- **复现**：主页点今天卡片 → 日详情里给某条已完成记录填备注 → 直接按 `Esc`（或点弹层外的遮罩时焦点没先移开）→ 重新打开，备注为空。
- **根因**：`NoteInput` 是受控的本地 state，只有 `onBlur` 时 `v !== value && onSave(v)` 才落盘；`Esc` 是键盘事件，焦点仍停在 input 上，组件随即 unmount，React 不会补发 `blur`。
- **影响面**：日详情的「打卡备注」和底部「日记」两个输入框都中招；`ActivityEditor`、`ExpensePad` 不受影响（它们是显式保存/即时保存）。
- **修复**：① `NoteInput` 增加 `onChange` 防抖保存（500ms），或 ② `Sheet` 关闭前先把 `document.activeElement.blur()`，或 ③ 在 `NoteInput` 的 `useEffect` 卸载钩子里保存。推荐 ①+② 双保险。
- **状态**：`[x]` M11.1:NoteInput 输入防抖 500ms 保存 + 卸载兜底保存;Sheet 的 Esc 先 blur 再关闭 (331b4d7)

### BUG-02 · 快捷区与「更多」弹层的列数不一致（900–1279px 宽屏）
- **位置**：`src/components/QuickTiles.tsx:58`（`useCols`：`wide && xl(≥1280) ? 4 : 3`） vs `:118`（弹层写死 `layout === "wide" ? 4 : 3`）
- **复现**：窗口宽度调到 1000px（`auto` 布局判为 wide，但不到 1280）→ 主页快捷区 3 列，点「更多」→ 弹层 4 列，格子明显更窄，视觉断裂。
- **根因**：两处列数逻辑各写一份，断点来源不同（一个看 `matchMedia`，一个只看 `layout`）。
- **修复**：把 `useCols` 提升并导出（如 `useQuickCols()`），弹层直接复用同一个值；顺便让 `sheet` 的 `gridTemplateColumns` 与主区共用 `gridStyle`。
- **状态**：`[x]` M11.1:导出 useQuickCols,快捷区与「更多」弹层共用 gridStyle (331b4d7)

### BUG-03 · 归档活动在三处自相矛盾（趋势消失、日详情「有明细没格子」）
- **位置**：`src/lib/stats.ts:62`（`acts: all.filter(a => !a.archived)`）；`src/views/Trends.tsx:121,233`、`src/views/Records.tsx:52`、`src/components/QuickTiles.tsx`、`src/components/TodayCard.tsx` 全用 `idx.acts`；
  但 `src/components/DayDetail.tsx:40` 的「已完成明细」用 `idx.logsByDate`（经 `byId`，**包含归档活动**），而上面的活动格子 `:85` 用 `idx.acts`（不含归档）。
- **复现**：① 归档一个活动 → 趋势页、主页筛选 chips、日详情格子里它彻底消失，但它的历史打卡记录仍以彩色圆点形式留在日历格子里，无法解释来源。
  ② 打开一个归档活动打卡当天的日详情 → 底部「已完成明细」出现该活动一行，而上面的活动网格里没有它，用户会以为是脏数据。
- **根因**：`Index.acts`（可见）与 `Index.all`（含归档）的语义没有在各视图统一约定。
- **修复**：明确规则——**历史视图（日历、日详情明细、趋势图表）用 `idx.all`；交互视图（快捷卡、今日待办、筛选 chips、编辑器）用 `idx.acts`**，并在 `Index` 上加 `histActs` 别名 + 注释；日详情若某条明细来自归档活动，在该行右侧补一个「已归档」小标签。
- **状态**：`[x]` M11.1:Index 新增 histActs(未归档 + 有历史的归档);日历 chips/趋势用 histActs,日详情明细对归档活动加「已归档」标签 (331b4d7)

### BUG-04 · `<meta name="theme-color">` 写死 `#ffd23f`，切主题后 PWA 标题栏不跟随
- **位置**：`src/app/layout.tsx:18`（`viewport.themeColor`），主题在 `src/lib/themes.ts` 运行时切换（`App.tsx` 的 `Logo` 点击循环）。
- **复现**：切到「星夜」主题 → 站内背景变紫，但 Android Chrome 地址栏 / PWA 顶栏仍是糖果黄。
- **根因**：Next 的 `viewport.themeColor` 是构建期常量，主题是客户端状态，两者没有打通。
- **修复**：在 `Backdrop.tsx`（或 `App.tsx`）里 `useEffect` 按 `themeOf(prefs.theme).bar` 动态 `document.querySelector('meta[name="theme-color"]')?.setAttribute(...)`；同时把 `apple-mobile-web-app-status-bar-style` 一并按主题处理。顺带做 `BUG-05` 的可访问性回退。
- **状态**：`[x]` M11.1:applyTheme 更新所有 theme-color meta,缺失则新建(审查时该逻辑已部分存在,但元素不存在会静默失败) (331b4d7)

### BUG-07 · iOS 上完全没有安装入口（`beforeinstallprompt` 永不触发）
- **位置**：`src/lib/pwa.ts`（`canInstall()` 依赖 `deferred`）、`src/views/Settings.tsx:36,480,498`
- **复现**：iPhone Safari 打开部署站 → 设置页「偏好与数据」里**没有**「App」按钮（`installable` 恒为 false），用户不知道这个 PWA 可以加到主屏幕；同一位置还因为 `installable=false` 把「清空数据」按钮单独放在半格里，右侧留空。
- **根因**：iOS 从不发 `beforeinstallprompt`，安装只能靠「分享 → 添加到主屏幕」手工完成。
- **修复**：`installable || isIOS()` 时显示安装按钮；点开后弹一个两步图解（Safari 分享图标 → 添加到主屏幕），而不是调用 `promptInstall()`。同时把 `Settings` 那个 `grid-cols-2` 改成「安装 / 清空」两格恒定排布，消除空格。
- **状态**：`[x]` M11.2:pwa.ts 新增 isIOS/isStandalone;iOS 显示「App」按钮,点开两步图解(分享 → 添加到主屏幕)

### BUG-18 · `wipe()` 之后 localStorage 反而变大，且清空后无法反悔
- **位置**：`src/lib/store.tsx`（`wipe` 全量写墓碑；`loadDB` 只清理 **120 天前**的墓碑）
- **复现**：造 200 条记录 → 设置页「清空」→ 打开 DevTools 看 `colday:db:v1`：体积几乎没减（所有条目都还在，只是 `deleted:true`），且界面上没有任何「撤销」。
- **根因**：墓碑是同步合并必需的（要让删除传播到其他设备），但没有配套的「清空」专用处理。
- **修复**：① `wipe()` 后在 prefs 里记一个 `wipedAt`，24h 内在设置页显示「撤销清空」（用一次 `localStorage` 快照恢复）；
  ② 清空动作前自动把当前 DB 写一份到 `colday:snap:v1`（这个快照同时是 `F-01` 的基础）；
  ③ 对「清空」这一种场景，墓碑可以只保留 `updatedAt` + `deleted` 两个字段，去掉体积大的 `name/icon/color`。
- **状态**：`[x]` M11.3:wipe() 先写快照 colday:snap:v1、墓碑瘦身、prefs.wipedAt;设置页 24h 内「撤销清空」(undoWipe 经 replaceDB 重新盖章);过期快照启动时清理

---

## P2

### BUG-05 · `/api/hf/*` 中转是公开无鉴权代理，可被任何人当流量出口
- **位置**：`src/worker.ts`（直接 `proxyHF(req)`）、`src/lib/hfProxy.ts`（只校验 host 白名单）、`src/app/api/hf/[...path]/route.node.ts`
- **复现**：拿到任意一个部署 URL，`curl https://<站点>/api/hf/huggingface.co/api/models/xxx` 即可匿名转发；POST/DELETE 同样放行（`route.node.ts` 导出了全部 method）。
- **影响**：① 白嫖你的 Cloudflare Workers CPU/请求数配额；② 可作为匿名出口打 HF（虽然只限 HF 域名）；③ 没有速率限制，被刷就是账单。
- **修复**：三件套——
  1. **方法白名单**：只放行 `GET/HEAD/POST`（同步只需要读文件 + `commit`）。
  2. **同源校验**：`Origin`/`Referer` 必须等于自己（静态站没有跨域调用方），并拒绝没有 `Origin` 的非浏览器请求（或要求带 `x-colday-key`）。
  3. **限流**：Worker 里用 `caches.default` 或内存 Map 做每 IP 每分钟 N 次的滑动窗口，超限返回 429 + `x-colday-relay`。
  另外给 `hfProxy` 加一个 `timeoutMs`（见 BUG-06）。
- **状态**：`[x]` M11.1:hfProxy 增加方法白名单(GET/HEAD/POST/PUT/OPTIONS,PUT 保留给 xet/LFS 预签名上传)、同源校验(Origin/Sec-Fetch-Site/Referer)、每 IP 240 次/分钟内存限流(429) (331b4d7)

### BUG-06 · `proxyHF` 上游 `fetch` 没有超时（违反 AGENTS 里「网络必须有超时」的约定）
- **位置**：`src/lib/hfProxy.ts:66`（`await fetch(\`https://${host}…\`)` 无 `AbortSignal`）
- **复现**：让上游对某个路径不回包（或用 `tc`/中间人拖慢）→ 这条 Worker/Node 请求会一直挂着，客户端 30s 超时放弃了，服务端连接还在跑。
- **影响**：Node 模式泄漏 socket；CF 模式白烧 CPU 时长；和 M8.1 修的「一直转圈」是同一类根因，只是发生在服务端。
- **修复**：`const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 60000)`，`finally` 里清定时器；把超时响应也带上 `x-colday-relay: 1` + 504，客户端 `makeFetch` 就能给出「中转超时」而不是「网络不通」。
- **状态**：`[x]` M11.1:上游 fetch 60s 超时 → 504 + x-colday-relay;客户端 makeFetch 识别 504/429 (331b4d7)

### BUG-09 · 宠物模板只应用 `schedule.kind`，`days/dates/every/anchor` 全丢
- **位置**：`src/components/ActivityEditor.tsx:119`（`setKind(sc?.kind ?? "free")`），模板数据在 `src/lib/petPresets.ts`
- **复现**：目前 `PET_PRESETS` 里所有 schedule 要么是 `{kind:"daily"}` 要么没有，所以暂时看不出来；但只要哪天加一条 `{kind:"weekly", days:[5,6]}` 的模板，点下去只会切到「每周」而日期仍是默认的 `[0,2,4]` —— 静默错误。
- **根因**：`applyPreset` 只搬了 `kind`，没搬其余字段。
- **修复**：`applyPreset` 里按 `sc.kind` 同步 `setDays/setDates/setEvery`（缺省沿用当前值），或者把 preset 的 schedule 完整塞进一个 `sched` state 再由 `buildSchedule()` 兜底。
- **状态**：`[x]` M11.2:applyPreset 完整搬运 weekly.days / monthly.dates / interval.every

### BUG-08 · emoji 自定义输入不受控 + `maxLength={4}` 截断组合表情
- **位置**：`src/components/ActivityEditor.tsx:226-230`
- **复现**：切到 emoji 分组，底部输入框里敲 `👨‍👩‍👧`（8 个 UTF-16 单元）→ 输入框只收进前 4 个单元，变成半个表情；另外选完一个表情后输入框文字不被清空，再点一次会以为是「当前选中」。
- **根因**：输入框没有 `value`（非受控），`maxLength` 按 UTF-16 计数。
- **修复**：改成受控 `value={custom}`；用 `[...v]`（码点）长度判断而不是 `maxLength`；选中后 `setCustom("")`；补一个「当前自定义表情」的高亮态。
- **状态**：`[x]` M11.2:自定义表情输入受控,按字形簇(Intl.Segmenter)只保留最后输入的一个表情,选分组表情时清空,选中高亮

### BUG-19 · 同步合并是静默的 last-write-wins，用户不知道发生了覆盖
- **位置**：`src/lib/sync.ts`（`mergeDB`/`newerThan`）、`src/lib/store.tsx`（`runSync` 里 `setDB(mergeDB(...))`）
- **复现**：手机和电脑离线各改同一条备注 → 先连网的那份被后连网的按 `updatedAt` 覆盖，界面上没有任何提示。
- **影响**：这是「进度丢失」最隐蔽的来源——数据还在，但用户以为自己写过的内容凭空消失了。
- **修复**：`syncOnce` 返回 `{merged, pulled: string[], pushed: number, overwritten: string[]}`，`runSync` 里当 `overwritten.length > 0` 时弹一条 toast「⚠️ 有 N 条改动被云端更新覆盖（点此查看）」，点开列出条目名；设置页同步卡片显示「上次：上传 X · 下载 Y · 覆盖 Z」。
- **状态**：`[x]` M11.3:syncOnce 返回 stats{pulled,pushed,overwritten};覆盖>0 弹 toast,设置页同步卡片显示 ⬆/⬇/⚠️ 与被覆盖条目清单(lastSync=0 的首次同步不判覆盖)

### BUG-20 · `Reminders` 的去重集合 `seen` 从未被读取（意图未实现）
- **位置**：`src/lib/stats.ts:248-252`（`push()` 往 `seen` 里 add，但没有任何 `seen.has()`）
- **复现**：同一个活动可以同时出现 `low-*` 和 `due-*` 两条提醒（落后 + 今天到期），横向列表里同一张脸出现两次；`seen` 显然是想防这个但没写完。
- **修复**：要么在 `push` 里 `if (seen.has(k)) return;`（先到先得，顺序已按 `low < due < high < gap` 排），要么删掉 `seen` 并把「同一活动最多一条提醒」写成显式规则 + 单测。**别留着死代码**。
- **状态**：`[x]` M11.1:提醒按 low<due<high<gap 排序后同一活动只保留一条,删除死代码 seen (331b4d7)

---

## P3

### BUG-10 · `viewport.userScalable: false` 阻碍缩放（无障碍）
- **位置**：`src/app/layout.tsx:17`
- **影响**：低视力用户无法放大正文；也违反 WCAG 1.4.4。
- **修复**：去掉 `userScalable`，若担心图标被缩放变形，改用 `initialScale: 1` + CSS 里对 `svg/img` 加 `touch-action: manipulation`。
- **状态**：`[-]` 理由:用户决定不做。缩放属于设备/系统层(系统字体与辅助功能放大),本项目定位为 App,保持 userScalable:false,不要再提。

### BUG-11 · `TodayCard` 头部是 `role="button"` 的 div，里面嵌了真正的 `<button>`
- **位置**：`src/components/TodayCard.tsx:18-24`（外层 `role="button" tabIndex={0} onClick=openDay`）与内部「记账」`<button onClick={stopPropagation}>`
- **影响**：嵌套可交互元素对读屏器是无效结构（button 里不能再有 button）；键盘 Tab 到内部按钮时，外层 div 的 Enter 处理也可能被触发。
- **修复**：外层改成普通 `<section>`，把「打开今天详情」做成标题区里一个真正的 `<button>`（或整块做成一个链接式按钮 + 右侧独立按钮，两者是兄弟节点而非父子）。
- **状态**：`[x]` M11.1:TodayCard 头部改为兄弟节点,打开日详情是真 <button> (331b4d7)

### BUG-12 · `Sheet` 没有 focus trap / `aria-modal`，关闭后焦点落空
- **位置**：`src/components/ui.tsx:11-56`
- **影响**：键盘/读屏用户 Tab 顺序会跑到弹层背后的页面；Esc 关闭后焦点回到 `body`。
- **修复**：加 `aria-modal="true"` + `aria-label`；打开时把焦点移到弹层首个可聚焦元素并 trap，关闭时把焦点还给触发元素（记录 `document.activeElement`）。
- **状态**：`[x]` M11.1:Sheet 加 aria-modal/aria-label、打开聚焦、Tab 循环、关闭还焦点、嵌套弹层只关最上层 (331b4d7)

### BUG-13 · `manifest.webmanifest` 图标用相对路径，与 AGENTS「根绝对路径」约定冲突
- **位置**：`public/manifest.webmanifest`（`"src": "icon-192.png"`）
- **影响**：当前部署在根路径没问题；一旦挂到子路径或被别的站点引用就 404。约定本身已经写了「所有路径用根绝对路径」。
- **修复**：改成 `/icon-192.png` 等，与 `layout.tsx` 里的 icons 保持一致。
- **状态**：`[x]` M11.1:manifest 图标改根绝对路径 (331b4d7)

### BUG-14 · Node 构建的 SW 生成器硬编码 `.next/server/app/index.html`
- **位置**：`scripts/gen-sw.mjs`（`shellHtml = join(next, "server", "app", "index.html")`）
- **影响**：Next 一旦改变预渲染产物路径（或首页变成动态渲染只留 `.body`），`postbuild` 直接抛错，且报错信息看不出所以然；M7/M8 之后一直靠「碰巧还在」。
- **修复**：先探测 `server/app/index.html`，不存在时回退到 `server/app/index.body` / `server/app/page.html`，都没有则打印 `.next/server/app` 目录列表后给出可操作的提示（「首页是不是变成动态渲染了？」）。
- **状态**：`[x]` M11.1:gen-sw 探测 index.html/page.html/index.body/page.body,失败时打印目录与提示 (331b4d7)

### BUG-15 · SW `fromCache()` 跨版本兜底可能混用不同构建的资源
- **位置**：`scripts/sw.src.js`（`fromCache` 最后一步 `caches.match(req)` 会命中**别的** `colday-<BUILD>` 缓存）
- **影响**：`/_next/static/*` 是内容哈希的，混用安全；但 `favicon.png`、`icon-*.png`、`manifest.webmanifest` 这类**非哈希**文件一旦改版，可能出现「HTML 是新版、图标是旧版」，而且 activate 之后旧缓存被删，问题又会自己消失——极难复现。
- **修复**：把跨缓存兜底限制成 `isImmutable(url)` 才允许（哈希文件），非哈希文件只查本版本缓存，查不到就走网络。
- **状态**：`[x]` M11.1:SW fromCache 跨版本兜底仅限 /_next/static/ 不可变文件 (331b4d7)

### BUG-17 · 所有 localStorage / window 读取都发生在 render 期间，SSR 保护全靠一行 `ssr:false`
- **位置**：`src/lib/store.tsx`（`useState(loadDB)`、`useState(loadPrefs)`、`window.innerWidth`）、`src/components/Reminders.tsx`（`useState(() => loadDismiss(today))`）、`src/components/CalendarView.tsx`（`useState(() => localStorage.getItem(MODE_KEY))`）、`src/components/QuickTiles.tsx`（`window.matchMedia` 的 getSnapshot）
- **影响**：当前安全（`src/app/page.tsx` 用 `dynamic(..., { ssr:false })`），但这是**单点防护**——任何人把 `ssr:false` 拿掉、或新增一个直接 import `store` 的服务端组件，构建能过、运行时白屏（`localStorage is not defined`）。这类回归不会被 `tsc` 抓到。
- **修复**：① 给这些读取统一加 `typeof localStorage === "undefined"` 守卫并返回默认值；② 在 `src/lib/storage.ts` 里包一层 `safeGet/safeSet`，把 key 与解析集中管理（顺带便于 `F-01` 的快照）；③ 加一条 lint 规则/脚本检查 `src/components|src/views` 里禁止裸 `localStorage.`。
- **状态**：`[x]` M11.3:新增 src/lib/storage.ts(safeGet/safeSet/readJSON/writeJSON + KEYS),所有 localStorage 调用迁移;store/QuickTiles 的 window 读取加 SSR 守卫

### BUG-16 · `Settings` 的 `grid-cols-2` 在「不可安装」时空半格
- **位置**：`src/views/Settings.tsx:478-505`
- **复现**：桌面 Chrome（可安装）→ `[安装App] [空]` + 下面整行「清空」；iOS（不可安装）→ `[清空] [空]`。两种状态格子数还不一样。
- **修复**：固定为两个等宽格子：左「安装/添加到主屏幕」，右「清空数据」（`installable` 只决定左格是真按钮还是 iOS 图解入口），去掉那个条件渲染的整行按钮。
- **状态**：`[x]` M11.2:设置页固定两格「App / 清空」,不可安装时左格为禁用态

---

## 已否决

（暂无。否决请写：`### BUG-xx · …` + `[-] 理由：…`）

## M37(数据安全批)

### BUG-21 · P0 主库 JSON 损坏时启动即被空库覆盖
- **根因**:`loadDB` 解析失败返回 `emptyDB()`,持久化 effect 立刻写回。
- **状态**:`[x]` M37:`parseDB` 严格校验,原文另存 `colday:corrupt:v1`,主页给找回/导出入口

### BUG-22 · P0 多开窗口互相覆盖记录
- **根因**:没有监听 `storage` 事件,后写的窗口用内存旧库整体覆盖。
- **状态**:`[x]` M37:收到对方写入时 `mergeDB`;偏好同步重读

### BUG-23 · P1 滚动快照挤占配额导致主库写失败
- **状态**:`[x]` M37:`persistDB` 写不下时从最旧快照起让位

### BUG-24 · P2 只有天气打卡时不做快照
- **状态**:`[x]` M37:`totalEntries` 计入 checkins


### BUG-25 · P2 同步途中的改动之后被覆盖时不提示
- **根因**:`lastSync` 记的是结束时间,途中的改动被当成「已同步」。
- **状态**:`[x]` M38:改记开始时间
