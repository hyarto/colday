import type { ReactNode } from "react";
import { ActivityIcon } from "@/components/ActivityIcon";
import { CatIcon } from "./CatIcon";
import { CuteFace } from "./CuteFace";
import { WeatherScene, type SkyKind } from "./WeatherArt";

/**
 * M34:界面里的装饰性小图标一律用手绘版,代替各平台长得不一样的系统 emoji。
 * 仍按 emoji 字符索引(toast / Empty / 分组标签等现有调用方传的就是字符),没有画过的原样显示。
 * 用户自己选的 emoji 活动图标不走这里。
 */
const INK = "#2b2a33";

/** 复用现成涂鸦:emoji → [涂鸦 key, 主色] */
const DOODLE: Record<string, [string, string]> = {
  "✏": ["pen", "#ffd23f"],
  "💰": ["wallet", "#ff8fc7"],
  "📷": ["camera", "#55b8ff"],
  "📸": ["camera", "#ff8fc7"],
  "🎨": ["palette", "#ffd23f"],
  "📅": ["calendar", "#ff7a70"],
  "🎲": ["dice", "#a78bfa"],
  "💧": ["drop", "#55b8ff"],
  "☔": ["umbrella", "#a78bfa"],
  "🗑": ["trash", "#4ed8a8"],
  "👗": ["dress", "#ff8fc7"],
  "🌱": ["plant", "#55b8ff"],
  "✨": ["sparkle", "#ffd23f"],
  "🎉": ["balloon", "#ff7a70"],
  "🚀": ["plane", "#55b8ff"],
  "👀": ["glasses", "#55b8ff"],
  "🎞": ["movie", "#a78bfa"],
  "🎁": ["gift", "#ff8fc7"],
  "📦": ["gift", "#ffd23f"],
  "🪣": ["bucket", "#55b8ff"],
  "🪞": ["handmirror", "#a78bfa"],
  "🌐": ["globe", "#55b8ff"],
  "🔑": ["key", "#ffd23f"],
  "📥": ["bag", "#4ed8a8"],
  "😴": ["moon", "#a78bfa"],
  // 主题卡
  "🌊": ["waves", "#55b8ff"],
  "🌿": ["leaf", "#4ed8a8"],
  "🌸": ["flower", "#ff8fc7"],
  "🌙": ["moon", "#a78bfa"],
  "🌇": ["sun", "#ff9f43"],
  // 活动图标分组 / 模板分段
  "🏃": ["run", "#ff7a70"],
  "📚": ["book", "#ffd23f"],
  "💊": ["pill", "#ff7a70"],
  "🏠": ["home", "#ff8fc7"],
  "🍰": ["cake", "#ff8fc7"],
  "🌳": ["tree", "#4ed8a8"],
  "🐾": ["paw", "#a78bfa"],
  "🎮": ["game", "#4ed8a8"],
  "✈": ["plane", "#ff8fc7"],
  "🧳": ["suitcase", "#4ed8a8"],
  "🛍": ["shopping", "#ffd23f"],
  "🎡": ["ferris", "#ffd23f"],
  "🧹": ["broom", "#55b8ff"],
  "🪥": ["toothbrush", "#55b8ff"],
  "🧴": ["lotion", "#ff8fc7"],
};

const SKY: Record<string, SkyKind> = {
  "☀": "sun",
  "🌤": "partly",
  "⛅": "partly",
  "☁": "cloud",
  "🌫": "cloud",
  "🌦": "rain",
  "🌧": "rain",
  "🌨": "snow",
  "❄": "snow",
  "⛈": "storm",
};

/** 记账分类(toast 等处传的是分类 emoji) */
const CAT: Record<string, string> = { "🍜": "food", "🧋": "drink", "🚌": "move" };

