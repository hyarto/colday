import type { ReactNode } from "react";
import { CuteFace } from "./CuteFace";

/** 空状态 / 欢迎页插画:120×90 画布,统一描边 + 表情 + 小星星 */
const INK = "#2b2a33";

export type IllusKind = "chart" | "money" | "target" | "crystal" | "search" | "note" | "camera" | "welcome";

function Twinkle({ x, y, s = 1, c = "#ffd23f" }: { x: number; y: number; s?: number; c?: string }) {
  return <path d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" transform={`translate(${x} ${y}) scale(${s})`} fill={c} strokeWidth="1.6" />;
}

const ART: Record<IllusKind, ReactNode> = {
  chart: (
    <>
      <rect x="22" y="48" width="22" height="30" rx="7" fill="#ff8fc7" />
      <rect x="49" y="28" width="22" height="50" rx="7" fill="#ffd23f" />
      <rect x="76" y="40" width="22" height="38" rx="7" fill="#55b8ff" />
      <CuteFace x={60} y={45} />
      <path d="M14 78h92" />
      <Twinkle x={98} y={20} />
      <Twinkle x={24} y={30} s={0.7} c="#4ed8a8" />
    </>
  ),
  money: (
    <>
      <path d="M38 34c-12 8-20 20-18 31 2 10 14 14 40 14s38-4 40-14c2-11-6-23-18-31Z" fill="#ffd27a" />
      <path d="M46 34 39 18c6-4 9 2 14 0s9-5 14 0 9-1 14 0l-7 16Z" fill="#ffd27a" />
      <path d="M42 35h36" stroke="#ff7a70" strokeWidth="5" />
      <CuteFace x={60} y={55} s={1.3} />
      <circle cx="101" cy="68" r="11" fill="#ffd23f" />
      <path d="m97 63 4 5 4-5M101 68v7M97 69h8" strokeWidth="1.8" />
      <Twinkle x={20} y={24} />
    </>
  ),
  target: (
    <>
      <circle cx="56" cy="47" r="35" fill="#ff7a70" />
      <circle cx="56" cy="47" r="25" fill="#fff" />
      <circle cx="56" cy="47" r="16" fill="#ffd23f" />
      <CuteFace x={56} y={47} s={0.95} />
      <path d="m68 35 30-22" strokeWidth="3.5" />
      <path d="m92 10 1 8 9 2 7-7-8-2-1-8Z" fill="#4ed8a8" />
      <Twinkle x={14} y={20} s={0.8} c="#55b8ff" />
    </>
  ),
  crystal: (
    <>
      <circle cx="60" cy="40" r="32" fill="#c9b8ff" />
      <path d="M38 33c3-9 10-14 18-15" stroke="#fff" strokeWidth="5" />
      <CuteFace x={60} y={45} s={1.25} sleepy />
      <path d="M34 68h52l8 14H26Z" fill="#ffd23f" />
      <Twinkle x={101} y={22} />
      <Twinkle x={18} y={46} s={0.75} c="#ff8fc7" />
    </>
  ),
  search: (
    <>
      <path d="m76 59 20 20" strokeWidth="10" />
      <path d="m76 59 20 20" stroke="#ff9f43" strokeWidth="5" />
      <circle cx="54" cy="39" r="29" fill="#bfe6ff" />
      <path d="M36 32c2-7 8-12 15-13" stroke="#fff" strokeWidth="5" />
      <CuteFace x={54} y={45} s={1.2} />
      <Twinkle x={100} y={24} />
    </>
  ),
  note: (
    <>
      <rect x="32" y="12" width="52" height="68" rx="10" fill="#fff" />
      <path d="M32 28h52V22c0-6-4-10-10-10H42c-6 0-10 4-10 10Z" fill="#4ed8a8" />
      <path d="M44 8v10M58 8v10M72 8v10" />
      <CuteFace x={58} y={46} s={1.2} />
      <path d="M44 62h28M44 70h18" stroke="#c9c4d4" />
      <path d="m82 74 20-30 9 6-20 30-10 5Z" fill="#ffd23f" />
      <Twinkle x={18} y={32} />
    </>
  ),
  camera: (
    <>
      <path d="M38 28 45 15h30l7 13" fill="#ff8fc7" />
      <rect x="14" y="26" width="92" height="54" rx="14" fill="#55b8ff" />
      <circle cx="60" cy="53" r="22" fill="#fff" />
      <CuteFace x={60} y={53} s={1.15} sleepy />
      <circle cx="92" cy="39" r="4" fill="#ffd23f" />
      <Twinkle x={104} y={14} />
    </>
  ),
  welcome: (
    <>
      {["#ff7a70", "#ffd23f", "#4ed8a8", "#55b8ff", "#a78bfa"].map((c, i) => (
        <path key={c} d={`M${14 + i * 7} 70a${46 - i * 7} ${46 - i * 7} 0 0 1 ${92 - i * 14} 0`} stroke={c} strokeWidth="7.5" strokeLinecap="butt" />
      ))}
      <path d="M10 70a50 50 0 0 1 100 0" />
      {[20, 100].map((x) => (
        <g key={x} transform={`translate(${x} 70)`}>
          <path d="M-14 12a9 9 0 0 1 1-17 12 12 0 0 1 23-2 10 10 0 0 1 5 19Z" fill="#fff" />
          <CuteFace x={0} y={2} s={0.75} />
        </g>
      ))}
      <Twinkle x={60} y={63} s={1.4} />
      <Twinkle x={16} y={20} s={0.8} c="#ff8fc7" />
      <Twinkle x={103} y={25} c="#55b8ff" />
    </>
  ),
};

export function Illus({ kind, size = 120, className }: { kind: IllusKind; size?: number; className?: string }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 120 90" aria-hidden className={className} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {ART[kind]}
    </svg>
  );
}

export function Crown({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="inline-block shrink-0" fill="#ffd23f" stroke={INK} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M4 25 3 9l8 7 5-11 5 11 8-7-1 16Z" />
      <circle cx="16" cy="20" r="2.4" fill="#ff7a70" />
      <path d="M7 14v5" fill="none" stroke="#fff" strokeLinecap="round" />
    </svg>
  );
}
