import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { addDays, diffDays, dom, fmtMD, WEEK_CN, wd, weekdayLabel } from "@/lib/date";
import { countOn, paceOf, streakOf } from "@/lib/stats";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "@/components/ActivityIcon";
import { ActivityTile } from "@/components/ActivityTile";
import { CalendarView } from "@/components/CalendarView";
import { Icon, type IconName } from "@/components/Icon";
import { RoundBtn } from "@/components/ui";

function Stat({ icon, value, color }: { icon: IconName; value: string; color: string }) {
  return (
    <div className="doodle-sm flex flex-1 flex-col items-center gap-0.5 py-2" style={{ background: color }}>
      <Icon n={icon} size={20} />
      <span className="text-base font-black tabular-nums">{value}</span>
    </div>
  );
}

export default function Records() {
  const { idx, today, currency, layout } = useStore();
  const ui = useUI();
  const [date, setDate] = useState(today);
  const [filter, setFilter] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const wide = layout === "wide";

  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 24));
  useEffect(() => {
    const el = strip.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [wide]);

  const spend = idx.spendByDate.get(date) ?? 0;
  const act = filter ? idx.byId.get(filter) : undefined;

  let stats: { total: number; streak: number; avg: string; last: string } | null = null;
  if (act) {
    const ds = idx.datesByAct.get(act.id) ?? [];
    const total = ds.reduce((s, d) => s + countOn(idx, act.id, d), 0);
    const p = paceOf(idx, act, today);
    const last = ds.length ? diffDays(today, ds[ds.length - 1]) : null;
    stats = {
      total,
      streak: streakOf(idx, act.id, today),
      avg: p.avg > 0 ? `${p.avg.toFixed(1)}/${p.g === "week" ? "周" : "月"}` : "–",
      last: last == null ? "–" : last === 0 ? "今" : `${last}天前`,
    };
  }

  const left = (
    <div className="space-y-4">
      {/* 日期条 */}
      <div ref={strip} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-2">
        {days.map((d) => {
          const on = d === date;
          const has = (idx.logsByDate.get(d)?.length ?? 0) > 0;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDate(d)}
              className={cn(
                "doodle-sm press flex w-12 shrink-0 flex-col items-center gap-0.5 py-1.5",
                on ? "!bg-sun" : d === today ? "!bg-cream" : ""
              )}
            >
              <span className="text-[10px] font-bold text-ink-soft">{WEEK_CN[wd(d)]}</span>
              <span className="text-lg leading-none font-black">{dom(d)}</span>
              <span className={cn("h-1.5 w-1.5 rounded-full", has ? "bg-coral" : "bg-transparent")} />
            </button>
          );
        })}
      </div>

      <section className="doodle p-3">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex-1 text-lg font-black">
            {date === today ? "今天" : fmtMD(date)}
            <span className="ml-2 text-xs font-bold text-ink-soft">{weekdayLabel(date)}</span>
          </div>
          <button
            type="button"
            onClick={() => ui.openExpense(date)}
            className="doodle-sm press flex items-center gap-1 bg-white py-1 pr-1 pl-2"
          >
            <Icon n="coin" size={18} />
            <span className="text-sm font-black tabular-nums">
              {currency}
              {Math.round(spend)}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-mint">
              <Icon n="plus" size={13} sw={3.2} />
            </span>
          </button>
          <RoundBtn icon="edit" size={34} onClick={() => ui.openDay(date)} label="详情" />
        </div>
        <div className={cn("grid gap-3 px-1 pt-2 pb-1", wide ? "grid-cols-3 xl:grid-cols-4" : "grid-cols-3")}>
          {idx.acts.map((a) => (
            <ActivityTile key={a.id} act={a} date={date} />
          ))}
          <button
            type="button"
            onClick={() => ui.openEditor("new")}
            aria-label="新活动"
            className="press flex min-h-[92px] items-center justify-center rounded-[20px] border-[2.5px] border-dashed border-ink/35 text-ink/45"
          >
            <Icon n="plus" size={30} />
          </button>
        </div>
      </section>
    </div>
  );

  const right = (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-2">
        <button
          type="button"
          onClick={() => setFilter(null)}
          className={cn("doodle-sm press flex h-11 w-11 shrink-0 items-center justify-center", !filter && "!bg-sun")}
        >
          <Icon n="grid" size={22} />
        </button>
        {idx.acts.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setFilter(a.id === filter ? null : a.id)}
            className="doodle-sm press flex h-11 w-11 shrink-0 items-center justify-center"
            style={{ background: filter === a.id ? a.color : "#fff" }}
          >
            <ActivityIcon icon={a.icon} color={a.color} size={30} />
          </button>
        ))}
      </div>
      {stats && (
        <div className="flex gap-2">
          <Stat icon="check" value={String(stats.total)} color="#d8f6ea" />
          <Stat icon="flame" value={String(stats.streak)} color="#ffe1dd" />
          <Stat icon="target" value={stats.avg} color="#d9efff" />
          <Stat icon="zzz" value={stats.last} color="#fff0b8" />
        </div>
      )}
      <CalendarView filterId={filter} />
    </div>
  );

  if (wide) {
    return (
      <div className="grid h-full grid-cols-[minmax(290px,38%)_minmax(0,1fr)] gap-4 p-4 xl:gap-5 xl:p-5">
        <div className="min-h-0 min-w-0 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">{left}</div>
        <div className="min-h-0 min-w-0 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">{right}</div>
      </div>
    );
  }
  return (
    <div className="space-y-5 p-4">
      {left}
      {right}
    </div>
  );
}
