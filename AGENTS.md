# AGENTS.md — ColDay 彩日(跨对话记忆)

> 新对话开始时先读本文件和 `TODO.md`。每完成一小步就 commit + push,并更新 TODO.md 里程碑。

## 当前状态:M0–M47 全部完成,无排期任务
- `TODO.md` = 现行待办 / 待真机确认 / 否决与搁置(先看,别重复提);历史记录在 `docs/TODO-archive.md`。下一个里程碑 M48。
- M45 新增:`lib/shareCard.ts`(分享图,**刻意不带地名**)、`components/BackfillBtn`(过去日期补穿搭)、`ootd.inBand`、`prefs.outfitRange`、CSS 变体 `land:`(横屏矮屏)。
- 浏览器验证:沙箱缺系统库时 `apt-get -o Dir::State::Lists=/tmp/apt/lists -o Dir::Cache=/tmp/apt/cache download` + `dpkg-deb -x` 到 /tmp/libs;沙箱默认不装 devDependencies,用 `npm ci --include=dev`。

## 左右滑动翻页(M47)
- 手势在 `lib/useSwipePager.ts`,阈值/方向判定在 `lib/swipe.ts`(纯函数,`scripts/test-swipe.mjs`)。目前只有主页 `CalendarView` 用。
- 结构:视口(`touch-pan-y overflow-hidden`,绑 `bind`)> `trackRef` > `data-page=-1/0/1`。邻页只在滑动时渲染且 `inert`;页的 React key 用周期(周一日期 / 年月),换页时邻页 DOM 直接升为当前页,所以手势换页后**不能**再播入场动画(`dir=null`)。
- 拖动时直接写 `style.transform`,不要改成逐帧 setState。
- 坑:测触摸手势用 CDP `Input.dispatchTouchEvent`(走真实手势管线,`touch-action` 生效);合成 `TouchEvent` 测不出滚动冲突。

## 验证清单(M41)
- `build_and_start` 若报 `Another next build process is already running`:确认无残留 `next` 进程后直接重试。
- `npm test` → `npx next typegen && npx tsc --noEmit && npm run build`。
- 浏览器冒烟(沙箱可跑):`mkdir -p /tmp/pw && cd /tmp/pw && npm init -y && npm i playwright && npx playwright install chromium`;
  回项目 `npx next start -p 3111 &` 后 `PW_DIR=/tmp/pw node scripts/smoke.mjs [截图目录]`(CF 路径用 `wrangler dev` + `BASE=`)。
- 重新构建前先杀旧服务(`ps … next-server`),否则分块不匹配页面起不来。

## 图表约定(M35)
- 图表全在 `components/Charts.tsx`(Bar/Donut/MiniTrend/Ring/Weekday)+ `WeatherCard`;按容器实宽作图(`useWidth`),不要靠 viewBox 整体缩放。
- 预测只在 `fitSeries(...).ready`(≥2 个完整周期,剔除不完整首周期)且活动未归档时给出,否则显示提示,**不要用 0 兜底**。
- 视觉审计:`next start -p 3111` 后 `node scripts/shots.mjs <new|full|year> <宽> <高> <主页|趋势|设置> <名> <主题>`。

## React Compiler 写法(M43,`npx eslint .` 应为 0)
- 随 props 重置本地状态用 `lib/hooks.useOnChange`,别写 `useEffect(() => setX(..), [dep])`;渲染里要「现在」用 `useNow`,在线状态用 `useOnline`。
- ref 镜像在 `useLayoutEffect` 里赋值,不要在渲染期写。确需豁免时 `eslint-disable-next-line` 后写原因。

## 无障碍约定(M44)
- 只有图标的控件必须有名称:`RoundBtn/Btn` 的 `label`、`Seg` 选项的 `title`、`Toggle` 的 `label`(必填)。次要文字用 `text-ink-soft`,不要用 `text-ink/50` 一类透明度。
- JS 滚动用 `scroll.smoothBehavior()`,不要写死 `"smooth"`。

## M40 活动分组
- `Activity.group?` 读取一律走 `lib/groups.groupOf`;筛选值是活动 id 或 `g:组名`(`matchFilter`)。`moveActivity` 只在组内交换;整组移动走 `moveGroupOrder`(组顺序 = 首个活动的 order),改名/解散走 `renameGroup`。

## M37 数据安全约定
- 主库读写只走 `parseDB`(解析)/`snapshots.persistDB`(写);解析失败**绝不能**静默当空库(会被持久化覆盖)。
- 多开靠 `storage` 事件 + `mergeDB` 收敛;新增顶层表时同步改 `parseDB.TABLES`、`mergeDB`、`snapshots.TABLES`。
- 自测 `node scripts/test-safety.mjs`。工作目录 `/app` 即仓库;沙箱自带的 `.env`/`drizzle.config.json` 不入库。

## M36 约定
- 快照/导入校验在 `lib/snapshots.ts`;`replaceDB` 会忽略传入数据的删除标记。
- 自定义主题:`themes.makeCustom` 生成 `prefs.custom.v`(layout.tsx 首帧脚本直接读);取内置图标用 `theme.icon ?? theme.id`。
- 对用户可见的改动在 `lib/changelog.ts` 加一条;提交前跑 `node scripts/check-arch.mjs`。

