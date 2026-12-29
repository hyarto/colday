import type { ReactNode } from "react";

/**
 * 精修版图标（M8）。优先级最高：REFINED → ActivityIcon 内置 → doodles.MORE。
 * 约定同 doodles.tsx：48×48，外层 <svg> 统一描边（ink / 2.6 / round），c 为主色。
 * 人物统一用 SKIN 肤色头部 + 主色上衣，更有“小人”的味道。
 */
type Draw = (c: string) => ReactNode;

const W = "#fff";
const SKIN = "#ffd9b8";
const WOOD = "#b9794a";
const INK = "#2b2a33";

const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [+(cx + Math.cos(a) * r).toFixed(2), +(cy + Math.sin(a) * r).toFixed(2)] as const;
};

export const REFINED: Record<string, Draw> = {
  /* ── 人物动作 ── */
  run: (c) => (
    <>
      <path d="M4 15h8M2 21h7M5 27h5" strokeWidth="2" opacity=".55" />
      <path d="M22 27l8 5-1 10M22 27l-7 8-8-2M27 19l8 3 5-5M26 19l-8 1-4 7" strokeWidth="3.2" />
      <path d="M26 15l6 3-5 11-6-3z" fill={c} />
      <circle cx="30" cy="9" r="5" fill={SKIN} />
      <path d="M26 7c2-3 6-3 8-1" strokeWidth="2" />
    </>
  ),
  walk: (c) => (
    <>
      <path d="M22 28l-5 13h-4M23 28l7 6 2 8h4" strokeWidth="3.2" />
      <path d="M21 18l-7 5-1 6M27 19l4 7 6 2" strokeWidth="3.2" />
      <path d="M20 16h8l-1 13h-8z" fill={c} />
      <circle cx="25" cy="9" r="5.5" fill={SKIN} />
      <path d="M26 8.500h.1M29 8.500h.1" strokeWidth="2.4" />
      <path d="M4 44h10M30 45h13" strokeWidth="2" opacity=".5" />
    </>
  ),
  dance: (c) => (
    <>
      <path d="M21 17l-8-2-4-9M28 17l7 3 7-5" strokeWidth="3.2" />
      <path d="M22 33l-3 10h-4M27 33l7 4 6-5" strokeWidth="3.2" />
      <path d="M20 16h9l-1 8 8 10q-11 5-22 0l7-10z" fill={c} />
      <circle cx="24.500" cy="9" r="5.500" fill={SKIN} />
      <path d="M22.500 10q2 2 4 0" strokeWidth="2" />
      <path d="M40 9V2l5 2" strokeWidth="2.200" />
      <circle cx="38" cy="9" r="2.200" fill="#ffd23f" strokeWidth="2" />
    </>
  ),
  meditate: (c) => (
    <>
      <circle cx="24" cy="12" r="11" fill="#fff0b8" stroke="none" />
      <path d="M19 22 11 33M29 22l8 11" strokeWidth="3.2" />
      <path d="M18 20q6-3 12 0l2 15H16z" fill={c} />
      <path d="M7 39q1-7 10-5l7 3 7-3q9-2 10 5-4 6-17 2-13 4-17-2z" fill="#8a7bd8" />
      <circle cx="11" cy="33" r="2.800" fill={SKIN} />
      <circle cx="37" cy="33" r="2.800" fill={SKIN} />
      <circle cx="24" cy="12" r="6.500" fill={SKIN} />
      <path d="M20.500 11.500q1.300 1.500 2.600 0M25 11.500q1.300 1.500 2.600 0M22.500 15q1.500 1 3 0" strokeWidth="1.800" />
    </>
  ),
  swim: (c) => (
    <>
      {/* 划水的手臂:先描一层粗墨线,再压一层肤色 */}
      <path d="M28 22C26 8 12 8 8.5 21" strokeWidth="7.6" />
      <path d="M28 22C26 8 12 8 8.5 21" stroke={SKIN} strokeWidth="3" />
      <circle cx="32" cy="23" r="9" fill={SKIN} />
      <path d="M23.2 21.5c.6-11.500 17-11.500 17.600 0-6-2.500-11.600-2.500-17.600 0z" fill={c} />
      <path d="M27.5 24.500q1.800-2.500 3.600 0M34.500 24.500q1.800-2.500 3.600 0" strokeWidth="2" />
      <path d="M3 31c3.500-3.500 7-3.500 10.500 0s7 3.500 10.500 0 7-3.500 10.500 0 7 3.500 10.500 0v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#9fdcff" />
      <path d="M9 38c3-2 5-2 8 0M28 39c3-2 5-2 8 0" stroke={W} />
      <circle cx="6.500" cy="9" r="2.200" fill="#9fdcff" strokeWidth="2" />
      <circle cx="42" cy="9" r="2.600" fill="#9fdcff" strokeWidth="2" />
    </>
  ),
  yoga: (c) => (
    <>
      <path d="M19 17 11 28M29 17l8 11" strokeWidth="3.2" />
      <circle cx="11" cy="29" r="2.6" fill={SKIN} />
      <circle cx="37" cy="29" r="2.6" fill={SKIN} />
      <path d="M19 16h10l2 16H17z" fill={c} />
      <path d="M6 38c5-8 11-9 18-5 7-4 13-3 18 5-12 6-24 6-36 0z" fill="#ffe27a" />
      <path d="M18 37c4 2 8 2 12 0" />
      <circle cx="24" cy="9" r="5.5" fill={SKIN} />
      <path d="M22 9h.1M26 9h.1" strokeWidth="2.4" />
    </>
  ),
  skip: (c) => (
    <>
      <path d="M20 18 11 27M28 18l9 9" strokeWidth="3.2" />
      <path d="M21 29v11M27 29v11M18 41h5M25 41h5" strokeWidth="3" />
      <path d="M20 16h8l1 13H19z" fill={c} />
      <circle cx="24" cy="9.5" r="5" fill={SKIN} />
      <path d="M11 27C2 52 46 52 37 27" stroke="#ff7a70" strokeWidth="3" />
      <circle cx="11" cy="27" r="2.5" fill={W} />
      <circle cx="37" cy="27" r="2.5" fill={W} />
    </>
  ),
  ball: (c) => {
    const cols = [c, W, "#ffd23f", W, "#55b8ff", W];
    return (
      <>
        {cols.map((f, i) => {
          const [x1, y1] = pt(24, 24, 17, -90 + i * 60);
          const [x2, y2] = pt(24, 24, 17, -30 + i * 60);
          return <path key={i} d={`M24 24L${x1} ${y1}A17 17 0 0 1 ${x2} ${y2}Z`} fill={f} />;
        })}
        <circle cx="24" cy="24" r="17" />
        <circle cx="24" cy="24" r="3" fill={W} />
        <path d="M14 11c2-2 4-3 7-4" stroke={W} strokeWidth="2" />
      </>
    );
  },
  tennis: (c) => (
    <>
      <g transform="rotate(-42 24 26)">
        <ellipse cx="24" cy="15" rx="11" ry="13" fill={W} />
        <path d="M19 4.5v21M29 4.5v21M14 10h20M13 15h22M14 20h20" strokeWidth="1.3" opacity=".7" />
        <path d="M24 28v5" strokeWidth="3.4" />
        <rect x="21" y="33" width="6" height="12" rx="3" fill={c} />
      </g>
      <circle cx="38" cy="36" r="5.5" fill="#d6f24a" />
      <path d="M33.5 33c3 1 5 3 5 6" strokeWidth="1.8" stroke={W} />
    </>
  ),

  /* ── 天气 / 自然 ── */
  sun: (c) => (
    <>
      <path
        d={Array.from({ length: 8 }, (_, i) => {
          const [x1, y1] = pt(24, 24, 15, i * 45);
          const [x2, y2] = pt(24, 24, 20.5, i * 45);
          return `M${x1} ${y1}L${x2} ${y2}`;
        }).join("")}
        strokeWidth="3.2"
      />
      <circle cx="24" cy="24" r="11.5" fill={c} />
      <path d="M19.5 22h.1M28.5 22h.1" strokeWidth="3" />
      <path d="M20 27c2 2.5 6 2.5 8 0" strokeWidth="2.2" />
      <circle cx="16.5" cy="27" r="2" fill="#ff8fc7" stroke="none" opacity=".7" />
      <circle cx="31.5" cy="27" r="2" fill="#ff8fc7" stroke="none" opacity=".7" />
    </>
  ),
  snow: (c) => {
    const arm = (deg: number) => {
      const [x, y] = pt(24, 24, 19, deg);
      const [bx, by] = pt(24, 24, 12, deg);
      const [l1x, l1y] = pt(bx, by, 5.5, deg - 50);
      const [l2x, l2y] = pt(bx, by, 5.5, deg + 50);
      return `M24 24L${x} ${y}M${l1x} ${l1y}L${bx} ${by}L${l2x} ${l2y}`;
    };
    return (
      <>
        <path d={[0, 60, 120, 180, 240, 300].map(arm).join("")} />
        <path d={`M${[0, 60, 120, 180, 240, 300].map((d) => pt(24, 24, 6.5, d).join(" ")).join("L")}Z`} fill={c} />
        <circle cx="24" cy="24" r="2" fill={W} />
      </>
    );
  },
  dog: (c) => (
    <>
      <path d="M11 11C3 13 3 30 10 33c4-2 5-12 4-19z" fill={WOOD} />
      <path d="M37 11c8 2 8 19 1 22-4-2-5-12-4-19z" fill={WOOD} />
      <path d="M13 15c0-8 22-8 22 0v13c0 10-5 14-11 14S13 38 13 28z" fill={c} />
      <ellipse cx="24" cy="32.5" rx="9" ry="7" fill={W} stroke="none" />
      <ellipse cx="24" cy="29" rx="3.2" ry="2.2" fill={INK} />
      <path d="M24 31v3M24 34c-1.6 2-4 2-5 0M24 34c1.6 2 4 2 5 0" strokeWidth="1.8" />
      <circle cx="18.5" cy="21" r="2.2" fill={INK} />
      <circle cx="29.5" cy="21" r="2.2" fill={INK} />
    </>
  ),
  bird: (c) => (
    <>
      <path d="M11 25 2 19l1 12 9-1z" fill={c} />
      <path d="M20 39v6M27 39v6M17 45h5M24 45h5" strokeWidth="2.4" />
      <circle cx="23" cy="26" r="14.5" fill={c} />
      <path d="M12 27c3-8 13-8 15 0-3 7-12 7-15 0z" fill={W} fillOpacity=".6" />
      <path d="M36 21l9 3.5-9 3.5z" fill="#ff9f43" />
      <circle cx="30" cy="21" r="2.3" fill={INK} />
      <circle cx="30.8" cy="20.2" r=".8" fill={W} stroke="none" />
      <path d="M22 12c-2-4 0-7 3-8M27 12c0-4 3-6 6-5" strokeWidth="2.2" />
    </>
  ),
  tent: (c) => (
    <>
      <path d="M24 9V3" />
      <path d="M24 3l8 2.5L24 8z" fill="#ff7a70" />
      <path d="M4 41 24 9l20 32z" fill={c} />
      <path d="M16 41l8-15 8 15z" fill="#fff6d8" />
      <path d="M24 26v15" />
      <path d="M2 41h44M7 41l-3 4M41 41l3 4" />
    </>
  ),
  car: (c) => (
    <g transform="translate(1.6 1.4) scale(0.93)" strokeWidth="2.8">
      <path d="M3 34v-8c0-2 1-3 3-4l8-2 5-8h14l7 8 5 2c2 1 3 2 3 4v8z" fill={c} />
      <path d="M20 15h5v7H15zM28 15h4l4 7h-8z" fill="#cdeeff" />
      <circle cx="43" cy="28" r="2" fill="#ffe27a" />
      <circle cx="13" cy="35" r="6" fill={INK} />
      <circle cx="13" cy="35" r="2.4" fill={W} />
      <circle cx="35" cy="35" r="6" fill={INK} />
      <circle cx="35" cy="35" r="2.4" fill={W} />
    </g>
  ),
  broom: (c) => (
    <g transform="translate(2.5 -2.6) rotate(32 24 26)">
      <path d="M24 3v24" strokeWidth="3.4" />
      <rect x="17" y="26" width="14" height="6" rx="2" fill={WOOD} />
      <path d="M16 32h16l5 11H11z" fill={c} />
      <path d="M19 36v5M24 36v6M29 36v5" strokeWidth="2" />
    </g>
  ),
  guitar: (c) => (
    <g transform="rotate(38 24 26)">
      <rect x="22" y="7" width="4" height="19" fill={WOOD} />
      <rect x="20.5" y="1.5" width="7" height="7" rx="2" fill={WOOD} />
      <path d="M24 23c-8-1-13 5-9 10-3 5 0 11 9 11s12-6 9-11c4-5-1-11-9-10z" fill={c} />
      <circle cx="24" cy="33" r="3.8" fill={INK} />
      <path d="M19 41h10" strokeWidth="3" />
    </g>
  ),
};
