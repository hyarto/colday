# AUDIT — 本轮代码审查的覆盖清单与方法

> 目的：让下一个对话**不用重新读一遍全部源码**就知道「查过什么、怎么查的、还有什么没查」。
> 审查基线：`main @ b7da309`（M10 宠物图标 / 主页快捷区之后），审查日期见 `git log`。
> 产出：`feat/BUGS.md`（20 条）、`feat/FEATURES.md`（18 条）。

## 1. 覆盖范围（逐文件）

| 区域 | 文件 | 读过 | 备注 |
| --- | --- | :---: | --- |
| 入口 / 外壳 | `src/app/{layout,page}.tsx`、`src/App.tsx` | ✅ | 见 BUG-04、BUG-10、BUG-17 |
| 全局状态 | `src/lib/store.tsx` | ✅ | `wipe`/`replaceDB`/同步调度都看过；见 BUG-18 |
| 类型 / 迁移 | `src/types.ts`、`src/lib/seed.ts` | ✅ | `DB.v` 恒为 1，无迁移表（F-03） |
| 统计 / 排期 / 提醒 | `src/lib/stats.ts` | ✅ | `paceOf`/`forecast`/`isDue`/`buildReminders`；见 BUG-03、BUG-20 |
| 同步 | `src/lib/sync.ts` | ✅ | `timed/makeFetch/mergeDB/syncWithTimeout/diagnose`；见 BUG-19 |
| HF 中转 | `src/lib/hfProxy.ts`、`src/worker.ts`、`route.node.ts` | ✅ | 见 BUG-05、BUG-06 |
| PWA 更新 / SW | `src/lib/pwa.ts`、`scripts/sw.src.js`、`scripts/gen-sw.mjs` | ✅ | 状态机从 registration 推导，逻辑扎实；见 BUG-14、BUG-15 |
| 主页 | `src/views/Records.tsx`、`components/{TodayCard,QuickTiles,Reminders,CalendarView}.tsx` | ✅ | 见 BUG-02、BUG-03、BUG-11 |
| 日详情 / 记账 | `components/{DayDetail,ExpensePad}.tsx` | ✅ | 见 BUG-01 |
| 活动编辑器 | `src/components/ActivityEditor.tsx`、`lib/petPresets.ts` | ✅ | 见 BUG-08、BUG-09 |
| 趋势 | `src/views/Trends.tsx`（前 220 行 + 结构） | ⚠️ | 只精读到 `cards` 组装，**图表渲染细节未逐行看** |
| 设置 | `src/views/Settings.tsx` | ✅ | 见 BUG-07、BUG-16 |
| 弹层 / 基础组件 | `components/{ui,Overlays,Icon,ActivityIcon}.tsx`、`lib/uiCtx.ts` | ✅ | 见 BUG-12 |
| 主题 / 背景 | `src/lib/themes.ts`（前 60 行）、`components/Backdrop.tsx` | ⚠️ | `patternOf`/SVG data-URI 拼接**未逐行看** |
| 图标库 | `lib/{doodles,doodles2,doodlesPets}.tsx` | ⚠️ | **只做了交叉校验，没逐个看绘制代码** |
| 样式 | `src/app/globals.css` | ❌ | 未读 |
| 记账图表 | `src/components/Charts.tsx` | ❌ | 未读 |
| 构建 / 部署 | `next.config.ts`、`wrangler.jsonc`、`public/{manifest,_headers}` | ✅ | 见 BUG-13 |
| 数据库模板遗留 | `src/db/*`、`drizzle.config.json` | ✅ | 应用不用 Postgres，保持原样 |

## 2. 实际执行过的检查手段

1. **结构化通读**：`cat` 全部核心模块（store/stats/sync/pwa/App/三个 view/关键 components），记录可疑点。
2. **行号定位**：对每条 bug 用 `grep -n` 反查精确行号，保证台账里的位置可直接跳转。
3. **图标键交叉校验**（脚本）：从 `doodles*.tsx` 抽出全部已定义 key（79 个）与 `DOODLE_GROUPS` 里列出的 key（103 个）做差集 →
   - `PET_PRESETS` 引用的 12 个 key **全部存在**（无缺失）；
   - 「已定义但不在任何分组」= 空 → **没有孤儿图标**（`D` 内置图标与分组引用一致）。
4. **调用点扫描**：`grep -rn "idx.acts"` / `"archived"` / `"installable"` 追一个语义在全仓的使用面（这是发现 BUG-03 的关键）。
5. **约定比对**：把 AGENTS.md 里写下的每条约定（网络必须有超时、根绝对路径、不提交 token、SW 只改模板）当成 checklist 去代码里找反例 → 命中 BUG-06、BUG-13。
6. **构建/类型**：`npx next typegen && npx tsc --noEmit && npm run build`（在 M11 动工前必须再跑一遍确认基线是绿的）。

## 3. 明确没查的（下轮建议补上）

- [ ] `src/app/globals.css` 全量：`doodle`/`press`/`animate-*` 自定义类、`@theme` 变量、`prefers-reduced-motion` 是否覆盖了所有动画。
- [ ] `src/components/Charts.tsx`：`Ring/BarChart/Donut/MiniTrend` 的空数据、极值（0、负数、超大数）分支。
- [ ] `src/views/Trends.tsx` 220 行之后的渲染细节与 `forecast` 在 1–2 个数据点时的表现。
- [ ] `src/lib/themes.ts` 的 `patternOf`/`tint` 与 `Backdrop` 的 SVG data-URI 注入（是否有 XSS 面：用户自定义色会进 data-URI，见 F-15，**必须做转义**）。
- [ ] **真机验证**：国内网络下部署到 CF 后的同步链路（AGENTS 已列为候选）。
- [ ] **无障碍实测**：只做了静态审查（BUG-11/BUG-12），没跑过 axe/键盘走查。
- [ ] `scripts/make-icons.mjs`：图标生成脚本是否还能跑（PNG 资源是它的产物）。

## 4. 复用这个文件的方法

1. 下一轮审查先在这里勾掉已完成项、把新读的文件补进表格。
2. 新发现一律进 `BUGS.md` / `FEATURES.md`，**不要**直接写在这里（这里只记「查没查过」，不记结论）。
3. 修完一批 bug 后，在「1. 覆盖范围」备注列把对应的 BUG 编号划掉或标 `[x]`。
