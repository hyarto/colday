import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@/lib/store";
import { countOn } from "@/lib/stats";

const COLORS = ["#ff7a70", "#ffd23f", "#4ed8a8", "#55b8ff", "#a78bfa", "#ff8fc7"];

/** F-09:今天的活动从“没做完”变成“全做完”时撒花(打开应用时已完成不触发) */
export function Celebrate() {
  const { idx, today } = useStore();
  const full = idx.acts.length >= 2 && idx.acts.every((a) => countOn(idx, a.id, today) > 0);
  const prev = useRef({ full, today, n: idx.acts.length });
  const [show, setShow] = useState(false);

  useEffect(() => {
    const p = prev.current;
    prev.current = { full, today, n: idx.acts.length };
    // 只认打卡带来的变化,不认归档/删除活动或跨天
    if (full && !p.full && p.today === today && p.n === idx.acts.length) setShow(true);
  }, [full, today, idx.acts.length]);

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setShow(false), 2400);
    return () => clearTimeout(t);
  }, [show]);

  if (!show || typeof document === "undefined") return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" role="status">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="confetti absolute -top-4 block border-[1.5px] border-ink"
          style={{
            left: `${(i * 37) % 100}%`,
            width: i % 3 === 0 ? 12 : 9,
            height: i % 3 === 0 ? 12 : 15,
            borderRadius: i % 3 === 0 ? 99 : 3,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i % 7) * 70}ms`,
          }}
        />
      ))}
      <div className="absolute inset-x-0 top-[34%] flex justify-center">
        <div className="animate-pop doodle flex items-center gap-2 !bg-sun px-5 py-3 text-lg font-black">
          <svg width={34} height={34} viewBox="0 0 36 36" aria-hidden>
            <circle cx="18" cy="18" r="16" fill="#fff" stroke="#2b2a33" strokeWidth="2.5" />
            <path d="M10 16q3-4 6 0M20 16q3-4 6 0M11 22q7 8 14 0" fill="none" stroke="#2b2a33" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          今天全部完成啦!
        </div>
      </div>
    </div>,
    document.body
  );
}
