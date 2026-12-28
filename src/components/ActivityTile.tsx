import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Activity } from "@/types";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { countOn, isDue } from "@/lib/stats";
import { isDarkColor } from "@/lib/palette";
import { playCrown, playPop, playUncheck } from "@/lib/sound";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { Icon } from "./Icon";

const BURST: { bx: string; by: string; c: string; s: number }[] = [
  { bx: "-34px", by: "-28px", c: "#ffd23f", s: 8 },
  { bx: "34px", by: "-26px", c: "#ff7a70", s: 7 },
  { bx: "-40px", by: "8px", c: "#55b8ff", s: 6 },
  { bx: "40px", by: "10px", c: "#4ed8a8", s: 7 },
  { bx: "-16px", by: "-40px", c: "#ff8fc7", s: 6 },
  { bx: "18px", by: "-38px", c: "#a78bfa", s: 8 },
];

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
  const { idx, tap, prefs, today } = useStore();
  const ui = useUI();
  const [burst, setBurst] = useState(0);
  const lpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lpOrigin = useRef<{ x: number; y: number } | null>(null);
  const longPressed = useRef(false);
  const n = countOn(idx, act.id, date);
  const done = n > 0;
  const due = showDue && !done && isDue(idx, act, date);
  const box = compact ? 44 : 56;
  const darkBg = done && isDarkColor(act.color);

  const cancelLongPress = () => {
    if (lpTimer.current) {
      clearTimeout(lpTimer.current);
      lpTimer.current = null;
    }
    lpOrigin.current = null;
  };
  useEffect(() => cancelLongPress, []);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    longPressed.current = false;
    lpOrigin.current = { x: t.clientX, y: t.clientY };
    lpTimer.current = setTimeout(() => {
      lpTimer.current = null;
      longPressed.current = true;
      if (navigator.vibrate) navigator.vibrate(20);
      ui.openEditor(act.id);
    }, 450);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const o = lpOrigin.current;
    const t = e.touches[0];
    if (!o || !t) return;
    if (Math.hypot(t.clientX - o.x, t.clientY - o.y) > 10) cancelLongPress();
  };

  const press = () => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    if (!done) setBurst((b) => b + 1);
    if (prefs.sound) {
      if (done) {
        playUncheck();
      } else {
        const todo = date === today ? idx.acts.filter((a) => isDue(idx, a, today)) : [];
        const finishesAll = todo.length > 0 && todo.every((a) => a.id === act.id || countOn(idx, a.id, today) > 0);
        if (finishesAll) playCrown();
        else playPop();
      }
    }
    tap(act.id, date);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={press}
        onContextMenu={(e) => {
          e.preventDefault();
          cancelLongPress();
          ui.openEditor(act.id);
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={cancelLongPress}
        onTouchCancel={cancelLongPress}
        aria-pressed={done}
        style={{ background: done ? act.color : "#fff" }}
        className={cn(
          "doodle press flex w-full flex-col items-center gap-1 px-1 pb-2",
          done && "gloss",
          compact ? "pt-2" : "pt-2.5"
        )}
      >
        <span
          key={n}
          className={cn("flex items-center justify-center rounded-2xl", done && burst > 0 && "animate-pop")}
          style={{
            width: box,
            height: box,
            background: done ? "rgba(255,255,255,.86)" : act.color + "30",
            border: done ? "2px solid #2b2a33" : "2px dashed " + act.color,
          }}
        >
          <ActivityIcon icon={act.icon} color={act.color} size={box - 14} />
        </span>
        <span
          className={cn(
            "w-full truncate text-center leading-tight font-extrabold",
            compact ? "text-[12px]" : "text-[13px]",
            darkBg ? "text-white" : "text-ink"
          )}
        >
          {act.name}
        </span>
      </button>

      {burst > 0 && done && (
        <div key={burst} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">
          {BURST.map((p, i) => (
            <span
              key={i}
              className="burst-dot rounded-full border border-ink"
              onAnimationEnd={i === 0 ? () => setTimeout(() => setBurst(0), 80) : undefined}
              style={
                {
                  width: p.s,
                  height: p.s,
                  background: p.c,
                  "--bx": p.bx,
                  "--by": p.by,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {done && (
        <span
          className={cn(burst > 0 && "animate-pop", "pointer-events-none absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ink bg-white px-1 text-[11px] font-black")}
        >
          <Icon n="check" size={14} sw={3.4} />
        </span>
      )}
      {due && (
        <span className="animate-floaty pointer-events-none absolute -top-2 -left-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-sun">
          <Icon n="flag" size={13} sw={2.8} />
        </span>
      )}
    </div>
  );
}
