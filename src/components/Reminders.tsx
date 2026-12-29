import { addDays } from "@/lib/date";
import { useOnChange } from "@/lib/hooks";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { pStart, rangeSpend, scheduleShort, type ReminderKind } from "@/lib/stats";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { Doo } from "@/components/art/Doo";
import { Icon, type IconName } from "./Icon";
import { KEYS, readJSON, writeJSON } from "@/lib/storage";
import { RoundBtn } from "./ui";

function loadDismiss(today: string): string[] {
  const o = readJSON<{ date?: string; ids?: string[] }>(KEYS.dismiss, {});
  return o.date === today && Array.isArray(o.ids) ? o.ids : [];
}

const TONE: Record<ReminderKind, { bg: string; badge: string; icon: IconName }> = {
  low: { bg: "#ffe1dd", badge: "#ff7a70", icon: "arrowDown" },
  high: { bg: "#d8f6ea", badge: "#4ed8a8", icon: "arrowUp" },
  due: { bg: "#d9efff", badge: "#55b8ff", icon: "bell" },
  gap: { bg: "#fff0b8", badge: "#ffd23f", icon: "zzz" },
};

export function Reminders({ grid }: { grid?: boolean }) {
  const { db, reminders, overall, idx, prefs, currency, today, tap, toast } = useStore();
  const ui = useUI();
  const [hidden, setHidden] = useState<string[]>(() => loadDismiss(today));
  useOnChange(today, () => setHidden(loadDismiss(today)));

  const dismiss = (id: string) => {
    const ids = [...hidden, id];
    setHidden(ids);
    writeJSON(KEYS.dismiss, { date: today, ids });
  };

  const budget = prefs.budget && prefs.budget > 0 ? prefs.budget : 0;
  const monthSpent = budget > 0 ? rangeSpend(idx, pStart(today, "month"), today) : 0;
  const budgetPct = budget > 0 ? Math.round((monthSpent / budget) * 100) : 0;
  const showBudget = budget > 0 && budgetPct >= 80 && !hidden.includes("budget-month");

  const list = reminders.filter((r) => !hidden.includes(r.id));
  // 最近两周用过天气打卡、今天还没打:提醒一下(没用过这个功能的人不打扰)
  const since = addDays(today, -14);
  const showWx = !hidden.includes("wx-checkin") && !db.checkins?.[today] && Object.values(db.checkins ?? {}).some((c) => !c.deleted && c.date >= since && c.date < today);
  if (!list.length && !showBudget && !showWx) return null;

  return (
    <div
      className={cn(
        grid
          ? "grid grid-cols-1 gap-2.5 min-[860px]:grid-cols-2"
          : "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pt-1 pb-2"
      )}
    >
      {showWx && (
        <div className={cn("doodle-sm flex min-w-0 shrink-0 items-center gap-2.5 py-2 pr-2 pl-2.5", grid ? "w-full" : "w-[268px]")} style={{ background: "#d9efff" }}>
          <button type="button" onClick={() => ui.openCheckin()} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white/85">
              <Icon n="camera" size={26} />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-black">今天还没记穿搭</span>
              <span className="block truncate text-xs font-bold text-ink-soft">点一下拍张天气打卡</span>
            </span>
          </button>
          <button type="button" onClick={() => dismiss("wx-checkin")} aria-label="今天不提醒穿搭" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-soft active:bg-white/60">
            <Icon n="x" size={15} />
          </button>
        </div>
      )}
      {showBudget && (
        <div
          className={cn("doodle-sm flex min-w-0 shrink-0 items-center gap-2.5 py-2 pr-2 pl-2.5", grid ? "w-full" : "w-[268px]")}
          style={{ background: budgetPct >= 100 ? "#ffe1dd" : "#fff0b8" }}
        >
          <button type="button" onClick={() => ui.setTab("trend")} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-white/85">
                <Icon n="coin" size={26} />
              </div>
              <span
                className="absolute -right-1.5 -bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink"
                style={{ background: budgetPct >= 100 ? "#ff7a70" : "#ffd23f" }}
              >
                <Icon n="bell" size={11} sw={3.2} />
              </span>
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-black">
                {budgetPct >= 100 ? "本月支出已超预算" : `本月预算已用 ${budgetPct}%`}
              </div>
              <div className="truncate text-xs font-bold text-ink-soft tabular-nums">
                {currency}
                {Math.round(monthSpent)} / {currency}
                {Math.round(budget)}
              </div>
            </div>
          </button>
          <button
            type="button"
            aria-label="忽略"
            onClick={() => dismiss("budget-month")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-soft active:bg-white/60"
          >
            <Icon n="x" size={16} />
          </button>
        </div>
      )}
      {list.map((r) => {
        const t = TONE[r.kind];
        const g = overall.paces.find((p) => p.act.id === r.act.id)?.g === "month" ? "本月" : "本周";
        const title =
          r.kind === "low"
            ? `${r.act.name} ${g}比平时少`
            : r.kind === "high"
              ? `${r.act.name} ${g}比平时多`
              : r.kind === "due"
                ? `今天该「${r.act.name}」啦`
                : `好久没「${r.act.name}」了`;
        const sub =
          r.kind === "low"
            ? `差约 ${r.n} 次`
            : r.kind === "high"
              ? <>多约 {r.n} 次 <Doo e="🔥" size={13} /></>
              : r.kind === "due"
                ? r.inferred
                  ? "按你的习惯"
                  : scheduleShort(r.act)
                : `已 ${r.n} 天`;
        return (
          <div
            key={r.id}
            className={cn("doodle-sm flex min-w-0 shrink-0 items-center gap-2.5 py-2 pr-2 pl-2.5", grid ? "w-full" : "w-[268px]")}
            style={{ background: t.bg }}
          >
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-white/85">
                <ActivityIcon icon={r.act.icon} color={r.act.color} size={30} />
              </div>
              <span
                className="absolute -right-1.5 -bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink"
                style={{ background: t.badge }}
              >
                <Icon n={t.icon} size={11} sw={3.2} />
              </span>
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-black">{title}</div>
              <div className="truncate text-xs font-bold text-ink-soft">{sub}</div>
            </div>
            {(r.kind === "due" || r.kind === "gap") && (
              <RoundBtn
                icon="check"
                color="#fff"
                size={34}
                label="完成"
                onClick={() => {
                  tap(r.act.id, today);
                  toast(r.act.name, "🎉");
                }}
              />
            )}
            <button
              type="button"
              aria-label="忽略"
              onClick={() => dismiss(r.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-soft active:bg-white/60"
            >
              <Icon n="x" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
