import type { ReactNode } from "react";

/** 48×48 简笔画图标。描边由外层 <svg> 统一设置（ink / 2.6 / round），c 为主填充色 */
type Draw = (c: string) => ReactNode;

const W = "#fff";

export const MORE: Record<string, Draw> = {
  /* ── 运动 ── */
  swim: (c) => (
    <>
      <circle cx="31" cy="12" r="5" fill={c} />
      <path d="M8 24c4-3 8-4 12-2l8 4c3 1 5 0 7-2" />
      <path d="M4 34c3 2 5 2 8 0s5-2 8 0 5 2 8 0 5-2 8 0 5 2 8 0M4 41c3 2 5 2 8 0s5-2 8 0 5 2 8 0 5-2 8 0 5 2 8 0" />
    </>
  ),
  yoga: (c) => (
    <>
      <circle cx="24" cy="10" r="5" fill={c} />
      <path d="M24 16v10M10 18l14 6 14-6" />
      <path d="M9 36c4-8 10-10 15-10s11 2 15 10c-8 4-22 4-30 0z" fill={c} />
    </>
  ),
  soccer: (c) => (
    <>
      <circle cx="24" cy="24" r="18" fill={W} />
      <path d="m24 15 8 6-3 9H19l-3-9z" fill={c} />
      <path d="M24 15V6M32 21l9-3M29 30l5 8M19 30l-5 8M16 21l-9-3" />
    </>
  ),
  basketball: (c) => (
    <>
      <circle cx="24" cy="24" r="18" fill={c} />
      <path d="M6 24h36M24 6v36M10 11c6 5 6 21 0 26M38 11c-6 5-6 21 0 26" />
    </>
  ),
  tennis: (c) => (
    <>
      <ellipse cx="19" cy="18" rx="12" ry="14" fill={W} transform="rotate(-35 19 18)" />
      <path d="M13 8l12 20M9 14l14 14M20 6l9 16" stroke={c} />
      <path d="m27 28 13 13" strokeWidth="4.5" />
      <circle cx="38" cy="12" r="5" fill={c} />
    </>
  ),
  mountain: (c) => (
    <>
      <path d="M3 40 18 14l9 14 5-8 13 20z" fill={c} />
      <path d="m14 21 4-7 4 7-4-2zM30 25l2-5 3 5" stroke={W} />
      <path d="M18 14V6l7 3-7 3" fill="#ff7a70" />
    </>
  ),
  shoe: (c) => (
    <>
      <path d="M5 34c0-6 1-10 3-14l6 3c3 3 7 3 10 1l4 4c4 1 9 2 12 5 2 1 3 2 3 4v2H5z" fill={c} />
      <path d="M5 40h38M16 25l3-4M21 28l3-4" />
    </>
  ),
  skip: (c) => (
    <>
      <circle cx="24" cy="9" r="4.5" fill={c} />
      <path d="M24 14v13l-6 11M24 27l6 11M17 18l7 3 7-3" />
      <path d="M12 20c-5 10-2 22 12 22s17-12 12-22" strokeDasharray="1 5" />
    </>
  ),

  /* ── 学习 / 工作 ── */
  bulb: (c) => (
    <>
      <path d="M24 5a13 13 0 0 0-7 24c1 1 2 3 2 5h10c0-2 1-4 2-5A13 13 0 0 0 24 5z" fill={c} />
      <path d="M19 39h10M21 43h6M24 14v8l-3 3M24 22l3 3" />
    </>
  ),
  glasses: (c) => (
    <>
      <circle cx="13" cy="28" r="8" fill={c} />
      <circle cx="35" cy="28" r="8" fill={c} />
      <path d="M21 27c2-2 4-2 6 0M5 26 3 18M43 26l2-8" />
      <path d="M9 25c1-2 3-3 5-3" stroke={W} />
    </>
  ),
  mail: (c) => (
    <>
      <rect x="5" y="11" width="38" height="26" rx="4" fill={c} />
      <path d="m6 14 18 13 18-13" />
    </>
  ),
  calendar: (c) => (
    <>
      <rect x="6" y="9" width="36" height="33" rx="5" fill={W} />
      <path d="M6 20V14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v6z" fill={c} />
      <path d="M15 5v8M33 5v8" />
      <circle cx="16" cy="29" r="2" fill={c} />
      <circle cx="24" cy="29" r="2" fill={c} />
      <circle cx="32" cy="29" r="2" fill={c} />
      <circle cx="16" cy="36" r="2" fill={c} />
    </>
  ),
  clock: (c) => (
    <>
      <circle cx="24" cy="25" r="17" fill={c} />
      <circle cx="24" cy="25" r="12" fill={W} />
      <path d="M24 17v8l5 4M9 8l-3 3M39 8l3 3" />
    </>
  ),
  target: (c) => (
    <>
      <circle cx="22" cy="26" r="16" fill={W} />
      <circle cx="22" cy="26" r="10" fill={c} />
      <circle cx="22" cy="26" r="4" fill={W} />
      <path d="m22 26 17-17M33 7l1 6 6 1" />
    </>
  ),
  trophy: (c) => (
    <>
      <path d="M14 6h20v12a10 10 0 0 1-20 0z" fill={c} />
      <path d="M14 10H7c0 7 3 10 8 11M34 10h7c0 7-3 10-8 11M24 28v7M15 42h18M18 35h12v7H18z" />
    </>
  ),
  flag: (c) => (
    <>
      <path d="M10 43V6" />
      <path d="M10 8c6-3 10 3 16 0s9-2 12 0v16c-3-2-6-3-12 0s-10-3-16 0z" fill={c} />
    </>
  ),
  calc: (c) => (
    <>
      <rect x="9" y="4" width="30" height="40" rx="5" fill={W} />
      <rect x="13" y="9" width="22" height="9" rx="2" fill={c} />
      <path d="M15 25h2M23 25h2M31 25h2M15 32h2M23 32h2M31 32h2M15 38h2M23 38h2" strokeWidth="3.4" />
    </>
  ),

  /* ── 健康 ── */
  tooth: (c) => (
    <>
      <path d="M13 6c-5 0-8 4-8 9 0 6 3 8 4 14 1 6 2 13 5 13s3-8 6-8 3 8 6 8 4-7 5-13c1-6 4-8 4-14 0-5-3-9-8-9-4 0-5 2-7 2s-3-2-7-2z" fill={c} />
      <path d="M12 12c1-2 3-2 4-1" stroke={W} />
    </>
  ),
  bed: (c) => (
    <>
      <path d="M4 12v28M44 40V26M4 32h40" />
      <path d="M4 32v-8h40v8z" fill={c} />
      <rect x="8" y="17" width="12" height="8" rx="3" fill={W} />
      <path d="M22 24v-3a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v3" />
    </>
  ),
  apple: (c) => (
    <>
      <path d="M24 14c-5-4-17-2-17 11 0 9 6 18 11 18 3 0 4-1 6-1s3 1 6 1c5 0 11-9 11-18 0-13-12-15-17-11z" fill={c} />
      <path d="M24 14c0-4 1-7 4-9M24 14c-4-4-7-4-10-3 2 3 6 5 10 3z" />
    </>
  ),
  salad: (c) => (
    <>
      <path d="M5 24h38c0 10-8 18-19 18S5 34 5 24z" fill={W} />
      <path d="M9 24c0-6 5-8 8-6 1-4 7-5 9-1 4-2 9 0 9 5" fill={c} />
      <circle cx="30" cy="16" r="3" fill="#ff7a70" />
    </>
  ),
  glass: (c) => (
    <>
      <path d="M11 6h26l-3 34a4 4 0 0 1-4 3H18a4 4 0 0 1-4-3z" fill={W} />
      <path d="m12.5 20 .1.1c3-2 7-2 11 0s8 2 11 0l.9-.1-1.9 20a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill={c} />
      <path d="M19 28v6" stroke={W} />
    </>
  ),
  shower: (c) => (
    <>
      <path d="M8 40V16a8 8 0 0 1 8-8h10" />
      <path d="M22 12h20c0 6-4 9-10 9s-10-3-10-9z" fill={c} />
      <path d="M24 28v3M30 26v6M36 28v3M27 36v3M33 36v3M39 36v3" />
    </>
  ),
  scale: (c) => (
    <>
      <rect x="5" y="8" width="38" height="34" rx="8" fill={c} />
      <path d="M13 19a11 11 0 0 1 22 0z" fill={W} />
      <path d="m24 19 4-7" />
    </>
  ),
  heartbeat: (c) => (
    <>
      <path d="M24 41S6 30 6 17a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 13-18 24-18 24z" fill={c} />
      <path d="M8 24h9l3-6 5 12 3-6h12" stroke={W} strokeWidth="3" />
      <path d="M8 24h9l3-6 5 12 3-6h12" />
    </>
  ),

  /* ── 居家 ── */
  broom: (c) => (
    <>
      <path d="m40 5-17 19" strokeWidth="3.4" />
      <path d="m19 20 9 9c-2 6-7 11-18 13 1-9 3-18 9-22z" fill={c} />
      <path d="M15 29l5 5M11 36l3 3" />
    </>
  ),
  washer: (c) => (
    <>
      <rect x="7" y="5" width="34" height="38" rx="5" fill={W} />
      <path d="M7 14h34" />
      <circle cx="24" cy="29" r="9.5" fill={c} />
      <path d="M17 29c3-3 5 3 8 0s4 2 6 0M12 9.5h2M18 9.5h2" />
    </>
  ),
  dish: (c) => (
    <>
      <circle cx="24" cy="26" r="16" fill={W} />
      <circle cx="24" cy="26" r="9" fill={c} />
      <path d="M8 6v9M5 6v6a3 3 0 0 0 6 0V6M42 6c-3 2-3 9 0 11v-11z" />
    </>
  ),
  trash: (c) => (
    <>
      <path d="M9 12h30l-3 30H12z" fill={c} />
      <path d="M6 12h36M18 12V7h12v5M18 20v15M24 20v15M30 20v15" />
    </>
  ),
  cart: (c) => (
    <>
      <path d="M3 7h6l5 25h23l4-17H11" />
      <path d="M11 15h30l-4 17H14z" fill={c} />
      <circle cx="18" cy="39" r="3" fill={W} />
      <circle cx="33" cy="39" r="3" fill={W} />
    </>
  ),
  home: (c) => (
    <>
      <path d="M8 22v20h32V22" fill={W} />
      <path d="M3 24 24 6l21 18" fill={c} />
      <path d="M3 24 24 6l21 18" />
      <rect x="20" y="29" width="9" height="13" rx="1" fill={c} />
      <path d="M33 10V6h5v9" />
    </>
  ),
  lamp: (c) => (
    <>
      <path d="M14 6h20l7 20H7z" fill={c} />
      <path d="M24 26v14M15 42h18M30 26v6" />
      <path d="M13 12c-1 3-2 6-4 9" stroke={W} />
    </>
  ),
  key: (c) => (
    <>
      <circle cx="15" cy="17" r="10" fill={c} />
      <circle cx="12" cy="14" r="2.4" fill={W} />
      <path d="m22 24 20 18M34 36l-4 4M39 41l-4 4" />
    </>
  ),

  /* ── 美食 ── */
  pizza: (c) => (
    <>
      <path d="M24 44 5 11c12-7 26-7 38 0z" fill="#ffd23f" />
      <path d="M5 11c12-7 26-7 38 0" strokeWidth="4" />
      <circle cx="20" cy="19" r="3.4" fill={c} />
      <circle cx="30" cy="22" r="3" fill={c} />
      <circle cx="24" cy="31" r="2.8" fill={c} />
    </>
  ),
  cake: (c) => (
    <>
      <path d="M7 26h34v16H7z" fill={c} />
      <path d="M7 26c0 5 5 5 5 1 0 5 6 5 6 0 0 5 6 5 6 0 0 5 6 5 6 0 0 5 5 5 5 0" fill={W} />
      <path d="M24 14v8M24 8c-3 3 0 6 0 6s3-3 0-6z" fill="#ffd23f" />
      <path d="M4 42h40" />
    </>
  ),
  icecream: (c) => (
    <>
      <path d="m14 25 10 20 10-20z" fill="#ffd23f" />
      <path d="M19 31l3 5M24 28l3 6" />
      <path d="M12 25a6 6 0 0 1 3-11 9 9 0 0 1 18 0 6 6 0 0 1 3 11z" fill={c} />
    </>
  ),
  burger: (c) => (
    <>
      <path d="M6 20c0-8 8-13 18-13s18 5 18 13z" fill="#ffb347" />
      <path d="M5 26h38" strokeWidth="4" stroke={c} />
      <path d="M5 26h38M6 31h36" />
      <path d="M7 31h34c0 8-4 11-8 11H15c-4 0-8-3-8-11z" fill="#ffb347" />
      <path d="M17 13h1M24 11h1M31 13h1" />
    </>
  ),
  tea: (c) => (
    <>
      <path d="M8 18h26v10a12 12 0 0 1-12 12h-2A12 12 0 0 1 8 28z" fill={c} />
      <path d="M34 22h3a4 4 0 0 1 0 8h-5M6 43h32" />
      <path d="M14 8c0 3 3 3 3 6M22 8c0 3 3 3 3 6" />
    </>
  ),
  bread: (c) => (
    <>
      <path d="M8 18c-3-8 6-12 16-12s19 4 16 12c-1 3-2 3-2 6v16H10V24c0-3-1-3-2-6z" fill={c} />
      <path d="M16 18v4M24 16v4M32 18v4" />
    </>
  ),

  /* ── 自然 / 宠物 ── */
  cat: (c) => (
    <>
      <path d="M8 40V15l8 5c5-2 11-2 16 0l8-5v25z" fill={c} />
      <circle cx="18" cy="28" r="2" fill="#2b2a33" />
      <circle cx="30" cy="28" r="2" fill="#2b2a33" />
      <path d="m22 33 2 2 2-2M24 35v3M3 30l8 2M3 36l8-2M45 30l-8 2M45 36l-8-2" />
    </>
  ),
  dog: (c) => (
    <>
      <path d="M13 12c-5 0-8 5-8 14l4 4 4-6c0-8 2-10 0-12zM35 12c5 0 8 5 8 14l-4 4-4-6c0-8-2-10 0-12z" fill="#b48a6a" />
      <path d="M13 12h22c3 6 3 14 1 20-2 6-7 10-12 10s-10-4-12-10c-2-6-2-14 1-20z" fill={c} />
      <circle cx="18" cy="24" r="2" fill="#2b2a33" />
      <circle cx="30" cy="24" r="2" fill="#2b2a33" />
      <ellipse cx="24" cy="32" rx="5" ry="3.6" fill={W} />
      <path d="M22 31h4" strokeWidth="3.6" />
    </>
  ),
  fish: (c) => (
    <>
      <path d="M4 24c8-12 22-12 30 0-8 12-22 12-30 0z" fill={c} />
      <path d="m34 24 10-9v18z" fill={c} />
      <circle cx="13" cy="21" r="2" fill="#2b2a33" />
      <path d="M21 17c3 4 3 10 0 14" />
    </>
  ),
  bird: (c) => (
    <>
      <path d="M6 27c0-9 7-15 15-15 5 0 8 3 9 6l8 3-8 2c-1 9-6 15-14 15-6 0-10-5-10-11z" fill={c} />
      <circle cx="26" cy="19" r="2" fill="#2b2a33" />
      <path d="M12 28c4 0 8 2 10 6M20 42l-2 4M26 42l1 4" />
    </>
  ),
  flower: (c) => (
    <>
      <path d="M24 26v18M24 38c-5 0-8-3-9-6 4 0 8 2 9 6z" />
      <circle cx="24" cy="10" r="6" fill={c} />
      <circle cx="35" cy="18" r="6" fill={c} />
      <circle cx="31" cy="30" r="1" fill={c} />
      <circle cx="13" cy="18" r="6" fill={c} />
      <circle cx="17" cy="28" r="6" fill={c} />
      <circle cx="31" cy="28" r="6" fill={c} />
      <circle cx="24" cy="20" r="6" fill="#ffd23f" />
    </>
  ),
  tree: (c) => (
    <>
      <path d="M21 44V30h6v14z" fill="#b48a6a" />
      <path d="M24 3c6 0 10 5 9 10 5 1 7 6 5 10-2 4-6 6-10 6H20c-4 0-8-2-10-6-2-4 0-9 5-10-1-5 3-10 9-10z" fill={c} />
    </>
  ),
  umbrella: (c) => (
    <>
      <path d="M4 25C4 13 13 5 24 5s20 8 20 20c-4-3-8-3-10 0-3-3-7-3-10 0-3-3-7-3-10 0-2-3-6-3-10 0z" fill={c} />
      <path d="M24 25v14a4 4 0 0 1-8 0" />
    </>
  ),
  rainbow: (c) => (
    <>
      <path d="M4 38a20 20 0 0 1 40 0" stroke="#ff7a70" strokeWidth="5" />
      <path d="M10 38a14 14 0 0 1 28 0" stroke="#ffd23f" strokeWidth="5" />
      <path d="M16 38a8 8 0 0 1 16 0" stroke={c} strokeWidth="5" />
    </>
  ),
  snow: (c) => (
    <>
      <path d="M24 4v40M7 14l34 20M7 34 41 14" stroke={c} strokeWidth="3.4" />
      <path d="M24 4v40M7 14l34 20M7 34 41 14M19 8l5 4 5-4M19 40l5-4 5 4" strokeWidth="1.6" />
    </>
  ),

  /* ── 出行 ── */
  plane: (c) => (
    <>
      <path d="M4 25 42 8c2-1 3 1 2 3L27 44l-5-14z" fill={c} />
      <path d="m22 30 20-22M4 25l18 5M22 30l-4 9" />
    </>
  ),
  car: (c) => (
    <>
      <path d="M6 30V24l5-10c1-2 3-3 5-3h16c2 0 4 1 5 3l5 10v6z" fill={c} />
      <path d="M14 15h20l4 9H10z" fill={W} />
      <path d="M4 30h40v6H4z" fill={c} />
      <circle cx="14" cy="37" r="5" fill="#2b2a33" />
      <circle cx="34" cy="37" r="5" fill="#2b2a33" />
    </>
  ),
  bus: (c) => (
    <>
      <rect x="6" y="6" width="36" height="32" rx="6" fill={c} />
      <rect x="10" y="11" width="28" height="12" rx="2" fill={W} />
      <path d="M6 28h36M24 11v12" />
      <circle cx="14" cy="33" r="1.6" fill={W} />
      <circle cx="34" cy="33" r="1.6" fill={W} />
      <path d="M12 38v5M36 38v5" strokeWidth="4" />
    </>
  ),
  tent: (c) => (
    <>
      <path d="M3 41 24 7l21 34z" fill={c} />
      <path d="M24 7v34M24 41l-8-14M24 41l8-14M2 42h44" />
      <path d="M24 27 17 41h14z" fill="#2b2a33" opacity=".25" />
    </>
  ),
  suitcase: (c) => (
    <>
      <rect x="5" y="14" width="38" height="27" rx="5" fill={c} />
      <path d="M17 14V8h14v6M5 25h38M20 25v4h8v-4M13 41v3M35 41v3" />
    </>
  ),

  /* ── 娱乐 ── */
  movie: (c) => (
    <>
      <rect x="5" y="17" width="38" height="25" rx="3" fill={W} />
      <path d="m5 17 4-11 8 3-4 8M16 9l8 3-4 8M27 12l8 3-4 8M36 15l7 3-2 5" fill={c} />
      <path d="m5 17 4-11 8 3-4 8" fill={c} />
      <path d="m20 24 10 6-10 6z" fill={c} />
    </>
  ),
  headphones: (c) => (
    <>
      <path d="M7 31V24a17 17 0 0 1 34 0v7" />
      <rect x="5" y="27" width="9" height="15" rx="4" fill={c} />
      <rect x="34" y="27" width="9" height="15" rx="4" fill={c} />
    </>
  ),
  guitar: (c) => (
    <>
      <path d="M26 22c4-3 6 0 6 3 3 1 5 3 3 7s-6 9-13 11-14-1-13-8c0-4 4-6 8-7 0-5 5-9 9-6z" fill={c} transform="translate(-2 0)" />
      <circle cx="21" cy="31" r="3.2" fill="#2b2a33" />
      <path d="m30 21 12-14M37 5l5 5M39 3l6 6" />
    </>
  ),
  dice: (c) => (
    <>
      <rect x="6" y="6" width="36" height="36" rx="8" fill={c} />
      <circle cx="16" cy="16" r="2.6" fill={W} />
      <circle cx="32" cy="16" r="2.6" fill={W} />
      <circle cx="24" cy="24" r="2.6" fill={W} />
      <circle cx="16" cy="32" r="2.6" fill={W} />
      <circle cx="32" cy="32" r="2.6" fill={W} />
    </>
  ),
  puzzle: (c) => (
    <>
      <path d="M6 16h10c-3-6 2-10 6-10s9 4 6 10h10v10c6-3 10 2 10 6s-4 9-10 6v8H28c3-6-2-10-6-10s-9 4-6 10H6z" fill={c} />
    </>
  ),
  balloon: (c) => (
    <>
      <path d="M24 4c8 0 13 6 13 13 0 8-8 15-13 17-5-2-13-9-13-17 0-7 5-13 13-13z" fill={c} />
      <path d="m22 34-2 4h8l-2-4M24 38c-4 3 4 4 0 8" />
      <path d="M17 11c-3 2-4 6-3 9" stroke={W} />
    </>
  ),
  mic: (c) => (
    <>
      <rect x="16" y="4" width="16" height="25" rx="8" fill={c} />
      <path d="M9 24c0 8 6 13 15 13s15-5 15-13M24 37v7M17 44h14M16 14h5M16 20h5" />
    </>
  ),

  /* ── 钱 ── */
  coin: (c) => (
    <>
      <circle cx="24" cy="24" r="18" fill={c} />
      <circle cx="24" cy="24" r="12" />
      <path d="M24 16v16M28 19c-1-2-7-2-7 1s7 2 7 5-6 4-8 1" />
    </>
  ),
  wallet: (c) => (
    <>
      <path d="M7 14c0-3 2-5 5-5h24v6" />
      <rect x="5" y="14" width="38" height="28" rx="5" fill={c} />
      <path d="M43 24h-10a4 4 0 0 0 0 8h10" fill={W} />
      <circle cx="34" cy="28" r="1.4" fill="#2b2a33" />
    </>
  ),
  piggy: (c) => (
    <>
      <path d="M10 21c-3-4-3-8-1-12 4 0 7 2 9 5 4-1 9-1 13 1 4 0 8 4 8 9 3 0 4 3 3 6l-4 1c0 3-2 5-5 7v4h-6v-3H19v3h-6v-4c-4-2-6-6-5-9-2 0-3-3 2-8z" fill={c} />
      <circle cx="34" cy="22" r="1.8" fill="#2b2a33" />
      <path d="M22 17h8" strokeWidth="3.2" />
    </>
  ),
};