## 项目是什么
PWA 活动打卡 + 每日记账应用。多彩卡通/简笔画风,少文字多视觉引导。移动竖屏 + 横版/宽屏两种布局。
- 活动类型可自定义(图标:涂鸦 doodle / emoji / 上传 PNG 半透明图;颜色:24 色预设 + 自定义调色板,新建自动分配没用过的色,见「活动颜色(M17)」)
- 活动有日程:每天/每周几/每月几号/每隔 N 天/自由;**每天只有"做了/没做"两种状态**(不再多次计数)
- 记账绑定**每日卡片**,与活动无关
- **每日只有一个综合备注**(活动级备注已并入,见「M19」);主页 TodayCard 有「天气打卡 + OOTD」相机按钮(前置摄像头拍照 + 当日天气,存本地 IndexedDB≤300 张 + HF bucket,可回看)
- 页面:**主页**(原「记录」页:今日卡片打卡+记账、提醒、整体追踪、活动日历) / 趋势 / 设置。已移除「今日」页与日期条;**新建活动只能在设置里**(主页无 + 入口,无活动时只显示去设置的齿轮);**日详情(点日历某一天)只显示当天做了什么**(已做活动列表+备注,每条带 ✕ 可取消),没有快捷卡片,列表末尾有虚线「+」,点 + 才弹出「选择活动」弹层(`DayDetail.tsx` 里的 `ActivityPicker`,z=60)再打卡——这个 + 只是给这一天选已有活动,不是新建活动(M16)
- 主页提醒:频率高于/低于历史、今天该做什么
- 多主题动态背景(设置里切换)
- 数据本地 localStorage(`colday:db:v1`, `colday:prefs:v1`),可经 Hugging Face bucket 同步(token + 直连/hf-mirror)

## 最近完成:M34(图标/绘图检查升级)
- 过程见 `docs/TODO-archive.md` M34。画作总览:`npm i --no-save esbuild && node scripts/preview-art.mjs`(输出 `.preview/`,含越界/缺图检查)。
- **画风规矩**:界面装饰图标不要直接写系统 emoji,用 `<Doo e="📝" />`(`components/art/Doo.tsx`,按字符映射手绘图;新字符先在里面补画)。
  placeholder 只能放字符串 → 写文字。新增涂鸦跑一次总览脚本,必须 `clipped=无 overlap=无`。
  同名涂鸦只在一个库里定义(M34 删掉了 doodles.tsx 里被 REFINED 覆盖的死代码)。
- **真机/浏览器走查法**:`npm i playwright` 装在 /tmp/pw,`npx playwright install chromium`;系统库按下文 M33 的 apt download 法解到 /tmp/libs,
  中文/emoji 字体(fonts-noto-cjk)拷到 `~/.fonts`;往 localStorage 灌 `colday:db:v1` 测试数据后对 `next start` 截图。

## 最近完成:M33(动画审计 / 安卓闪屏 / OOTD 显示)
- 已推送;**安卓真机效果尚未确认**,见 `TODO.md`「待用户真机确认」。
- **动画规矩(新增动画时遵守)**:
  - 一次性入场动画用 `backwards`,不要 `both/forwards`(播完图层常驻 → 安卓合成层爆炸);前提是元素静止样式 = 动画终点。
  - 安卓降级开关 `html.lite-fx`(`layout.tsx` 首帧脚本 + `lib/platform.ts`);不做逐帧高度动画(折叠面板加 `fold` / `fold-open` 类;JS 高度动画先判 `isLiteFx()`)。
  - 弹层类 UI 用 `holdOverlay()` 暂停底层循环动画(`Sheet`、`CheckinSheet` 已接),不要靠摘类名暂停(会跳位)。
  - transform 动画对 inline 元素无效(加 `inline-block`);SVG 内带 rotate/scale 必须设 `transform-box: fill-box; transform-origin: center`。
  - 大图用 `WeatherBits.PhotoStage`(限宽保比例),不要 `aspect-* + max-h + h-full` 组合。照片 URL 走 `usePhoto` 的引用计数缓存。
- **本地复现法**:Playwright + Chromium 装在 /tmp;缺系统库时 `apt-get -o Dir::State::Lists=/tmp/apt/lists -o Dir::Cache=/tmp/apt/cache update && ... download <pkg>` 后 `dpkg-deb -x` 到 /tmp/libs;用 CDP `LayerTree` 数合成层。

## 最近完成:M32(安卓渲染修复 + 绘图 polish)
- 代码已完成并推送;**安卓真机效果尚未确认**,见 `TODO.md`「待用户真机确认」。

## feat/ 提案与缺陷台账(跨对话工作台,优先读)
- **新对话开始的读取顺序**:`AGENTS.md`(本文件) → `TODO.md` → `feat/README.md` → 需要时再进 `feat/BUGS.md` / `feat/FEATURES.md` / `feat/AUDIT.md`。
- `feat/` 只放**还没写成代码的东西**:`BUGS.md`(缺陷台账 BUG-xx)、`FEATURES.md`(功能提案 F-xx)、`AUDIT.md`(审查覆盖清单)、`README.md`(状态总览 + 从提案到里程碑的流转规则)。
- 编号永不复用;状态只有 `[]` 待处理 / `[~]` 进行中 / `[x]` 已完成(回填里程碑与 commit)/ `[-]` 已否决(**必须写理由**,否则下个对话会重复提)。
- `feat/README.md` 的「当前状态总览」是**唯一权威进度表**,改了 BUGS/FEATURES 里的状态必须同步改它(计划由提案 `F-08` 的架构 lint 自动校验;在那之前手工核对 `grep -c "^### BUG-"` 之类的计数)。
- 排期方式:在 `TODO.md` 新开 `## 🔲 Mxx`,把要做的 `F-xx`/`BUG-xx` 全列成子项,再开工。

