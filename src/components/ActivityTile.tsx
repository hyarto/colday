import type { Activity } from "@/types";
import { useStore } from "@/lib/store";
import { countOn, isDue } from "@/lib/stats";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { Icon } from "./Icon";

export function ActivityTile({
  act,
  date,
  compact,
  showDue = true,
}: {
  act: Activity;
  date: string;
  compact?: boolean;
  showDue?: boolean;
}) {
  const { idx, tap, dec } = useStore();
  const n = countOn(idx, act.id, date);
  const done = n > 0;
  const due = showDue && !done && isDue(idx, act, date);
  const box = compact ? 44 : 56;

  const press = () => {
    tap(act.id, date);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={press}
        aria-pressed={done}
        style={{ background: done ? act.color : "#fff" }}
        className={cn(
          "doodle press flex w-full flex-col items-center gap-1 px-1 pb-2",
          compact ? "pt-2" : "pt-2.5"
        )}
      >
        <span
          key={n}
          className={cn("flex items-center justify-center rounded-2xl", done && "animate-pop")}
          style={{
            width: box,
            height: box,
            background: done ? "rgba(255,255,255,.82)" : act.color + "30",
            border: done ? "2px solid #2b2a33" : "2px dashed " + act.color,
          }}
        >
          <ActivityIcon icon={act.icon} color={act.color} size={box - 14} />
        </span>
        <span
          className={cn(
            "w-full truncate text-center font-extrabold leading-tight",
            compact ? "text-[12px]" : "text-[13px]"
          )}
        >
          {act.name}
        </span>
      </button>

      {done && (
        <span
          className="animate-pop pointer-events-none absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ink bg-white px-1 text-[11px] font-black"
        >
          {act.multi ? `×${n}` : <Icon n="check" size={14} sw={3.4} />}
        </span>
      )}
      {due && (
        <span className="animate-floaty pointer-events-none absolute -top-2 -left-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-sun">
          <Icon n="flag" size={13} sw={2.8} />
        </span>
      )}
      {done && act.multi && (
        <button
          type="button"
          aria-label="减一"
          onClick={() => dec(act.id, date)}
          className="doodle-sm press absolute -right-2 -bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-white"
        >
          <Icon n="minus" size={13} sw={3.2} />
        </button>
      )}
    </div>
  );
}
