# 已完成里程碑归档(原文)

> M46 从 `TODO.md` 移出。这里只作查阅;现行待办、待真机确认、否决项都在 `../TODO.md`,代码约定在 `../AGENTS.md`。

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

## ✅ M7 — 更新功能 + 离线可用
目标:断网下 PWA 完全可用;更新下载后即使离线也不会回退/丢失已下载的新版本。
- [x] M7.1 构建后生成预缓存清单(`scripts/gen-sw.mjs`,postbuild;Node=`public/sw.js`,静态导出=`out/sw.js`),版本号=内容哈希
- [x] M7.2 新 SW:按版本分缓存、安装时原子预缓存(失败则旧版本继续用)、复用旧缓存里的哈希文件(增量)、
      导航缓存优先(HTML 与 JS 版本一致)、**不自动 skipWaiting**,用户确认后才激活;激活后才清理旧缓存
- [x] M7.3 前端 `pwa.ts`:检测 waiting/installing/更新就绪状态、检查更新(定时+回前台+手动)、应用更新、`storage.persist()`
- [x] M7.4 UI:顶栏「新版本」小图标/提示、设置页「更新」卡片(版本号、检查、立即更新)、离线状态指示
- [x] M7.5 离线时同步不报错(排队,恢复网络自动同步)
- [x] M7.6 验证(Playwright+Chromium,`next start`):v1 安装→部署 v2→后台下载为 waiting(两套缓存并存)→断网重载仍可用且保留 waiting→
      重启浏览器后 v2 自动接管且离线可用(旧缓存才被清理)→页面开着断网点「更新」→刷新后为新版本,localStorage 数据保留
- [x] M7.7 更新 AGENTS.md / TODO.md,push

## ✅ M8 — 转圈修复 + 主题底纹 + 图标精修
- [x] M8.1 HF 同步「一直转圈」:根因=fetch 无超时 → `busy` 永不释放。现在每个请求 30s 超时、整次同步 90s 总超时(`syncWithTimeout`);
      后台自动同步不再显示转圈(仅手动/首次/出错后才转)
- [x] M8.2 PWA 更新「一直转圈」:根因=阶段靠事件推断,首次安装/直接激活时停在 downloading,且 downloading 时不再重试。
      改为 `reconcile()` 从 registration 真实状态推导;检查 20s 超时、下载 3 分钟看门狗;SW 预缓存每文件 45s 超时(含 body)
- [x] M8.3 主题底纹各不相同(`themes.ts` `patternOf`):糖果=波点、海洋=波浪线、森林=叶子、晚霞=斜纹、樱花=小花、星夜=四角星;
      每个主题另有上下渐变(`tint`),糖果加彩虹、樱花加花枝场景
- [x] M8.4 图标精修(`src/lib/doodles2.tsx` 的 `REFINED`,优先级最高):run/swim/yoga/skip 改为小人(肤色头+主色上衣),
      ball 改沙滩球,tennis/sun(带笑脸)/snow/dog/bird/tent/car/broom/guitar 重画
- 预览图标的办法:esbuild 打包 ActivityIcon + `react-dom/server` 渲染成 SVG,再用 sharp 转 PNG 看(见 AGENTS)

## ✅ M9 — 主页合并(移除「今日」页)
- [x] 删除 `views/Home.tsx` 与「今日」标签;原「记录」页成为主页(默认标签 `log`,图标 home,名称「主页」)
- [x] 去掉日期条;主页 = 提醒 + 今日卡片(打卡/记账) + 整体追踪 + 日历(含活动筛选)
- [x] 今日卡片去掉「+」新活动;日详情空状态改为跳设置;新增活动统一在设置页

## ✅ M10 — 宠物活动图标 + 主页快捷区限行
- [x] M10.1 宠物涂鸦图标(刷牙/洗澡/毛线球/骨头/遛狗/食盆/铲屎/梳毛/剪指甲/看医生/飞盘 + 猫刷牙/狗刷牙),`src/lib/doodlesPets.tsx`;选择器新增「宠物」分组 + emoji 宠物分组
- [x] M10.2 新建活动时的「宠物模板」快捷项(点一下自动填名称/图标/颜色)
- [x] M10.3 主页快捷区(TodayCard)最多 3 行,最后一格 = 「更多」(总数超过 3 行时);默认显示最近点过的(排序在进入页面/关闭「更多」时刷新,避免点击后图标跳动)
- [x] M10.4 「更多」弹层:显示全部活动,可直接打卡
- [x] M10.5 验证(typegen/tsc/build/build_and_start)+ 更新 AGENTS.md,push
- 实现:`src/lib/doodlesPets.tsx`(PETS)、`src/lib/petPresets.ts`、`src/components/QuickTiles.tsx`(`QUICK_ROWS=3`;列数 3,宽屏 xl 为 4)

## ✅ M11 — Bug 台账清零(`feat/BUGS.md`,除 BUG-10)
> 用户指示:先把已知 bug 修掉;**BUG-10(缩放/userScalable)不做**——放大是设备端的事,本项目是 App(已在台账标 `[-]` 并写明理由)。
- [x] M11.1 审查修复第一批:`BUG-01` Esc 丢备注 · `BUG-02` 快捷区列数 · `BUG-03` 归档活动历史 · `BUG-04` 主题色 meta · `BUG-05` 中转限流/同源/方法白名单 ·
      `BUG-06` 中转超时 · `BUG-11` 嵌套按钮 · `BUG-12` 弹层焦点 · `BUG-13` manifest 路径 · `BUG-14` gen-sw 探测 · `BUG-15` SW 跨缓存兜底 · `BUG-20` 提醒去重
- [x] M11.2 编辑器与设置页:`BUG-07`&`BUG-16` iOS 安装入口 + 设置页格子 · `BUG-08` emoji 输入 · `BUG-09` 宠物模板 schedule
- [x] M11.3 数据层:`BUG-17` storage 封装/SSR 守卫 · `BUG-18` 清空可撤销 + 墓碑瘦身 · `BUG-19` 同步覆盖可见
- [x] M11.4 验证(typegen/tsc/build/build_and_start 全过;中转 curl 实测:无 Origin/异源 403、DELETE 405、第 241 次起 429、同源转发 200)+ 文档 + push
- 结果:台账 20 条 → 19 修复 + 1 否决(BUG-10),0 待处理。