## 技术栈 / 结构
- Next.js 16 App Router,**纯客户端 SPA**(`src/app/page.tsx` 动态加载 `src/App.tsx`, ssr:false)
- Tailwind v4(`src/app/globals.css` 含 @theme 与自定义 doodle 样式)
- `src/views/*` 三个分页(Records=主页、Trends、Settings;Tab 类型为 log|trend|settings)(注意:不要叫 `src/pages`,会被 Next 当 Pages Router)
- `src/lib/store.tsx` 全局状态;`stats.ts` 统计/预测/提醒;`sync.ts` HF 同步;`pwa.ts` + `public/sw.js`;`export.ts` CSV/JSON 导出;`iconAliases.ts` 图标中文搜索别名
- 模板遗留的 `src/db` 与 drizzle/pg 依赖已在 M22 清理。

## HF 同步(重要)
- 端点:`relay`(默认,同源 `/api/hf/<host>/…` 中转)/ `direct` / `mirror` / `custom`。
- **hf-mirror 不支持 Bucket 且会 308 回主站**;国内用户请用 relay。bucket 写入走 xet(CAS 另一个域名),所以必须把
  *所有* HF 域名都经 `makeFetch` 改写,不能只改 hubUrl。
- Node: `route.node.ts`(仅非静态构建);CF: `src/worker.ts`。二者共用 `src/lib/hfProxy.ts`。
- 验证脚本思路:`next start` 后用 `node --experimental-strip-types` 跑 `syncOnce`(见 docs/TODO-archive.md M6),测完务必删掉写进用户 bucket 的测试数据。
- 用户的 HF 账号/桶:owner 来自 token(whoami),默认桶 `owner/colday`,文件 `colday.json`。

## PWA 更新 / 离线(M7,重要)
- `public/sw.js` **不再手写、不入库**:`scripts/sw.src.js` 是模板,`postbuild`(`scripts/gen-sw.mjs`)注入预缓存清单和构建哈希,
  Node 模式输出 `public/sw.js`,静态导出输出 `out/sw.js`。改 SW 逻辑只改模板。Wrangler 的 build 命令必须走 `npm run build`(否则不跑 postbuild)。
- 每个构建一个缓存 `colday-<BUILD>`;安装时原子预缓存(失败则旧版本继续用,已下载文件保留,哈希文件从旧缓存复用);
  **绝不自动 skipWaiting**,用户点更新(`applyUpdate()`)才切换;激活后才删旧缓存;导航永远返回本版本缓存的 `/` 壳。
- 前端状态在 `src/lib/pwa.ts`(`useUpdate()`: phase/current/next/offlineReady/persisted/online),UI:`App.tsx` 的 `UpdateBtn` + 设置页「更新」面板。
- `/api/*` 与跨域请求 SW 不拦截;离线时同步静默等待,`online` 事件后自动同步。
- 测试经验:沙箱里 Chromium 缺系统库,可 `apt-get download` + `dpkg-deb -x` 到 /tmp/libs 后设 `LD_LIBRARY_PATH`;
  不要用 `pkill -f "next start"`(会杀掉自己的 shell),用 `ps -eo pid,args | awk '$2=="next-server"'`。

## 图标 / 主题(M8)
- 图标查找顺序:`doodles2.REFINED` → `ActivityIcon` 内置 `D` → `doodles.MORE`。改图标优先改 REFINED(同名覆盖)。
- 预览:用 /app/node_modules/esbuild 把 ActivityIcon 打包到 /app 下临时目录(放 /tmp 会找不到 react),`renderToStaticMarkup` → sharp 转 PNG 后用 read_file 看图。
- 主题新增:`themes.ts` 加 `pattern`/`tint`;底纹是 SVG data-URI,经 `--pattern/--pattern-size/--wash` 写到 `<html>`,`body` 读取。
- 网络相关代码**必须有超时**(同步 `makeFetch/timed`、SW `fetchT`、`checkForUpdate`),不要再写没有超时的 await 外部请求。

## 宠物图标 / 主页快捷区(M10)
- 宠物涂鸦在 `src/lib/doodlesPets.tsx`(`PETS`,查找顺序最后一位);选择器分组 `pet` 写在 `doodles.tsx` 的 `DOODLE_GROUPS`
  (pets 文件 import 了 doodles,**不能反向 import**,否则循环依赖)。猫/狗/鱼/鸟/爪印也归到了 `pet` 组。emoji 也新增 `pet` 组。
