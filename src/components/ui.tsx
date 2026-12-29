import { Illus, type IllusKind } from "./art/Illus";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { useStore } from "@/lib/store";
import { holdOverlay } from "@/lib/platform";
import { Icon, type IconName } from "./Icon";
import { Doo } from "@/components/art/Doo";

/* ───── 弹层 ───── */
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const sheetStack: string[] = []; // 打开中的弹层栈,Esc 只关最上层
export function Sheet({
  open,
  onClose,
  children,
  z = 50,
  maxW = 560,
  header,
  tall = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  z?: number;
  maxW?: number;
  /** 固定在弹层顶部的区域(不随内容滚动) */
  header?: ReactNode;
  /** 统一高度:弹层距离屏幕顶部的间距固定,内容多少都不改变弹层大小(M21) */
  tall?: boolean;
}) {
  const { layout } = useStore();
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  });
  const uid = useId();
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dragClosing, setDragClosing] = useState(false);
  const [dragFade, setDragFade] = useState(false);
  const [touched, setTouched] = useState(false);
  const [rendered, setRendered] = useState(open);
  const rafRef = useRef<number | null>(null);
  // M32:下滑关闭后、卸载前又被打开时,也要清掉拖拽关闭状态,否则弹层停在透明且挡住页面
  if (open && (!rendered || dragClosing)) {
    setRendered(true);
    if (dragClosing) setDragClosing(false);
    if (dragFade) setDragFade(false);
    if (touched) setTouched(false);
    if (dragY !== 0) setDragY(0);
  }
  useEffect(() => {
    if (open) {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    const t = setTimeout(() => {
      setRendered(false);
      setDragClosing(false);
      setDragFade(false);
      setTouched(false);
      setDragY(0);
    }, 190);
    return () => {
      clearTimeout(t);
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open]);
  const dragRef = useRef<{ y0: number; y: number; t0: number; active: boolean } | null>(null);

  const onDragStart = (e: React.TouchEvent) => {
    const tag = (e.target as HTMLElement | null)?.closest("input,textarea,select,button,a");
    if (tag) return;
    const t = e.touches[0];
    if (!t) return;
    dragRef.current = { y0: t.clientY, y: 0, t0: Date.now(), active: true };
    setDragging(true);
    setTouched(true);
  };
  const onDragMove = (e: React.TouchEvent) => {
    const d = dragRef.current;
    const t = e.touches[0];
    if (!d?.active || !t) return;
    const dy = Math.max(0, t.clientY - d.y0);
    d.y = dy;
    setDragY(dy);
  };
  const onDragCancel = () => {
    dragRef.current = null;
    setDragging(false);
    setDragY(0);
  };
  const onDragEnd = () => {
    const d = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (!d?.active) return;
    const dy = d.y;
    const dt = Math.max(1, Date.now() - d.t0);
    const vy = dy / dt;
    if (dy >= 90 || (vy > 0.45 && dy >= 36)) {
      const targetY = Math.max((boxRef.current?.offsetHeight ?? 480) + 24, dy + 240);
      setDragClosing(true);
      setDragY(dy);
      closeRef.current();
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        setDragY(targetY);
        setDragFade(true);
      });
    } else {
      setDragY(0);
    }
  };
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    sheetStack.push(uid);
    const release = holdOverlay();
    const box = boxRef.current;
    const focusables = () =>
      Array.from(box?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((el) => el.offsetParent !== null || el === document.activeElement);
    // 打开时把焦点移进弹层(优先内容区的第一个控件,没有则弹层本身)
    // M32:触屏设备聚焦弹层本身——安卓 Chrome 聚焦输入框会在入场动画中途弹出软键盘,导致视口跳动/闪屏
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    (touch ? box : (focusables()[0] ?? box))?.focus({ preventScroll: true });
    const h = (e: KeyboardEvent) => {
      if (sheetStack[sheetStack.length - 1] !== uid) return; // 只有最上层弹层响应
      if (e.key === "Escape") {
        // BUG-01:先让输入框失焦(触发 onBlur 落盘),再关闭
        (document.activeElement as HTMLElement | null)?.blur?.();
        closeRef.current();
      } else if (e.key === "Tab" && box) {
        const list = focusables();
        if (list.length === 0) {
          e.preventDefault();
          box.focus();
          return;
        }
        const first = list[0];
        const last = list[list.length - 1];
        const cur = document.activeElement;
        if (e.shiftKey && (cur === first || cur === box)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && cur === last) {
          e.preventDefault();
          first.focus();
        } else if (!box.contains(cur)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", h);
    return () => {
      window.removeEventListener("keydown", h);
      release();
      const i = sheetStack.lastIndexOf(uid);
      if (i >= 0) sheetStack.splice(i, 1);
      // 延迟到当前按键周期与退场动画结束后再归还焦点，避免 Enter 尾事件重新触发背后按钮，也不抢新开弹层的焦点
      setTimeout(() => {
        if (sheetStack.length === 0 && prev && prev.isConnected && typeof prev.focus === "function") {
          prev.focus({ preventScroll: true });
        }
      }, 170);
    };
  }, [open, uid]);
  if (!rendered) return null;
  const wide = layout === "wide";
  const leaving = !open;
  return (
    <div
      className={cn(
        "fixed inset-0 flex justify-center",
        wide ? "items-center p-4" : "items-end",
        leaving && "pointer-events-none"
      )}
      style={{ zIndex: z }}
    >
      <div
        className={cn(
          "absolute inset-0 touch-none bg-ink/50",
          leaving ? (dragClosing ? "" : "animate-fade-out") : touched ? "" : "animate-fade"
        )}
        style={
          !wide && (dragging || dragY > 0 || dragClosing)
            ? {
                opacity: dragClosing ? (dragFade ? 0 : Math.max(0.2, 1 - dragY / 420)) : Math.max(0.2, 1 - dragY / 420),
                transition: dragging ? "none" : dragClosing ? "opacity 160ms ease-in" : "opacity 180ms ease-out",
              }
            : undefined
        }
        onClick={onClose}
      />
      <div
        className={cn(
          "relative flex w-full flex-col border-[2.5px] border-ink bg-paper outline-none",
          leaving ? (dragClosing ? "" : "animate-sheet-out") : touched ? "" : "animate-sheet",
          wide
            ? cn("rounded-[28px] shadow-hard-lg", tall ? "h-[min(860px,calc(100dvh-2rem))]" : "max-h-full")
            : cn("rounded-t-[28px] border-b-0 shadow-[0_-4px_0_0_#2b2a33]", tall ? "sheet-tall" : "max-h-[93dvh]")
        )}
        style={{
          maxWidth: wide ? maxW : undefined,
          transform: !wide && dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          opacity: !wide && dragClosing ? (dragFade ? 0 : 1) : undefined,
          transition: !wide
            ? dragging
              ? "none"
              : dragClosing
                ? "transform 165ms cubic-bezier(0.32, 0, 0.67, 0), opacity 150ms ease-in"
                : touched
                  ? "transform 200ms cubic-bezier(0.2, 0.9, 0.3, 1)"
                  : undefined
            : undefined,
          willChange: !wide && (dragging || dragClosing) ? "transform, opacity" : undefined,
        }}
        role="dialog"
        aria-modal="true"
        aria-label="弹层"
        tabIndex={-1}
        ref={boxRef}
      >
        {!wide && (
          <div
            onTouchStart={onDragStart}
            onTouchMove={onDragMove}
            onTouchEnd={onDragEnd}
            onTouchCancel={onDragCancel}
            className="flex shrink-0 touch-none justify-center pt-2.5 pb-1"
          >
            <div className="h-1.5 w-10 rounded-full bg-ink/25" />
          </div>
        )}
        {header && (
          <div
            onTouchStart={!wide ? onDragStart : undefined}
            onTouchMove={!wide ? onDragMove : undefined}
            onTouchEnd={!wide ? onDragEnd : undefined}
            onTouchCancel={!wide ? onDragCancel : undefined}
            className={cn("shrink-0 border-b-2 border-ink/10 px-4 pt-1.5 pb-2.5", !wide && "touch-none")}
          >
            {header}
          </div>
        )}
        <div
          className={cn(
            "min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] [-webkit-overflow-scrolling:touch]",
            "pt-3",
            tall && "flex-1"
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/* ───── 按钮 ───── */
export function RoundBtn({
  icon,
  onClick,
  color = "#fff",
  size = 40,
  label,
  className,
  disabled,
}: {
  icon: IconName;
  onClick?: () => void;
  color?: string;
  size?: number;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ background: color, width: size, height: size }}
      className={cn(
        "doodle-sm press flex shrink-0 items-center justify-center rounded-full text-ink disabled:opacity-40",
        className
      )}
    >
      <Icon n={icon} size={size * 0.52} />
    </button>
  );
}

export function Btn({
  children,
  onClick,
  color = "#ffd23f",
  className,
  disabled,
  type = "button",
  label,
}: {
  /** 只有图标的按钮必须给 */
  label?: string;
  children: ReactNode;
  onClick?: () => void;
  color?: string;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      style={{ background: color }}
      className={cn(
        "doodle-sm press inline-flex items-center justify-center gap-1.5 px-4 py-2 font-extrabold text-ink disabled:opacity-40",
        className
      )}
    >
      {children}
    </button>
  );
}

/* ───── 分段选择(带滑动胶囊指示器) ───── */
export function Seg<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  /** title:只有图标/插画的选项必须给,作可读名称 */
  options: { v: T; label?: ReactNode; icon?: IconName; title?: string }[];
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const readyRef = useRef(false);
  const [pill, setPill] = useState<{ left: number; width: number; anim: boolean } | null>(null);
  const activeIdx = options.findIndex((o) => o.v === value);

  useLayoutEffect(() => {
    const measure = (anim: boolean) => {
      const btn = btnRefs.current[activeIdx];
      if (!btn) return;
      setPill({ left: btn.offsetLeft, width: btn.offsetWidth, anim });
    };
    measure(readyRef.current);
    readyRef.current = true;
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [activeIdx, options.length]);

  return (
    <div ref={wrapRef} className={cn("doodle-sm relative inline-flex gap-1 p-1", className)}>
      {pill && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-[10px] border-2 border-ink bg-sun"
          style={{
            width: pill.width,
            transform: `translateX(${pill.left}px)`,
            transition: pill.anim
              ? "transform 190ms cubic-bezier(0.22, 1, 0.36, 1), width 190ms cubic-bezier(0.22, 1, 0.36, 1)"
              : "none",
          }}
        />
      )}
      {options.map((o, i) => {
        const on = value === o.v;
        return (
          <button
            key={o.v}
            ref={(el) => {
              btnRefs.current[i] = el;
            }}
            type="button"
            aria-pressed={on}
            aria-label={o.title}
            title={o.title}
            onClick={() => onChange(o.v)}
            className={cn(
              "relative z-[1] flex flex-1 items-center justify-center gap-0.5 rounded-[10px] border-2 px-1.5 py-1 text-xs font-extrabold whitespace-nowrap transition-colors duration-150 sm:gap-1 sm:px-3 sm:text-sm",
              on ? (pill ? "border-transparent text-ink" : "border-ink bg-sun text-ink") : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            {o.icon && <Icon n={o.icon} size={18} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-8 w-14 shrink-0 rounded-full border-2 border-ink transition-colors",
        on ? "bg-mint" : "bg-white"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-6 w-6 rounded-full border-2 border-ink bg-white transition-all",
          on ? "left-[26px]" : "left-0.5"
        )}
      />
    </button>
  );
}

export function SectionTitle({ icon, children, right }: { icon?: ReactNode; children?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2 px-1">
      {icon}
      <div className="flex-1 text-base font-black">{children}</div>
      {right}
    </div>
  );
}

export function Empty({ emoji = "🫧", art, children }: { emoji?: string; art?: IllusKind; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-ink-soft">
      <div className="animate-floaty text-5xl">{art ? <Illus kind={art} size={140} /> : <Doo e={emoji} size={64} />}</div>
      {children && <div className="text-sm font-bold">{children}</div>}
    </div>
  );
}
