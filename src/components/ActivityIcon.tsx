import { useId, type ReactNode } from "react";
import type { IconSpec } from "@/types";
import { MORE } from "@/lib/doodles";
import { REFINED } from "@/lib/doodles2";
import { PETS } from "@/lib/doodlesPets";
import { LEISURE } from "@/lib/doodlesLeisure";
import { CARE } from "@/lib/doodlesCare";

const INK = "#2b2a33";

const D: Record<string, (c: string) => ReactNode> = {
  run: (c) => (
    <>
      <path d="M6 32c0-3 1-5 3-7l2-10h6l1 5c2 2 5 3 9 4l9 3c2 1 3 2 3 4v3H6z" fill={c} />
      <path d="M6 38h36M17 20l3 2M20 17l3 2M11 22h6" />
      <path d="M31 28l2 2M35 29l2 2" stroke="#fff" />
    </>
  ),
  book: (c) => (
    <>
      <path d="M24 12c-4-3-10-4-16-3v27c6-1 12 0 16 3 4-3 10-4 16-3V9c-6-1-12 0-16 3z" fill={c} />
      <path d="M24 12v27M13 17h6M13 23h6M29 17h6M29 23h6" />
    </>
  ),
  dumbbell: (c) => (
    <>
      <rect x="4" y="18" width="6" height="12" rx="2" fill={c} />
      <rect x="10" y="13" width="6" height="22" rx="2" fill={c} />
      <rect x="32" y="13" width="6" height="22" rx="2" fill={c} />
      <rect x="38" y="18" width="6" height="12" rx="2" fill={c} />
      <path d="M16 24h16" />
    </>
  ),
  drop: (c) => (
    <>
      <path d="M24 6c6 8 11 14 11 21a11 11 0 0 1-22 0c0-7 5-13 11-21z" fill={c} />
      <path d="M18 28c0 3 2 5 4 5" stroke="#fff" />
    </>
  ),
  coffee: (c) => (
    <>
      <path d="M9 18h26v10a10 10 0 0 1-10 10h-6A10 10 0 0 1 9 28z" fill={c} />
      <path d="M35 21h3a4 4 0 0 1 0 8h-4M6 42h32" />
      <path d="M16 6c-2 3 2 4 0 7M23 6c-2 3 2 4 0 7M30 6c-2 3 2 4 0 7" />
    </>
  ),
  bike: (c) => (
    <>
      <circle cx="11" cy="31" r="8" fill="#fff" />
      <circle cx="37" cy="31" r="8" fill="#fff" />
      <path d="M11 31 19 15h11l7 16M19 15l9 16M16 11h6M28 10h6" />
      <circle cx="28" cy="31" r="3" fill={c} />
    </>
  ),
  music: (c) => (
    <>
      <path d="M18 34V12l20-4v22" />
      <path d="M18 12l20-4v8l-20 4z" fill={c} />
      <circle cx="13" cy="35" r="5.5" fill={c} />
      <circle cx="33" cy="31" r="5.5" fill={c} />
    </>
  ),
  palette: (c) => (
    <>
      <path d="M24 7C13 7 6 15 6 24s8 17 17 17c4 0 5-3 3-6s0-6 4-6h6c5 0 7-3 7-7C43 14 35 7 24 7z" fill={c} />
      <circle cx="15" cy="23" r="2.6" fill="#fff" />
      <circle cx="22" cy="15" r="2.6" fill="#fff" />
      <circle cx="32" cy="16" r="2.6" fill="#fff" />
    </>
  ),
  game: (c) => (
    <>
      <rect x="4" y="14" width="40" height="22" rx="11" fill={c} />
      <path d="M15 21v8M11 25h8" />
      <circle cx="31" cy="23" r="2.2" fill="#fff" />
      <circle cx="36.5" cy="27.5" r="2.2" fill="#fff" />
    </>
  ),
  moon: (c) => (
    <>
      <path d="M31 8a17 17 0 1 0 10 25A14 14 0 0 1 31 8z" fill={c} />
      <path d="M38 8v6M35 11h6M42 20v4M40 22h4" />
    </>
  ),
  sun: (c) => (
    <>
      <circle cx="24" cy="24" r="9" fill={c} />
      <path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5 14 34M34 14l3.5-3.5" />
    </>
  ),
  heart: (c) => <path d="M24 41S6 30 6 17a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 13-18 24-18 24z" fill={c} />,
  star: (c) => <path d="m24 6 5.5 11.5 12.5 1.8-9 8.8 2.1 12.4L24 34.6l-11.1 5.9L15 28.1 6 19.3l12.5-1.8z" fill={c} />,
  pot: (c) => (
    <>
      <path d="M19 6c-2 2 2 3 0 5M29 6c-2 2 2 3 0 5" strokeWidth="2.200" />
      <path d="M8 23h32v9a10 10 0 0 1-10 10H18A10 10 0 0 1 8 32z" fill={c} />
      <path d="M10 23c0-6 6-9 14-9s14 3 14 9z" fill="#fff" />
      <circle cx="24" cy="13" r="2.800" fill={c} />
      <path d="M4 27h4M40 27h4" strokeWidth="3.400" />
      <circle cx="19" cy="31" r="1.600" fill={INK} stroke="none" />
      <circle cx="29" cy="31" r="1.600" fill={INK} stroke="none" />
      <path d="M21.500 34.500q2.500 2.500 5 0" strokeWidth="1.800" />
      <path d="M13 35h2.500M32.500 35H35" stroke="#ff7a9c" strokeWidth="3" />
    </>
  ),
  plant: (c) => (
    <>
      <path d="M14 30h20l-3 12H17z" fill={c} />
      <path d="M24 30V17" />
      <path d="M24 22c-8 0-12-5-12-12 8 0 12 4 12 12z" fill="#7ddc8a" />
      <path d="M24 18c0-6 4-10 11-10 0 6-4 10-11 10z" fill="#7ddc8a" />
    </>
  ),
  sparkle: (c) => (
    <>
      <path d="M20 6c1 9 5 13 14 14-9 1-13 5-14 14-1-9-5-13-14-14 9-1 13-5 14-14z" fill={c} />
      <path d="M36 28c.5 4 2 6 6 6.5-4 .5-5.5 2.5-6 6.5-.5-4-2-6-6-6.5 4-.5 5.5-2.5 6-6.5z" fill="#fff" />
    </>
  ),
  paw: (c) => (
    <>
      <ellipse cx="24" cy="31" rx="10" ry="8" fill={c} />
      <ellipse cx="10" cy="22" rx="4" ry="5" fill={c} />
      <ellipse cx="19" cy="13" rx="4" ry="5.5" fill={c} />
      <ellipse cx="29" cy="13" rx="4" ry="5.5" fill={c} />
      <ellipse cx="38" cy="22" rx="4" ry="5" fill={c} />
    </>
  ),
  camera: (c) => (
    <>
      <rect x="5" y="14" width="38" height="26" rx="6" fill={c} />
      <path d="m16 14 3-6h10l3 6" />
      <circle cx="24" cy="27" r="8" fill="#fff" />
      <circle cx="24" cy="27" r="3.5" fill={INK} />
    </>
  ),
  laptop: (c) => (
    <>
      <rect x="9" y="9" width="30" height="22" rx="3" fill={c} />
      <path d="M4 38h40l-4-7H8z" fill="#fff" />
      <path d="m19 17-4 3 4 3M29 17l4 3-4 3" stroke="#fff" />
    </>
  ),
  leaf: (c) => (
    <>
      <path d="M8 38C6 20 16 8 40 8c0 24-12 34-28 30z" fill={c} />
      <path d="M8 41c8-12 16-18 24-24" />
    </>
  ),
  pill: (c) => (
    <g transform="rotate(-40 24 24)">
      <rect x="5" y="15" width="38" height="18" rx="9" fill="#fff" />
      <path d="M24 15h10a9 9 0 0 1 0 18H24z" fill={c} />
      <path d="M24 15v18" />
    </g>
  ),
  bag: (c) => (
    <>
      <path d="M8 16h32l-2 25H10z" fill={c} />
      <path d="M17 21v-5a7 7 0 0 1 14 0v5" />
    </>
  ),
  ball: (c) => (
    <>
      <circle cx="24" cy="24" r="17" fill={c} />
      <path d="M7 24h34M24 7v34M12 11c6 6 6 20 0 26M36 11c-6 6-6 20 0 26" />
    </>
  ),
  waves: (c) => (
    <>
      <circle cx="37" cy="11" r="6.500" fill="#ffd23f" />
      <path d="M4 34C5 19 15 10 26 12.500c7 1.800 8 9.500 3 12-3.500 1.700-7-.500-6-3.500-5 2-5 10 3 12 6 1.500 12-1 18-5v13a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill={c} />
      <path d="M10 27c1.500-5 5-8 10-9M10 38c3-2 5-2 8 0s5 2 8 0 5-2 8 0" stroke="#fff" />
    </>
  ),
  pen: (c) => (
    <>
      <path d="m8 40 3-10L32 9l7 7-21 21z" fill={c} />
      <path d="m28 13 7 7M11 30l7 7" />
    </>
  ),
  phone: (c) => (
    <>
      <rect x="13" y="5" width="22" height="38" rx="5" fill={c} />
      <rect x="17" y="10" width="14" height="22" rx="2" fill="#fff" />
      <path d="M21 37h6" />
    </>
  ),
  gift: (c) => (
    <>
      <rect x="7" y="20" width="34" height="21" rx="3" fill={c} />
      <rect x="5" y="14" width="38" height="8" rx="3" fill="#fff" />
      <path d="M24 14v27M24 14c-4-8-12-6-9-2s9 2 9 2zM24 14c4-8 12-6 9-2s-9 2-9 2z" />
    </>
  ),
};