- 新建活动时编辑器顶部有宠物模板 chips(`src/lib/petPresets.ts`),点一下填名称/图标/颜色/频率。
- 主页 `TodayCard` → `components/QuickTiles.tsx`:最多 `QUICK_ROWS`(3)行;活动数超过 行数×列数 时,前 N-1 个按「最近点过」(logs 的 updatedAt)显示,
  最后一格是「更多」,点开弹层显示全部并可直接打卡。排序只在进入页面/关闭弹层/活动增删时刷新(点击后不跳位)。
- 图标预览法:esbuild 把入口 bundle 到 /app/.pv(用完删掉),`renderToStaticMarkup` 拼成 SVG,sharp 转 PNG 后 read_file 查看。

## 休闲娱乐图标(M12,已完成)
- 新涂鸦在 `src/lib/doodlesLeisure.tsx`(`LEISURE`,查找链最后一位:REFINED → D → MORE → PETS → LEISURE);选择器分组 `travel/shop/leisure` 写在 `doodles.tsx` 的 `DOODLE_GROUPS`
  (本文件不 import 其它图标库)。`DOODLE_KEYS` 已去重(同一图标可出现在多个分组)。
- 新建活动编辑器顶部「🎡 休闲 / 🐾 宠物」分段切换模板 chips:休闲模板在 `src/lib/leisurePresets.ts`(类型复用 `petPresets.Preset`)。emoji 分组 travel/shop/leisure 在 `consts.ts`。
- 预览:`node scripts/preview-icons.mjs group:travel .preview/x.png`(或逗号分隔 key 列表),输出必须在项目目录内才能被 read_file 读取;`.preview/`、`.pv/` 已 gitignore。

## 活动颜色(M17,已完成)
- 颜色仍存 `Activity.color`(字符串)。**必须是小写 `#rrggbb`**:全站有大量 `color + "30"` 这类拼透明度后缀的写法。`src/lib/palette.ts` 的 `normHex` 规范化;
  `fixActivityColors` 在 `loadDB` 与 `mergeDB` 里兜底(正常数据返回同一引用)。不要在别处再造颜色格式。
- `palette.ts` 是纯函数(无 React/DOM,可 `node --experimental-strip-types scripts/test-palette.mjs` 自测):`PALETTE`(原 10 色 `BASE_COLORS` 顺序不能动 + 14 个新色)、
  `usedColors`(未删除活动,含归档)、`pickUnusedColor(used, avoid)`(先挑 PALETTE 里没用过且没试过的,用完后生成与已用色距离最大的新色)、`hexToHsl/hslToHex`、`addCustomColor/sanitizeCustomColors`。
- `components/ColorPicker.tsx`:默认折叠(色点 + 色值 + 🎲 换一个),点色点展开调色板(预设 / ⭐我的颜色 / 色相饱和度明度滑条 / 十六进制 / 系统取色器)。
  编辑器 `ActivityEditor`:新建时初始色 = `pickUnusedColor(used)`;用户手动选过色(`colorTouched`)后,宠物/休闲模板不再覆盖颜色;保存时非预设色自动收藏到 `prefs.customColors`(≤12,可选字段)。
- 旧的 `consts.COLORS` 保留为 `BASE_COLORS` 的别名(已无引用,可删)。
- 组件交互测试法:esbuild 把入口打成 esm 到 `/app/.pv`(用完删),`jsdom` 装在 /tmp/jt(**不要装进项目依赖**),入口末尾 `process.exit(0)` 否则进程不退出。

## 清洁 / 盥洗 / 个人护理图标(M18)
- 新涂鸦在 `src/lib/doodlesCare.tsx`(`CARE` = CLEAN 10 + WASH 10 + BODY 13,共 33 个;查找链最后一位:REFINED → D → MORE → PETS → LEISURE → CARE)。
  选择器分组 `clean`(🧹)/`wash`(🪥)/`care`(🧴)写在 `doodles.tsx` 的 `DOODLE_GROUPS`,可复用已有 key(broom/washer/dish/trash/shower/tooth/drop/lipstick/pill/clipper)。
- 新建活动编辑器的模板分段现在是 4 段:🎡休闲 / 🐾宠物 / 🧹清洁 / 🧴护理(`ActivityEditor` 里的 `PRESETS` 表);清洁/护理模板在 `src/lib/carePresets.ts`(`CLEAN_PRESETS`/`CARE_PRESETS`,类型复用 `petPresets.Preset`,weekly 的 days 0=周一)。
- emoji 新增 `clean/wash/care` 三组(`consts.ts`)。
- 新 key 不得与旧库重名;加图标后可用 esbuild 小脚本检查(M18 做过:CARE 与 REFINED/MORE/PETS/LEISURE 无重名,D 内置集已用 grep 核对)。
- 预览:`mkdir -p .preview && node scripts/preview-icons.mjs group:clean .preview/x.png "#55b8ff"`(脚本不会自己建 `.preview/`,先 mkdir)。
- 设计经验:斜放物体(牙刷/剃须刀/棉签/化妆刷)用 `<g transform="rotate(...)">` 先画水平再旋转;竖放的牙膏看起来像水瓶,所以改成斜放。

## 部署
- 沙箱/Node:`npm run build && npm start`,`/api/health` 返回 ok。
- **Cloudflare Worker**:`wrangler.jsonc` 使用静态资源 `./out`;其 `build.command` 为 `STATIC_EXPORT=1 npx next build`
  (`next.config.ts` 在 STATIC_EXPORT / WORKERS_CI / CF_PAGES 时 `output: "export"`)。
  直接在 Cloudflare 里 Import repo → 部署命令 `npx wrangler deploy` 即可。