/** 现有涂鸦里没有的:48×48,描边同全站 */
const EXTRA: Record<string, ReactNode> = {
  "🍭": (
    <>
      <path d="m27 27 14 16" strokeWidth="4.500" />
      <circle cx="20" cy="19" r="15" fill="#ff8fc7" />
      <path d="M20 19c0-3 5-3 5 1s-5 7-9 4-4-11 3-13 13 2 13 9" stroke="#fff" strokeWidth="3.500" />
    </>
  ),
  "🔔": (
    <>
      <path d="M10 34v-13a14 14 0 0 1 28 0v13l4 4H6z" fill="#ffd23f" />
      <path d="M19 42a5 5 0 0 0 10 0M24 7V4" />
      <CuteFace x={24} y={23} />
    </>
  ),
  "🔎": (
    <>
      <path d="m29 29 13 13" strokeWidth="6" />
      <circle cx="20" cy="20" r="14" fill="#bfe6ff" />
      <path d="M12 17c1-3 3-5 6-5" stroke="#fff" strokeWidth="3.500" />
    </>
  ),
  "🟢": <circle cx="24" cy="24" r="15" fill="#4ed8a8" />,
  "🚫": (
    <>
      <circle cx="24" cy="24" r="19" fill="#ffd9d4" />
      <path d="M11 11l26 26" stroke="#ff7a70" strokeWidth="6" />
    </>
  ),
  "📝": (
    <>
      <rect x="7" y="7" width="29" height="36" rx="6" fill="#fff" />
      <path d="M13 17h15M13 25h12M13 33h7" />
      <path d="m24 36 2-8L39 12l6 5-13 16z" fill="#ffd23f" />
    </>
  ),
  "📍": (
    <>
      <path d="M24 4C15 4 9 10.500 9 19c0 10 15 25 15 25s15-15 15-25c0-8.500-6-15-15-15z" fill="#ff7a70" />
      <circle cx="24" cy="19" r="6.500" fill="#fff" />
    </>
  ),
  "🌡": (
    <>
      <path d="M18 28V11a6 6 0 0 1 12 0v17a10.500 10.500 0 1 1-12 0z" fill="#fff" />
      <path d="M24 18v18" stroke="#ff7a70" strokeWidth="5" />
      <circle cx="24" cy="36" r="5" fill="#ff7a70" stroke="none" />
      <path d="M36 12h5M36 20h5" />
    </>
  ),
  "💨": (
    <>
      <path d="M5 17h23a6 6 0 1 0-6-7M5 27h32a6 6 0 1 1-6 7M5 37h13" stroke="#3b9eff" strokeWidth="4.500" />
    </>
  ),
  "🖼": (
    <>
      <rect x="5" y="8" width="38" height="32" rx="7" fill="#bfe6ff" />
      <path d="m6 35 11-12 8 9 6-6 11 11c-2 2-3 3-6 3H12c-3 0-5-2-6-5z" fill="#4ed8a8" />
      <circle cx="32" cy="17" r="4" fill="#ffd23f" />
    </>
  ),
  "😀": (
    <>
      <circle cx="24" cy="24" r="19" fill="#ffd23f" />
      <CuteFace x={24} y={23} s={1.5} />
    </>
  ),
  "⚠": (
    <>
      <path d="M20 8c2-3.500 6-3.500 8 0l16 29c2 3.500 0 6-4 6H8c-4 0-6-2.500-4-6z" fill="#ffd23f" />
      <path d="M24 16v12" strokeWidth="4.500" />
      <circle cx="24" cy="35.500" r="2.600" fill={INK} stroke="none" />
    </>
  ),
  "🔥": (
    <>
      <path d="M25 4c2 10 15 14 15 26a16 14.500 0 0 1-32 0c0-6 3-10 7-13 0 4 2 6 4 6-1-8 2-14 6-19z" fill="#ff9f43" />
      <CuteFace x={24} y={32} />
    </>
  ),
  "🫧": (
    <>
      <circle cx="19" cy="27" r="14" fill="#bfe6ff" />
      <circle cx="36" cy="13" r="8" fill="#ffd3ea" />
      <circle cx="39" cy="35" r="4.500" fill="#d8ccff" />
      <path d="M11 23c1-3 4-6 7-6" stroke="#fff" strokeWidth="3.500" />
    </>
  ),
  "⏳": (
    <>
      <path d="M13 7h22c0 10-6 13-8 17 2 4 8 7 8 17H13c0-10 6-13 8-17-2-4-8-7-8-17z" fill="#fff" />
      <path d="M18 14h12l-6 7zM17 39c2-8 12-8 14 0z" fill="#ffd23f" stroke="none" />
      <path d="M9 6h30M9 42h30" strokeWidth="4" />
    </>
  ),
  "✅": (
    <>
      <circle cx="24" cy="24" r="19" fill="#4ed8a8" />
      <path d="m14 25 7 7 13-15" stroke="#fff" strokeWidth="5.500" />
    </>
  ),
  "📴": (
    <>
      <path d="M12 37a9 9 0 0 1 1-18 13 13 0 0 1 24-2 10 10 0 0 1 2 20z" fill="#dce8f8" />
      <path d="M8 7l33 36" stroke="#ff7a70" strokeWidth="4.500" />
    </>
  ),
  "🙈": (
    <>
      <circle cx="24" cy="24" r="19" fill="#c9b8ff" />
      <path d="M14 20q3 3 6 0M28 20q3 3 6 0M18 34q6-5 12 0" />
    </>
  ),
};

export function Doo({ e, size = 16, className = "" }: { e: string; size?: number; className?: string }) {
  const k = e.replace(/\uFE0F/g, "");
  const cls = `pointer-events-none inline-flex shrink-0 items-center justify-center align-[-0.2em] ${className}`;
  const doodle = DOODLE[k];
  const sky = SKY[k];
  const extra = EXTRA[k];
  const cat = CAT[k];
  if (!doodle && !sky && !extra && !cat) return <span className={cls}>{e}</span>;
  return (
    <span className={`${cls} ${sky ? "wx-still" : ""}`} style={{ width: size, height: size }} aria-hidden>
      {doodle ? (
        <ActivityIcon icon={{ t: "doodle", v: doodle[0] }} color={doodle[1]} size={size} sw={size < 28 ? 3.6 : 2.8} />
      ) : cat ? (
        <CatIcon id={cat} size={size} />
      ) : sky ? (
        <span className="flex shrink-0" style={{ margin: -size * 0.15 }}>
          <WeatherScene kind={sky} size={size * 1.3} />
        </span>
      ) : (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {extra}
        </svg>
      )}
    </span>
  );
}

/** 画作总览脚本用 */
export const DOO_KEYS = [...Object.keys(DOODLE), ...Object.keys(SKY), ...Object.keys(EXTRA), ...Object.keys(CAT)];