/** 十六进制颜色按权重混合(非 #rrggbb 原样返回) */
function mix(hex: string, to: string, w: number) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - w) + ((b >> s) & 255) * w);
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

export function ActivityIcon({ icon, color, size = 40, sw = 2.6 }: { icon: IconSpec; color: string; size?: number; sw?: number }) {
  const gid = "ag" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (icon.t === "img") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 本地/data URL,静态导出不走图片优化
      <img
        src={icon.v}
        alt=""
        draggable={false}
        style={{ width: size, height: size, objectFit: "contain" }}
        className="pointer-events-none"
      />
    );
  }
  if (icon.t === "emoji") {
    return (
      <span
        style={{ fontSize: size * 0.82, lineHeight: 1, width: size, height: size }}
        className="pointer-events-none inline-flex items-center justify-center"
      >
        {icon.v}
      </span>
    );
  }
  const draw = REFINED[icon.v] ?? D[icon.v] ?? MORE[icon.v] ?? PETS[icon.v] ?? LEISURE[icon.v] ?? CARE[icon.v] ?? D.star;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke={INK}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none"
      aria-hidden
    >
      {/* M32:所有涂鸦共用的“软糖”立体上色(顶部提亮、底部压深);userSpaceOnUse 让描边线条也能正常着色 */}
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="42">
          <stop offset="0" stopColor={mix(color, "#ffffff", 0.45)} />
          <stop offset="0.55" stopColor={color} />
          <stop offset="1" stopColor={mix(color, "#2b2a33", 0.14)} />
        </linearGradient>
      </defs>
      {draw(`url(#${gid})`)}
    </svg>
  );
}