- 所有路径用根绝对路径(`/favicon.png`),不要用 `./`。

## 约定
- 不要往仓库提交任何 token。GitHub 推送使用用户当次提供的 PAT,一次性使用,不写入 remote/文件。
  `x-access-token:` URL 形式会被拒(Invalid username or token),**可用写法**:
  `B=$(printf 'hyarto:%s' "$GH_TOKEN" | base64 -w0); git -c credential.helper= -c http.extraheader="Authorization: Basic $B" push https://github.com/hyarto/colday.git main`
- 沙箱工作目录 /app 已 `git init` 并指向 origin;每个里程碑 commit 后立刻 push。
- 数据结构带 `updatedAt` + 墓碑 `deleted`,同步按条目 last-write-wins;改结构要保持向后兼容(loadDB 里迁移)。
- 不要重新引入示例数据功能(已按需求移除)。
- 修改后跑:`npx next typegen && npx tsc --noEmit && npm run build`;每个里程碑收尾必须 `build_and_start` 过一次。
- **一个 commit 里必须同时有代码 + `TODO.md` + `AGENTS.md` + `feat/*` 的状态更新**,不允许「只推代码不推文档」——那是跨对话丢进度的主要来源。

## M11 经验(Bug 修复批)
- **BUG-10(缩放)已否决**:不要再提「去掉 userScalable:false」,放大是设备端的事。
- 弹层 `Sheet`(`components/ui.tsx`)现在自带焦点管理:打开聚焦、Tab 循环、关闭还焦点、`sheetStack` 保证 Esc 只关最上层;Esc 会先 `blur()` 当前输入框再关。
- 备注输入 `NoteInput`:500ms 防抖保存 + blur + 卸载兜底。新增自由输入类组件照这个模式,别只靠 `onBlur`。
- `Index.acts` = 交互视图(快捷卡/待办/筛选/编辑器);`Index.histActs` = 历史视图(日历 chips/日详情/趋势,含有记录的归档活动)。
- `/api/hf/*` 中转现在有:方法白名单、同源校验(curl 无 Origin 会 403;测试请带 `-H 'Origin: <站点>'` 或 `Sec-Fetch-Site: same-origin`)、每 IP 240/分钟限流、上游 60s 超时。
- SW 的跨版本缓存兜底仅限 `/_next/static/`;gen-sw 会自己探测首页产物文件。
- `src/lib/storage.ts` 是 localStorage 唯一入口(`safeGet/safeSet/readJSON/writeJSON` + `KEYS`);组件/视图里**不要**再写裸 `localStorage.`。
- 清空 = 先写快照 `colday:snap:v1` + 瘦墓碑 + `prefs.wipedAt`,设置页 24h 内可撤销(`undoWipe`)。墓碑可能缺 name/icon 等字段:读取已删除条目时别假设字段存在。
- 同步:`syncOnce` 返回 `stats{pulled,pushed,overwritten}`,store 里 `syncInfo` 暴露给设置页;覆盖判定 = 本地 `updatedAt > lastSync` 且云端更新。
- iOS 没有 `beforeinstallprompt`:设置页用 `isIOS()` 显示两步图解弹层。
- 台账缺陷已清零,编号规则见 `feat/README.md`。

## 每日综合备注 + 天气打卡/OOTD(M19,已完成,详见 docs/TODO-archive.md)
- **备注只有每日综合备注** `DayMeta.note`。`Log.note` 已废弃(类型里保留仅为迁移):`src/lib/notes.ts` 的 `migrateNotes` 把「活动名:备注」追加到当天综合备注并清掉 log.note;
  store 里有 effect 在 db 变化时自动跑(幂等,同步下来旧客户端数据也会被再次合并)。自测:`node --experimental-strip-types scripts/test-notes.mjs`。
- 日详情的已做活动是 chips(图标+名+✕),没有备注输入条;综合备注 `DayNote` textarea 7 行、可拉伸、无字数限制。
- `DB.checkins`(M19 新增,**可能缺失**:读取一律 `?? {}`)每天一条天气打卡 `Checkin`(id=date),随 colday.json 同步;mergeDB/diffStats/syncOnce/wipe/replaceDB 都已带上。
- **媒体层(M19.4)**:`weather.ts`(定位 `getPosition`→Open-Meteo `fetchWeather`→BigDataCloud 反查地名;经纬度只留 2 位小数;全部有超时)、
  `photoStore.ts`(IndexedDB `colday-media`,blobs+meta,**本地最多 300 张**:`pickEvictions` 只淘汰已上传的、按最早入库;未上传受保护)、
  `media.ts`(`encodeFrame` 长边≤960+WebP q0.6(Safari 回退 JPEG);`uploadPhoto/downloadPhoto/deleteRemote` 复用 sync.ts 的 relay/fetch/commit;`usePhoto` 读本地/按需下载;`useMediaSync` 补传+启动时 gc)。
  照片 bucket 路径 `ootd/<date>-<ts>.webp`;`Checkin.up` 标记已上传,别的设备只有 up=true 才会去下载。`media.ts` 依赖 store,**store 不能 import media**(循环)。
