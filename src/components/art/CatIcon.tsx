import type { ReactNode } from "react";
import { CuteFace } from "./CuteFace";

/** 记账分类手绘图标(id 对应 lib/consts 的 CATS) */
const INK = "#2b2a33";

const ART: Record<string, ReactNode> = {
  food: (
    <>
      <path d="M27 17 41 5M31 20 44 11" stroke="#a5643c" />
      <path d="M8 23c2-6 6-6 9-2 2-6 9-7 12-1 3-4 9-3 11 3Z" fill="#ffe27a" />
      <circle cx="17" cy="19" r="4.5" fill="#fff" />
      <circle cx="17" cy="19" r="1.7" fill="#ffb020" stroke="none" />
      <path d="M5 23h38c0 11-7 19-19 19S5 34 5 23Z" fill="#ff8a5c" />
      <CuteFace x={24} y={31} s={0.85} />
    </>
  ),
  drink: (
    <>
      <path d="m27 13 5-10" stroke="#ff6fae" strokeWidth="4.5" />
      <path d="M11 17h26l-3 24c0 2-2 3-4 3H18c-2 0-4-1-4-3Z" fill="#ffe3c2" />
      <path d="M9 17c0-4 4-5 6-5h18c2 0 6 1 6 5Z" fill="#ff8fc7" />
      <g fill="#5b3a2e" stroke="none">
        <circle cx="18" cy="39" r="2.4" />
        <circle cx="24" cy="40" r="2.4" />
        <circle cx="30" cy="39" r="2.4" />
        <circle cx="21" cy="35.5" r="2.2" />
        <circle cx="28" cy="35" r="2.2" />
      </g>
      <CuteFace x={24} y={26} s={0.85} />
    </>
  ),
  move: (
    <>
      <rect x="6" y="8" width="36" height="31" rx="8" fill="#55b8ff" />
      <rect x="11" y="13" width="26" height="14" rx="4" fill="#eaf7ff" />
      <CuteFace x={24} y={20} s={0.9} />
      <path d="M11 39v4h6v-4M31 39v4h6v-4" fill={INK} />
      <circle cx="13" cy="33" r="2.4" fill="#ffd23f" />
      <circle cx="35" cy="33" r="2.4" fill="#ffd23f" />
    </>
  ),
  shop: (
    <>
      <path d="M17 18v-4a7 7 0 0 1 14 0v4" />
      <path d="M9 16h30l3 24c0 2-1 3-3 3H9c-2 0-3-1-3-3Z" fill="#b9a2ff" />
      <CuteFace x={24} y={29} s={1.1} />
      <path d="M11 21 10 29" stroke="#fff" />
    </>
  ),
  fun: (
    <>
      <path d="M13 11h22c7 0 10 8 11 17s-2 13-6 12-6-8-10-8H18c-4 0-6 7-10 8s-7-3-6-12 4-17 11-17Z" fill="#4ed8a8" />
      <path d="M13 15.5v8M9 19.500h8" />
      <circle cx="33.500" cy="17" r="2.4" fill="#ff7a70" />
      <circle cx="38.500" cy="22.500" r="2.4" fill="#ffd23f" />
      <CuteFace x={24} y={26} s={0.68} />
    </>
  ),
  home: (
    <>
      <path d="M33 9h6v10" fill="#ff7a70" />
      <path d="M10 22h28v19c0 1-1 2-2 2H12c-1 0-2-1-2-2Z" fill="#fff3c4" />
      <path d="M4 24 24 6l20 18c1 2-1 3-3 3L24 13 7 27c-2 0-4-1-3-3Z" fill="#ff7a70" />
      <CuteFace x={24} y={30} />
    </>
  ),
  health: (
    <g>
      <g transform="rotate(-35 24 24)">
        <rect x="4" y="14" width="40" height="20" rx="10" fill="#fff" />
        <path d="M24 14h10a10 10 0 0 1 0 20H24Z" fill="#ff7a70" />
        <path d="M10 20c1-2 3-2.5 5-2.5" stroke="#cfd6e6" />
      </g>
      <CuteFace x={19} y={28} s={0.75} />
    </g>
  ),
  other: (
    <>
      <path d="M22 5c3 11 7 16 18 19-11 3-15 8-18 19-3-11-7-16-18-19 11-3 15-8 18-19Z" fill="#ffd23f" />
      <path d="M39 6v10M34 11h10" />
      <CuteFace x={22} y={24} s={0.85} />
    </>
  ),
};

export function CatIcon({ id, size = 28 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="pointer-events-none inline-block shrink-0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {ART[id] ?? ART.other}
    </svg>
  );
}
