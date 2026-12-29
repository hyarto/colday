import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { KEYS, readJSON, writeJSON } from "@/lib/storage";
import { candidates, pickOutfit, rank, whyText } from "@/lib/ootd";
import { fmtTemp, quietWeather, wmo } from "@/lib/weather";
import type { Checkin, Weather } from "@/types";
import { RoundBtn } from "./ui";
import { OutfitCard, OutfitViewer } from "./OutfitCard";
import { Doo } from "@/components/art/Doo";

interface Saved {
  day: string; // 推荐生成的日期(每天重新抽)
  date: string; // 当天被推荐的历史日期
  shown: string[]; // 今天已经展示过的(换一个时尽量不重复)
  dismissed?: boolean;
}

interface Chosen {
  c: Checkin;
  pool: number;
  loose: boolean;
  dismissed: boolean;
}

const LOOSE = 8;

/**
 * 按今天的天气推一张历史相近天气的 OOTD 卡片(主页自动出现)。
 * 今天的天气来源:今日打卡 → 缓存/静默取(不弹权限窗)。同一天内推荐稳定(存 localStorage),「换一个」随机另一张。
 */
function choose(w: Weather, list: Checkin[], today: string, fresh: boolean, near: number): Chosen | null {
  const saved = readJSON<Saved | null>(KEYS.ootdPush, null);
  const sameDay = saved?.day === today ? saved : null;
  if (!fresh && sameDay) {
    const ranked = rank(w, list);
    const hit = ranked.find((m) => m.c.date === sameDay.date);
    if (hit && hit.dist <= Math.max(LOOSE, near + 4)) {
      const pool = ranked.filter((m) => m.dist <= near).length;
      return { c: hit.c, pool, loose: hit.dist > near, dismissed: !!sameDay.dismissed };
    }
  }
  const shown = sameDay?.shown ?? [];
  const p = pickOutfit(w, list, { maxDist: near, looseDist: near + 4, exclude: shown });
  if (!p) return null;
  const next: Saved = { day: today, date: p.match.c.date, shown: [...new Set([...shown, p.match.c.date])].slice(-30), dismissed: sameDay?.dismissed };
  writeJSON(KEYS.ootdPush, next);
  return { c: p.match.c, pool: p.pool, loose: p.loose, dismissed: !!next.dismissed };
}

export function OutfitPush() {
  const { db, today, prefs } = useStore();
  const todayCk = db.checkins?.[today];
  const ckW = todayCk && !todayCk.deleted ? todayCk.weather : undefined;
  const [quiet, setQuiet] = useState<{ weather: Weather; place?: string } | null>(null);
  const [nonce, setNonce] = useState(0);
  const [open, setOpen] = useState(false);

  const list = useMemo(() => candidates(db.checkins, today), [db.checkins, today]);

  useEffect(() => {
    if (ckW || !list.length) return; // 已有今日打卡天气 / 没有历史可推荐时不用取
    let dead = false;
    void quietWeather().then((r) => !dead && setQuiet(r));
    return () => {
      dead = true;
    };
  }, [!!ckW, list.length, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const w = ckW ?? quiet?.weather;
  const place = ckW ? todayCk?.place : quiet?.place;
  const wKey = w ? `${w.code}|${Math.round(w.temp)}|${Math.round(w.hi ?? -99)}|${Math.round(w.lo ?? -99)}` : "";

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chosen = useMemo(() => (w && list.length ? choose(w, list, today, false, prefs.outfitRange ?? 4) : null), [wKey, list, today, nonce, prefs.outfitRange]);

  if (!w || !chosen || chosen.dismissed) return null;

  const m = wmo(w.code);
  const caption = `今天 ${m.emoji} ${fmtTemp(w.temp)}${place ? ` · ${place}` : ""} → ${whyText(w, chosen.c, chosen.loose)}`;
  const shuffle = () => {
    choose(w, list, today, true, prefs.outfitRange ?? 4);
    setNonce((n) => n + 1);
  };
  const dismiss = () => {
    const s = readJSON<Saved | null>(KEYS.ootdPush, null);
    if (s) writeJSON(KEYS.ootdPush, { ...s, dismissed: true });
    setNonce((n) => n + 1);
  };
  const canShuffle = list.length > 1;

  return (
    <section className="doodle overflow-hidden !p-0" aria-label="今日穿搭推荐">
      <div className="flex min-h-[48px] items-center gap-2 border-b-[2.5px] border-ink bg-mint/70 px-3 py-1.5">
        <Doo e="👗" size={24} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-base font-black">今日穿搭推荐</div>
          <div className="text-[11px] font-bold text-ink-soft">
            {chosen.loose ? "历史里没有很像的天气,挑了最接近的" : chosen.pool > 1 ? `历史上有 ${chosen.pool} 天天气接近,随机挑了一张` : "历史上天气接近的一天"}
          </div>
        </div>
        {canShuffle && <RoundBtn icon="refresh" size={36} color="#ffd23f" onClick={shuffle} label="换一个" />}
        <RoundBtn icon="x" size={36} color="#fff" onClick={dismiss} label="今天不再推荐" />
      </div>
      <div className="p-2">
        <OutfitCard c={chosen.c} caption={caption} onOpen={() => setOpen(true)} className="!border-0 !shadow-none" />
      </div>
      <OutfitViewer open={open} c={chosen.c} caption={caption} onClose={() => setOpen(false)} onShuffle={canShuffle ? shuffle : undefined} />
    </section>
  );
}