- **UI(M19.5/6)**:`CheckinSheet`(全屏相机:先开摄像头,处理完权限后才请求定位,避免两个弹窗叠加;无摄像头/拒绝时可「只记录天气」;重拍覆盖当天并丢弃旧图)、
  `CheckinGallery`(网格只读本地缓存,点开 `Viewer` 才从 bucket 下载;可删除/补天气/重拍)、`WeatherBits`(`WeatherLine/WeatherDetail/PhotoImg`)、`PermPanel`(设置页申请权限 + 缓存用量)。
  入口:`TodayCard` 头部相机按钮(`ui.openCheckin()`,角标显示今日天气)+ 图片按钮(`ui.openGallery(date?)`)、日详情顶部卡片。`App.tsx` 里挂 `<MediaSync/>`(补传 + 启动 gc)。
  `Permissions-Policy` 头:Node 走 next.config headers,静态导出走 `public/_headers`。
- 「webm」说明:用户原话是 960p webm;实现按**静态图 WebP**(同一 VP8/WebP 家族,可 `<img>` 显示)。想改格式只动 `media.ts` 的 `encodeFrame/QUALITY/MAX_SIDE`。
- 测试经验:沙箱没有浏览器(无 root,装不了系统库)。组件交互测试用 jsdom(装在 /tmp/jt)+ esbuild 打包(`--platform=node --external:@huggingface/hub --alias:@=./src`),
  mock `navigator.mediaDevices/geolocation` 与 `fetch`,入口放 `/app/.pv`(用完删)。已验证流程见 docs/TODO-archive.md M19.7。
- 已知限制:删除/重拍会尽力删 bucket 里的旧文件(失败不重试,可能留孤儿);`wipe` 不清 bucket 照片(只清本地孤儿,下次启动 gc);经纬度只存 2 位小数。

## iOS 定位修复 + 穿搭卡片/相似天气推送(M20,已完成,详见 docs/TODO-archive.md)
- **定位(`weather.ts`)**:`getPosition` 三步重试(低精度可缓存 → 高精度 maximumAge 0 → watchPosition),真被拒时浏览器立即失败不弹窗,所以全试一遍无代价;
  只有三步都失败**且** Permissions API 确认 denied 才抛 `denied`(iOS 给设置路径文案 `geoText`),其余抛 `unavailable/timeout`(带 `sawDenied`)。成功位置存 `colday:lastpos:v1`(2 位小数)。
  `locateWeather(allowFallback=true)` 失败时回退:上次位置 → IP 大致位置(BigDataCloud 无参数反查),返回 `src: gps|last|ip` + 说明性 `error`(天气仍可用)。
  `quietWeather()` 主页推荐用:**绝不弹权限**(Permissions=granted 才真定位,否则上次位置/IP),结果缓存 1 小时 `colday:wx:v1`。
- **拍照页(`CheckinSheet`)**:打开时**先同步发起定位**(iOS 要求在手势里,且不能排在相机弹窗之后);位置权限未决定时最多等 8 秒再开相机,两个弹窗不叠;顶栏有「定位」按钮可手动重试;保存时等位置最多 12 秒。
- **推荐算法(`ootd.ts`,纯函数,`scripts/test-ootd.mjs`)**:`wxDistance` = 参考温度差(日均×0.6+体感×0.4)+ 最高/最低差×0.2 + 雨/雪/雷类别惩罚(雨 vs 不雨 +5,所以同温但下雨不算「接近」);
  `pickOutfit`:距离 ≤4 的候选里**随机**挑(优先避开今天已展示过的),没有则放宽到 ≤8 取最近 3 张随机。候选 = 未删除 + 有照片 + 有天气 + 非今天。
- **UI**:`OutfitCard.tsx`(`OutfitCard` 横版小卡、`OutfitViewer` 放大查看、`DayFacts`/`ActChips`/`useDayFacts` 当天备注 + 当天做的事情 + 心情);
  `OutfitPush.tsx` 挂在 Records 的 TodayCard 之后:当天推荐存 `colday:ootd-push:v1`(同一天稳定,「换一个」重新抽,「✕」今天不再推荐)。回看 `CheckinGallery` 的 Viewer 也显示 `DayFacts`。
- 「自动推送」= 应用内自动出现的卡片(PWA 无服务端,无法做真正的系统推送)。测试:`node scripts/test-geo.mjs`(esbuild 打包 weather.ts + mock geolocation/fetch)。

## 弹层 app 化(M21,已完成,详见 docs/TODO-archive.md)
- `Sheet`(`components/ui.tsx`)可选 `tall`(统一高度,顶部间距固定:`.sheet-tall` 在 `globals.css`,宽屏 `min(860px,100dvh-2rem)`)+ `header`(固定头部,只有下方内容区滚动)。
  目前只有 `DayDetail`(点日历某天/今天)使用;新的大弹层想要同样的 app 手感,传这两个 prop 即可,别再自己在 children 里手写 sticky。
- 遮罩层 `touch-none`,防止拖动遮罩时背后页面滚动;内容区 `overscroll-contain`。