## ✅ M12 — 休闲娱乐图标(旅行 / 逛街 / 娱乐)
> 用户需求:增加娱乐休闲类 icon,像旅行、逛街等。每个子步骤做完立即 commit + push(防丢进度)。
- [x] M12.1 旅行类涂鸦:护照/地图/地球/海滩/酒店/门票/火车/邮轮/篝火/博物馆/熊猫(动物园) → `src/lib/doodlesLeisure.tsx`
- [x] M12.2 逛街类涂鸦:逛街(双购物袋)/购物袋/商场/手提包/连衣裙/价签/口红/墨镜 + `shop` 分组(复用 shoe/cart/gift/wallet)
- [x] M12.3 娱乐类涂鸦:摩天轮/爆米花/保龄球/台球/街机/戏剧面具/风筝/温泉/烧烤/火锅/野餐/钓鱼 + `leisure` 分组(复用 movie/game/mic/guitar/dice)
- [x] M12.4 选择器接入:`DOODLE_GROUPS` 新增 旅行/逛街/娱乐 三组(随 M12.1-3 落地)+ `ActivityIcon` 查找链加入 LEISURE + emoji 新增 旅行/逛街/休闲 三组
- [x] M12.5 新建活动「休闲模板」20 个 chips(`src/lib/leisurePresets.ts`),与宠物模板用 🎡休闲 / 🐾宠物 分段切换
- [x] M12.6 验证:typegen/tsc/build/build_and_start 全过;三组图标逐一渲染 PNG 目检;AGENTS.md / feat/README 已同步
- 结果:新增 31 个涂鸦(旅行 11 + 逛街 8 + 娱乐 12)、3 个涂鸦分组、3 个 emoji 分组、20 个休闲模板。
- 后续想法(未排期):旅行/逛街图标继续补充(行李牌、帐篷营地、冰淇淋店、美甲等);模板按用户常用排序。

## ➖ M13–M15 旧排期
已并入 M22 / M36 与上面「下一步」;逐条状态见 `feat/FEATURES.md`。

## ✅ M16 — 日详情改为「只显示当天做了什么」+ 加号选择活动
> 用户需求:日历点某一天 → 只显示当天做了什么(去掉快捷点击卡片),但带一个「+」(M9 删掉过的那种),点 + 之后才能选择活动。
- [x] M16.1 `DayDetail`:移除快捷卡片网格;只列当天已做活动(图标/名称/备注)+ 虚线「+」按钮;已做条目带 ✕ 可取消(没了卡片后的撤销入口)
- [x] M16.2 点 + 弹出「选择活动」弹层(`ActivityPicker`,z=60,叠在日详情之上):点选打卡/再点取消,✓ 关闭;无活动时显示去设置的齿轮
- [x] M16.3 验证(typegen/tsc/build/build_and_start)+ 更新 AGENTS.md(页面说明里「日详情无 + 入口」已过时)+ push
- 注意:主页 TodayCard 的快捷区不变,「新建活动」仍只在设置里;这里的 + 只是"给这一天选已有活动打卡"。

