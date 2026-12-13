import { useEffect, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { useStore } from "@/lib/store";
import { Icon, type IconName } from "./Icon";

/* ───── 弹层 ───── */
export function Sheet({
  open,
  onClose,
  children,
  z = 50,
  maxW = 560,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  z?: number;
  maxW?: number;
}) {
  const { layout } = useStore();
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  const wide = layout === "wide";
  return (
    <div
      className={cn("fixed inset-0 flex justify-center", wide ? "items-center p-4" : "items-end")}
      style={{ zIndex: z }}
    >
      <div className="absolute inset-0 animate-fade bg-ink/45" onClick={onClose} />
      <div
        className={cn(
          "relative flex w-full animate-sheet flex-col border-[2.5px] border-ink bg-paper",
          wide
            ? "max-h-full rounded-[28px] shadow-hard-lg"
            : "max-h-[93dvh] rounded-t-[28px] border-b-0 shadow-[0_-4px_0_0_#2b2a33]"
        )}
        style={{ maxWidth: wide ? maxW : undefined }}
        role="dialog"
      >
        {!wide && <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-ink/25" />}
        <div className="overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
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
}: {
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

/* ───── 分段选择 ───── */
export function Seg<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { v: T; label?: ReactNode; icon?: IconName }[];
  className?: string;
}) {
  return (
    <div className={cn("doodle-sm inline-flex gap-1 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1 rounded-[10px] border-2 px-3 py-1 text-sm font-extrabold transition-colors",
            value === o.v ? "border-ink bg-sun text-ink" : "border-transparent text-ink-soft"
          )}
        >
          {o.icon && <Icon n={o.icon} size={18} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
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

export function Empty({ emoji = "🫧", children }: { emoji?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-ink-soft">
      <div className="animate-floaty text-5xl">{emoji}</div>
      {children && <div className="text-sm font-bold">{children}</div>}
    </div>
  );
}