## 体验打磨批(M22,已完成,详见 docs/TODO-archive.md)
- **追踪**:主页 `TrackCard` 无追踪数据时隐藏;`overallPace` 以 `expectedY` 为分母、`actual` 为分子避免清晨/周一掉 0%;`paceOf` 允许周一/1 号起步的首周期计入;趋势页补 `🌱` 说明。
- **拍照与日历**:`CheckinSheet` 支持前后摄切换与相册选图(`media.ts` `encodeImageFile`);`CalendarView` 周/月格显示天气打卡与备注角标。
- **轻搜索 / 记账 / 图标搜索**:顶栏/侧栏新增 `SearchSheet`(搜备注/记账/天气打卡);`ExpensePad` 支持物理键盘与同分类常用金额;支持月预算(`prefs.budget`,设置页配置 + 主页提醒 + 趋势进度条);`ActivityEditor` 新增涂鸦/emoji 搜索(`iconAliases.ts`)。
- **导出与依赖清理**:设置页新增 UTF-8 BOM CSV 导出(`export.ts`)与 JSON 备份范围说明;移除 `src/db/*`、`drizzle.config.json` 与未使用的 Postgres/Drizzle 依赖。

## UI 质感与手感打磨(M23,已完成,详见 docs/TODO-archive.md)
- **主题与可读性**:设置页主题图标改为 `spark`;`palette.ts` 新增 `isDarkColor` 自动给深色磁贴切白字;焦点光圈与图表轨道跟随主题变量;`html` 设 `color-scheme: light`。
- **弹层手势与固定头部**:`Sheet` 移动端抓手/头部支持下拉关闭;`ActivityEditor` / `CheckinGallery` 改用 `tall` + `header`;`DayDetail` 支持左右滑切日。
- **微动效与窄屏排版**:`ActivityTile` 打卡彩点迸发;`TodayCard` 全清 `👑` 与窄屏防挤压;桌面端 `.press` hover 轻浮;`PhotoImg` fade-in;`Seg` 与 `CalendarView` 适配 360px 不折行不遮挡。

## 选项卡与图表动效(M24,已完成,详见 docs/TODO-archive.md)
- **滑动高亮胶囊**:`Seg`(`ui.tsx`)用 `offsetLeft`/`offsetWidth` + `ResizeObserver` 驱动 190ms 滑动胶囊,避免 `getBoundingClientRect` 受弹层 `transform` 影响。
- **利落切换动效**:`globals.css` 定义 `animate-swap`(180ms 轻抬 5px + 淡入)覆盖全站选项/分页/日期/调色板切换;注意同级多个重挂动画容器必须用不同 key(如 `spend-${g}` / `cats-${g}`)。
- **图表入场动效**:`BarChart` 错峰向上生长、`Ring`/`Donut` 纯 CSS `stroke-dasharray` 扫入(单项 100% 闭合无缺口)、`MiniTrend` `pathLength=100` 描线、预算/分类/星期柱状图错峰入场,全部受 `prefers-reduced-motion` 自动关闭。

## 拍照延迟倒计时(M25,已完成,详见 docs/TODO-archive.md)
- `CheckinSheet` 支持 `关 / 3s / 5s / 10s` 延迟拍摄:全屏大号倒计时(`animate-pop`)、倒计时期间点快门或按 Esc 可取消、拍照瞬间快门闪白 + 轻震动。

## 空间流水转场与闭环质感(M26,已完成,详见 docs/TODO-archive.md)
- **方向感转场**:`Overlays.tsx` 维护 `tabDir`(-1/0/1) 驱动主页面左右滑入;`App.tsx` 的 `SideNav` / `BottomNav` 带滑动胶囊;`CalendarView` / `DayDetail` / `CheckinGallery` 翻页均按方向左右滑入。
- **弹层对称退场**:`Sheet` 在 `open=false` 后保留 155ms 播完 `animate-sheet-out` + `animate-fade-out`(配 `backdrop-blur-[2px]` 与 `pointer-events-none`);`Overlays.tsx` 用 `useSheetSlot` 配合 170ms 延迟卸载。
- **触感与省电**:Toast 移到移动顶栏下方并带退场淡出;`ExpensePad`/`TodayCard` 金额 `animate-num-pop`;`ActivityTile` 支持右键/长按 450ms 编辑且不误触打卡;`Backdrop` 在 `ui.camOpen` 时暂停动画。

## 主题视觉精修(M27,已完成,详见 docs/TODO-archive.md)
- **手绘轻粒子与插画**:`themes.ts` 用 `particle` 替代 `glyphs`,底纹轻印降噪;`Backdrop.tsx` 的 `ParticleArt` 渲染同色系低透明度手绘 SVG 粒子(0 原生 Emoji),`SceneArt` 重绘 6 套柔和角落/底部插画(星夜为弯月+云雾+星座连线)并全部带缓动呼吸(受 `bgAnim && !camOpen` 控制)。
- **实景主题卡与顺滑换肤**:`Settings.tsx` 主题卡直接铺入真实 `patternOf(t)` + 渐变与迷你顶栏预览,补上 `动态背景` 标签;`body`/顶栏/侧栏带 200~260ms 变色过渡。

