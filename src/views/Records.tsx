import { useState } from "react";
import { useStore } from "@/lib/store";
import { diffDays } from "@/lib/date";
import { GROUP_PREFIX, listGroups, matchFilter } from "@/lib/groups";
import { countOn, paceOf, streakOf } from "@/lib/stats";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "@/components/ActivityIcon";
import { CalendarView } from "@/components/CalendarView";
import { Icon, type IconName } from "@/components/Icon";
import { Reminders } from "@/components/Reminders";
import { TodayCard } from "@/components/TodayCard";
import { OutfitPush } from "@/components/OutfitPush";
import { RecoverBanner } from "@/components/RecoverBanner";

function Stat({ icon, value, label, color }: { icon: IconName; value: string; label: string; color: string }) {
  return (
    <div className="doodle-sm flex flex-1 flex-col items-center gap-0.5 py-2" style={{ background: color }}>
      <Icon n={icon} size={20} />
      <span className="text-base leading-tight font-black tabular-nums">{value}</span>
      <span className="text-[10px] leading-none font-bold text-ink/65">{label}</span>
    </div>
  );
}

/** 主页:每日卡片(打卡 + 记账) + 提醒 + 整体追踪 + 活动日历。新增活动在「设置」里完成。 */
export default function Records() {
  const { idx, today, layout } = useStore();
  const [picked, setFilter] = useState<string | null>(null);
  const wide = layout === "wide";

  // 选中的活动/分组被删掉或改名后,自动回到「全部」
  const filter = picked && idx.histActs.some((a) => matchFilter(a, picked)) ? picked : null;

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

  const calendar = (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-2">
        <button
          type="button"
          onClick={() => setFilter(null)}
          aria-label="全部活动"
          aria-pressed={!filter}
          className={cn("doodle-sm press flex h-11 w-11 shrink-0 items-center justify-center", !filter && "!bg-sun")}
        >
          <Icon n="grid" size={22} />
        </button>
        {listGroups(idx.histActs).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={filter === GROUP_PREFIX + g}
            onClick={() => setFilter(filter === GROUP_PREFIX + g ? null : GROUP_PREFIX + g)}
            className={cn("doodle-sm press h-11 shrink-0 px-3 text-sm font-black", filter === GROUP_PREFIX + g && "!bg-sun")}
          >
            {g}
          </button>
        ))}
        {idx.histActs.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-label={`筛选 ${a.name}`}
            onClick={() => setFilter(a.id === filter ? null : a.id)}
            className={cn("doodle-sm press flex h-11 w-11 shrink-0 items-center justify-center", a.archived && "opacity-60")}
            style={{ background: filter === a.id ? a.color : "#fff" }}
          >
            <ActivityIcon icon={a.icon} color={a.color} size={30} />
          </button>
        ))}
      </div>
      {stats && (
        <div key={filter} className="animate-swap flex gap-2">
          <Stat icon="check" value={String(stats.total)} label="总计" color="#d8f6ea" />
          <Stat icon="flame" value={String(stats.streak)} label="连击" color="#ffe1dd" />
          <Stat icon="target" value={stats.avg} label="频率" color="#d9efff" />
          <Stat icon="zzz" value={stats.last} label="最近" color="#fff0b8" />
        </div>
      )}
      <CalendarView filterId={filter} />
    </div>
  );

  if (wide) {
    // 横版:左栏 每日卡片 + 追踪;右栏 提醒 + 日历
    return (
      <div className="grid h-full grid-cols-[minmax(290px,38%)_minmax(0,1fr)] gap-4 p-4 xl:gap-5 xl:p-5">
        <div className="min-h-0 min-w-0 space-y-4 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">
          <RecoverBanner />
          <TodayCard />
          <OutfitPush />
        </div>
        <div className="min-h-0 min-w-0 space-y-4 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-4">
          <Reminders grid />
          {calendar}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <RecoverBanner />
      <Reminders />
      <TodayCard />
      <OutfitPush />
      {calendar}
    </div>
  );
}
