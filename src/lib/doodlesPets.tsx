import type { ReactNode } from "react";
import { MORE } from "@/lib/doodles";
import { REFINED } from "@/lib/doodles2";

/**
 * 宠物主题涂鸦图标（M10）。约定同 doodles.tsx：48×48，外层 <svg> 统一描边（ink / 2.6 / round），c 为主色。
 * 查找顺序见 ActivityIcon：REFINED → D → MORE → PETS。
 * 选择器分组(DOODLE_GROUPS 的 "pet")写在 doodles.tsx 里（这里 import 了 doodles，不能反向引用，避免循环依赖）。
 */
type Draw = (c: string) => ReactNode;

const W = "#fff";
const INK = "#2b2a33";
const SKIN = "#ffd9b8";
const WOOD = "#b9794a";

/** 小牙刷（横放，刷头在右）。用于「刷牙」类图标。 */
const toothbrush = (c: string, tx = 0, ty = 0, rot = 0, s = 1) => (
  <g transform={`translate(${tx} ${ty}) rotate(${rot} 24 24) scale(${s})`} strokeWidth={2.6 / s}>
    <rect x="3" y="28" width="28" height="8" rx="4" fill={c} />
    <rect x="30" y="26" width="14" height="12" rx="3" fill={W} />
    <path d="M33.5 26v-6M38 26v-6M42.5 26v-6" strokeWidth={2.4 / s} />
  </g>
);

