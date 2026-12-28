import { WxIcon } from "@/components/art/WeatherArt";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { discardPhoto } from "@/lib/media";
import { MAX_LOCAL, listMeta } from "@/lib/photoStore";
import { locateWeather, fmtTemp } from "@/lib/weather";
import { fmtMD, weekdayLabel } from "@/lib/date";
import { Icon } from "./Icon";
import { Empty, RoundBtn, Sheet } from "./ui";
import { PhotoImg, WeatherDetail, WeatherLine } from "./WeatherBits";
import { DayFacts } from "./OutfitCard";
import type { Checkin } from "@/types";

const PAGE = 60;

function Viewer({ list, date, onDate, onBack, onClose }: { list: Checkin[]; date: string; onDate: (d: string, dir?: -1 | 0 | 1) => void; onBack: () => void; onClose: () => void }) {
  const s = useStore();
  const ui = useUI();
  const i = list.findIndex((c) => c.date === date);
  const c = list[i];
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const swipeRef = useRef<{ x: number; y: number; t: number } | null>(null);
  useEffect(() => setConfirmDel(false), [date]);
  if (!c) return null;
  const older = list[i + 1];
  const newer = list[i - 1];
  const isToday = c.date === s.today;
  const hasPhoto = !!c.file;

  const onTouchStart = (e: React.TouchEvent) => {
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
    if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st.t < 600) {
      if (dx > 0 && older) onDate(older.date, -1);
      else if (dx < 0 && newer) onDate(newer.date, 1);
    }
  };

  const refreshWeather = async () => {
    setBusy(true);
    const l = await locateWeather();
    setBusy(false);
    if (!l.weather) return s.toast(l.error ?? "没取到天气", "⚠️");
    s.saveCheckin(c.date, { ...stripMeta(c), lat: l.lat, lon: l.lon, place: l.place ?? c.place, weather: l.weather });
    s.toast("天气已更新", "🌤️");
  };

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="relative mb-3 flex items-center justify-center">
        <div className="doodle aspect-[3/4] max-h-[58dvh] w-full max-w-[420px] overflow-hidden bg-white !p-0">
          {hasPhoto ? <PhotoImg c={c} remote fit="contain" /> : <div className="flex h-full w-full items-center justify-center bg-sky/30 text-7xl">{c.weather ? <WxIcon code={c.weather.code} size={120} /> : "🌡️"}</div>}
        </div>
        {older && <RoundBtn icon="left" size={40} onClick={() => onDate(older.date, -1)} label="更早一天" className="absolute left-0" />}
        {newer && <RoundBtn icon="right" size={40} onClick={() => onDate(newer.date, 1)} label="更近一天" className="absolute right-0" />}
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <WeatherLine w={c.weather} place={c.place} />
        {c.weather && (
          <span className="text-sm font-bold text-ink-soft">
            {fmtTemp(c.weather.lo)} ~ {fmtTemp(c.weather.hi)}
          </span>
        )}
      </div>
      <div className="mb-3">
        <WeatherDetail c={c} />
      </div>
      <DayFacts date={c.date} />
      {hasPhoto && !c.up && <div className="mb-2 text-center text-xs font-bold text-ink-soft">☁️ 照片还没上传到 bucket{s.prefs.sync.enabled ? "(稍后自动上传)" : "(开启同步后自动上传)"}</div>}

      <div className="flex flex-wrap items-center justify-center gap-2">
        {!c.weather && isToday && (
          <button type="button" onClick={() => void refreshWeather()} disabled={busy} className="doodle-sm press bg-sky px-3 py-2 text-sm font-black disabled:opacity-50">
            {busy ? "获取中…" : "🌤️ 补天气"}
          </button>
        )}
        {isToday && (
          <button
            type="button"
            onClick={() => {
              onClose();
              ui.openCheckin();
            }}
            className="doodle-sm press flex items-center gap-1.5 bg-sun px-3 py-2 text-sm font-black"
          >
            <Icon n="camera" size={18} /> 重拍
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (!confirmDel) return setConfirmDel(true);
            discardPhoto(c, s.prefs.sync);
            s.removeCheckin(c.date);
            const next = older ?? newer;
            if (next) onDate(next.date);
            else onBack();
          }}
          className="doodle-sm press flex items-center gap-1.5 px-3 py-2 text-sm font-black"
          style={{ background: confirmDel ? "#ff7a70" : "#fff" }}
        >
          <Icon n="trash" size={18} /> {confirmDel ? "确认删除?" : "删除"}
        </button>
      </div>
    </div>
  );
}

