import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { addDays, fmtMD, weekdayLabel } from "@/lib/date";
import { catOf, MOODS } from "@/lib/consts";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "./ActivityIcon";
import { ActivityTile } from "./ActivityTile";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";

function NoteInput({
  value,
  onSave,
  placeholder,
  multiline,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const common = {
    className: "field !py-1.5 !text-sm",
    placeholder,
    value: v,
    onChange: (e: { target: { value: string } }) => setV(e.target.value),
    onBlur: () => v !== value && onSave(v),
  };
  return multiline ? <textarea rows={2} {...common} /> : <input maxLength={60} {...common} />;
}

export function DayDetail({ date, onClose, onDate }: { date: string; onClose: () => void; onDate: (d: string) => void }) {
  const s = useStore();
  const ui = useUI();
  const { idx, today, currency } = s;
  const isToday = date === today;
  const logs = (idx.logsByDate.get(date) ?? []).slice().sort((a, b) => (idx.byId.get(a.activityId)!.order - idx.byId.get(b.activityId)!.order));
  const exps = idx.expByDate.get(date) ?? [];
  const spend = idx.spendByDate.get(date) ?? 0;
  const meta = idx.days.get(date);

  return (
    <Sheet open onClose={onClose} z={50}>
      {/* 头部 */}
      <div className="mb-3 flex items-center gap-2">
        <RoundBtn icon="left" size={38} onClick={() => onDate(addDays(date, -1))} label="前一天" />
        <div className="flex flex-1 flex-col items-center leading-tight">
          <div className="flex items-center gap-2 text-xl font-black">
            {fmtMD(date)}
            {isToday && <span className="rounded-full border-2 border-ink bg-sun px-2 text-xs">今</span>}
          </div>
          <div className="text-xs font-bold text-ink-soft">{weekdayLabel(date)}</div>
        </div>
        <RoundBtn icon="right" size={38} onClick={() => onDate(addDays(date, 1))} label="后一天" />
        <RoundBtn icon="x" size={38} color="#ffd9d4" onClick={onClose} label="关闭" />
      </div>

      {/* 心情 */}
      <div className="mb-4 flex items-center justify-between gap-1 px-1">
        {MOODS.map((m, i) => (
          <button
            key={i}
            type="button"
            onClick={() => s.setDay(date, { mood: meta?.mood === i ? undefined : i })}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-full border-2 text-2xl transition-transform",
              meta?.mood === i ? "animate-pop scale-110 border-ink bg-sun shadow-hard-sm" : "border-transparent opacity-60 grayscale-[40%]"
            )}
          >
            {m}
          </button>
        ))}
      </div>

      {/* 活动 */}
      {idx.acts.length === 0 ? (
        <button type="button" onClick={() => ui.openEditor("new")} className="doodle press mb-4 flex w-full items-center justify-center gap-2 bg-sun py-4 font-black">
          <Icon n="plus" size={22} sw={3} />
        </button>
      ) : (
        <div className="mb-4 grid grid-cols-3 gap-3 px-1 pt-2 sm:grid-cols-4">
          {idx.acts.map((a) => (
            <ActivityTile key={a.id} act={a} date={date} compact />
          ))}
        </div>
      )}

      {/* 已完成明细 */}
      {logs.length > 0 && (
        <div className="mb-4 space-y-2">
          {logs.map((l) => {
            const a = idx.byId.get(l.activityId)!;
            return (
              <div key={l.id} className="doodle-sm flex items-center gap-2 p-2" style={{ background: a.color + "26" }}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
                  <ActivityIcon icon={a.icon} color={a.color} size={28} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-black">{a.name}</div>
                  <NoteInput value={l.note ?? ""} placeholder="✏️" onSave={(v) => s.setLog(a.id, date, { note: v })} />
                </div>
                {a.multi && (
                  <div className="flex items-center gap-1">
                    <RoundBtn icon="minus" size={30} onClick={() => s.dec(a.id, date)} />
                    <span className="w-6 text-center font-black tabular-nums">{l.count}</span>
                    <RoundBtn icon="plus" size={30} onClick={() => s.tap(a.id, date)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
                    {c.emoji}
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

      {/* 日记 */}
      <NoteInput multiline value={meta?.note ?? ""} placeholder="📝" onSave={(v) => s.setDay(date, { note: v })} />
    </Sheet>
  );
}