/** 图标选择器的分组（emoji 仅作为分组标签） */
export const DOODLE_GROUPS: { id: string; label: string; keys: string[] }[] = [
  { id: "body", label: "🏃", keys: ["run", "dumbbell", "bike", "swim", "yoga", "soccer", "basketball", "tennis", "mountain", "shoe", "skip", "ball", "waves"] },
  { id: "mind", label: "📚", keys: ["book", "pen", "laptop", "bulb", "glasses", "calendar", "clock", "target", "trophy", "flag", "calc", "mail", "phone", "palette", "music"] },
  { id: "health", label: "💊", keys: ["pill", "drop", "tooth", "bed", "apple", "salad", "glass", "shower", "scale", "heartbeat", "heart", "moon", "sun"] },
  { id: "home", label: "🏠", keys: ["pot", "broom", "washer", "dish", "trash", "cart", "home", "lamp", "key", "bag", "gift", "camera"] },
  { id: "food", label: "🍰", keys: ["coffee", "tea", "pizza", "cake", "icecream", "burger", "bread"] },
  { id: "nature", label: "🌳", keys: ["plant", "leaf", "flower", "tree", "umbrella", "rainbow", "snow", "star", "sparkle"] },
  { id: "pet", label: "🐾", keys: ["petbrush", "catbrush", "dogbrush", "petbath", "yarn", "bone", "frisbee", "leash", "bowl", "litter", "comb", "clipper", "vet", "paw", "cat", "dog", "fish", "bird"] },
  { id: "fun", label: "🎮", keys: ["game", "movie", "headphones", "guitar", "dice", "puzzle", "balloon", "mic"] },
  { id: "go", label: "✈️", keys: ["plane", "car", "bus", "tent", "suitcase", "coin", "wallet", "piggy"] },
  { id: "travel", label: "🧳", keys: ["passport", "map", "globe", "beach", "hotel", "ticket", "train", "ship", "campfire", "museum", "panda", "plane", "car", "bus", "suitcase", "tent", "camera", "mountain"] },
  { id: "shop", label: "🛍️", keys: ["shopping", "shopbag", "mall", "handbag", "dress", "tag", "lipstick", "sunglasses", "shoe", "cart", "gift", "wallet"] },
  { id: "leisure", label: "🎡", keys: ["ferris", "popcorn", "movie", "game", "arcade", "bowling", "billiards", "theater", "mic", "kite", "spa", "bbq", "hotpot", "picnic", "fishing", "guitar", "dice"] },
  { id: "clean", label: "🧹", keys: ["mop", "vacuum", "bucket", "spray", "sponge", "gloves", "laundry", "iron", "duster", "toilet", "broom", "washer", "dish", "trash"] },
  { id: "wash", label: "🪥", keys: ["toothbrush", "toothpaste", "soap", "bathtub", "faucet", "towel", "handwash", "shampoo", "razor", "floss", "shower", "tooth", "drop"] },
  { id: "care", label: "🧴", keys: ["cream", "lotion", "facemask", "sunscreen", "nailpolish", "hairdryer", "perfume", "lipbalm", "eyedrops", "makeupbrush", "cottonswab", "hairbrush", "handmirror", "lipstick", "pill", "clipper"] },
];
