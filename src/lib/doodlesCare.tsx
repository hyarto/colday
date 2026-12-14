import type { ReactNode } from "react";

/**
 * 清洁 / 盥洗 / 个人护理涂鸦图标（M18）。
 * 约定同 doodles.tsx：48×48，外层 <svg> 统一描边（ink / 2.6 / round），c 为主色。
 * 查找顺序见 ActivityIcon：REFINED → D → MORE → PETS → LEISURE → CARE。
 * 选择器分组(DOODLE_GROUPS 的 clean/wash/care)写在 doodles.tsx 里；本文件不 import 其它图标库，避免循环依赖。
 */
type Draw = (c: string) => ReactNode;

const W = "#fff";
const INK = "#2b2a33";
const SUN = "#ffd23f";
const SKY = "#bfe9ff";

/* ───────────── 日常清洁 ───────────── */
const CLEAN: Record<string, Draw> = {
  /** 拖把：长杆 + 拖布条 + 泡泡 */
  mop: (c) => (
    <>
      <path d="M31 4 23 28" />
      <rect x="9" y="28" width="26" height="8" rx="3.5" fill={c} />
      <path d="M13 36v8M18.5 36v9M24 36v8M29.5 36v9" />
      <circle cx="39" cy="38" r="3" fill={SKY} />
      <circle cx="42" cy="29" r="2" fill={W} />
    </>
  ),

  /** 吸尘器：机身 + 软管 + 吸头 */
  vacuum: (c) => (
    <>
      <path d="M31 30c8 0 11-4 11-11" />
      <path d="M42 19v17" />
      <path d="M36 36h11v5H36z" fill={c} />
      <rect x="4" y="21" width="28" height="16" rx="7" fill={c} />
      <circle cx="12" cy="40" r="3.6" fill={W} />
      <circle cx="26" cy="40" r="3.6" fill={W} />
      <circle cx="13" cy="29" r="2.2" fill={W} />
      <path d="M20 29h7" stroke={W} strokeWidth="2.2" />
    </>
  ),

  /** 水桶：提手 + 泡沫 */
  bucket: (c) => (
    <>
      <path d="M10 19c0-13 28-13 28 0" />
      <circle cx="17" cy="16" r="4.5" fill={W} />
      <circle cx="26" cy="13" r="5.5" fill={SKY} />
      <circle cx="33" cy="17" r="4" fill={W} />
      <path d="M7 19h34l-4 23H11z" fill={c} />
      <path d="M7 19h34" />
      <path d="M10.5 28h27" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 清洁喷雾瓶 */
  spray: (c) => (
    <>
      <path d="M14 25c0-3 2-5 5-5h11c3 0 5 2 5 5v15a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill={c} />
      <path d="M18 20v-8h12v8" fill={W} />
      <rect x="9" y="10" width="10" height="5" rx="2" fill={W} />
      <path d="M30 14h5l-1 7h-4" />
      <rect x="18" y="28" width="12" height="10" rx="2.5" fill={W} />
      <path d="M24 30.5v5M21.5 33h5" strokeWidth="1.8" />
      <circle cx="4.5" cy="9" r="1.3" fill={INK} stroke="none" />
      <circle cx="4.5" cy="16" r="1.3" fill={INK} stroke="none" />
      <circle cx="2.5" cy="12.5" r="1.3" fill={INK} stroke="none" />
    </>
  ),

  /** 海绵：黄面 + 绿色擦洗层 + 泡泡 */
  sponge: (c) => (
    <>
      <rect x="5" y="17" width="38" height="22" rx="5" fill={c} />
      <path d="M5 30h38v4a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="#4ed8a8" />
      <path d="M5 30h38" />
      <ellipse cx="14" cy="23" rx="2.4" ry="1.7" fill={W} stroke="none" />
      <ellipse cx="25" cy="22" rx="2" ry="1.5" fill={W} stroke="none" />
      <ellipse cx="34" cy="24" rx="2.6" ry="1.8" fill={W} stroke="none" />
      <ellipse cx="21" cy="26" rx="1.6" ry="1.2" fill={W} stroke="none" />
      <circle cx="33" cy="9" r="4.5" fill={SKY} />
      <circle cx="41" cy="6" r="2.5" fill={W} />
      <circle cx="26" cy="8" r="2.2" fill={W} />
    </>
  ),

  /** 橡胶手套 + 袖口 */
  gloves: (c) => (
    <>
      <path d="M14 36v-6l-5-6c-1.5-2 1-5 3.5-3L16 26V12.5a2.5 2.5 0 0 1 5 0v-4a2.5 2.5 0 0 1 5 0V11a2.5 2.5 0 0 1 5 0v5a2.5 2.5 0 0 1 5 0v20z" fill={c} />
      <path d="M21 15v9M26 13v11M31 18v6" strokeWidth="2" />
      <rect x="11" y="34" width="28" height="10" rx="3.5" fill={W} />
      <path d="M11 39h28" strokeWidth="2" />
      <circle cx="42" cy="10" r="3" fill={SKY} />
      <circle cx="6" cy="12" r="2.2" fill={W} />
    </>
  ),

  /** 洗衣篮 + 衣服堆 */
  laundry: (c) => (
    <>
      <path d="M10 25c-2-7 3-12 9-11 2-5 9-5 11 0 6-1 10 4 8 11z" fill={W} />
      <path d="M19 14c2 3 2 7 1 11" strokeWidth="2" />
      <path d="M7 24h34l-4 19H11z" fill={c} />
      <rect x="5" y="22" width="38" height="5" rx="2.5" fill={c} />
      <path d="M13 33h22M14.5 38h19M18 27l1 16M24 27v16M30 27l-1 16" stroke={W} strokeWidth="2" />
      <path d="M40 6v7M36.5 9.5h7" strokeWidth="2" />
    </>
  ),

  /** 熨斗 + 蒸汽 */
  iron: (c) => (
    <>
      <path d="M10 23c-2-3 2-4 0-8M18 18c-2-3 2-4 0-8" strokeWidth="2.2" />
      <path d="M5 39c0-14 8-22 20-22h7c8 0 12 6 12 14v8z" fill={c} />
      <rect x="17" y="23" width="16" height="7" rx="3.5" fill={W} />
      <circle cx="38" cy="29" r="2" fill={W} />
      <path d="M3 39h42v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill={W} />
    </>
  ),

  /** 鸡毛掸子 */
  duster: (c) => (
    <>
      <path d="M27 22C23 14 26 7 33 4c4 7 2 14-6 18z" fill={c} />
      <path d="M27 22c-9-1-15-6-16-13 8-1 14 4 16 13z" fill={c} />
      <path d="M27 22c3-5 10-6 16-2-3 6-11 8-16 2z" fill={c} />
      <path d="M27 22 31 9M27 22 16 12M27 22l11-1" stroke={W} strokeWidth="1.6" />
      <path d="M26 24 9 42" strokeWidth="3.4" />
      <path d="M15 36l3.5 3.5" stroke={W} strokeWidth="2" />
      <circle cx="7.5" cy="43.5" r="2.4" fill={W} />
    </>
  ),

  /** 马桶 */
  toilet: (c) => (
    <>
      <rect x="11" y="4" width="20" height="14" rx="3.5" fill={W} />
      <circle cx="21" cy="9.5" r="1.8" fill={INK} stroke="none" />
      <path d="M6 20h36c0 9-5 15-13 16v6H18v-6C11 35 6 29 6 20z" fill={c} />
      <path d="M6 20h36" strokeWidth="3.4" />
      <path d="M12 26c1 3 3 5 6 6" stroke={W} strokeWidth="2" />
      <path d="M14 44h20" />
      <path d="M40 6v7M36.5 9.5h7" strokeWidth="2" stroke={SUN} />
    </>
  ),
};

/* ───────────── 盥洗 ───────────── */
const WASH: Record<string, Draw> = {
  /** 牙刷：斜放 + 刷毛 + 泡泡 */
  toothbrush: (c) => (
    <>
      <g transform="rotate(-45 24 24)">
        <rect x="3" y="20" width="26" height="8" rx="4" fill={c} />
        <rect x="29" y="19" width="15" height="10" rx="3" fill={W} />
        <path d="M33 19v-6M37 19v-6M41 19v-6" />
      </g>
      <circle cx="10" cy="10" r="3.6" fill={SKY} />
      <circle cx="5" cy="17" r="2" fill={W} />
      <circle cx="17" cy="6" r="2" fill={W} />
    </>
  ),

  /** 牙膏：管身 + 盖子 + 挤出的膏体 */
  toothpaste: (c) => (
    <>
      <g transform="rotate(-40 24 24)">
        <rect x="3" y="16" width="6" height="16" rx="1.5" fill={c} />
        <path d="M5.5 18v12" strokeWidth="1.6" />
        <path d="M9 16h16l8 6v4l-8 6H9z" fill={c} />
        <path d="M15 16v16M21 16v16" stroke={W} strokeWidth="2" />
        <rect x="33" y="20" width="8" height="8" rx="2" fill={W} />
        <path d="M41 24c1.5-2 2.500 2 4 0" strokeWidth="2.2" />
      </g>
      <circle cx="9" cy="10" r="3" fill={SKY} />
      <circle cx="40" cy="40" r="2.200" fill={W} />
    </>
  ),

  /** 肥皂 + 泡泡 */
  soap: (c) => (
    <>
      <rect x="5" y="22" width="30" height="18" rx="7" fill={c} />
      <path d="M11 28c2-2 5-3 8-3" stroke={W} strokeWidth="2" />
      <circle cx="35" cy="14" r="7.5" fill={SKY} />
      <path d="M31 12c1-2 2-3 4-3" stroke={W} strokeWidth="1.8" />
      <circle cx="24" cy="12" r="4" fill={W} />
      <circle cx="42" cy="28" r="3.2" fill={W} />
      <circle cx="13" cy="12" r="2.4" fill={SKY} />
    </>
  ),

  /** 浴缸 + 泡泡 */
  bathtub: (c) => (
    <>
      <circle cx="14" cy="17" r="5.5" fill={W} />
      <circle cx="23" cy="12" r="4.5" fill={SKY} />
      <circle cx="31" cy="17" r="5.5" fill={W} />
      <circle cx="39" cy="10" r="3" fill={SKY} />
      <path d="M4 23h40l-2 9c-1 5-4 8-9 8H15c-5 0-8-3-9-8z" fill={c} />
      <path d="M3 23h42" strokeWidth="3.2" />
      <path d="M10 29c.5 3 2 5 4 6" stroke={W} strokeWidth="2" />
      <path d="M13 40v4M35 40v4" />
    </>
  ),

  /** 水龙头 + 水滴 */
  faucet: (c) => (
    <>
      <rect x="11" y="4" width="14" height="5" rx="2.5" fill={W} />
      <path d="M18 9v5" />
      <path d="M4 14h24c6 0 10 4 10 10v4h-8v-4c0-2-1-3-3-3H4z" fill={c} />
      <rect x="2" y="11" width="5" height="13" rx="2" fill={W} />
      <path d="M34 33c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill={SKY} />
      <circle cx="34" cy="45" r="1.6" fill={SKY} />
    </>
  ),

  /** 毛巾：挂杆 + 条纹 + 流苏 */
  towel: (c) => (
    <>
      <path d="M4 8h40" strokeWidth="3" />
      <circle cx="4" cy="8" r="2.2" fill={W} />
      <circle cx="44" cy="8" r="2.2" fill={W} />
      <path d="M11 8h26v30H11z" fill={c} />
      <path d="M11 27h26M11 32h26" stroke={W} strokeWidth="2" />
      <path d="M14 38v6M19 38v6M24 38v6M29 38v6M34 38v6" />
    </>
  ),

  /** 洗手：手 + 泡泡 + 水滴 */
  handwash: (c) => (
    <>
      <path d="M14 44V30l-5-6c-1.5-2 1-5 3.5-3L16 26V12.5a2.5 2.5 0 0 1 5 0v-4a2.5 2.5 0 0 1 5 0V11a2.5 2.5 0 0 1 5 0v5a2.5 2.5 0 0 1 5 0v28" fill={c} />
      <path d="M21 15v9M26 13v11M31 18v6" strokeWidth="2" />
      <circle cx="6" cy="9" r="5" fill={SKY} />
      <circle cx="41" cy="8" r="4" fill={W} />
      <circle cx="42" cy="22" r="3" fill={SKY} />
      <circle cx="6" cy="39" r="3.4" fill={W} />
      <circle cx="42" cy="38" r="2" fill={W} />
    </>
  ),

  /** 洗发水：翻盖瓶 + 泡沫 */
  shampoo: (c) => (
    <>
      <circle cx="13" cy="9" r="4.2" fill={W} />
      <circle cx="35" cy="8" r="3.6" fill={SKY} />
      <circle cx="30" cy="3.6" r="2.6" fill={W} />
      <rect x="18" y="7" width="12" height="8" rx="2.5" fill={W} />
      <path d="M12 21c0-3 2-6 5-6h14c3 0 5 3 5 6v19a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill={c} />
      <rect x="16" y="24" width="16" height="14" rx="3" fill={W} />
      <path d="M19 31c2-3 4 3 6 0s4 3 5 0" strokeWidth="2" />
    </>
  ),

  /** 剃须刀 + 泡沫 */
  razor: (c) => (
    <>
      <g transform="rotate(-35 24 24)">
        <rect x="3" y="21" width="24" height="7" rx="3.5" fill={c} />
        <rect x="27" y="22.5" width="6" height="4" fill={W} />
        <rect x="31" y="14" width="11" height="22" rx="3" fill={W} />
        <path d="M36.5 18v14" strokeWidth="2" />
      </g>
      <circle cx="9" cy="11" r="4.4" fill={W} />
      <circle cx="16" cy="6" r="2.6" fill={SKY} />
      <circle cx="4.5" cy="19" r="2.2" fill={SKY} />
    </>
  ),

  /** 牙线盒 + 牙线 */
  floss: (c) => (
    <>
      <path d="M16 19c0-8 8-10 12-5s11 3 14-4" strokeWidth="2.2" />
      <rect x="5" y="19" width="30" height="24" rx="7" fill={c} />
      <path d="M5 27h30" />
      <rect x="15" y="31" width="10" height="7" rx="3.5" fill={W} />
      <circle cx="42" cy="26" r="2.4" fill={SKY} />
      <circle cx="40" cy="35" r="1.6" fill={W} />
    </>
  ),
};

export const CARE: Record<string, Draw> = {
  ...CLEAN,
  ...WASH,
};