## ✅ M17 — 活动颜色:调色板 + 自动分配没用过的颜色 + 点击重新随机
> 用户需求:项目(活动)的主题色允许自定义(调色板),自定义区默认折叠,点颜色的彩色圆点后展开;新建活动自动分配「从没用过」的颜色,可再点一下重新随机;最好向前兼容。每个子步骤做完立即 commit + push。
- [x] M17.1 排期 + 设计(本节)
  - 设计:颜色仍存 `Activity.color`(字符串,**数据结构不变**,旧数据/旧同步文件零迁移)。新增 `src/lib/palette.ts`(纯函数,无 React 依赖):
    `normHex`(接受 #rgb/#rrggbb,统一成小写 #rrggbb;不合法返回 null)、`hexToHsl/hslToHex`、`PALETTE`(原 10 色 + 14 个新色)、
    `usedColors(db, exceptId?)`(未删除活动,含归档)、`pickUnusedColor(used, avoid)`(先在 PALETTE 里挑没用过且没试过的;用完后用 HSL 色相间距最大化生成新色)。
  - Prefs 新增可选字段 `customColors?: string[]`(最多 12 个,保存活动时自动收藏自定义色;旧 prefs 没有该字段 → 读取时补 `[]`)。
  - 编辑器:颜色行默认折叠 = 一个大色点(点它展开/收起调色板)+ 🎲「换一个没用过的」按钮 + 色值文字;展开后 = 预设色格(已被别的活动占用的色带小点标记)+ 收藏的自定义色 + 色相/饱和度/明度滑条 + 十六进制输入 + 系统取色器。
  - 新建活动:初始色 = 没用过的随机色;连续点 🎲 不会重复刚试过的颜色。宠物/休闲模板自带颜色:仅当用户还没手动选色、且模板色没被占用时才覆盖。
- [x] M17.2 `palette.ts` + Prefs.customColors(向前/向后兼容读取) + 脚本级自测
- [x] M17.3 编辑器 UI:折叠颜色行、调色板、自动分配、重新随机
- [x] M17.4 验证(typegen/tsc/build/build_and_start 全过)+ 更新 AGENTS.md / feat/README + push
- 验证:`node --experimental-strip-types scripts/test-palette.mjs`(纯函数 40+ 断言);ColorPicker 用 jsdom+esbuild 做过交互测试(默认折叠/展开/🎲 不重复且避开已用色/滑条/十六进制/点色格,全部通过)。
- 兼容性:`Activity.color` 仍是字符串、`DB.v` 仍为 1、同步文件格式不变;`Prefs.customColors` 可选(旧 prefs 读取时补 `[]`);
  读取与合并时 `fixActivityColors` 把非 `#rrggbb` 的颜色规范化(正常数据返回同一引用,不触发保存)。旧版客户端读到新色只是普通 #rrggbb,无影响。
- 交互说明:折叠行 = 色点(点它展开/收起)+ 🎲「换一个」(重新随机没用过的色)。新建活动一打开就已自动分配好没用过的颜色。
- 后续想法(未排期):在设置页活动列表里直接改色;颜色色盲友好模式。

## ✅ M18 — 日常清洁 / 盥洗 / 个人护理图标
> 用户需求:增加日常清洁、盥洗、个人护理等等的 icon。每个子步骤做完立即 commit + push(防丢进度)。
- [x] M18.1 排期 + 设计(本节)
  - 设计:沿用 M12 模式。新涂鸦放 `src/lib/doodlesCare.tsx`(`CARE`,查找链最后一位:REFINED → D → MORE → PETS → LEISURE → CARE),本文件不 import 其它图标库。
    选择器分组 `clean/wash/care` 写进 `doodles.tsx` 的 `DOODLE_GROUPS`(可复用已有 broom/washer/dish/trash/shower/tooth/drop/pill 等)。
    emoji 新增三组;新建活动模板 chips 新增第三个分段「🧼 清洁护理」(`src/lib/carePresets.ts`,类型复用 `petPresets.Preset`)。
  - 新 key 不得与已有 key 重名(包括 `comb`/`clipper`/`petbath` 等宠物类)。
- [x] M18.2 日常清洁涂鸦:mop/vacuum/bucket/spray/sponge/gloves/laundry/iron/duster/toilet + `clean` 分组(已落地 `src/lib/doodlesCare.tsx` + ActivityIcon 查找链 + `clean` 分组,已目检 PNG)
- [x] M18.3 盥洗涂鸦:toothbrush/toothpaste/soap/bathtub/faucet/towel/handwash/shampoo/razor/floss + `wash` 分组(已落地,`wash` 分组含已有的 shower/tooth/drop,已目检 PNG)
- [x] M18.4 个人护理涂鸦(13 个):cream/lotion/facemask/sunscreen/nailpolish/hairdryer/perfume/lipbalm/eyedrops/makeupbrush/cottonswab/hairbrush/handmirror + `care` 分组(复用 lipstick/pill/clipper;原计划的 nailclip 与宠物 clipper 太像,换成 hairbrush/handmirror),已目检 PNG
- [x] M18.5 选择器接入(clean/wash/care 三个涂鸦分组随 M18.2-4 落地)+ emoji 三组(clean/wash/care)+ 编辑器模板分段改为 4 段「🎡休闲 / 🐾宠物 / 🧹清洁 / 🧴护理」(`src/lib/carePresets.ts`:清洁 12 个、护理 20 个,带合理默认频率:每天/每周几/每月1号)
- [x] M18.6 验证:typegen / tsc / build / build_and_start 全过;三组图标逐一渲染 PNG 目检;AGENTS.md / feat/README 已同步
- 结果:新增 33 个涂鸦(清洁 10 + 盥洗 10 + 个人护理 13)、3 个涂鸦分组(clean/wash/care)、3 个 emoji 分组、32 个新建模板(清洁 12 + 护理 20)。
- 后续想法(未排期):更多护理图标(指甲钳、体重秤已有、镜子/体温计、卫生巾/纸巾)、清洁模板按家庭常用排序、模板自带提醒时间。

## ✅ M19 — 天气打卡 + OOTD(一个按钮) / 摄像头+定位权限 / 备注合并为每日综合备注
> 用户需求(直接提出,不对应 F-xx/BUG-xx)。每个子步骤做完立即 commit + push;文档与代码同一个 commit。
- [x] M19.1 排期 + 设计(本节)
  - **备注**:活动级备注废弃(`Log.note` 保留字段仅作迁移用),只有 `DayMeta.note` 每日综合备注。迁移 `migrateNotes`(纯函数,`src/lib/notes.ts`):
    把每条 log 的 note 以「活动名:备注」追加进当天 DayMeta.note 并清掉 log.note(幂等;同步合并到旧客户端数据后会再跑一次)。
  - **日详情**:已做活动不再显示备注长条(只有图标+名称+✕);综合备注 textarea 放大(≥6 行、可纵向拉伸),不再 maxLength。
  - **打卡数据**:`DB.checkins: Record<date, Checkin>`(每天一条,重拍覆盖;随 colday.json 同步;旧数据 `?? {}`)。
    `Checkin` = 日期/时间戳/位置(经纬度保留 2 位小数 + 地名)/天气(WMO 码、温度、体感、最高最低、湿度、风速、降水概率)/照片文件路径 `file`/是否已上传 `up`。
  - **照片**:前置摄像头拍照 → canvas 缩到长边 ≤960 → 低质量编码(**WebP q≈0.6**,不支持时回退 JPEG;用户写的“webm”按图片 WebP 理解,单帧 webm 无法 <img> 展示)。
    本地 IndexedDB(`colday-media`:blobs + meta)缓存,**最多 300 张**(超出按最早入库淘汰「已上传」的;未上传的受保护,避免丢唯一副本)。
    上传到 HF bucket:`ootd/<date>-<ts>.webp`(复用 sync.ts 的 relay/fetch/commit);同步关闭时先留本地,开启后自动补传。别的设备/被淘汰的图在回看时从 bucket 按需下载并重新缓存。
  - **天气**:`navigator.geolocation` → Open-Meteo(免 key,CORS)取当前+当日最高最低;地名用 BigDataCloud 反查(尽力而为,失败只显示经纬度)。拍照页一打开就并行请求定位+天气。
  - **入口**:主页 TodayCard 头部新增一个按钮(相机+天气图标,已打卡时显示当天缩略图),点击进入拍照页;旁边小按钮进入「回看」网格;日详情顶部也显示当天照片+天气。
  - **权限**:设置页新增「权限」面板,可主动申请摄像头 / 位置并显示状态(Permissions API,不支持则只显示“未知”)。
- [x] M19.2 数据层(已落地,`scripts/test-notes.mjs` 通过):types(Checkin/Weather/DB.checkins)、seed、store(saveCheckin/removeCheckin/markUploaded、loadDB/mergeDB/replaceDB/wipe/diffStats/normalize 带上 checkins)、`notes.ts` 迁移 + 自测脚本
- [x] M19.3 备注 UI(已落地:活动改 chips,综合备注 7 行可拉伸):日详情去掉活动备注长条、综合备注输入框放大;启动时迁移历史备注
- [x] M19.4 媒体层(已落地 `weather.ts`/`photoStore.ts`/`media.ts`,`scripts/test-photostore.mjs` 通过):`photoStore.ts`(IndexedDB + 300 张 LRU 淘汰)、`weather.ts`(定位/天气/反查/WMO 码表)、`media.ts`(bucket 上传/下载)、sync.ts 导出所需函数
- [x] M19.5 UI(已落地):`CheckinSheet`(摄像头预览/拍照/确认/只记天气兜底)、`CheckinGallery`(回看)、TodayCard 按钮、日详情展示、Icon 加 camera
- [x] M19.6 设置页权限面板(`PermPanel`,Permissions-Policy 头已加) + 后台补传队列(`MediaSync`)
- [x] M19.7 验证:typegen / tsc / build / build_and_start 全过;jsdom 交互测试通过(备注合并、日详情无备注条、摄像头被拒→只记天气、回看/删除);AGENTS.md / feat/README 已同步
- 结果:主页相机按钮一键「天气打卡 + OOTD」;历史活动备注自动并入每日综合备注;日详情只留活动 chips + 大号综合备注。
- 未在真机验证(沙箱没有可用浏览器/摄像头):实际拍照 → WebP 编码 → IndexedDB → bucket 上传这条链路只做了代码审查 + `pickEvictions` 单测,首次真机使用请重点看:iOS 是否回退 JPEG、bucket 里是否出现 `ootd/` 文件。
- 后续想法(未排期):按天气/温度筛选穿搭、周/月穿搭拼图、历史日期补拍(从相册选)、缩略图单独缓存、bucket 里孤儿照片清理、天气打卡提醒。

## ✅ M20 — iOS 定位权限误报修复 + OOTD/天气卡片 + 相似天气历史穿搭推送
> 用户需求(直接提出)。每个子步骤做完立即 commit + push;文档与代码同一个 commit。
- **问题**:iOS 已开启定位,进入 OOTD 仍提示「没有位置权限」。可能根因:(1) 定位请求排在 `await getUserMedia` 之后,脱离了用户手势,且和相机弹窗相邻,iOS 会直接回 PERMISSION_DENIED;
  (2) `getCurrentPosition` 只试一次,iOS 偶发的瞬时失败(code 1/2)被一概当成「没权限」;(3) 没有兜底(上次位置/IP 近似位置),也没有手动「重新定位」按钮。
- [x] M20.1 排期(本节) + 定位修复(已落地 `weather.ts` getPosition/locateWeather/quietWeather、`CheckinSheet` 先定位后开相机 + 重新定位按钮):`getPosition` 改为多策略(低精度 → 高精度 → watchPosition)+ 用 Permissions API 区分「真拒绝」与「瞬时失败」;
  成功的位置缓存 `colday:lastpos:v1`;失败时回退上次位置 → IP 近似位置(BigDataCloud 无参数反查);提示文案区分(含 iOS 设置路径);拍照页**先在点击手势里发起定位**再开摄像头;拍照页加「重新定位」按钮
- [x] M20.2 (`scripts/test-ootd.mjs` 通过) `ootd.ts` 纯函数:天气相似度(体感/最高最低/降水/WMO 类别)+ 选择(阈值内随机,排除今天与当前展示)+ `scripts/test-ootd.mjs` 自测
- [x] M20.3 (`OutfitCard.tsx`:`OutfitCard`/`OutfitViewer`/`DayFacts`/`ActChips`) `OutfitCard`:OOTD + 天气 + 当天备注 + 当天做的事情 的卡片(用于推荐、回看、日详情);全屏查看 `OutfitViewer`
- [x] M20.4 (`OutfitPush.tsx`,挂在 Records 的 TodayCard 之后;定位兜底自测 `scripts/test-geo.mjs` 通过) 主页「今日穿搭推荐」自动推送卡片:今天天气(今日打卡 → 缓存天气 → 静默取天气,不弹权限)→ 找历史相近天气的 OOTD → 多个则随机,「换一个」;回看 Viewer 也展示备注 + 活动
- [x] M20.5 验证:typegen / tsc / build / build_and_start 全过;`test-ootd.mjs` / `test-geo.mjs` / `test-notes.mjs` 通过;AGENTS.md / feat/README / TODO 已同步
- 结果:① iOS 误报「没有位置权限」→ 多策略定位 + 区分真拒绝 + 上次位置/IP 兜底 + 手动「定位」按钮;② 主页自动出现「今日穿搭推荐」卡片(历史相近天气的 OOTD,多张随机,可换一个/今天不再推荐),点开可看天气明细 + 当天备注 + 当天做的事情;回看 Viewer 也显示备注与活动。
- 未在真机验证(沙箱无 iOS/摄像头):请重点看 iOS 主屏幕 App 里 ① 进入拍照页是否先弹位置再弹相机 ② 顶部是否显示天气;若仍失败,顶部红字会说明是「真拒绝」还是「暂时拿不到」,点「定位」可重试。
- 后续想法(未排期):推荐卡片分享成图(canvas 合成卡片)、按穿搭标签/风格筛选、设置里调「接近」阈值、真正的系统通知(需要服务端 Web Push,当前是应用内自动推送)。

## ✅ M21 — 日详情弹层 app 化:统一顶部高度 + 固定头部 + 仅内容滚动
> 用户需求(直接提出)。每个子步骤做完立即 commit + push;文档与代码同一个 commit。
- [x] M21.1 `Sheet`(`components/ui.tsx`)新增可选 props:`tall`(统一高度:窄屏 `.sheet-tall` = `100dvh - 3.5rem - safe-area-top`,宽屏 `min(860px, 100dvh-2rem)`,内容多少都不改变弹层大小)、
  `header`(固定在抓手下方、带分隔线,不随内容滚动);内容区 `flex-1 min-h-0 overflow-y-auto overscroll-contain`;遮罩 `touch-none` 防止拖动时背后页面跟着动。其他弹层不传这两个参数,行为不变。
- [x] M21.2 `DayDetail` 改用 `tall` + `header`:左右翻页(前/后一天)、日期 + 周几 + 「今」标、关闭按钮固定;心情/天气打卡/活动 chips/记账/综合备注在下面滚动。
- [x] M21.3 验证:typegen / tsc / build / build_and_start 全过。
- 后续想法(未排期):日详情内左右滑动切换前后一天(要避开 textarea/滚动冲突)、其余大弹层(活动编辑器、回看)也改用 `tall`+`header`、下拉关闭手势。

## ✅ M22 — 体验打磨批:追踪优化 / 拍照升级 / 轻搜索 / 记账与图标 / CSV 导出 / 依赖清理
> 用户需求(直接提出)。
- [x] M22.1 追踪与趋势优化:主页 `TrackCard` 在 `overall.tracked.length === 0` 时直接隐藏(不再显示空白 `🌱` + `…`);修复 `overallPace` 改为以截至昨天 `expectedY` 为基准、含今日打卡为实际,避免周一/清晨掉到 0%;`paceOf` 允许周一/1 号起步的完整首周期计入;趋势页「追踪/预测」补充 `🌱` 解锁门槛说明
- [x] M22.2 天气打卡与日历升级:`CheckinSheet` 支持前后摄像头切换(后置不镜像)与相册选图(`media.ts` 新增 `encodeImageFile` 复用 960p WebP/JPEG 管线,无摄像头兜底页也可直接选图);`CalendarView` 周/月视图展示天气打卡与综合备注角标
- [x] M22.3 高频交互升级:新增全局轻搜索 `SearchSheet`(顶栏/侧栏入口,支持搜每日备注/记账/天气打卡地点,空输入展示最近备注);`ExpensePad` 支持桌面物理键盘输入与同分类最近 3 个常用金额 chips(`F-14`);支持每月预算(`prefs.budget`),主页 `Reminders` 满 80%/超支提醒 + 趋势支出卡预算进度条(`F-13`);`ActivityEditor` 新增涂鸦/emoji 中文别名搜索(`iconAliases.ts`,`F-11`)
- [x] M22.4 数据导出与工程瘦身:设置页新增打卡 CSV / 记账 CSV 导出(UTF-8 BOM,`export.ts`)并注明 JSON 不含本地穿搭照片;移除模板遗留的 `src/db/*`、`drizzle.config.json` 与 `drizzle-orm`/`pg`/`dotenv`/`drizzle-kit`/`@types/pg` 依赖
- [x] M22.5 验证:Node 构建 + `STATIC_EXPORT=1` 静态导出构建 + `next typegen` + `tsc --noEmit` + 全部纯函数单测通过

## ✅ M23 — UI 质感与交互手感打磨
> 用户需求(直接提出),并完成本地部署与桌面/移动端(375px & 360px)真实浏览器视觉验证。
- [x] M23.1 视觉一致性修复:修复设置页主题面板 `icon="sparkle"`→`"spark"` 缺失图标;`palette.ts` 新增 `isDarkColor` 让深色自定义活动磁贴自动切换白色文字;焦点光圈、图表轨道与网格线改为跟随主题 CSS 变量(`var(--color-sun)` / `var(--color-cream)` / `var(--dot)`);`html` 补充 `color-scheme: light`(`F-16`)
- [x] M23.2 App 级弹层与手势:`Sheet`(`ui.tsx`)移动端顶部抓手与头部支持跟手下拉关闭;`ActivityEditor` 与 `CheckinGallery` 统一为 `tall` + 固定 `header`;`DayDetail` 支持水平轻滑切换前/后一天
- [x] M23.3 微动效与窄屏打磨:`ActivityTile` 打卡新增纯 CSS 彩点迸发微动效(尊重 `prefers-reduced-motion`);`TodayCard` 今日预定全清显示 `👑` 彩蛋并优化 360px 头部间距;桌面端 `.press` 新增克制 hover 浮起反馈;`PhotoImg` 增加渐显与加载脉冲;修复 360px 下 `Seg` 折行与 `CalendarView` 周范围文字被 `<` 遮挡
- [x] M23.4 本地构建部署验证:Node + `STATIC_EXPORT=1` 双构建通过,本地 `next start` 启动后经真实浏览器验证(1280×800 / 375×812 / 360×740)全部功能与视觉 0 报错、0 溢出/重叠

## ✅ M24 — 选项卡滑动指示器、内容切换过渡与图表入场动效
> 用户需求(直接提出):保持利落自然、有交互感、不拖沓(均 < 480ms,遵循 `prefers-reduced-motion`)。
- [x] M24.1 全局 `Seg` 滑动高亮胶囊(`ui.tsx`):用 `useLayoutEffect` + `ResizeObserver` 精准测量当前选项位置与宽度,切换时 190ms 平滑滑动(首次挂载不飞入),覆盖活动编辑器、日历周/月、趋势周/月、搜索筛选、设置等全部选项条
- [x] M24.2 内容切换轻动效(`globals.css` `animate-swap` 180ms):覆盖主标签页、活动编辑器模板/图标分类/涂鸦与表情分组/频率面板、调色板展开(含箭头旋转+深色色块白勾)、日历周/月与翻页、日详情切日、搜索筛选、穿搭网格/大图回看
- [x] M24.3 图表入场动效(`Charts.tsx` / `Trends.tsx`):`BarChart` 柱子从基线错峰生长、`Ring`/`Donut` 顺时针扫入(并修复单项 100% 时 12 点钟 2px 缝隙)、`MiniTrend` 折线从左到右描线、月预算/分类/追踪进度条左向右铺展、星期柱状图错峰升起
- [x] M24.4 本地实测验证:真实浏览器验证捕获并修复 `Trends.tsx` 支出卡同级重复 `key={g}` 导致切周/月堆叠旧图的 bug(`spend-${g}` / `cats-${g}`),复测 0 报错、所有动效与排版正常

## ✅ M25 — 拍照延迟倒计时(3s / 5s / 10s)
> 用户需求(直接提出)。
- [x] M25.1 `CheckinSheet` 新增延迟拍摄档位选择(`关` / `3s` / `5s` / `10s`),快门显示当前档位;按下后全屏大号倒计时弹跳 + 轻震动反馈 + 拍照瞬间快门闪白
- [x] M25.2 倒计时期间快门变为珊瑚红 `✕` 可随时取消(Esc 优先取消倒计时),切镜头/关闭时自动清理定时器
- [x] M25.3 验证(`next typegen` / `tsc --noEmit` / Node & `STATIC_EXPORT=1` 双构建通过)并推送 `main`

## ✅ M26 — 空间流水转场 & 闭环质感打磨
> 用户需求(直接提出),本地生产构建并经桌面(1280×800)与移动端(360×740)真实浏览器实测通过。
- [x] M26.1 方向感空间转场:三大主页面(`App.tsx` + `Overlays.tsx` `tabDir`)按左右顺序 190ms 轻快滑入(`animate-from-right` / `animate-from-left`);桌面侧栏与移动底栏新增滑动高亮胶囊(`SideNav` / `BottomNav`,底栏 `bg-cream/95 backdrop-blur-sm`);`CalendarView` 翻周/月、`DayDetail` 切前/后一天、`CheckinGallery` 切更早/更近一天全部带方向感滑入
- [x] M26.2 弹层对称退场与毛玻璃:`Sheet`(`ui.tsx`)支持 150ms 下滑退场 + 遮罩淡出(`backdrop-blur-[2px]`,退场中 `pointer-events-none` 不挡点击);`Overlays.tsx` 新增 `useSheetSlot` 延迟卸载确保 `×`/保存/Esc/下拉全路径播放完整退场动画;Toast 移至移动顶栏下方并新增淡出退场(`store.tsx` `leaving`)
- [x] M26.3 触感细节与性能:`ExpensePad` 与 `TodayCard` 金额微弹(`animate-num-pop`),今日待办未完成圆点改虚线更易区分;`ActivityTile` 新增桌面右键/手机 450ms 长按直达编辑器(不误触打卡);`Trends`/`Settings` 卡片增加 26ms 极轻错峰(`.stagger-cards`);全屏拍照时 `Backdrop` 自动暂停底层动态背景(`ui.camOpen`)
- [x] M26.4 本地实测验证:桌面与 360px 移动端导航胶囊对齐偏差 ≤0.5px,所有弹层关闭后完全卸载,右键编辑不误触打卡,Toast 不遮挡顶栏,0 控制台报错

## ✅ M27 — 6 套主题视觉精修(手绘轻 SVG 粒子、柔和角落插画与实景预览卡)
> 用户需求(直接提出),本地生产构建并经桌面(1280×800)与移动端(360×740)真实浏览器实测通过。
- [x] M27.1 配色与底纹精修(`themes.ts`):优化 6 套主题(`糖果/海洋/森林/晚霞/樱花/星夜`)手账纸底色、渐变与柔光透明度,底纹 SVG 降噪至 0.78 轻印质感
- [x] M27.2 手绘轻粒子与场景插画(`Backdrop.tsx`):用同色系低透明度手绘 SVG(`ParticleArt`)全面替代系统原生 Emoji 漂浮粒子;重绘 6 套角落/底部水彩手绘插画(`SceneArt`,星夜改为手绘弯月+淡紫云雾+星座连线,晚霞补柔和霞云带,森林加三层远山+树影,糖果加奶油云,海洋柔浪加高光,樱花加飘落微瓣),全部主 SVG 支持缓缓流动/呼吸并受 `bgAnim` 与 `camOpen` 控制;柔光大圆透明度调低至通透不发灰
- [x] M27.3 实景预览主题卡与换肤过渡(`Settings.tsx` / `globals.css` / `App.tsx`):设置页 6 张主题卡直接铺入真实底纹+渐变+迷你顶栏/色点预览,补上 `🎞️ 动态背景` 标签;页面底色与顶/侧栏加入 200~260ms 顺滑换肤过渡
- [x] M27.4 本地实测验证:360px 下 3×2 主题卡无溢出,星夜/晚霞/樱花/森林实测 0 原生 Emoji 粒子、0 控制台报错、前景卡片清晰不抢戏

## ✅ M28 — 收尾细节抛光(零闪烁冷启动、GitHub 式清空确认、轻音效与焦点回归修复)
> 用户需求(直接提出),本地生产构建并经 360×740 真实浏览器实测通过。
- [x] M28.1 冷启动零闪烁与对比度:`layout.tsx` `<head>` 新增同步主题引导脚本(首帧前写入上次主题变量与 `theme-color` meta,`suppressHydrationWarning`,0 水合报错);`CalendarView` 周视图今日周几改用 `text-ink/80` 提升深色主题对比度;`Records.tsx` 活动筛选统计卡补 `animate-swap` 与「总计/连击/频率/最近」标签
- [x] M28.2 剩余手势与退场闭环:`CheckinGallery` 大图回看支持左右轻滑翻页;`OutfitViewer` 接通对称退场;`CheckinSheet` 改由 `useSheetSlot` 管理并带 150ms 淡入/淡出过渡
- [x] M28.3 记账键盘、安全清空、设置折叠与轻音效:`ExpensePad` 支持长按 `⌫` 450ms 一键清零,并在 `Sheet` 延迟 170ms 归还焦点(`sheetStack.length === 0`)彻底修复按 `Enter` 保存后重新触发背后「记账」按钮的 bug;`Settings.tsx` 改为 GitHub 式输入 `确认清空` 口令弹层(含当前数据量摘要、输入匹配才解锁危险按钮),并将「云同步」移至「偏好与数据」上方,二者默认折叠且带 220ms/180ms 网格行+淡入+微滑展开/收起动画(从顶栏同步按钮跳入自动展开);新增 `scroll.ts` (`followExpand`),在设置折叠卡、日历周↔月平滑缩放、调色板展开超出视口时帧同步边展开边跟滚(收起柔和归位,手动滚动即刻让权);`PermPanel` 文案同步为「摄像头(穿搭拍照)」;新增纯 WebAudio `sound.ts`(打卡/取消/全清皇冠/快门/记账轻音效)与设置页 `🔔 轻音效` 开关(默认关闭)
- [x] M28.4 本地实测验证:构建 `5eef43e879` / `97421bb757` 实测冷启动主题变量即刻生效、记账数字键与备注框按 `Enter` 均保存并干脆关闭、GitHub 式清空弹层口令校验正常、设置折叠卡与日历周↔月 `followExpand` 帧同步边展开边跟滚丝滑无异常、0 控制台/水合报错,`STATIC_EXPORT=1` 静态导出构建通过

## ✅ M29 — iOS 弹层下拉退场防闪烁与底部导航统一水平转场
> 用户真机(iOS)反馈修复,构建并直接推送 `main` 真机验证。
- [x] M29.1 修复 `Sheet` 下拉关闭闪一下(`ui.tsx` / `Overlays.tsx`):下拉达到阈值后不再先归零 `dragY` 再播 `animate-sheet-out`,改为从当前手指位置 `translate3d(0, dy, 0)` 经下一帧直接顺滑滑出屏底并同步淡出遮罩;移动端弹层 `header` 补 `touch-none`、`onTouchCancel` 仅回弹不误关、并记录 `touched` 避免回弹重播入场动画;`useSheetSlot` 卸载延迟调至 210ms 对齐
- [x] M29.2 修复底栏切「趋势/设置」瞬切感(`Overlays.tsx` / `App.tsx` / `globals.css` / `Trends.tsx` / `Settings.tsx`):将 `tab` 与 `tabDir` 合并为单一原子状态(根除 React 19 状态更新器内嵌套 `setTabDir` 导致的错帧/方向不同步);移除 `Trends` 与 `Settings` 上与水平滑入冲突的 `stagger-cards` 垂直延迟淡入;外层壳加 `overflow-hidden`,保持 `<main key={ui.tab}>` 独立挂载避免复用滚动容器与 `will-change`/`both` 引发 iOS WebKit 偶发切页空白,配合非驻留合成层的 `pageFromRight`/`pageFromLeft`(`36px`、`opacity 0.35→1`、`210ms`)实现稳定统一的水平滑入

## ✅ M30 — 趋势页天气走势卡(移除主页进度追踪,全历史左滑曲线+主题×天气联动)
> 用户需求(直接提出),基于免费免 Key 的 Open-Meteo 预报 API 实现。
- [x] M30.1 预报与历史数据层(`src/lib/weather.ts` / `src/lib/storage.ts`):新增 `fetchForecast` / `loadForecast` / `readCachedForecast` / `readWeatherHistory` 与 `KEYS.wxForecast`(30 分钟缓存)、`KEYS.wxHistory`(自动归档最多 365 天历史每日天气);Open-Meteo 一次拉取实时 + 过往 3 天 + 今天 + 未来 5 天,并与 `db.checkins` 中随 OOTD 保存的所有历史天气按日期合并
- [x] M30.2 趋势页天气走势与联动(`src/components/WeatherCard.tsx` / `src/app/globals.css` / `src/views/Trends.tsx` / `src/views/Records.tsx` / `src/components/Reminders.tsx`):移出主页原 `TrackCard` 并将 `WeatherCard` 整体置于趋势页顶部;默认展示「主题×天气联动顶栏(混色渐变 + 主题底纹 + 迷你手绘动效天气) + 可持续向左滑动直至最早本地历史记录的温度/降雨双曲线图(连续日期画彩带实线、断档日期虚线桥接,初始停在今天+未来预报右侧,点击节点切日期)」;点击顶栏或底部提示条经 `followExpand` 平滑展开完整明细(大号 7 套天气手绘 SVG 动效、4 项指标含动态湿度条、全部历史与预报逐日横条,含 OOTD 打卡的日期可直接点「📷 看当日穿搭」)

## ✅ M31 — 元气笑脸小日历 PWA 图标与 6 套主题联动
> 用户需求(直接提出),通过 `scripts/gen-icons.mjs` + `sharp` 一次性产出全套高清 PNG。
- [x] M31.1 全套元气新图标(`scripts/gen-icons.mjs` / `public/*` / `public/icons/*`):手绘涂鸦厚描边 + 微倾笑脸小日历 + 4 颗彩色习惯圆点 + 6 套主题专属右上角贴纸挂件(糖果金星、海洋水滴、森林嫩芽、晚霞小太阳、樱花五瓣花、星夜眨眼弯月),输出默认主图标(`favicon.png` / `icon-192.png` / `icon-512.png` / `icon-maskable-512.png` / `apple-touch-icon.png`)与 6 套 `public/icons/apple-<id>.png`(180px 满幅) + `fav-<id>.png`(64px 圆角)
- [x] M31.2 主题实时联动(`App.tsx` / `Backdrop.tsx` / `layout.tsx` / `Settings.tsx`):顶栏/侧栏 `Logo` 随当前主题实时切换并带 `animate-pop` 小弹跳;`applyTheme` 与冷启动 `THEME_BOOT` 同步切换 `<link rel="icon">` 与 `<link rel="apple-touch-icon">`,Safari 切好主题再「添加到主屏幕」即可安装对应主题桌面图标;设置页 iOS 安装引导新增当前主题图标预览与重装备份提醒

## ✅ M32 — 安卓 Chrome 闪屏/显示不全修复 + 全站绘图元素 polish
> 用户需求:升级应用内所有绘图元素(保持可爱元气画风),检查动画实现 bug。iOS Safari 几乎正常;**安卓 Chrome 经常闪屏、大屏横屏/Pad 显示不完全**。每个子步骤做完立即 commit + push。
- [x] M32.1 排期 + 基线复现(本节;基线结论见下,M46 补勾)
- [x] M32.2 闪屏(已落地,待安卓真机确认):`background-attachment: fixed`、大面积 `backdrop-filter`、背景层缩放超大渐变 / SVG 内部元素动画(整屏重绘)、粒子常驻 `will-change`、`vh` 关键帧、页面切换从低透明度起步、软键盘 resize 误切布局;另:触屏打开弹层不再自动聚焦输入框、`wx-flash` 缩放原点、场景插画拆到 `SceneArt.tsx` 并加表情(`art/CuteFace`)
- [x] M32.3 显示不全(已落地,844×390 / 1280×800 截图复核):趋势/设置 CSS `columns` 多列 → 显式 flex 两列;横屏矮屏记账键盘在屏外 → 左右分栏;今日卡片窄栏挤爆;侧栏矮屏溢出;天气曲线宽屏不铺满
- [x] M32.4 绘图:全部活动涂鸦统一立体上色;心情 / 记账分类 / 天气 从系统 emoji 换成手绘 SVG(安卓与 iOS 观感一致)(`components/art/{MoodFace,CatIcon,WeatherArt}`;涂鸦渐变在 `ActivityIcon`)
- [x] M32.5 绘图:空状态 / 欢迎页插画、图表质感、背景场景与粒子精修(`art/Illus`:8 款插画 + 皇冠;6 套主题截图复核)
- [x] M32.6 验证:typegen / tsc / build / build_and_start 全过;静态导出(CF Worker)可构建;notes/ootd/palette/photostore 自测通过(`test-geo` 需要未安装的 `esbuild`,本次未跑);另修:晚霞太阳偏左、弹层下滑关闭后立刻重开会隐形
- **基线复现(headless Chromium,Android UA)**:844×390 今日卡片「今天」竖排、进度点被压扁;同尺寸记账弹层看不到数字键盘;1280×800 趋势页天气曲线右侧大片空白。
- **限制**:沙箱没有安卓真机/GPU,闪屏项按 Chromium 已知重绘诱因排查修复,**需用户真机确认**。
- **待真机确认(下次对话先问)**:①安卓 Chrome / Pad 横屏是否还闪屏、缺内容(测前先在应用里点「更新」,否则 SW 仍是旧版);②若仍闪,记录是哪个页面/操作,下一步候选:关「动态背景」对照、去掉 `.doodle` 不规则圆角 + 阴影的叠加、页面切换动画整体关闭。
- **后续想法(未排期)**:`Icon` 线性图标做双色版;PWA 桌面图标已在 M31 做过未动;拍照页横屏把控制条移到右侧。

## ✅ M33 — 全站动画检查:安卓闪屏 / OOTD 显示不全 / bug 修复 + polish
> 用户反馈:iOS Safari「天气→看 OOTD 图」几乎正常;**安卓 Chrome 经常闪屏**;天气页打开的 OOTD **显示不完全**(大屏横屏 / Pad,主页进入正常);**天气卡展开时整页卡片闪烁**。要求保持可爱元气画风,做一点 push 一点。
- [x] M33.1 OOTD 查看器:照片按真实宽高比完整显示、横屏左右分栏、切换重置滚动、照片内存缓存 + 预解码(消除占位闪烁)(实测:4 个视口照片框均为 3:4;1280×800 一屏完整显示;新增 `PhotoStage`、`usePhoto` 引用计数缓存)
- [x] M33.2 安卓闪屏:合成层瘦身(入场动画不再常驻图层)、弹层打开时暂停背景、安卓上背景光斑静止、折叠面板不做逐帧高度动画(实测展开天气卡合成层 96→49;`lib/platform.ts` 的 `lite-fx` 仅安卓生效,iOS 动效不变;待真机确认)
- [x] M33.3 动画逐项审计修复 + polish(减弱动态效果下的频闪、inline 元素动画失效、背景粒子跳位等);另修:雪花旋转原点飞出图标、选择活动弹层无退场、温度数字动效失效、切页时已打卡磁贴整片重弹;polish:导航图标摇摆、toast 表情弹跳、快门白光淡出
- [x] M33.4 验证:typegen / tsc / build / build_and_start 全过;`STATIC_EXPORT=1` + `wrangler deploy --dry-run` 通过;notes/ootd/palette/photostore 自测通过;Chromium(Android UA)412×860、820×1180、860×400、1280×800 复现回归,无新增控制台错误
- **待真机确认(下次对话先问;沙箱无安卓 GPU,闪屏无法在本地"看见",只能按合成层数据与确定性 bug 修)**:
  ① 先在应用里点「更新」(否则 SW 仍是旧版);② 安卓手机/Pad:天气页展开、从天气页看穿搭、左右翻照片、横屏是否还闪或显示不全;
  ③ 若仍闪:记录机型/浏览器版本/具体操作,并试关「动态背景」做对照。下一步候选:安卓上关闭 `wx-*` 图标动画与导航页面滑入、背景粒子整体静止、`.doodle` 阴影简化
- **基线复现(Playwright Chromium,脚本在 /tmp,不入库)**:展开天气卡 = 96 个绘制合成层(约 20MB@1x);1280×800 查看器照片框被 `max-h` 压成 420×464(3:4 失效);860×400 照片仅高 228px。

## ✅ M34 — 全部图标 / SVG / 绘图检查与视觉升级 + 顺手修 bug
> 用户需求:检查应用内所有 icon/svg/绘图,视觉升级 + 修 bug + polish,**维持可爱元气画风**。小步提交推送。
> 目检工具:`node scripts/preview-art.mjs`(总览图 + 越界/缺图检查);真实界面用 /tmp/pw 的 Playwright(见 AGENTS.md)。
- [x] M34.1 审查工具 + 基线记录
- [x] M34.2 涂鸦:修 5 个裁切(broom/puzzle/car/ship/panda);重画 swim/waves/shoe/dish/cake/burger/flower/facemask/pot;删除 doodles.tsx 里 11 个永远被覆盖的同名死代码(总览脚本:clipped=无 missing=无 overlap=无)
- [x] M34.3 天气:夜晚改胖月牙(脸在月亮内)、雪改六角雪花、太阳加腮红;记账 fun 手柄与表情不再重叠
- [x] M34.4 齿轮重画(原来像太阳);导航选中态双色填充(`Icon duo`);今日待办圆点改为「色点/彩色打勾」(原虚线圆小尺寸像碎菱形)
- [x] M34.5 界面内装饰性系统 emoji → 手绘 `components/art/Doo.tsx`(toast/分段/页签/天气指标/空态/设置页;用户自选 emoji 图标与 emoji 选择器保持原样)
- [x] M34.5b 真实浏览器走查(360/390/1280、主题、弹层、空状态);修:360px 趋势天气卡头部挤压;回看页「无照片打卡」占一整屏空框
- [x] M34.6 全量验证通过:typegen / tsc / Node build / `STATIC_EXPORT=1` / `wrangler deploy --dry-run` / build_and_start / 5 个单测
- (转入 `TODO.md`「待用户真机确认」)iOS/安卓上手绘小图标清晰度、夜晚/雪天动效、导航双色选中态

基线结论:PWA 图标(16 张)、心情脸、空状态插画质量好,**保持不动**。
未做的后续想法:设置页 HF 诊断里的符号串(🚀 ✗ → 🌐 等)仍是 emoji;placeholder「😎 ＋ 任意表情」保留(表情输入框)。

## ✅ M35 — 全部活动图表审计 + 视觉升级 + 修 bug
审计方法:`scripts/shots.mjs` 灌 4 天 / 14 周 / 400 天三档数据截图(390 / 1280,浅色 / 海洋 / 星夜)。
发现:①历史不足时预测全为 0、显示「↓100%」、迷你线掉到底 ②月视图预测残影叠成黑色毛刺盖住数字 ③迷你趋势线只占一半宽 ④追踪环缺 %,双刻度线无图例 ⑤海洋/星夜主题下天气高温线与「今天」色发灰 ⑥甜甜圈只有图标没有名称金额
- [x] M35.1 修预测数据逻辑(①,不足 2 个完整周期不预测;不完整首周期不参与拟合)
- [x] M35.2 柱状图 / 甜甜圈 / 迷你线 / 环形重做(②③④⑥,可点按看明细,可爱表情)
- [x] M35.3 追踪条图例、星期分布、天气曲线(⑤ + 逐日天气小图标、降雨数值)
- [x] M35.4 验证 + 推送(另:主页月历加打卡热力底色 + 全勤星星)

## ✅ M36 — 清理 TODO 遗留项
- [x] M36.1 F-01 滚动快照+找回 / F-03 导入校验 / F-04 写入失败提醒+占用显示;**bug**:导入旧备份里的删除标记会删掉现有记录
- [x] M36.2 F-06 诊断耗时 / F-09 全勤撒花 / F-18 更新日志 / 诊断 emoji 符号串改文字
- [x] M36.3 F-08 `node scripts/check-arch.mjs`
- [x] M36.4 F-15 自定义主题

## ✅ M37 — 数据安全 bug(读代码时发现,优先级最高)
- [x] M37.1 BUG-21 主库 JSON 损坏时,启动会用空库覆盖原始数据(永久丢失)
- [x] M37.2 BUG-22 多开(标签页 + 桌面 PWA)互相覆盖记录 · BUG-23 快照挤占配额导致主库写失败 · BUG-24 只有天气打卡时不做快照
- [x] M37.3 F-04 余项:「数据不见了」引导找回

## ✅ M38 — 同步覆盖可找回 + 归档恢复
- [x] M38.1 F-02 「用本地版本盖回去」+ BUG-25 同步途中的改动被覆盖时不提示
- [x] M38.2 F-12 趋势页一键恢复归档活动

## ✅ M39 — 新图标 walk / dance / meditate(顺手修:preview-art.mjs 遇嵌套 span 图标崩溃)

## ✅ M40 — F-10 活动分组
- [x] M40.1 数据字段 + 纯函数 + 单测 + 编辑器
- [x] M40.2 设置列表 / 「更多」弹层分节 / 日历与趋势按组筛选

## ✅ M41 — F-07 浏览器冒烟脚本 + test-geo 修复 + 全量验证
- `npm test`(架构检查 + 8 组单测;`esbuild` 已补进 devDependencies) · `scripts/smoke.mjs`(8 项,Node 与 `wrangler dev` 均通过)
- eslint 历史告警已在 M43 清零

## ✅ M42–M46 — 扫完 TODO + 归档
> 用户需求:把 TODO 里能做的都做掉,然后把已完成的旧记录归档到 `docs/`。每个里程碑做完立即 commit + push。
- [x] M42 分组改名 / 整组排序;CSV 导出带分组列(`moveGroupOrder` + 单测;浏览器实测改名/合并解散/整组移动/CSV)
- [x] M43 清理 eslint 历史告警(28 → 0;少数有意保留的写法就地注释原因)
- [x] M44 审查遗留(结论见 `feat/AUDIT.md` 第 3 节):JS 滚动降级、负金额甜甜圈、无障碍(axe 只剩 BUG-10)、删旧图标脚本
- [x] M45 零散「后续想法」分拣
  - 做了:图标 行李牌/指甲钳/体温计/纸巾/卫生巾;回看按天气筛选;穿搭「接近」阈值可调;天气打卡提醒(近 14 天用过才提醒,可关掉当天);
    安装版首次提示备份;横屏矮屏拍照控制条靠右(`land:` 变体);穿搭分享成图(不带地名);过去日期从相册补穿搭(天气取本机归档)
  - 否决 / 搁置见下方「否决与搁置」
- [x] M46 归档旧记录到 `docs/`,精简 TODO.md / AGENTS.md

## ➖ 更早的候选(M46 清点后关闭)
- 图标精修 cat/fish/pot/key/scale/flower + walk/dance/meditate:pot/flower(M34)与三个新图标(M39)已做;其余 M34 全量审查后保持现状
- 真机(国内网络)验证:移到 `TODO.md`「待用户真机确认」
- 日卡片/周月视图细节、提醒文案:M23 / M35 / M45 已覆盖,没有更具体的需求
- 更多主题 / 自定义主题色:`F-15`(M36)已做

## ✅ M47 — 主页日历左右滑动切换周 / 月
> 用户需求:首页下方日历支持左右滑动切换不同的周、月。
- [x] M47.1 手势纯函数 `lib/swipe.ts` + 单测(`4cf651d`)
- [x] M47.2 `CalendarView` 跟手滑动:邻页随手指露出、松手翻页或回弹;触摸 / 鼠标通用;竖滑仍滚页面,拖动不误开日详情(`2528a64`)
- [x] M47.3 `smoke.mjs` 加滑动用例(9 项全过)、360 / 390 / 1280 截图检查、更新日志;typegen / tsc / build / 静态导出 / `build_and_start` 通过
- 未做:触控板双指横滑(滚轮事件)——没人提需求;真机手感待用户确认

