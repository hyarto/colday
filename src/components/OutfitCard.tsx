import { ShareBtn } from "./ShareBtn";
import { WxIcon } from "@/components/art/WeatherArt";
import { MoodFace } from "@/components/art/MoodFace";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { MOODS } from "@/lib/consts";
import { fmtMD, weekdayLabel } from "@/lib/date";
import { fmtTemp } from "@/lib/weather";
import { cn } from "@/utils/cn";
import type { Checkin } from "@/types";
import { ActivityIcon } from "./ActivityIcon";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";
import { PhotoImg, PhotoStage, WeatherDetail, WeatherLine } from "./WeatherBits";

/** 某一天的「事实」:当天做的事情(图标+名称)、综合备注、心情 */
export function useDayFacts(date: string) {
  const { idx } = useStore();
  const logs = (idx.logsByDate.get(date) ?? [])
    .map((l) => idx.byId.get(l.activityId))
    .filter((a): a is NonNullable<typeof a> => !!a)
    .sort((a, b) => a.order - b.order);
  const meta = idx.days.get(date);
  return { acts: logs, note: meta?.note?.trim() ?? "", mood: meta?.mood };
}

/** 当天做的事情 chips(只读) */
export function ActChips({ date, max = 8, size = 22, className }: { date: string; max?: number; size?: number; className?: string }) {
  const { acts } = useDayFacts(date);
  if (!acts.length) return null;
  const shown = acts.slice(0, max);
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((a) => (
        <span key={a.id} className="inline-flex items-center gap-1 rounded-xl border-2 border-ink py-0.5 pr-2 pl-1 text-xs font-black" style={{ background: a.color + "30" }}>
          <span className="flex shrink-0 items-center justify-center">
            <ActivityIcon icon={a.icon} color={a.color} size={size} />
          </span>
          <span className="max-w-[6rem] truncate">{a.name}</span>
        </span>
      ))}
      {acts.length > shown.length && <span className="inline-flex items-center rounded-xl border-2 border-ink bg-white px-1.5 text-xs font-black">+{acts.length - shown.length}</span>}
    </div>
  );
}

/** 当天备注 + 当天做的事情(OutfitViewer / 回看 Viewer 共用) */
export function DayFacts({ date }: { date: string }) {
  const { acts, note, mood } = useDayFacts(date);
  if (!acts.length && !note && mood == null) return null;
  return (
    <div className="doodle-sm mb-3 space-y-2 bg-white p-3">
      {mood != null && MOODS[mood] && (
        <div className="flex items-center gap-1.5 text-sm font-black">
          <MoodFace mood={mood} size={28} />
          <span className="text-ink-soft">那天的心情</span>
        </div>
      )}
      {acts.length > 0 && <ActChips date={date} max={20} />}
      {note && <p className="text-sm leading-relaxed font-bold break-words whitespace-pre-wrap">{note}</p>}
    </div>
  );
}

/**
 * OOTD + 天气 的卡片(横版小卡):照片、日期、天气、当天备注(2 行)、当天做的事情。
 * 用于主页「今日穿搭推荐」;点击由 onOpen 处理(通常打开 OutfitViewer)。
 */
export function OutfitCard({ c, caption, onOpen, className }: { c: Checkin; caption?: string; onOpen?: () => void; className?: string }) {
  const { note } = useDayFacts(c.date);
  return (
    <button type="button" onClick={onOpen} aria-label={`查看 ${c.date} 的穿搭卡片`} className={cn("doodle-sm press flex w-full gap-3 bg-white p-2 text-left", className)}>
      <div className="relative h-[132px] w-[99px] shrink-0 overflow-hidden rounded-xl border-2 border-ink bg-sky/30">
        <PhotoImg c={c} className="absolute inset-0" fit={c.w && c.h && c.w > c.h ? "contain" : "cover"} />
        {c.weather && <span className="absolute top-1 left-1 rounded-full border-2 border-ink bg-white p-0.5 leading-none"><WxIcon code={c.weather!.code} size={22} /></span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-black">{fmtMD(c.date)}</span>
          <span className="text-xs font-bold text-ink-soft">{weekdayLabel(c.date)}</span>
          <span className="ml-auto text-xs font-black tabular-nums">
            {fmtTemp(c.weather?.lo)}~{fmtTemp(c.weather?.hi)}
          </span>
        </div>
        <WeatherLine w={c.weather} place={c.place} />
        {caption && <div className="text-[11px] font-bold text-ink-soft">{caption}</div>}
        {note && <p className="line-clamp-2 text-xs leading-snug font-bold break-words">{note}</p>}
        <ActChips date={c.date} max={5} size={18} className="mt-auto" />
      </div>
    </button>
  );
}

/** 卡片放大查看:大图 + 天气明细 + 当天备注/做的事情;可「换一个」/「去看这一天」 */
export function OutfitViewer({ c, caption, onClose, onShuffle, open = true }: { c: Checkin; caption?: string; onClose: () => void; onShuffle?: () => void; open?: boolean }) {
  const ui = useUI();
  const wide = useStore().layout === "wide";
  return (
    <Sheet open={open} onClose={onClose} z={56} maxW={wide ? 900 : 560}>
      <div className="mb-3 flex items-center gap-2">
        <div className="flex flex-1 flex-col leading-tight">
          <div className="text-xl font-black">
            {fmtMD(c.date)} <span className="text-sm font-bold text-ink-soft">{weekdayLabel(c.date)}</span>
          </div>
          {caption && <div className="text-xs font-bold text-ink-soft">{caption}</div>}
        </div>
        {onShuffle && <RoundBtn icon="refresh" size={40} color="#ffd23f" onClick={onShuffle} label="换一个" />}
        <RoundBtn icon="x" size={40} color="#ffd9d4" onClick={onClose} label="关闭" />
      </div>
      <div className={wide ? "flex items-start gap-4" : undefined}>
      <div className={wide ? "sticky top-0 shrink-0" : "mb-3 flex justify-center"} style={wide ? { width: `min(420px, 44vw, calc((min(860px, 100dvh - 2rem) - 128px) * ${(c.w && c.h ? c.w / c.h : 3 / 4).toFixed(4)}))` } : undefined}>
        <PhotoStage c={c} maxH={wide ? "(min(860px, 100dvh - 2rem) - 128px)" : "52dvh"} maxW={wide ? "100%" : "380px"} />
      </div>
      <div className="min-w-0 flex-1">
      <div className="mb-2">
        <WeatherLine w={c.weather} place={c.place} />
      </div>
      <div className="mb-3">
        <WeatherDetail c={c} />
      </div>
      <DayFacts date={c.date} />
      <ShareBtn c={c} />
      <button
        type="button"
        onClick={() => {
          onClose();
          ui.openDay(c.date);
        }}
        className="doodle-sm press mx-auto flex items-center gap-1.5 bg-sun px-4 py-2 text-sm font-black"
      >
        <Icon n="calendar" size={18} /> 去看这一天
      </button>
      </div>
      </div>
    </Sheet>
  );
}
