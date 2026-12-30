import { matchFilter } from "@/lib/groups";
import { MoodFace } from "@/components/art/MoodFace";
import { WxIcon } from "@/components/art/WeatherArt";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { KEYS, safeGet, safeSet } from "@/lib/storage";
import { followExpand } from "@/lib/scroll";
import { isLiteFx } from "@/lib/platform";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { addDays, addMonths, dom, fmtYM, monthStart, weekStart, WEEK_CN } from "@/lib/date";
import { countOn, monthGrid } from "@/lib/stats";
import { cn } from "@/utils/cn";
import { PAGE_GAP, useSwipePager } from "@/lib/useSwipePager";
import { ActivityIcon } from "./ActivityIcon";
import { Icon } from "./Icon";
import { RoundBtn, Seg } from "./ui";
import { Doo } from "@/components/art/Doo";

type Mode = "week" | "month";
const md = (s: string) => `${Number(s.slice(5, 7))}/${dom(s)}`;

export function CalendarView({ filterId }: { filterId?: string | null }) {
  const { db, idx, today, currency } = useStore();
  const ui = useUI();
  const [mode, setModeState] = useState<Mode>(() => (safeGet(KEYS.calMode) === "month" ? "month" : "week"));
  const [cursor, setCursor] = useState(today);
  // 换页入场动画:1/-1 从右/左滑入,0 轻抬淡入,null 不播(手指滑动换页时页面已经在位)
  const [dir, setDir] = useState<-1 | 0 | 1 | null>(0);
  const box = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const prevHRef = useRef<number | null>(null);
  const [w, setW] = useState(0);

  // 按自身容器宽度决定是否使用“大格子”（竖屏手机小、平板/横屏大）
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const big = w >= 600;

  const setMode = (m: Mode) => {
    if (m === mode) return;
    flush();
    prevHRef.current = bodyRef.current?.offsetHeight ?? null;
    setDir(0);
    setModeState(m);
    safeSet(KEYS.calMode, m);
  };

  /** 周 ↔ 月切换时利落过渡高度，展开超出视口时同步平滑滚入视野 */
  useLayoutEffect(() => {
    const el = bodyRef.current;
    const from = prevHRef.current;
    prevHRef.current = null;
    if (!el || from == null) return;
    el.style.height = "";
    el.style.transition = "";
    el.style.overflow = "";
    const to = el.scrollHeight;
    if (Math.abs(to - from) <= 4) return;
    const expanding = to > from;
    if (isLiteFx()) return followExpand(box.current, { pad: 14, expand: expanding }); // 安卓不做逐帧高度动画
    el.style.height = `${from}px`;
    el.style.overflow = "hidden";
    void el.offsetHeight;
    el.style.transition = expanding
      ? "height 220ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "height 180ms cubic-bezier(0.4, 0, 0.2, 1)";
    el.style.height = `${to}px`;
    const stopFollow = followExpand(box.current, {
      pad: 14,
      duration: expanding ? 230 : 190,
      expand: expanding,
    });
    const t = window.setTimeout(() => {
      el.style.height = "";
      el.style.overflow = "";
      el.style.transition = "";
    }, expanding ? 235 : 195);
    return () => {
      stopFollow();
      clearTimeout(t);
      el.style.height = "";
      el.style.overflow = "";
      el.style.transition = "";
    };
  }, [mode]);

  const stepCursor = (c: string, n: number) => (mode === "week" ? addDays(c, 7 * n) : addMonths(c, n));
  const daysOf = (anchor: string) =>
    mode === "week" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart(anchor), i)) : monthGrid(anchor);

  const { trackRef, peek, flush, bind } = useSwipePager(
    () => setDir(null),
    (n) => setCursor((c) => stepCursor(c, n))
  );

  const ws = weekStart(cursor);
  const days = daysOf(cursor);
  const title = mode === "week" ? `${md(ws)}–${md(addDays(ws, 6))}` : fmtYM(cursor);
  const atNow = mode === "week" ? ws === weekStart(today) : monthStart(cursor) === monthStart(today);

  const shift = (n: number) => {
    flush();
    setDir(n > 0 ? 1 : -1);
    setCursor((c) => stepCursor(c, n));
  };

  const doneOn = (d: string) =>
    (idx.logsByDate.get(d) ?? [])
      .map((l) => idx.byId.get(l.activityId)!)
      .filter((a) => a && matchFilter(a, filterId ?? null))
      .sort((a, b) => a.order - b.order);

  const inRange = days.filter((d) => mode === "week" || d.slice(0, 7) === cursor.slice(0, 7));
  const totalSpend = inRange.reduce((s, d) => s + (idx.spendByDate.get(d) ?? 0), 0);
  const totalDone = inRange.reduce((s, d) => s + doneOn(d).length, 0);

  /** 一页 = 一周或一个月;page:-1 上一页 / 0 当前 / 1 下一页(后两者仅滑动时出现) */
  const renderPage = (page: number) => {
    const anchor = page ? stepCursor(cursor, page) : cursor;
    return (
      <div
        key={`${mode}-${mode === "week" ? weekStart(anchor) : anchor.slice(0, 7)}`}
        data-page={page}
        inert={page !== 0}
        className={cn(
          page !== 0 && "absolute inset-x-0 top-0",
          page === 0 && dir != null && (dir > 0 ? "animate-from-right" : dir < 0 ? "animate-from-left" : "animate-swap"),
          "grid grid-cols-7",
          mode === "week" ? "gap-1.5" : "gap-1"
        )}
        style={page ? { transform: `translateX(calc(${page * 100}% + ${page * PAGE_GAP}px))` } : undefined}
      >
          {daysOf(anchor).map((d, i) => {
            const acts = doneOn(d);
            const spend = idx.spendByDate.get(d) ?? 0;
            const isToday = d === today;
            const out = mode === "month" && d.slice(0, 7) !== anchor.slice(0, 7);
            const future = d > today;
            const meta = idx.days.get(d);
            const mood = meta?.mood;
            const hasNote = !!meta?.note?.trim();
            const ck = db.checkins?.[d] && !db.checkins[d].deleted ? db.checkins[d] : undefined;
            const ckIcon = ck ? ck.weather ? <WxIcon code={ck.weather.code} size={big ? 20 : 15} /> : <Doo e="📷" size={15} /> : null;

            // 热力:完成的活动越多底色越暖;当天全部做完贴一颗星
            const ratio = idx.acts.length ? idx.acts.filter((a) => countOn(idx, a.id, d) > 0).length / idx.acts.length : 0;
            const full = idx.acts.length >= 2 && ratio >= 1;
            const heat = !isToday && acts.length > 0 ? `color-mix(in srgb, var(--color-sun) ${Math.round(12 + Math.max(ratio, 1 / Math.max(1, idx.acts.length)) * 46)}%, #fff)` : undefined;
            const star = full ? (
              <svg aria-label="全部完成" className="pointer-events-none absolute -top-1.5 -left-1.5 z-[1]" width={big ? 20 : 16} height={big ? 20 : 16} viewBox="0 0 18 18">
                <path d="M9 1.200l2.300 4.900 5.300.7-3.900 3.700 1 5.300L9 13.200l-4.7 2.600 1-5.300L1.400 6.800l5.300-.7z" fill="#ffd23f" stroke="#2b2a33" strokeWidth="1.6" strokeLinejoin="round" />
              </svg>
            ) : null;

            if (mode === "week") {
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => ui.openDay(d)}
                  className={cn(
                    "doodle-sm press relative flex min-w-0 flex-col items-center gap-1 px-0.5 pt-1.5 pb-1.5",
                    big ? "min-h-[170px]" : "min-h-[128px]",
                    isToday ? "!bg-sun" : future ? "!bg-white/60" : ""
                  )}
                  style={heat ? { background: heat } : undefined}
                >
                  {star}
                  <span className={cn("text-[10.5px] font-bold", isToday ? "text-ink/80" : "text-ink-soft")}>周{WEEK_CN[i]}</span>
                  <span className={cn("text-lg leading-none font-black", isToday && "underline decoration-coral decoration-[3px] underline-offset-2")}>
                    {dom(d)}
                  </span>
                  <div className="flex flex-1 flex-wrap content-start justify-center gap-0.5">
                    {acts.slice(0, 6).map((a) => (
                      <span key={a.id} className="flex items-center justify-center">
                        <ActivityIcon icon={a.icon} color={a.color} size={big ? 28 : 18} />
                      </span>
                    ))}
                    {acts.length > 6 && <span className="text-[10px] font-black">+{acts.length - 6}</span>}
                  </div>
                  {(mood != null || ckIcon || hasNote) && (
                    <div className="flex items-center justify-center gap-0.5 leading-none">
                      {mood != null && <MoodFace mood={mood} size={big ? 20 : 15} />}
                      {ckIcon && <span className="text-xs" title="天气与穿搭">{ckIcon}</span>}
                      {hasNote && <span className="flex" title="有备注"><Doo e="📝" size={13} /></span>}
                    </div>
                  )}
                  <span className={cn("text-[10px] font-black tabular-nums", spend ? "text-ink" : "text-transparent")}>
                    {spend ? `${currency}${Math.round(spend)}` : "·"}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={d}
                type="button"
                onClick={() => ui.openDay(d)}
                className={cn(
                  "press relative flex min-w-0 flex-col items-center rounded-xl border-2 px-0.5 pt-1 pb-1",
                  big ? "min-h-[92px]" : "min-h-[58px]",
                  isToday ? "border-ink bg-sun" : "border-ink/15 bg-white",
                  out && "opacity-35",
                  future && !isToday && "bg-white/50"
                )}
                style={heat ? { background: heat } : undefined}
              >
                {!out && star}
                <span className="text-[12px] leading-none font-black">{dom(d)}</span>
                {(ckIcon || hasNote) && (
                  <span className="absolute top-0.5 right-0.5 flex items-center gap-[1px] text-[9px] leading-none">
                    {ckIcon && <span>{ckIcon}</span>}
                    {hasNote && (big ? <Doo e="📝" size={18} /> : <span className="h-1.5 w-1.5 rounded-full bg-coral" />)}
                  </span>
                )}
                <div className="mt-1 flex flex-wrap content-start justify-center gap-[3px]">
                  {big
                    ? acts.slice(0, 6).map((a) => <ActivityIcon key={a.id} icon={a.icon} color={a.color} size={20} />)
                    : acts.slice(0, 6).map((a) => (
                        <span key={a.id} className="h-2 w-2 rounded-full border border-ink" style={{ background: a.color }} />
                      ))}
                </div>
                {spend > 0 && (
                  <span className="absolute right-0.5 bottom-0.5 left-0.5 truncate text-center text-[9px] font-black text-ink/60 tabular-nums">
                    {big ? `${currency}${Math.round(spend)}` : "•"}
                  </span>
                )}
              </button>
            );
          })}
      </div>
    );
  };

  return (
    <section ref={box} className="doodle p-3">
      <div className="mb-3 flex items-center gap-1.5 sm:gap-2">
        <Seg<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { v: "week", title: "周视图", icon: "week" },
            { v: "month", title: "月视图", icon: "month" },
          ]}
        />
        <div className="min-w-0 flex-1 text-center text-[13px] font-black whitespace-nowrap tabular-nums sm:text-[15px]">{title}</div>
        {!atNow && (
          <RoundBtn
            icon="refresh"
            size={32}
            color="#ffd23f"
            onClick={() => {
              flush();
              setDir(cursor < today ? 1 : cursor > today ? -1 : 0);
              setCursor(today);
            }}
            label="回到今天"
          />
        )}
        <RoundBtn icon="left" size={32} onClick={() => shift(-1)} label="上一页" />
        <RoundBtn icon="right" size={32} onClick={() => shift(1)} label="下一页" />
      </div>

      <div ref={bodyRef}>
      {mode === "month" && (
        <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-black text-ink-soft">
          {WEEK_CN.map((x) => (
            <div key={x}>{x}</div>
          ))}
        </div>
      )}

      {/* 左右滑动换周/月;竖向手势留给页面滚动。负边距让星标和投影不被裁掉 */}
      <div {...bind} className="-mx-3 -mt-2 -mb-1 touch-pan-y overflow-hidden px-3 pt-2 pb-1 select-none [-webkit-touch-callout:none]">
        <div ref={trackRef} className="relative">
          {(peek ? [-1, 0, 1] : [0]).map((page) => renderPage(page))}
        </div>
      </div>

      {idx.acts.length >= 2 && (
        <div className="mt-2 flex items-center justify-center gap-1 text-[10px] font-bold text-ink-soft">
          少
          {[18, 34, 48, 58].map((n) => (
            <span key={n} className="h-3 w-3 rounded border border-ink/40" style={{ background: `color-mix(in srgb, var(--color-sun) ${n}%, #fff)` }} />
          ))}
          多 · <svg aria-hidden width={12} height={12} viewBox="0 0 18 18">
            <path d="M9 1.200l2.300 4.900 5.300.7-3.900 3.700 1 5.300L9 13.200l-4.7 2.600 1-5.300L1.400 6.800l5.300-.7z" fill="#ffd23f" stroke="#2b2a33" strokeWidth="1.800" strokeLinejoin="round" />
          </svg>
          全部完成
        </div>
      )}
      <div className="mt-2 flex items-center justify-center gap-5 text-sm font-black">
        <span className="flex items-center gap-1.5">
          <Icon n="check" size={18} sw={3} className="rounded-full border-2 border-ink bg-mint p-0.5" />
          {totalDone}
        </span>
        <span className="flex items-center gap-1.5">
          <Icon n="coin" size={20} />
          {currency}
          {Math.round(totalSpend)}
        </span>
      </div>
      </div>
    </section>
  );
}