export const PETS: Record<string, Draw> = {
  /** 刷牙：牙刷 + 泡泡 + 小亮星 */
  petbrush: (c) => (
    <>
      <circle cx="14" cy="16" r="5" fill={W} />
      <circle cx="25" cy="9" r="3.4" fill={W} />
      <circle cx="33" cy="15" r="2.4" fill={W} />
      <path d="M40 6v6M37 9h6" strokeWidth="2.2" />
      {toothbrush(c, 0, 0, 0, 1)}
      <path d="M9 31.5h6" stroke={W} strokeWidth="2" />
    </>
  ),

  /** 给猫刷牙 */
  catbrush: (c) => (
    <>
      <g transform="translate(2 -3) scale(.78)" strokeWidth={3}>
        {MORE.cat("#ffc98a")}
      </g>
      {toothbrush(c, 6, 11, -22, 0.7)}
      <circle cx="7" cy="9" r="2.4" fill={W} />
      <circle cx="13" cy="5" r="1.6" fill={W} />
    </>
  ),

  /** 给狗刷牙 */
  dogbrush: (c) => (
    <>
      <g transform="translate(2 -3) scale(.78)" strokeWidth={3}>
        {REFINED.dog("#e8b27a")}
      </g>
      {toothbrush(c, 6, 11, -22, 0.7)}
      <circle cx="7" cy="9" r="2.4" fill={W} />
      <circle cx="13" cy="5" r="1.6" fill={W} />
    </>
  ),

  /** 洗澡：泡泡浴缸里露出小脑袋 */
  petbath: (c) => (
    <>
      <path d="M17 15 14 5l8 4zM31 15l3-10-8 4z" fill={WOOD} />
      <circle cx="24" cy="17" r="8.5" fill={SKIN} />
      <circle cx="20.5" cy="16" r="1.7" fill={INK} />
      <circle cx="27.5" cy="16" r="1.7" fill={INK} />
      <ellipse cx="24" cy="19.8" rx="2" ry="1.4" fill={INK} />
      <circle cx="13" cy="23" r="5" fill={W} />
      <circle cx="35" cy="23" r="5" fill={W} />
      <circle cx="21" cy="25" r="3.6" fill={W} />
      <circle cx="28" cy="25.5" r="3" fill={W} />
      <path d="M4 26h40v5a11 11 0 0 1-11 11H15A11 11 0 0 1 4 31z" fill={c} />
      <path d="M13 42l-2 4M35 42l2 4" />
      <path d="M11 32c0 3 2 5 4 6" stroke={W} strokeWidth="2" />
      <circle cx="41" cy="12" r="3" fill={W} />
      <circle cx="7" cy="14" r="2.2" fill={W} />
      <circle cx="42" cy="21" r="1.6" fill={W} />
    </>
  ),

  /** 玩耍（猫）：毛线球 */
  yarn: (c) => (
    <>
      <path d="M33 36c5 4 8 2 12 6-3 1-5 0-6-1" />
      <circle cx="22" cy="24" r="16" fill={c} />
      <path d="M8 18c9 4 21 4 29-1M7 26c11 5 23 4 31-4M11 35c7-3 16-6 24-3M16 10c-3 8 0 18 7 29M26 8c6 7 8 17 4 31" strokeWidth="2.2" />
      <path d="M11 13c2-3 5-5 8-5" stroke={W} strokeWidth="2.4" />
    </>
  ),

  /** 玩耍（狗）：骨头 */
  bone: (c) => (
    <g transform="rotate(-32 24 24)">
      <path
        d="M15 19h18c0-5 3-7 6-7a5 5 0 0 1 4 8c3 2 3 8 0 9a5 5 0 0 1-4 8c-3 0-6-2-6-7H15c0 5-3 7-6 7a5 5 0 0 1-4-8c-3-1-3-7 0-9a5 5 0 0 1 4-8c3 0 6 2 6 7z"
        fill={c}
      />
      <path d="M11 17c1-1 2-1 3-1" stroke={W} strokeWidth="2.2" />
    </g>
  ),

  /** 玩耍：飞盘 */
  frisbee: (c) => (
    <>
      <path d="M3 12h9M2 18h6M5 24h5" strokeWidth="2" opacity=".5" />
      <ellipse cx="27" cy="28" rx="18" ry="8" fill={c} />
      <ellipse cx="27" cy="26" rx="11" ry="4.5" fill={W} fillOpacity=".7" />
      <path d="M9 30c4 5 12 6 20 5" stroke={W} strokeWidth="2" />
      <path d="M36 12l2 4M42 15l-1 4" strokeWidth="2.2" />
    </>
  ),

  /** 遛狗：牵引绳 + 爪印 */
  leash: (c) => (
    <>
      <rect x="4" y="5" width="20" height="12" rx="6" fill={c} />
      <rect x="9" y="9" width="10" height="4" rx="2" fill={W} />
      <path d="M24 11c10 0 8 10 14 12" strokeWidth="3" />
      <circle cx="41" cy="26" r="4" fill={W} />
      <ellipse cx="22" cy="37" rx="7" ry="5.5" fill={c} />
      <circle cx="12" cy="32" r="2.6" fill={c} />
      <circle cx="17" cy="27.5" r="2.8" fill={c} />
      <circle cx="26" cy="27.5" r="2.8" fill={c} />
      <circle cx="31" cy="32" r="2.6" fill={c} />
    </>
  ),

  /** 喂食：食盆 + 狗粮 */
  bowl: (c) => (
    <>
      <circle cx="14" cy="21" r="3.6" fill="#d49a64" />
      <circle cx="22" cy="16" r="3.6" fill="#d49a64" />
      <circle cx="31" cy="18" r="3.6" fill="#d49a64" />
      <circle cx="37" cy="23" r="3.2" fill="#d49a64" />
      <circle cx="25" cy="22" r="3.6" fill="#d49a64" />
      <path d="M5 25h38l-4 14a4 4 0 0 1-4 3H13a4 4 0 0 1-4-3z" fill={c} />
      <path d="M17 33.5h14" stroke={W} strokeWidth="3" />
      <circle cx="16" cy="31.5" r="2.2" fill={W} stroke="none" />
      <circle cx="16" cy="35.5" r="2.2" fill={W} stroke="none" />
      <circle cx="32" cy="31.5" r="2.2" fill={W} stroke="none" />
      <circle cx="32" cy="35.5" r="2.2" fill={W} stroke="none" />
    </>
  ),

  /** 铲屎：猫砂盆 + 铲子 */
  litter: (c) => (
    <>
      <path d="M7 30c0-7 6-10 11-8 4-5 12-3 14 3 5 0 7 3 7 5z" fill="#f2dcab" />
      <circle cx="16" cy="27" r="1" fill={INK} stroke="none" />
      <circle cx="26" cy="26" r="1" fill={INK} stroke="none" />
      <path d="M4 30h40l-3 12a3 3 0 0 1-3 2H10a3 3 0 0 1-3-2z" fill={c} />
      <path d="M38 4 29 17" strokeWidth="3.4" />
      <path d="M24 19l8-4 4 8-9 4c-3-1-5-5-3-8z" fill={W} />
      <circle cx="29" cy="22" r="1.1" fill={INK} stroke="none" />
      <circle cx="32" cy="20" r="1.1" fill={INK} stroke="none" />
    </>
  ),

  /** 梳毛：排梳 + 飘落的毛 */
  comb: (c) => (
    <>
      <path d="M20 27h8l-1 15a3 3 0 0 1-6 0z" fill={W} />
      <rect x="6" y="8" width="36" height="20" rx="7" fill={c} />
      <circle cx="14" cy="15" r="1.7" fill={W} stroke="none" />
      <circle cx="21" cy="15" r="1.7" fill={W} stroke="none" />
      <circle cx="28" cy="15" r="1.7" fill={W} stroke="none" />
      <circle cx="35" cy="15" r="1.7" fill={W} stroke="none" />
      <circle cx="14" cy="21" r="1.7" fill={W} stroke="none" />
      <circle cx="21" cy="21" r="1.7" fill={W} stroke="none" />
      <circle cx="28" cy="21" r="1.7" fill={W} stroke="none" />
      <circle cx="35" cy="21" r="1.7" fill={W} stroke="none" />
      <path d="M38 33c3-1 5 1 8 0M40 39c2-1 4 1 6 0M5 36c3-1 5 1 8 0" strokeWidth="2" opacity=".6" />
    </>
  ),

  /** 剪指甲：剪刀 */
  clipper: (c) => (
    <>
      <path d="M14 34 38 7M34 34 10 7" strokeWidth="3.2" />
      <circle cx="11" cy="38" r="6" fill={c} />
      <circle cx="37" cy="38" r="6" fill={c} />
      <circle cx="24" cy="22.7" r="2.2" fill={W} />
      <path d="M41 20l4-1M40 14l4-3M7 18l-3-1" strokeWidth="2.2" />
    </>
  ),

  /** 看医生 / 体检：医药箱 */
  vet: (c) => (
    <>
      <path d="M17 14v-3a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" />
      <rect x="4" y="14" width="40" height="28" rx="7" fill={c} />
      <path d="M24 21v14M17 28h14" stroke={W} strokeWidth="5" />
    </>
  ),
};
