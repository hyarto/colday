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
      <path d="M23.5 5.500c-2-1.200 1.500-2.300 0-3.800" strokeWidth="2" />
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
    <g transform="translate(1.2 0.4) scale(0.95)" strokeWidth="2.75">
      <circle cx="11" cy="10" r="5.5" fill={INK} />
      <circle cx="37" cy="10" r="5.5" fill={INK} />
      <ellipse cx="24" cy="24" rx="17" ry="15" fill={W} />
      <path d="M11 22c1-4 6-3 7 1s-1 8-4 8-4-4-3-9zM37 22c-1-4-6-3-7 1s1 8 4 8 4-4 3-9z" fill={INK} />
      <circle cx="15" cy="25" r="1.4" fill={W} stroke="none" />
      <circle cx="33" cy="25" r="1.4" fill={W} stroke="none" />
      <ellipse cx="24" cy="30" rx="2.8" ry="2" fill={INK} />
      <path d="M20 34c2 2 6 2 8 0" />
      <path d="M13 40c7 4 15 4 22 0l2 4c-9 5-17 5-26 0z" fill={c} />
    </g>
  ),
};

/* ───────────── 逛街 ───────────── */
const SHOP: Record<string, Draw> = {
  /** 购物袋：提手 + 笑脸 */
  shopbag: (c) => (
    <>
      <path d="M17 17v-5a7 7 0 0 1 14 0v5" />
      <path d="M9 16h30l3 27H6z" fill={c} />
      <path d="M18 29c3 4 9 4 12 0" stroke={W} />
      <circle cx="18" cy="24" r="1.2" fill={INK} />
      <circle cx="30" cy="24" r="1.2" fill={INK} />
    </>
  ),

  /** 商场 / 店铺：扇形遮阳篷 */
  mall: (c) => (
    <>
      <rect x="7" y="20" width="34" height="23" fill={W} />
      <rect x="11" y="27" width="8" height="8" rx="1" fill={SKY} />
      <rect x="21" y="28" width="10" height="15" rx="1" fill={c} />
      <path d="M6 43h36" />
      <path d="M7 7h34l4 11a5.25 5.25 0 0 1-10.5 0 5.25 5.25 0 0 1-10.5 0 5.25 5.25 0 0 1-10.5 0 5.25 5.25 0 0 1-10.5 0z" fill={c} />
      <path d="M17 7l-2.5 11M24 7v11M31 7l2.5 11" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 手提包 */
  handbag: (c) => (
    <>
      <path d="M16 20v-6a8 8 0 0 1 16 0v6" />
      <path d="M7 20h34l-3 23H10z" fill={c} />
      <path d="M8 27h32" />
      <circle cx="24" cy="27" r="2.8" fill={SUN} />
    </>
  ),

  /** 连衣裙 */
  dress: (c) => (
    <>
      <path d="M17 5l7 7 7-7 3 11-4 6 9 21H8l9-21-4-6z" fill={c} />
      <path d="M17 22h13" />
      <circle cx="19" cy="33" r="1.6" fill={W} stroke="none" />
      <circle cx="27" cy="30" r="1.6" fill={W} stroke="none" />
      <circle cx="30" cy="37" r="1.6" fill={W} stroke="none" />
      <circle cx="22" cy="39" r="1.6" fill={W} stroke="none" />
    </>
  ),

  /** 折扣价签 */
  /** 行李牌：皮绳 + 牌子 */
  luggagetag: (c) => (
    <>
      <path d="M20 15C14 11 12 4 18 4s8 6 7 11" fill="none" />
      <path d="M15 17l9-6 9 6v23a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z" fill={c} />
      <circle cx="24" cy="18" r="2.6" fill="#fff" />
      <rect x="19" y="25" width="10" height="12" rx="2" fill="#fff" />
      <path d="M21.5 29h5M21.5 33h5" />
    </>
  ),

  tag: (c) => (
    <>
      <path d="M24 5h16a3 3 0 0 1 3 3v16a3 3 0 0 1-1 2L26 42a3 3 0 0 1-4 0L6 26a3 3 0 0 1 0-4L22 6a3 3 0 0 1 2-1z" fill={c} />
      <circle cx="35" cy="13" r="3" fill={W} />
      <path d="M19 30l10-10" stroke={W} />
      <circle cx="20" cy="21" r="2.4" fill={W} strokeWidth="2" />
      <circle cx="28" cy="29" r="2.4" fill={W} strokeWidth="2" />
    </>
  ),

  /** 口红（美妆） */
  lipstick: (c) => (
    <>
      <path d="M19 24V15l8-9v18z" fill="#ff6b9a" />
      <rect x="17" y="24" width="14" height="10" rx="1.5" fill={SUN} />
      <rect x="15" y="34" width="18" height="9" rx="2" fill={c} />
      <path d="M23 8l2 3" stroke={W} strokeWidth="1.8" />
    </>
  ),

  /** 墨镜 */
  sunglasses: (c) => (
    <>
      <path d="M5 18h17v6c0 5-3 9-8.5 9S5 29 5 24z" fill={c} />
      <path d="M26 18h17v6c0 5-3 9-8.5 9S26 29 26 24z" fill={c} />
      <path d="M22 21c1-1.6 3-1.6 4 0M5 18 3 14M43 18l2-4" />
      <path d="M9 24l3-3M30 24l3-3" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 逛街：并排两个购物袋 + 小爱心 */
  shopping: (c) => (
    <>
      <path d="M8 18v-4a5 5 0 0 1 10 0v4" />
      <path d="M3 17h20l2 26H1z" fill={SUN} />
      <path d="M31 14v-4a6 6 0 0 1 12 0v4" transform="translate(-4 4)" />
      <path d="M20 22h24l2 21H18z" fill={c} />
      <path d="M32 36c-4-2-4-6-1-6 1 0 1 1 1 1 0-1 1-1 1-1 3 0 3 4-1 6z" fill={W} strokeWidth="1.8" transform="translate(0 -1)" />
    </>
  ),
};

/* ───────────── 娱乐 ───────────── */
const FUN: Record<string, Draw> = {
  /** 摩天轮（游乐园） */
  ferris: (c) => (
    <>
      <path d="M24 19 14 44M24 19l10 25M9 44h30" />
      <circle cx="24" cy="19" r="14" fill={W} />
      <path d="M24 5v28M10 19h28M14.1 9.1l19.8 19.8M33.9 9.1 14.1 28.9" strokeWidth="2" />
      {[[24, 5], [38, 19], [24, 33], [10, 19], [33.9, 9.1], [14.1, 9.1], [33.9, 28.9], [14.1, 28.9]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={c} />
      ))}
      <circle cx="24" cy="19" r="2.2" fill={INK} />
    </>
  ),

  /** 爆米花（看电影） */
  popcorn: (c) => (
    <>
      <circle cx="14" cy="17" r="5.5" fill="#fff6d6" />
      <circle cx="23" cy="12" r="6.5" fill="#fff6d6" />
      <circle cx="33" cy="14" r="6" fill="#fff6d6" />
      <circle cx="38" cy="21" r="4" fill="#fff6d6" />
      <path d="M8 21h32l-3.5 23h-25z" fill={c} />
      <path d="M16 23l1.6 19M24 23v19M32 23l-1.6 19" stroke={W} strokeWidth="4" />
      <path d="M8 21h32" />
    </>
  ),

  /** 保龄球：球瓶 + 球 */
  bowling: (c) => (
    <>
      <g transform="translate(-4 0)">
        <path d="M20 4h6c1 3 1 6 0 8 3 4 5 9 5 15 0 5-3 8-8 8s-8-3-8-8c0-6 2-11 5-15-1-2-1-5 0-8z" fill={W} />
        <path d="M18 17h10" stroke="#ff7a70" strokeWidth="3" />
      </g>
      <circle cx="34" cy="34" r="10" fill={c} />
      <circle cx="31" cy="30" r="1.5" fill={INK} stroke="none" />
      <circle cx="36" cy="29.5" r="1.5" fill={INK} stroke="none" />
      <circle cx="34" cy="34.5" r="1.5" fill={INK} stroke="none" />
      <path d="M2 44h44" />
    </>
  ),

  /** 台球：8 号球 */
  billiards: (c) => (
    <>
      <circle cx="24" cy="24" r="18" fill={c} />
      <circle cx="24" cy="22" r="8" fill={W} />
      <circle cx="24" cy="19" r="2.2" strokeWidth="1.8" />
      <circle cx="24" cy="25" r="2.8" strokeWidth="1.8" />
      <path d="M11 13c2-3 5-5 8-6" stroke={W} strokeWidth="2.4" />
    </>
  ),

  /** 街机 */
  arcade: (c) => (
    <>
      <path d="M11 44V12l4-8h18l4 8v32z" fill={c} />
      <rect x="15" y="11" width="18" height="13" rx="2" fill={SKY} />
      <path d="M19 28h10" />
      <path d="M19 36v-4" />
      <circle cx="19" cy="31" r="2.6" fill="#ff7a70" />
      <circle cx="29" cy="34" r="2.2" fill={SUN} strokeWidth="2" />
      <path d="M19 40h10M7 44h34" />
      <path d="M20 16l3 2-3 2M27 18h3" strokeWidth="2" />
    </>
  ),

  /** 戏剧面具（演出 / 剧场） */
  theater: (c) => (
    <>
      <path d="M4 7h24v14a12 12 0 0 1-24 0z" fill={c} />
      <path d="M9 15q2.5-2.5 5 0M18 15q2.5-2.5 5 0M9 22q7 7 14 0" />
      <g transform="translate(19 19) scale(.8)" strokeWidth="3.2">
        <path d="M4 7h24v14a12 12 0 0 1-24 0z" fill="#cdb4ff" />
        <path d="M9 16q2.5 2.5 5 0M18 16q2.5 2.5 5 0M10 28q6-6 12 0" />
      </g>
    </>
  ),

  /** 风筝（郊游放风筝） */
  kite: (c) => (
    <>
      <path d="M26 3 40 17 26 35 12 17z" fill={c} />
      <path d="M26 3v32M12 17h28" />
      <path d="M26 35c-5 2 5 4 0 6s5 3 1 6" />
      <path d="M17 12l3 3" stroke={W} strokeWidth="2" />
      <path d="M22 41l-4-2 1 4zM30 44l4-1-3-3z" fill={SUN} strokeWidth="1.8" />
    </>
  ),

  /** 温泉 / SPA：叠石 + 蒸汽 */
  spa: (c) => (
    <>
      <path d="M17 14c-3-3 3-5 0-9M31 14c-3-3 3-5 0-9" strokeWidth="2.2" />
      <ellipse cx="24" cy="38" rx="17" ry="6" fill={c} />
      <ellipse cx="24" cy="29.5" rx="12" ry="5" fill={W} />
      <ellipse cx="24" cy="22" rx="7" ry="4" fill={c} />
      <path d="M13 36c3 1.6 7 2 11 2" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 烧烤 */
  bbq: (c) => (
    <>
      <path d="M17 12c-3-3 3-5 0-9M25 12c-3-3 3-5 0-9M33 12c-3-3 3-5 0-9" strokeWidth="2.2" />
      <rect x="12" y="15" width="10" height="9" rx="2.5" fill="#c4673d" />
      <rect x="26" y="15" width="10" height="9" rx="2.5" fill="#c4673d" />
      <path d="M6 24h36a18 18 0 0 1-36 0z" fill={c} />
      <path d="M16 41l-3 5M32 41l3 5" />
      <path d="M12 30c2 4 6 6 10 6" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 火锅 */
  hotpot: (c) => (
    <>
      <path d="M16 13c-3-3 3-5 0-9M24 13c-3-3 3-5 0-9M32 13c-3-3 3-5 0-9" strokeWidth="2.2" />
      <path d="M6 22h36v8a14 14 0 0 1-14 14H20A14 14 0 0 1 6 30z" fill={c} />
      <ellipse cx="24" cy="22" rx="18" ry="4.5" fill="#ff7a70" />
      <circle cx="17" cy="21.5" r="1.6" fill={W} stroke="none" />
      <circle cx="26" cy="23" r="1.6" fill={W} stroke="none" />
      <circle cx="32" cy="21" r="1.6" fill={SUN} stroke="none" />
      <path d="M6 25H2M42 25h4" />
      <path d="M12 32c1 4 4 7 8 8" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 野餐篮 */
  picnic: (c) => (
    <>
      <path d="M13 23c0-13 22-13 22 0" />
      <path d="M6 23h36l-4 20H10z" fill={c} />
      <path d="M7.5 30h33M9 37h30M17 23l1 20M24 23v20M31 23l-1 20" stroke={W} strokeWidth="2" />
      <path d="M6 23h36" />
      <circle cx="35" cy="17" r="4" fill="#ff7a70" />
      <path d="M35 13c0-2 1-3 3-3" strokeWidth="2" />
    </>
  ),

  /** 钓鱼 */
  fishing: (c) => (
    <>
      <path d="M5 43 29 5" />
      <path d="M29 5c13 2 13 15 6 26" strokeWidth="2" />
      <path d="M27 36c3-5 10-5 13 0-3 5-10 5-13 0z" fill={c} />
      <path d="M40 36l4-3.5v7z" fill={c} />
      <circle cx="31" cy="35" r="1.1" fill={INK} stroke="none" />
      <path d="M3 46c4-3 8 3 12 0s8 3 12 0 8 3 12 0 4-1 5-1" />
    </>
  ),
};

export const LEISURE: Record<string, Draw> = {
  ...TRAVEL,
  ...SHOP,
  ...FUN,
};