## 收尾细节抛光(M28,已完成,详见 docs/TODO-archive.md)
- **冷启动零闪烁**:`layout.tsx` `<head>` 内联同步脚本在首帧前读取 `colday:prefs:v1` 写入主题 CSS 变量与 `theme-color`(与 `themes.ts` 同步维护)。
- **焦点与键盘**:`Sheet` 延迟 170ms(且仅当 `sheetStack.length === 0`)归还焦点,彻底避免 `Enter` 尾事件重新触发背后打开按钮;`ExpensePad` 支持 capture 阶段 `Enter` 保存关闭与长按 `⌫` 清零。
- **GitHub 式清空确认 & 设置折叠 & 自动滚入视口 & 轻音效**:`Settings.tsx` 清空数据改为输入 `确认清空` 才解锁危险按钮的确认弹层;「云同步」移至「偏好与数据」上方且二者默认折叠(`grid-template-rows` 220ms 展开/180ms 收起,`anchor="sync"` 时自动展开);`src/lib/scroll.ts` (`scrollIntoViewSoft`) 在设置折叠卡、日历周↔月平滑高度过渡、调色板展开超出视口时自动平滑滚入视野;新增纯 WebAudio `src/lib/sound.ts` 及 `prefs.sound` 开关(默认关)。
- **其他抛光**:`CalendarView` 今日周几 `text-ink/80`;`Records` 筛选统计条带标签与 `animate-swap`;`CheckinGallery` 大图支持左右滑页;`OutfitViewer`/`CheckinSheet` 补全对称退场;`PermPanel` 文案更新。

## 趋势页天气走势卡(M30,已完成,详见 docs/TODO-archive.md)
- **数据层(`weather.ts` / `storage.ts`)**:新增 `fetchForecast` / `loadForecast` / `readCachedForecast` / `readWeatherHistory` 与 `KEYS.wxForecast`(30 分钟缓存)、`KEYS.wxHistory`(自动归档过往每日天气,最多 365 天),使用免费免 Key 的 Open-Meteo `forecast` API(`past_days=3&forecast_days=6`)拉取实时 + 过往 3 天 + 今天 + 未来 5 天,并同步写入 `KEYS.wxCache` 供穿搭推荐复用。
- **UI(`WeatherCard.tsx` / `Trends.tsx` / `Records.tsx`)**:移除主页原 `TrackCard`,将 `WeatherCard` 整体置于趋势页顶部;合并 `db.checkins`(OOTD 历史天气)+ `KEYS.wxHistory` + 实时预报构成完整时间轴,默认展示「主题×天气联动顶栏(混色渐变+主题底纹+迷你手绘动效天气)+ 可持续向左滑动直至最早历史记录的温差降雨双曲线图(断档处虚线桥接)」,点击平滑展开明细抽屉(`followExpand` 帧同步跟滚,含 7 套天气手绘 SVG 动效、4 项指标、全历史逐日条与当日穿搭直达),曲线/天空/标签配色实时联动天气状态与 `prefs.theme`。

## 元气笑脸小日历 PWA 图标与 6 套主题联动(M31,已完成,详见 docs/TODO-archive.md)
- **图标生成(`scripts/gen-icons.mjs`)**:用 `sharp` 从统一手绘矢量模板生成默认主图标(`public/favicon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`)以及 6 套主题专属图标(`public/icons/apple-<id>.png`、`fav-<id>.png`),全部自动纳入 `gen-sw.mjs` 离线预缓存。
- **主题联动(`App.tsx` / `Backdrop.tsx` / `layout.tsx` / `Settings.tsx`)**:顶栏 `Logo` 与 `<link rel="icon">` / `<link rel="apple-touch-icon">` 随 `prefs.theme` 实时及冷启动首帧同步切换,Safari 切好主题再添加到主屏幕即可获得对应主题桌面图标。

## 安卓 Chrome 渲染约定(M32,重要,新代码必须遵守)
- **不要用** `background-attachment: fixed`(底纹在 `body::before`)、大面积 `backdrop-filter`、粒子/常驻元素上的 `will-change`。
- 动画只加在 HTML 元素或最外层 `<svg>` 上;超大图层只做 `translate`,不做 `scale`;整页级入场不要从 `opacity: 0` 起步。
- 触屏打开弹层不自动聚焦输入框(会弹软键盘);背景层用 `cqh/cqw` 不用 `vh/vw`。
- 插画表情统一用 `components/art/CuteFace`。
- 布局:**不要用 CSS `columns`**(用显式两列);矮屏用 `short:` / `squat:` 变体(`globals.css`,JS 侧 `lib/useMedia.ts` 的 `SQUAT`)。
- 绘图(M32.4):心情 `art/MoodFace`、记账分类 `art/CatIcon`、天气 `art/WeatherArt`(小尺寸 `WxIcon`);界面上不要再直接渲染这三类系统 emoji(纯文本场景除外)。涂鸦的主色 `c` 现在是 `url(#渐变)`,图标绘制函数里**不要对 c 做字符串拼接**。
- 空状态用 `art/Illus`(`Empty` 组件支持 `art=`),不要再放单个大 emoji。
- 视觉复核方法(M32):`/tmp` 里装 playwright chromium,缺的系统库用自定义目录 `apt-get -o Dir::State::Lists=… -o Dir::Cache=… update/download` + `dpkg-deb -x`;在 844×390 / 1280×800 / 390×844 灌数据截图(脚本不入库)。
