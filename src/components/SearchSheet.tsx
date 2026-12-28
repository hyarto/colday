import { CatIcon } from "@/components/art/CatIcon";
import { MoodFace } from "@/components/art/MoodFace";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { catOf, MOODS } from "@/lib/consts";
import { fmtMD, weekdayLabel } from "@/lib/date";
import { fmtTemp, wmo } from "@/lib/weather";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { Empty, RoundBtn, Seg, Sheet } from "./ui";
import { Doo } from "@/components/art/Doo";

type Kind = "all" | "note" | "exp" | "checkin";

type Hit =
  | { id: string; kind: "note"; date: string; text: string; mood?: number }
  | { id: string; kind: "exp"; date: string; cat: string; amount: number; text: string }
  | { id: string; kind: "checkin"; date: string; emoji: string; text: string; temp?: string };

const MAX_HITS = 80;

export function SearchSheet({ onClose, open = true }: { onClose: () => void; open?: boolean }) {
  const { db, idx, currency } = useStore();
  const ui = useUI();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("all");

  const kw = q.trim().toLowerCase();

  const hits = useMemo(() => {
    const out: Hit[] = [];

    if (kind === "all" || kind === "note") {
      for (const d of idx.days.values()) {
        const note = d.note?.trim();
        if (!note) continue;
        if (!kw || note.toLowerCase().includes(kw) || d.date.includes(kw)) {
          out.push({ id: `n-${d.date}`, kind: "note", date: d.date, text: note, mood: d.mood });
        }
      }
    }

    if ((kind === "all" || kind === "exp") && (kw || kind === "exp")) {
      for (const e of Object.values(db.expenses)) {
        if (e.deleted) continue;
        const c = catOf(e.cat);
        const hay = `${e.note ?? ""} ${c.name} ${e.amount} ${e.date}`.toLowerCase();
        if (!kw || hay.includes(kw)) {
          out.push({ id: `e-${e.id}`, kind: "exp", date: e.date, cat: e.cat, amount: e.amount, text: e.note || c.name });
        }
      }
    }

    if ((kind === "all" || kind === "checkin") && (kw || kind === "checkin")) {
      for (const c of Object.values(db.checkins ?? {})) {
        if (c.deleted) continue;
        const w = c.weather ? wmo(c.weather.code) : null;
        const hay = `${c.place ?? ""} ${w?.label ?? ""} ${c.date}`.toLowerCase();
        if (!kw || hay.includes(kw)) {
          out.push({
            id: `c-${c.date}`,
            kind: "checkin",
            date: c.date,
            emoji: w?.emoji ?? "📷",
            text: [c.place, w?.label].filter(Boolean).join(" · ") || "天气与穿搭打卡",
            temp: c.weather ? fmtTemp(c.weather.temp) : undefined,
          });
        }
      }
    }

    out.sort((a, b) => b.date.localeCompare(a.date));
    return out;
  }, [db.checkins, db.expenses, idx.days, kind, kw]);

  const openHit = (h: Hit) => {
    onClose();
    if (h.kind === "checkin") ui.openGallery(h.date);
    else ui.openDay(h.date);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      z={52}
      tall
      header={
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Icon n="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
              <input
                autoFocus
                className="field !py-2 !pr-9 !pl-9 !text-base"
                placeholder="搜备注、消费、地点…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {q && (
                <button
                  type="button"
                  aria-label="清除搜索"
                  onClick={() => setQ("")}
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink/50 active:bg-cream"
                >
                  <Icon n="x" size={16} />
                </button>
              )}
            </div>
            <RoundBtn icon="x" size={38} color="#ffd9d4" onClick={onClose} label="关闭" />
          </div>
          <Seg<Kind>
            className="w-full"
            value={kind}
            onChange={setKind}
            options={[
              { v: "all", label: "全部" },
              { v: "note", label: <><Doo e="📝" size={14} /> 备注</> },
              { v: "exp", label: <><Doo e="💰" size={14} /> 记账</> },
              { v: "checkin", label: <><Doo e="🌤️" size={16} /> 打卡</> },
            ]}
          />
        </div>
      }
    >
      <div key={kind} className="animate-swap">
      {!kw && kind === "all" && hits.length > 0 && (
        <div className="mb-2 text-xs font-bold text-ink-soft">最近的每日备注（输入关键词可同时搜记账与打卡地点）</div>
      )}

      {hits.length === 0 ? (
        <Empty art={kw ? "search" : "note"}>{kw ? `没有找到「${q.trim()}」` : "还没有相关记录"}</Empty>
      ) : (
        <div className="space-y-2 pb-2">
          {hits.slice(0, MAX_HITS).map((h) => {
            if (h.kind === "note") {
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => openHit(h)}
                  className="doodle-sm press flex w-full flex-col gap-1 bg-white p-2.5 text-left"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black text-ink-soft">
                    <Doo e="📝" size={15} />
                    <span className="text-ink">{fmtMD(h.date)}</span>
                    <span>{weekdayLabel(h.date)}</span>
                    {h.mood != null && MOODS[h.mood] && <span className="ml-auto flex leading-none"><MoodFace mood={h.mood} size={20} /></span>}
                  </div>
                  <p className="line-clamp-3 text-sm leading-snug font-bold break-words whitespace-pre-wrap">{h.text}</p>
                </button>
              );
            }
            if (h.kind === "exp") {
              const c = catOf(h.cat);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => openHit(h)}
                  className="doodle-sm press flex w-full items-center gap-2.5 bg-white p-2.5 text-left"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink text-xl"
                    style={{ background: c.color + "88" }}
                  >
                    <CatIcon id={c.id} size={28} />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-sm font-black">{h.text}</div>
                    <div className="text-xs font-bold text-ink-soft">
                      {fmtMD(h.date)} · {weekdayLabel(h.date)} · {c.name}
                    </div>
                  </div>
                  <span className="shrink-0 text-base font-black tabular-nums">
                    {currency}
                    {h.amount}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => openHit(h)}
                className="doodle-sm press flex w-full items-center gap-2.5 bg-white p-2.5 text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-sky/40 text-xl">
                  <Doo e={h.emoji} size={28} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate text-sm font-black">{h.text}</div>
                  <div className="text-xs font-bold text-ink-soft">
                    {fmtMD(h.date)} · {weekdayLabel(h.date)}
                  </div>
                </div>
                {h.temp && <span className={cn("shrink-0 rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-xs font-black tabular-nums")}>{h.temp}</span>}
              </button>
            );
          })}
          {hits.length > MAX_HITS && (
            <div className="pt-1 text-center text-xs font-bold text-ink-soft">仅展示最近 {MAX_HITS} 条，共 {hits.length} 条匹配</div>
          )}
        </div>
      )}
      </div>
    </Sheet>
  );
}
