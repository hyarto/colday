import type { ReactNode } from "react";

/**
 * 休闲娱乐涂鸦图标（M12）：旅行 / 逛街 / 娱乐。
 * 约定同 doodles.tsx：48×48，外层 <svg> 统一描边（ink / 2.6 / round），c 为主色。
 * 查找顺序见 ActivityIcon：REFINED → D → MORE → PETS → LEISURE。
 * 选择器分组(DOODLE_GROUPS 的 travel/shop/leisure)写在 doodles.tsx 里；本文件不 import 其它图标库，避免循环依赖。
 */
type Draw = (c: string) => ReactNode;

const W = "#fff";
const INK = "#2b2a33";
const SUN = "#ffd23f";
const SKY = "#bfe9ff";

/* ───────────── 旅行 ───────────── */
const TRAVEL: Record<string, Draw> = {
  /** 护照：封面 + 地球徽记 */
  passport: (c) => (
    <>
      <rect x="10" y="5" width="28" height="38" rx="4" fill={c} />
      <circle cx="24" cy="20" r="8" fill={W} />
      <path d="M16 20h16M24 12c-4 4-4 12 0 16M24 12c4 4 4 12 0 16" strokeWidth="2" />
      <path d="M17 35h14" />
    </>
  ),

  /** 地图：折叠地图 + 虚线路线 + 定位针 */
  map: (c) => (
    <>
      <path d="M5 11l13-4 12 4 13-4v30l-13 4-12-4-13 4z" fill={c} />
      <path d="M18 7v30M30 11v30" />
      <path d="M8 32c4-6 7 1 10-3" strokeDasharray="2 3.2" strokeWidth="2.2" />
      <path d="M36 25c-4-5-6-7-6-10a6 6 0 0 1 12 0c0 3-2 5-6 10z" fill={W} />
      <circle cx="36" cy="15" r="2" fill={INK} />
    </>
  ),

  /** 地球仪 */
  globe: (c) => (
    <>
      <circle cx="24" cy="20" r="15" fill={c} />
      <path d="M9 20h30M24 5c-7 7-7 23 0 30M24 5c7 7 7 23 0 30" />
      <path d="M24 35v6M15 43h18" />
      <path d="M14 11c2 1 4 0 5-2" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 海滩：遮阳伞 + 太阳 + 沙滩 */
  beach: (c) => (
    <>
      <circle cx="39" cy="9" r="4.5" fill={SUN} />
      <path d="M23 24v17" />
      <path d="M5 25C6 13 15 7 23 7s16 6 17 18z" fill={c} />
      <path d="M14 10c-2 5-2 10-1 15M32 10c2 5 3 10 4 15" />
      <path d="M3 42c8-5 14-5 22-1s14 3 20-1v5H3z" fill="#ffe0a3" />
    </>
  ),

  /** 酒店：大楼 + 窗户 + 门 */
  hotel: (c) => (
    <>
      <rect x="9" y="6" width="30" height="36" rx="2" fill={c} />
      {[11, 19, 27].flatMap((y) =>
        [13, 21.5, 30].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="5" height="5" rx="1" fill={W} strokeWidth="2" />)
      )}
      <path d="M20 42v-8h8v8" fill={W} />
      <path d="M5 42h38" />
      <path d="M24 6V2h5v3h-5" fill={SUN} strokeWidth="2" />
    </>
  ),

  /** 门票：两侧缺口 + 虚线撕口 + 星 */
  ticket: (c) => (
    <>
      <path d="M5 13h38v7a4 4 0 0 0 0 8v7H5v-7a4 4 0 0 0 0-8z" fill={c} />
      <path d="M16 14v20" strokeDasharray="2 3.4" strokeWidth="2.2" />
      <path d="M10 20l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill={SUN} strokeWidth="1.6" />
      <path d="M23 21h14M23 27h9" stroke={W} />
    </>
  ),

  /** 火车 */
  train: (c) => (
    <>
      <rect x="9" y="5" width="30" height="31" rx="7" fill={c} />
      <rect x="13" y="10" width="22" height="13" rx="3" fill={SKY} />
      <path d="M24 10v13" />
      <circle cx="16" cy="30" r="2.2" fill={SUN} strokeWidth="2" />
      <circle cx="32" cy="30" r="2.2" fill={SUN} strokeWidth="2" />
      <path d="M14 36l-5 8M34 36l5 8M6 44h36M12 40h24" />
    </>
  ),

  /** 邮轮 */
  ship: (c) => (
    <>
      <rect x="20" y="8" width="9" height="10" rx="1.5" fill={SUN} />
      <path d="M22 5c-2-2 2-3 0-5" strokeWidth="2" />
      <rect x="11" y="17" width="26" height="13" rx="2.5" fill={W} />
      <circle cx="18" cy="23.5" r="2.2" fill={SKY} strokeWidth="2" />
      <circle cx="24.5" cy="23.5" r="2.2" fill={SKY} strokeWidth="2" />
      <circle cx="31" cy="23.5" r="2.2" fill={SKY} strokeWidth="2" />
      <path d="M3 29h42l-6 12H9z" fill={c} />
      <path d="M3 45c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0 5-2 8 0" />
    </>
  ),

  /** 篝火（露营） */
  campfire: (c) => (
    <>
      <path d="M24 5c2 7 11 10 11 20a11 11 0 0 1-22 0c0-4 2-7 4-9 1 3 2 4 3 4-1-6 1-11 4-15z" fill={c} />
      <path d="M24 25c1 4 5 6 5 9a5 5 0 0 1-10 0c0-3 4-5 5-9z" fill={SUN} />
      <path d="M7 43l34-7M7 36l34 7" strokeWidth="3" />
    </>
  ),

  /** 博物馆 / 景点 */
  museum: (c) => (
    <>
      <path d="M4 18 24 6l20 12z" fill={c} />
      <circle cx="24" cy="14" r="2.2" fill={W} strokeWidth="2" />
      {[8, 17.5, 27, 36].map((x) => (
        <rect key={x} x={x} y="21" width="4.5" height="15" rx="1" fill={W} />
      ))}
      <path d="M4 40h40v4H4zM6 36h36v4" fill={c} />
    </>
  ),

  /** 熊猫（动物园） */
  panda: (c) => (
    <>
      <circle cx="11" cy="10" r="5.5" fill={INK} />
      <circle cx="37" cy="10" r="5.5" fill={INK} />
      <ellipse cx="24" cy="24" rx="17" ry="15" fill={W} />
      <path d="M11 22c1-4 6-3 7 1s-1 8-4 8-4-4-3-9zM37 22c-1-4-6-3-7 1s1 8 4 8 4-4 3-9z" fill={INK} />
      <circle cx="15" cy="25" r="1.4" fill={W} stroke="none" />
      <circle cx="33" cy="25" r="1.4" fill={W} stroke="none" />
      <ellipse cx="24" cy="30" rx="2.8" ry="2" fill={INK} />
      <path d="M20 34c2 2 6 2 8 0" />
      <path d="M13 40c7 4 15 4 22 0l2 4c-9 5-17 5-26 0z" fill={c} />
    </>
  ),
};

export const LEISURE: Record<string, Draw> = {
  ...TRAVEL,
};
