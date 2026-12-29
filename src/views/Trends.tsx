import { Crown, Illus } from "@/components/art/Illus";
import { CatIcon } from "@/components/art/CatIcon";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { smoothBehavior } from "@/lib/scroll";
import { GROUP_PREFIX, listGroups, matchFilter } from "@/lib/groups";
import { useUI } from "@/lib/uiCtx";
import { catOf } from "@/lib/consts";
import { diffDays, wd, WEEK_CN } from "@/lib/date";
import {
  fitSeries,
  forecast,
  pAdd,
  pEnd,
  pLabel,
  pLen,
  pStart,
  rangeCatSpend,
  rangeCount,
  rangeSpend,
  seriesFor,
  weekdayTotals,
  type Gran,
  type Pace,
} from "@/lib/stats";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "@/components/ActivityIcon";
import { BarChart, Donut, MiniTrend, Ring, WeekdayChart, type BarItem } from "@/components/Charts";
import { Icon, type IconName } from "@/components/Icon";
import { Seg } from "@/components/ui";
import { WeatherCard } from "@/components/WeatherCard";
import { Doo } from "@/components/art/Doo";

function Card({ icon, color, title, right, children, refEl }: { icon: IconName; color: string; title?: ReactNode; right?: ReactNode; children: ReactNode; refEl?: React.Ref<HTMLElement> }) {
  return (
    <section ref={refEl} className="doodle overflow-hidden !p-0">
      <div className="flex items-center gap-2 border-b-[2.5px] border-ink px-3 py-2" style={{ background: color }}>
        <Icon n={icon} size={22} />
        <div className="flex-1 text-base font-black">{title}</div>
        {right}
      </div>
      <div className="p-3">{children}</div>
    </section>
  );
}

function Delta({ now, base, className }: { now: number; base: number; className?: string }) {
  if (base <= 0 && now <= 0) return null;
  const pct = base > 0 ? Math.round(((now - base) / base) * 100) : 100;
  const up = pct > 5;
  const down = pct < -5;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border-2 border-ink px-1.5 py-0.5 text-xs font-black",
        up ? "bg-mint" : down ? "bg-coral" : "bg-white",
        className
      )}
    >
      <Icon n={up ? "arrowUp" : down ? "arrowDown" : "minus"} size={12} sw={3.2} />
      {Math.abs(pct)}%
    </span>
  );
}

function PaceRow({ p }: { p: Pace }) {
  const max = Math.max(p.avg, p.actual, p.expected, 1) * 1.05;
  const fill = p.status === "behind" ? "#ff7a70" : p.status === "ahead" ? "#4ed8a8" : p.act.color;
  return (
    <div
      className="flex items-center gap-2.5 rounded-2xl border-2 px-2 py-1.5"
      style={{
        borderColor: p.status === "behind" ? "#2b2a33" : "rgba(43,42,51,.14)",
        background: p.status === "behind" ? "#fff1ef" : "#fff",
      }}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
        <ActivityIcon icon={p.act.icon} color={p.act.color} size={28} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-4 rounded-full border-2 border-ink bg-cream">
          <div
            className="chart-bar-right bar-gloss absolute inset-y-0 left-0 rounded-full border-r-2 border-ink transition-all"
            style={{ width: `${Math.min(100, (p.actual / max) * 100)}%`, background: fill }}
          />
          {/* 按进度应有位置 */}
          <div className="absolute -top-1.5 -bottom-1.5 w-[3px] rounded bg-ink" style={{ left: `${Math.min(99, (p.expected / max) * 100)}%` }} />
          {/* 历史整期平均 */}
          <div className="absolute -top-0.5 -bottom-0.5 w-0 border-l-2 border-dashed border-ink/50" style={{ left: `${Math.min(99, (p.avg / max) * 100)}%` }} />
        </div>
        <div className="mt-0.5 flex justify-between text-[10.5px] font-bold text-ink-soft tabular-nums">
          <span className="truncate text-ink">{p.act.name}</span>
          <span className="shrink-0">
            {p.g === "week" ? "本周" : "本月"} <b className="text-ink">{p.actual}</b> 次 · 往常 {p.avg.toFixed(1)}
          </span>
        </div>
      </div>
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink"
        style={{ background: p.status === "behind" ? "#ff7a70" : p.status === "ahead" ? "#4ed8a8" : "#fff" }}
      >
        <Icon n={p.status === "behind" ? "arrowDown" : p.status === "ahead" ? "arrowUp" : "check"} size={15} sw={3.2} />
      </span>
    </div>
  );
}

