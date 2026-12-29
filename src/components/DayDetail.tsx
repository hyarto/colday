import { BackfillBtn } from "./BackfillBtn";
import { useOnChange } from "@/lib/hooks";
import { WxIcon } from "@/components/art/WeatherArt";
import { MoodFace, MOOD_NAMES } from "@/components/art/MoodFace";
import { CatIcon } from "@/components/art/CatIcon";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { addDays, fmtMD, weekdayLabel } from "@/lib/date";
import { catOf, MOODS } from "@/lib/consts";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { ActivityTile } from "./ActivityTile";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";
import { PhotoImg, WeatherLine } from "./WeatherBits";
import { Doo } from "@/components/art/Doo";

/** 每日综合备注:输入即 500ms 防抖保存 + blur + 卸载兜底(BUG-01 的模式) */
function DayNote({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  useOnChange(value, () => setV(value));
  const latest = useRef({ v, value, onSave });
  useLayoutEffect(() => {
    latest.current = { v, value, onSave };
  });
  const saved = useRef(value); // 最近一次已提交的值
  useEffect(() => {
    saved.current = value;
  }, [value]);
  const flush = () => {
    const c = latest.current;
    if (c.v !== saved.current) {
      saved.current = c.v;
      c.onSave(c.v);
    }
  };
  useEffect(() => {
    if (v === saved.current) return;
    const t = setTimeout(flush, 500);
    return () => clearTimeout(t);
  }, [v]);
  useEffect(() => flush, []);
  return (
    <textarea
      rows={7}
      className="field min-h-[11rem] w-full resize-y !py-2.5 !text-base leading-relaxed"
      placeholder="写点今天的小事…"
      aria-label="今日备注"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={flush}
    />
  );
}

/** 点 + 后才出现:选择要给这一天打卡的活动(点一下打卡/再点取消) */
function ActivityPicker({ date, onClose, onSettings }: { date: string; onClose: () => void; onSettings: () => void }) {
  const { idx } = useStore();
  // M33:以前关闭时直接卸载,没有退场动画
  const [open, setOpen] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const close = () => {
    setOpen(false);
    timer.current ??= setTimeout(onClose, 200);
  };
  return (
    <Sheet open={open} onClose={close} z={60}>
      <div className="mb-3 flex items-center gap-2">
        <div className="flex-1 text-lg font-black">{fmtMD(date)}</div>
        <RoundBtn icon="check" size={38} color="#4ed8a8" onClick={close} label="完成" />
      </div>
      {idx.acts.length === 0 ? (
        <button type="button" onClick={onSettings} className="doodle press mb-2 flex w-full items-center justify-center gap-2 bg-sun py-4 font-black" aria-label="去设置添加活动">
          <Icon n="gear" size={24} />
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-3 px-1 pt-2 pb-2 sm:grid-cols-4">
          {idx.acts.map((a) => (
            <ActivityTile key={a.id} act={a} date={date} compact />
          ))}
        </div>
      )}
    </Sheet>
  );
}

export function DayDetail({ date, onClose, onDate, open = true }: { date: string; onClose: () => void; onDate: (d: string) => void; open?: boolean }) {
  const s = useStore();
  const ui = useUI();
  const { idx, today, currency } = s;
  const isToday = date === today;
  const logs = (idx.logsByDate.get(date) ?? []).slice().sort((a, b) => (idx.byId.get(a.activityId)!.order - idx.byId.get(b.activityId)!.order));
  const exps = idx.expByDate.get(date) ?? [];
  const spend = idx.spendByDate.get(date) ?? 0;
  const meta = idx.days.get(date);
  const [picking, setPicking] = useState(false);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const ck = s.db.checkins?.[date] && !s.db.checkins[date].deleted ? s.db.checkins[date] : undefined;
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);

  const goDate = (next: string) => {
    setDir(next > date ? 1 : next < date ? -1 : 0);
    onDate(next);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement | null)?.closest("input,textarea,select")) return;
    const t = e.touches[0];
    if (t) swipeRef.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const st = swipeRef.current;
    swipeRef.current = null;
    const t = e.changedTouches[0];
    if (!st || !t) return;
    const dx = t.clientX - st.x;
    const dy = t.clientY - st.y;
    if (Math.abs(dx) >= 64 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st.t < 600) {
      goDate(addDays(date, dx < 0 ? 1 : -1));
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={50}
      tall
      header={
        <div className="flex items-center gap-2">
          <RoundBtn icon="left" size={38} onClick={() => goDate(addDays(date, -1))} label="前一天" />
          <div className="flex flex-1 flex-col items-center leading-tight">
            <div className="flex items-center gap-2 text-xl font-black">
              {fmtMD(date)}
              {isToday && <span className="rounded-full border-2 border-ink bg-sun px-2 text-xs">今</span>}
            </div>
            <div className="text-xs font-bold text-ink-soft">{weekdayLabel(date)}</div>
          </div>
          <RoundBtn icon="right" size={38} onClick={() => goDate(addDays(date, 1))} label="后一天" />
          <RoundBtn icon="x" size={38} color="#ffd9d4" onClick={onClose} label="关闭" />
        </div>
      }
    >
      {/* 心情 */}
      <div
        key={date}
        className={dir > 0 ? "animate-from-right" : dir < 0 ? "animate-from-left" : undefined}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
      <div className="mb-4 flex items-center justify-between gap-1 px-1">
        {MOODS.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={MOOD_NAMES[i]}
            aria-pressed={meta?.mood === i}
            onClick={() => s.setDay(date, { mood: meta?.mood === i ? undefined : i })}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-full border-2 text-2xl transition-transform",
              meta?.mood === i ? "animate-pop scale-110 border-ink bg-sun shadow-hard-sm" : "border-transparent opacity-65"
            )}
          >
            <MoodFace mood={i} size={34} />
          </button>
        ))}
      </div>

      {/* 天气打卡 + OOTD:有就显示缩略图+天气(点开回看);今天还没打卡则给个入口 */}
      {ck ? (
        <button type="button" onClick={() => ui.openGallery(date)} className="doodle-sm press mb-4 flex w-full items-center gap-3 bg-white p-2 text-left" aria-label="查看天气与穿搭">
          <div className="h-[84px] w-[63px] shrink-0 overflow-hidden rounded-xl border-2 border-ink">
            {ck.file ? <PhotoImg c={ck} /> : <div className="flex h-full w-full items-center justify-center bg-sky/30 text-3xl">{ck.weather ? <WxIcon code={ck.weather.code} size={40} /> : <Doo e="🌡️" size={36} />}</div>}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <WeatherLine w={ck.weather} place={ck.place} />
            {ck.weather && (
              <div className="text-xs font-bold text-ink-soft">
                体感 {Math.round(ck.weather.feels ?? ck.weather.temp)}° · {Math.round(ck.weather.lo ?? ck.weather.temp)}~{Math.round(ck.weather.hi ?? ck.weather.temp)}°
                {ck.weather.pop != null && ` · 降水 ${Math.round(ck.weather.pop)}%`}
              </div>
            )}
          </div>
          <Icon n="right" size={20} />
        </button>
      ) : date < s.today ? (
        <BackfillBtn date={date} />
      ) : (
        isToday && (
          <button
            type="button"
            onClick={() => {
              onClose();
              ui.openCheckin();
            }}
            className="doodle-sm press mb-4 flex w-full items-center justify-center gap-2 bg-sky/40 py-2.5 font-black"
          >
            <Icon n="camera" size={22} /> <Doo e="🌤️" size={18} /> 天气打卡 + 穿搭
          </button>
        )
      )}

      {/* 当天做了什么(只读 chips + 加号;活动不再有单独备注,统一写在下面的「今日备注」) */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {logs.map((l) => {
          const a = idx.byId.get(l.activityId)!;
          return (
            <div key={l.id} className="doodle-sm flex items-center gap-1.5 py-1 pr-1 pl-1.5" style={{ background: a.color + "30" }}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white">
                <ActivityIcon icon={a.icon} color={a.color} size={22} />
              </div>
              <span className="max-w-[9rem] truncate text-sm font-black">{a.name}</span>
              {a.archived && <span className="shrink-0 rounded-full border border-ink/40 bg-white/70 px-1.5 text-[10px] font-bold text-ink-soft">已归档</span>}
              <RoundBtn icon="x" size={26} color="#fff" onClick={() => s.tap(a.id, date)} label={`取消「${a.name}」`} />
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setPicking(true)}
          aria-label="添加活动"
          className={cn(
            "press flex items-center justify-center rounded-2xl border-2 border-dashed border-ink/50 bg-white/60 text-ink-soft",
            logs.length === 0 ? "w-full py-6" : "h-11 w-14"
          )}
        >
          <Icon n="plus" size={logs.length === 0 ? 30 : 22} sw={3} />
        </button>
      </div>

      {picking && (
        <ActivityPicker
          date={date}
          onClose={() => setPicking(false)}
          onSettings={() => {
            setPicking(false);
            onClose();
            ui.setTab("settings");
          }}
        />
      )}

      {/* 记账 */}
      <div className="doodle mb-4 overflow-hidden !p-0">
        <div className="flex items-center gap-2 border-b-2 border-ink bg-[#d8f3e6] px-3 py-2">
          <Icon n="coin" size={22} />
          <div className="flex-1 text-xl font-black tabular-nums">
            {currency}
            {Math.round(spend * 100) / 100}
          </div>
          <RoundBtn icon="plus" color="#4ed8a8" size={36} onClick={() => ui.openExpense(date)} label="记一笔" />
        </div>
        {exps.length > 0 && (
          <div className="divide-y-2 divide-dashed divide-ink/15">
            {exps.map((e) => {
              const c = catOf(e.cat);
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => ui.openExpense(date, e.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left active:bg-cream"
                >
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink text-lg"
                    style={{ background: c.color + "88" }}
                  >
                    <CatIcon id={c.id} size={26} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{e.note || c.name}</span>
                  <span className="font-black tabular-nums">
                    {currency}
                    {e.amount}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 每日综合备注 */}
      <DayNote value={meta?.note ?? ""} onSave={(v) => s.setDay(date, { note: v })} />
      </div>
    </Sheet>
  );
}
