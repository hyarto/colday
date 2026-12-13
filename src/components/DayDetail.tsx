import { useEffect, useRef, useState } from "react";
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
  // BUG-01:输入即防抖保存 + 卸载(Esc/遮罩关闭)时兜底保存,不再只靠 blur
  const latest = useRef({ v, value, onSave });
  latest.current = { v, value, onSave };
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
  const common = {
    className: "field !py-1.5 !text-sm",
    placeholder,
    value: v,
    onChange: (e: { target: { value: string } }) => setV(e.target.value),
    onBlur: flush,
  };
  return multiline ? <textarea rows={2} {...common} /> : <input maxLength={60} {...common} />;
}

/** 点 + 后才出现:选择要给这一天打卡的活动(点一下打卡/再点取消) */
function ActivityPicker({ date, onClose, onSettings }: { date: string; onClose: () => void; onSettings: () => void }) {
  const { idx } = useStore();
  return (
    <Sheet open onClose={onClose} z={60}>
      <div className="mb-3 flex items-center gap-2">
        <div className="flex-1 text-lg font-black">{fmtMD(date)}</div>
        <RoundBtn icon="check" size={38} color="#4ed8a8" onClick={onClose} label="完成" />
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

export function DayDetail({ date, onClose, onDate }: { date: string; onClose: () => void; onDate: (d: string) => void }) {
  const s = useStore();
  const ui = useUI();
  const { idx, today, currency } = s;
  const isToday = date === today;
  const logs = (idx.logsByDate.get(date) ?? []).slice().sort((a, b) => (idx.byId.get(a.activityId)!.order - idx.byId.get(b.activityId)!.order));
  const exps = idx.expByDate.get(date) ?? [];
  const spend = idx.spendByDate.get(date) ?? 0;
  const meta = idx.days.get(date);
  const [picking, setPicking] = useState(false);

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

      {/* 当天做了什么(只读列表 + 加号;不再显示快捷卡片) */}
      <div className="mb-4 space-y-2">
        {logs.map((l) => {
          const a = idx.byId.get(l.activityId)!;
          return (
            <div key={l.id} className="doodle-sm flex items-center gap-2 p-2" style={{ background: a.color + "26" }}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-white">
                <ActivityIcon icon={a.icon} color={a.color} size={28} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-black">
                  <span className="truncate">{a.name}</span>
                  {a.archived && <span className="shrink-0 rounded-full border border-ink/40 bg-white/70 px-1.5 text-[10px] font-bold text-ink-soft">已归档</span>}
                </div>
                <NoteInput value={l.note ?? ""} placeholder="✏️" onSave={(v) => s.setLog(a.id, date, { note: v })} />
              </div>
              <RoundBtn icon="x" size={30} color="#fff" onClick={() => s.tap(a.id, date)} label={`取消「${a.name}」`} />
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setPicking(true)}
          aria-label="添加活动"
          className={cn(
            "press flex w-full items-center justify-center rounded-2xl border-2 border-dashed border-ink/50 bg-white/60 text-ink-soft",
            logs.length === 0 ? "py-6" : "py-2.5"
          )}
        >
          <Icon n="plus" size={logs.length === 0 ? 30 : 24} sw={3} />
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