export default function Trends() {
  const { idx, today, currency, overall, layout, prefs, setArchived, toast } = useStore();
  const ui = useUI();
  const wide = layout === "wide";
  const [g, setG] = useState<Gran>("week");
  const [sel, setSel] = useState<string | null>(null);
  const trackRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ui.anchor === "track") setTimeout(() => trackRef.current?.scrollIntoView({ behavior: smoothBehavior(), block: "start" }), 120);
  }, [ui.anchor]);

  const N = g === "week" ? 8 : 6;
  const curStart = pStart(today, g);
  const starts = useMemo(() => Array.from({ length: N }, (_, i) => pAdd(curStart, g, -(N - 1 - i))), [N, curStart, g]);
  const frac = (diffDays(today, curStart) + 1) / pLen(curStart, g);
  const nextLabels = [1, 2].map((k) => pLabel(pAdd(curStart, g, k), g));

  /* ───── 活动频率 + 预测 ───── */
  const actData = useMemo(() => {
    return idx.histActs.map((a) => {
      const first = idx.datesByAct.get(a.id)?.[0] ?? null;
      const { vals, skip } = seriesFor(starts, first, g, (f, t) => rangeCount(idx, a.id, f, t));
      const completed = vals.slice(skip, N - 1);
      const actual = vals[N - 1];
      // 归档的活动不再预测;数据不足 2 个完整周期也不预测(否则会显示成「下周 0 / ↓100%」)
      const { fit, ready } = fitSeries(completed, first, g, starts[0]);
      const can = ready && !a.archived;
      const remain = can ? Math.max(0, forecast(fit, 1)[0] * (1 - frac)) : 0;
      const proj = actual + remain;
      const fc = can ? forecast([...fit, proj], 2) : [];
      const recent = fit.slice(-3);
      const recentAvg = recent.length ? recent.reduce((x, y) => x + y, 0) / recent.length : 0;
      return { act: a, vals, skip, completed, fit, can, actual, remain, proj, fc, recentAvg };
    });
  }, [idx, starts, g, N, frac]);

  const picked = sel && idx.histActs.some((a) => matchFilter(a, sel)) ? sel : null;
  const shown = actData.filter((d) => matchFilter(d.act, picked));
  const predictable = shown.filter((d) => d.can);
  const freqBars: BarItem[] = [
    ...starts.map((s, i) => ({
      label: pLabel(s, g),
      cur: i === N - 1,
      segs: [
        ...shown.map((d) => ({ name: d.act.name, v: i >= d.skip ? d.vals[i] : 0, color: d.act.color })),
        ...(i === N - 1 ? shown.map((d) => ({ name: d.act.name, v: d.remain, color: d.act.color, ghost: true })) : []),
      ],
    })),
    ...(predictable.length ? [0, 1] : []).map((k) => ({
      label: nextLabels[k],
      fc: true,
      segs: predictable.map((d) => ({ name: d.act.name, v: d.fc[k], color: d.act.color })),
    })),
  ];
  const nextTotal = predictable.reduce((s, d) => s + d.fc[0], 0);
  const lastTotal = predictable.reduce((s, d) => s + d.completed[d.completed.length - 1], 0);
  const curTotal = shown.reduce((s, d) => s + d.actual, 0);
  const hasFreq = idx.histActs.length > 0 && actData.some((d) => d.vals.some((v) => v > 0));
  const periodName = g === "week" ? "周" : "月";

  /* ───── 支出 + 预测 ───── */
  const spend = useMemo(() => {
    let first: string | null = null;
    for (const d of idx.spendByDate.keys()) if (!first || d < first) first = d;
    const { vals, skip } = seriesFor(starts, first, g, (f, t) => rangeSpend(idx, f, t > today ? today : t));
    const completed = vals.slice(skip, N - 1);
    const actual = vals[N - 1];
    const { fit, ready } = fitSeries(completed, first, g, starts[0]);
    const remain = ready ? Math.max(0, forecast(fit, 1)[0] * (1 - frac)) : 0;
    const proj = actual + remain;
    const fc = ready ? forecast([...fit, proj], 2) : [];
    // 分类占比：本周期，空则取上一周期
    let from = curStart;
    let to = today;
    let cats = rangeCatSpend(idx, from, to);
    if (![...cats.values()].some((v) => v > 0)) {
      from = pAdd(curStart, g, -1);
      to = pEnd(from, g);
      cats = rangeCatSpend(idx, from, to);
    }
    return { vals, skip, completed, ready, actual, remain, proj, fc, cats, catsPrev: from !== curStart };
  }, [idx, starts, g, N, frac, today, curStart]);

  const spendBars: BarItem[] = [
    ...starts.map((s, i) => ({
      label: pLabel(s, g),
      cur: i === N - 1,
      segs: [
        { name: "支出", v: i >= spend.skip ? spend.vals[i] : 0, color: "#ff9f43" },
        ...(i === N - 1 ? [{ name: "支出", v: spend.remain, color: "#ff9f43", ghost: true }] : []),
      ],
    })),
    ...spend.fc.map((v, k) => ({ label: nextLabels[k], fc: true, segs: [{ name: "支出", v, color: "#ff9f43" }] })),
  ];
  const catList = [...spend.cats.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const catTotal = catList.reduce((s, [, v]) => s + v, 0);
  const lastSpend = spend.completed.length ? spend.completed[spend.completed.length - 1] : 0;
  const hasSpend = spend.vals.some((v) => v > 0);
  const budget = prefs.budget && prefs.budget > 0 ? prefs.budget : 0;
  const monthSpent = useMemo(() => rangeSpend(idx, pStart(today, "month"), today), [idx, today]);
  const budgetPct = budget > 0 ? Math.round((monthSpent / budget) * 100) : 0;

  /* ───── 星期分布 ───── */
  const wk = weekdayTotals(idx, today, 12);
  const [cat, setCat] = useState<string | null>(null);
  const catIdx = catList.findIndex(([c]) => c === cat);
  const toggleCat = (c: string) => setCat((cur) => (cur === c ? null : c));

  const pct = Math.round(overall.ratio * 100);
  const ringColor = overall.tracked.length === 0 ? "#d9d2bd" : pct >= 90 ? "#4ed8a8" : pct >= 65 ? "#ffd23f" : "#ff7a70";
  const untracked = overall.paces.filter((p) => p.status === "none");
  const fmtMoney = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(0)}k` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)));

  const cardsA = (
    <>
      {/* 天气走势（默认展示温度曲线，点击展开湿度/降雨/逐日明细） */}
      <WeatherCard />

      {/* 频率 */}
      <Card
        icon="flame"
        color="#ffe1dd"
        title={
          <span className="flex items-center gap-1.5">
            <span className="text-sm">频率</span>
            <span className="text-2xl tabular-nums">{Math.round(predictable.length ? nextTotal : curTotal)}</span>
            <span className="text-[11px] font-bold text-ink-soft">{predictable.length ? `下${periodName}预计` : `本${periodName}`}</span>
            {predictable.length > 0 && <Delta now={nextTotal} base={lastTotal} />}
          </span>
        }
        right={
          <Seg<Gran>
            value={g}
            onChange={setG}
            options={[
              { v: "week", label: "周" },
              { v: "month", label: "月" },
            ]}
          />
        }
      >
        {hasFreq ? (
          <>
            <div className="no-scrollbar -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 py-1">
              {listGroups(idx.histActs).map((g) => (
                <button
                  key={GROUP_PREFIX + g}
                  type="button"
                  aria-pressed={picked === GROUP_PREFIX + g}
                  onClick={() => setSel(picked === GROUP_PREFIX + g ? null : GROUP_PREFIX + g)}
                  className={cn("h-9 shrink-0 rounded-full border-2 px-2.5 text-xs font-black", picked === GROUP_PREFIX + g ? "border-ink bg-sun shadow-hard-sm" : "border-ink bg-white")}
                >
                  {g}
                </button>
              ))}
              {idx.histActs.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-label={a.name}
                  aria-pressed={picked === a.id}
                  onClick={() => setSel(picked === a.id ? null : a.id)}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                    a.archived && "border-dashed",
                    picked === a.id ? "scale-110 border-ink shadow-hard-sm" : !matchFilter(a, picked) ? "border-ink/15 opacity-50" : "border-ink"
                  )}
                  style={{ background: matchFilter(a, picked) ? a.color + "55" : "#fff" }}
                >
                  <ActivityIcon icon={a.icon} color={a.color} size={22} />
                </button>
              ))}
            </div>
            {picked && idx.byId.get(picked)?.archived && (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-ink/30 px-3 py-1.5 text-xs font-bold text-ink-soft">
                <span className="truncate">「{idx.byId.get(picked)?.name}」已归档</span>
                <button
                  type="button"
                  className="press shrink-0 rounded-full border-2 border-ink bg-mint px-3 py-1 font-black text-ink"
                  onClick={() => {
                    setArchived(picked, false);
                    toast("已恢复显示", "👀");
                  }}
                >
                  恢复
                </button>
              </div>
            )}
            <div key={`${g}-${sel ?? "all"}`} className="animate-swap">
              <BarChart key={g} bars={freqBars} height={wide ? 210 : 188} />
            {!predictable.length && (
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-bold text-ink-soft">
                <Doo e="🌱" size={18} /> 记满 2 个完整{periodName}就能看到预测啦
              </div>
            )}
            </div>
          </>
        ) : (
          <Illus kind="chart" size={150} className="mx-auto my-4" />
        )}
      </Card>

      {/* 支出 */}
      <Card
        icon="coin"
        color="#fde2bf"
        title={
          <span className="flex items-center gap-1.5">
            <span className="text-sm">支出</span>
            <span className="text-2xl tabular-nums">
              {currency}
              {fmtMoney(spend.proj)}
            </span>
            <span className="text-[11px] font-bold text-ink-soft">{spend.ready ? `本${periodName}预计` : `本${periodName}`}</span>
            {spend.ready && <Delta now={spend.proj} base={lastSpend} />}
          </span>
        }
        right={<span className="rounded-full border-2 border-ink bg-white px-2 text-xs font-black">{g === "week" ? "周" : "月"}</span>}
      >
        {hasSpend ? (
          <>
            {budget > 0 && (
              <div className="mb-3 rounded-2xl border-2 border-ink/20 bg-cream/70 px-3 py-2">
                <div className="mb-1 flex items-baseline justify-between text-xs font-black tabular-nums">
                  <span>本月预算</span>
                  <span className={budgetPct >= 100 ? "text-[#d94b41]" : ""}>
                    {currency}
                    {Math.round(monthSpent)} / {currency}
                    {Math.round(budget)} ({budgetPct}%)
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-white">
                  <div
                    className="chart-bar-right h-full transition-all"
                    style={{
                      width: `${Math.min(100, budgetPct)}%`,
                      background: budgetPct >= 100 ? "#ff7a70" : budgetPct >= 80 ? "#ffd23f" : "#4ed8a8",
                    }}
                  />
                </div>
              </div>
            )}
            <div key={`spend-${g}`} className="animate-swap">
              <BarChart key={g} bars={spendBars} height={wide ? 210 : 188} format={fmtMoney} />
            </div>
            {catList.length > 0 && (
              <div key={`cats-${g}`} className="mt-3 flex items-center gap-4 border-t-2 border-dashed border-ink/15 pt-3">
                <Donut slices={catList.map(([c, v]) => ({ v, color: catOf(c).color }))} size={124} active={catIdx >= 0 ? catIdx : null} onPick={(i) => toggleCat(catList[i][0])}>
                  <span className="text-[10.5px] font-bold text-ink-soft">{catIdx >= 0 ? catOf(cat as string).name : `${spend.catsPrev ? "上" : "本"}${periodName}`}</span>
                  <span className="text-lg leading-none font-black tabular-nums">
                    <small className="mr-0.5 text-[11px]">{currency}</small>
                    {fmtMoney(catIdx >= 0 ? catList[catIdx][1] : catTotal)}
                  </span>
                </Donut>
                <div className="min-w-0 flex-1 space-y-1">
                  {catList.map(([c, v], idxCat) => {
                    const ct = catOf(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={cat === c}
                        onClick={() => toggleCat(c)}
                        className={cn("flex w-full items-center gap-1.5 rounded-xl border-2 px-1 py-0.5 text-left", cat === c ? "border-ink bg-cream" : "border-transparent")}
                      >
                        <CatIcon id={ct.id} size={22} />
                        <span className="min-w-0 flex-1">
                          <span className="flex justify-between gap-1 text-[10.5px] leading-tight font-black tabular-nums">
                            <span className="truncate">{ct.name}</span>
                            <span className="text-ink-soft">{fmtMoney(v)}</span>
                          </span>
                          <span className="mt-0.5 block h-2 overflow-hidden rounded-full border-[1.5px] border-ink bg-cream">
                            <span className="chart-bar-right block h-full" style={{ width: `${(v / catTotal) * 100}%`, background: ct.color, animationDelay: `${idxCat * 40}ms` }} />
                          </span>
                        </span>
                        <span className="w-8 text-right text-[11px] font-black tabular-nums">{Math.round((v / catTotal) * 100)}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <Illus kind="money" size={150} className="mx-auto my-4" />
        )}
      </Card>

    </>
  );

  const cardsB = (
    <>
      {/* 整体追踪 */}
      <Card
        refEl={trackRef}
        icon="target"
        color="#d9efff"
        title={
          <span className="flex items-center gap-2">
            <span className="text-sm">追踪</span>
            {overall.behind.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-coral px-2 text-sm">
                <Icon n="arrowDown" size={13} sw={3.2} />
                {overall.behind.length}
              </span>
            )}
            {overall.ahead.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2 text-sm">
                <Icon n="arrowUp" size={13} sw={3.2} />
                {overall.ahead.length}
              </span>
            )}
          </span>
        }
        right={
          <Ring value={overall.tracked.length ? Math.min(overall.ratio, 1) : 0} size={52} stroke={7} color={ringColor}>
            {overall.tracked.length ? (
              <span className="text-[13px] font-black tabular-nums">
                {pct}
                <small className="text-[9px]">%</small>
              </span>
            ) : (
              <Doo e="🌱" size={24} />
            )}
          </Ring>
        }
      >
        <div className="space-y-2">
          {overall.tracked.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-x-3 text-[10.5px] font-bold text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <span className="h-3 w-[3px] rounded bg-ink" />
                今天该到这儿
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-3 border-l-2 border-dashed border-ink/50" />
                往常整期
              </span>
            </div>
          )}
          {[...overall.tracked]
            .sort((a, b) => (a.status === "behind" ? 0 : 1) - (b.status === "behind" ? 0 : 1))
            .map((p) => (
              <PaceRow key={p.act.id} p={p} />
            ))}
          {untracked.length > 0 && (
            <div className="space-y-1.5 pt-1 opacity-80">
              <div className="flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                <Doo e="🌱" size={20} />
                <span>累计满 2 个完整周期后开启节奏对比</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {untracked.map((p) => (
                  <span key={p.act.id} title={`${p.act.name}（已满 ${p.periods}/2 ${p.g === "week" ? "周" : "月"}）`} className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-dashed border-ink/40 bg-white">
                    <ActivityIcon icon={p.act.icon} color={p.act.color} size={24} />
                  </span>
                ))}
              </div>
            </div>
          )}
          {idx.acts.length === 0 && <Illus kind="target" size={140} className="mx-auto my-3" />}
        </div>
      </Card>

      {/* 逐项预测 */}
      <Card icon="trend" color="#e6dcff" title={<span className="text-sm">预测 · {g === "week" ? "下周" : "下月"}</span>}>
        <div className="space-y-2">
          {actData.map((d) => {
            if (!d.can) {
              return (
                <div key={d.act.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink/10 px-2 py-1.5 opacity-65">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-ink/40">
                    <ActivityIcon icon={d.act.icon} color={d.act.color} size={26} />
                  </span>
                  <div className="min-w-0 flex-1 text-xs font-bold text-ink-soft">
                    <span className="mr-1 font-black text-ink">{d.act.name}</span>
                    <Doo e={d.act.archived ? "📦" : "🌱"} size={16} /> {d.act.archived ? "已归档,不再预测" : `记满 2 个完整${periodName}后开启预测`}
                  </div>
                </div>
              );
            }
            const next = d.fc[0];
            return (
              <div key={d.act.id} className="flex items-center gap-2.5 rounded-2xl border-2 border-ink/10 bg-white px-2 py-1.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink" style={{ background: d.act.color + "40" }}>
                  <ActivityIcon icon={d.act.icon} color={d.act.color} size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <MiniTrend vals={d.fit.slice(-6)} proj={d.proj} fc={d.fc} color={d.act.color} />
                </div>
                <div className="flex w-14 shrink-0 flex-col items-end gap-0.5">
                  <span className="text-lg leading-none font-black tabular-nums">{next.toFixed(next < 10 ? 1 : 0)}</span>
                  <Delta now={next} base={d.recentAvg} className="!px-1 !py-0 !text-[10px]" />
                </div>
              </div>
            );
          })}
          {actData.length === 0 && <Illus kind="crystal" size={140} className="mx-auto my-3" />}
        </div>
      </Card>

      {/* 星期分布 */}
      <Card icon="calendar" color="#fff0b8" title={<span className="text-sm">星期 · 近 12 周打卡</span>}>
        <WeekdayChart values={wk} labels={WEEK_CN} today={wd(today)} crown={<Crown size={20} />} />
      </Card>
    </>
  );

  if (wide) {
    return (
      <div className="h-full overflow-y-auto p-5">
        {/* M32:显式两列,替代 CSS columns(安卓 Chrome 上多列布局会裁掉/闪掉卡片) */}
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 items-start gap-5 pb-2">
          <div className="min-w-0 space-y-5">{cardsA}</div>
          <div className="min-w-0 space-y-5">{cardsB}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4 p-4">
      {cardsA}
      {cardsB}
    </div>
  );
}