/** 去掉只读/元信息字段,用于 saveCheckin 的合并重写 */
function stripMeta(c: Checkin) {
  const { id: _id, date: _date, updatedAt: _u, deleted: _d, ...rest } = c;
  void _id; void _date; void _u; void _d;
  return rest;
}

export function CheckinGallery({ date, onClose, open = true }: { date?: string; onClose: () => void; open?: boolean }) {
  const s = useStore();
  const ui = useUI();
  const list = useMemo(
    () =>
      Object.values(s.db.checkins ?? {})
        .filter((c) => !c.deleted)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [s.db.checkins]
  );
  const [sel, setSel] = useState<string | null>(date && list.some((c) => c.date === date) ? date : null);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const selOk = sel && list.some((c) => c.date === sel) ? sel : null; // 条目被同步删掉时回到网格
  const [shown, setShown] = useState(PAGE);
  const [local, setLocal] = useState<number | null>(null);
  useEffect(() => {
    void listMeta().then((m) => setLocal(m.length));
  }, [list.length]);

  const openDate = (d: string | null, nextDir: -1 | 0 | 1 = 0) => {
    setDir(nextDir);
    setSel(d);
  };

  const selItem = selOk ? list.find((c) => c.date === selOk) : undefined;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={55}
      maxW={640}
      tall
      header={
        selItem ? (
          <div className="flex items-center gap-2">
            <RoundBtn icon="left" size={38} onClick={() => openDate(null, 0)} label="返回网格" />
            <div className="flex flex-1 flex-col items-center leading-tight">
              <div className="text-xl font-black">{fmtMD(selItem.date)}</div>
              <div className="text-xs font-bold text-ink-soft">
                {weekdayLabel(selItem.date)} · {new Date(selItem.ts).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <RoundBtn icon="x" size={38} color="#ffd9d4" onClick={onClose} label="关闭" />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <div className="text-lg font-black">🌤️ 天气 · 穿搭</div>
              <div className="text-xs font-bold text-ink-soft">
                共 {list.length} 天{local != null && ` · 本地缓存 ${local}/${MAX_LOCAL} 张`}
              </div>
            </div>
            <RoundBtn
              icon="camera"
              size={40}
              color="#ffd23f"
              onClick={() => {
                onClose();
                ui.openCheckin();
              }}
              label="去打卡"
            />
            <RoundBtn icon="x" size={40} color="#ffd9d4" onClick={onClose} label="关闭" />
          </div>
        )
      }
    >
      <div
        key={selOk ?? "grid"}
        className={dir > 0 ? "animate-from-right" : dir < 0 ? "animate-from-left" : "animate-swap"}
      >
      {selOk ? (
        <Viewer list={list} date={selOk} onDate={(d, nd) => openDate(d, nd ?? 0)} onBack={() => openDate(null, 0)} onClose={onClose} />
      ) : (
        <>
          {list.length === 0 ? (
            <Empty emoji="📷">还没有打卡,点右上角相机开始</Empty>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5 pb-2 sm:grid-cols-4">
                {list.slice(0, shown).map((c) => {
                  return (
                    <button key={c.id} type="button" onClick={() => openDate(c.date, 0)} className="doodle-sm press relative aspect-[3/4] overflow-hidden bg-white !p-0" aria-label={`${c.date} 的打卡`}>
                      {c.file ? <PhotoImg c={c} /> : <div className="flex h-full w-full items-center justify-center bg-sky/30 text-4xl">{c.weather ? <WxIcon code={c.weather.code} size={48} /> : "🌡️"}</div>}
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-1.5 pt-4 pb-1 text-[11px] font-black text-white">
                        <span>{c.date.slice(5).replace("-", "/")}</span>
                        <span>
                          {c.weather && <WxIcon code={c.weather.code} size={16} />} {c.weather ? fmtTemp(c.weather.temp) : ""}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {shown < list.length && (
                <button type="button" onClick={() => setShown((n) => n + PAGE)} className="doodle-sm press mx-auto my-2 block bg-white px-4 py-2 text-sm font-black">
                  更多 ({list.length - shown})
                </button>
              )}
            </>
          )}
        </>
      )}
      </div>
    </Sheet>
  );
}
