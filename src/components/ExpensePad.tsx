import { useState } from "react";
import { useStore } from "@/lib/store";
import { CATS } from "@/lib/consts";
import { fmtMD, weekdayLabel } from "@/lib/date";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

export function ExpensePad({ date, id, onClose }: { date: string; id?: string; onClose: () => void }) {
  const { db, addExpense, updateExpense, removeExpense, currency, toast } = useStore();
  const editing = id ? db.expenses[id] : undefined;
  const [amt, setAmt] = useState(editing ? String(editing.amount) : "");
  const [cat, setCat] = useState(editing?.cat ?? "food");
  const [note, setNote] = useState(editing?.note ?? "");

  const press = (k: string) =>
    setAmt((a) => {
      if (k === "⌫") return a.slice(0, -1);
      if (k === ".") return a.includes(".") ? a : (a || "0") + ".";
      if (a.includes(".") && a.split(".")[1].length >= 2) return a;
      if (a.replace(".", "").length >= 8) return a;
      if (a === "0") return k;
      return a + k;
    });

  const val = parseFloat(amt) || 0;
  const color = CATS.find((c) => c.id === cat)?.color ?? "#ffd23f";

  const save = () => {
    if (val <= 0) return;
    if (editing) updateExpense(editing.id, { amount: val, cat, note: note.trim() || undefined });
    else addExpense({ date, amount: val, cat, note: note.trim() || undefined });
    toast(`${currency}${val}`, CATS.find((c) => c.id === cat)?.emoji ?? "💰");
    onClose();
  };

  return (
    <Sheet open onClose={onClose} z={70} maxW={420}>
      <div className="mb-3 flex items-center gap-2">
        <div className="doodle-sm bg-white px-3 py-1 text-sm font-black">
          {fmtMD(date)} · {weekdayLabel(date)}
        </div>
        <div className="flex-1" />
        {editing && (
          <RoundBtn
            icon="trash"
            color="#ffd9d4"
            size={38}
            label="删除"
            onClick={() => {
              removeExpense(editing.id);
              onClose();
            }}
          />
        )}
        <RoundBtn icon="x" size={38} onClick={onClose} label="关闭" />
      </div>

      <div
        className="doodle mb-3 flex items-center justify-end gap-2 px-4 py-3 transition-colors"
        style={{ background: color + "55" }}
      >
        <span className="text-2xl font-black text-ink/60">{currency}</span>
        <span className="min-w-0 truncate text-right text-5xl font-black tabular-nums">{amt || "0"}</span>
      </div>

      <div className="mb-3 grid grid-cols-4 gap-2">
        {CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={cn(
              "doodle-sm press flex flex-col items-center gap-0.5 py-1.5",
              cat === c.id ? "animate-pop" : "opacity-80"
            )}
            style={{ background: cat === c.id ? c.color : "#fff" }}
          >
            <span className="text-2xl leading-none">{c.emoji}</span>
            <span className="text-[11px] font-extrabold">{c.name}</span>
          </button>
        ))}
      </div>

      <input
        className="field mb-3"
        placeholder="✏️"
        value={note}
        maxLength={40}
        onChange={(e) => setNote(e.target.value)}
      />

      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className="doodle-sm press h-12 bg-white text-2xl font-black"
          >
            {k === "⌫" ? <Icon n="backspace" size={28} className="mx-auto" /> : k}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={save}
        disabled={val <= 0}
        className="doodle press mt-3 flex w-full items-center justify-center bg-mint py-3 disabled:opacity-40"
        aria-label="保存"
      >
        <Icon n="check" size={30} sw={3.4} />
      </button>
    </Sheet>
  );
}
