import { CatIcon } from "@/components/art/CatIcon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { CATS } from "@/lib/consts";
import { fmtMD, weekdayLabel } from "@/lib/date";
import { playPop } from "@/lib/sound";
import { SQUAT, useMedia } from "@/lib/useMedia";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

export function ExpensePad({ date, id, onClose, open = true }: { date: string; id?: string; onClose: () => void; open?: boolean }) {
  const { db, prefs, addExpense, updateExpense, removeExpense, currency, toast } = useStore();
  const editing = id ? db.expenses[id] : undefined;
  const [amt, setAmt] = useState(editing ? String(editing.amount) : "");
  const [cat, setCat] = useState(editing?.cat ?? "food");
  const [note, setNote] = useState(editing?.note ?? "");
  const bsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bsCleared = useRef(false);

  const cancelBs = () => {
    if (bsTimer.current) {
      clearTimeout(bsTimer.current);
      bsTimer.current = null;
    }
  };
  useEffect(() => cancelBs, []);

  const press = useCallback(
    (k: string) =>
      setAmt((a) => {
        if (k === "⌫") return a.slice(0, -1);
        if (k === ".") return a.includes(".") ? a : (a || "0") + ".";
        if (a.includes(".") && a.split(".")[1].length >= 2) return a;
        if (a.replace(".", "").length >= 8) return a;
        if (a === "0") return k;
        return a + k;
      }),
    []
  );

  const squat = useMedia(SQUAT);
  const val = parseFloat(amt) || 0;
  const color = CATS.find((c) => c.id === cat)?.color ?? "#ffd23f";

  /** 同分类最近 3 个不重复的常用金额 */
  const recentAmts = useMemo(() => {
    const seen = new Set<number>();
    const out: number[] = [];
    const list = Object.values(db.expenses)
      .filter((e) => !e.deleted && e.cat === cat && e.amount > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    for (const e of list) {
      if (seen.has(e.amount)) continue;
      seen.add(e.amount);
      out.push(e.amount);
      if (out.length >= 3) break;
    }
    return out;
  }, [db.expenses, cat]);

  const save = useCallback(() => {
    if (val <= 0) return;
    if (editing) updateExpense(editing.id, { amount: val, cat, note: note.trim() || undefined });
    else addExpense({ date, amount: val, cat, note: note.trim() || undefined });
    if (prefs.sound) playPop();
    toast(`${currency}${val}`, CATS.find((c) => c.id === cat)?.emoji ?? "💰");
    onClose();
  }, [val, editing, updateExpense, addExpense, date, cat, note, prefs.sound, toast, currency, onClose]);

  /** 桌面端物理键盘输入数字 / 小数点 / 退格 / 回车保存(capture 阶段拦住聚焦按钮的默认 Enter 点击) */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA";
      if (e.key === "Enter") {
        if (val > 0) {
          e.preventDefault();
          e.stopPropagation();
          (document.activeElement as HTMLElement | null)?.blur?.();
          save();
        }
        return;
      }
      if (inInput) return;
      if ((e.key >= "0" && e.key <= "9") || e.key === ".") {
        e.preventDefault();
        press(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        press("⌫");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, press, save, val]);

  return (
    <Sheet open={open} onClose={onClose} z={70} maxW={squat ? 720 : 420}>
      <div className="mb-3 flex items-center gap-2 squat:mb-2">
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

      {/* M32:横屏矮屏分左右两栏,否则数字键盘整个在屏幕外 */}
      <div className="squat:grid squat:grid-cols-2 squat:items-start squat:gap-3">
      <div className="min-w-0">
      <div
        className="doodle mb-3 flex items-center justify-end gap-2 px-4 py-3 transition-colors squat:mb-2 squat:py-1.5"
        style={{ background: color + "55" }}
      >
        <span className="text-2xl font-black text-ink/60">{currency}</span>
        <span key={amt} className="animate-num-pop min-w-0 truncate text-right text-5xl font-black tabular-nums">
          {amt || "0"}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-4 gap-2 squat:mb-2 squat:gap-1.5">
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
            <CatIcon id={c.id} size={30} />
            <span className="text-[11px] font-extrabold">{c.name}</span>
          </button>
        ))}
      </div>

      {recentAmts.length > 0 && (
        <div className="mb-2.5 flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-ink-soft">常用</span>
          {recentAmts.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setAmt(String(v))}
              className="doodle-sm press bg-white px-2.5 py-1 text-xs font-black tabular-nums"
            >
              {currency}
              {v}
            </button>
          ))}
        </div>
      )}

      <input
        className="field mb-3 squat:mb-0"
        placeholder="备注(可不填)"
        value={note}
        maxLength={40}
        onChange={(e) => setNote(e.target.value)}
      />

      </div>
      <div className="min-w-0">
      <div className="grid grid-cols-3 gap-2 squat:gap-1.5">
        {KEYS.map((k) => {
          const isBs = k === "⌫";
          return (
            <button
              key={k}
              type="button"
              onClick={() => {
                if (isBs && bsCleared.current) {
                  bsCleared.current = false;
                  return;
                }
                press(k);
              }}
              onPointerDown={
                isBs
                  ? () => {
                      bsCleared.current = false;
                      cancelBs();
                      bsTimer.current = setTimeout(() => {
                        bsTimer.current = null;
                        bsCleared.current = true;
                        setAmt("");
                        if (navigator.vibrate) navigator.vibrate(18);
                      }, 450);
                    }
                  : undefined
              }
              onPointerUp={isBs ? cancelBs : undefined}
              onPointerLeave={isBs ? cancelBs : undefined}
              onPointerCancel={isBs ? cancelBs : undefined}
              aria-label={isBs ? "退格(长按清零)" : k}
              className="doodle-sm press h-12 bg-white text-2xl font-black squat:h-10"
            >
              {isBs ? <Icon n="backspace" size={28} className="mx-auto" /> : k}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={save}
        disabled={val <= 0}
        className="doodle press mt-3 flex w-full items-center justify-center bg-mint py-3 disabled:opacity-40 squat:mt-2 squat:py-1.5"
        aria-label="保存"
      >
        <Icon n="check" size={30} sw={3.4} />
      </button>
      </div>
      </div>
    </Sheet>
  );
}
