export type Motion = "float" | "rise" | "fall" | "drift" | "twinkle";
export type Scene = "none" | "waves" | "hills" | "sun" | "moon" | "rainbow" | "branch";
export type Pattern = "polka" | "waves" | "leaves" | "stripes" | "petals" | "stars";

export interface Theme {
  id: string;
  name: string;
  emoji: string;
  paper: string; // 页面底色
  cream: string; // 导航底色
  bar: string; // 顶栏/强调色
  dot: string; // 底纹主色
  tint: string; // 页面底部渐变色（与 paper 组成上下渐变）
  pattern: Pattern;
  blobs: [string, string, string];
  motion: Motion;
  glyphs: string[];
  scene: Scene;
  count: number;
}

export const THEMES: Theme[] = [
  {
    id: "candy", name: "糖果", emoji: "🍭",
    paper: "#fff8e8", cream: "#fff1cc", bar: "#ffd23f", dot: "#ecd9a6",
    tint: "#ffe9b8", pattern: "polka",
    blobs: ["#ffb3a8", "#ffe27a", "#a8e8ff"],
    motion: "float", glyphs: ["⭐", "🔵", "🟡", "🔴", "✨", "🟣", "💛"], scene: "rainbow", count: 14,
  },
  {
    id: "ocean", name: "海洋", emoji: "🌊",
    paper: "#e8f7ff", cream: "#cdeeff", bar: "#55b8ff", dot: "#b6dcf0",
    tint: "#c8ecff", pattern: "waves",
    blobs: ["#8fd3ff", "#b9f2ea", "#c9d4ff"],
    motion: "rise", glyphs: ["🫧", "🫧", "🐠", "🐚", "🫧", "🐟", "🦀"], scene: "waves", count: 16,
  },
  {
    id: "forest", name: "森林", emoji: "🌿",
    paper: "#f0fae0", cream: "#dcf3c4", bar: "#8bd450", dot: "#c6e2a0",
    tint: "#d8f0b4", pattern: "leaves",
    blobs: ["#b8ec8a", "#fff0a0", "#9fe6c8"],
    motion: "fall", glyphs: ["🍃", "🍂", "🍀", "🌱", "🐞", "🍃", "🦋"], scene: "hills", count: 14,
  },
  {
    id: "sunset", name: "晚霞", emoji: "🌇",
    paper: "#fff0e4", cream: "#ffdcc2", bar: "#ff9f43", dot: "#f2cfae",
    tint: "#ffd2b0", pattern: "stripes",
    blobs: ["#ffb199", "#ffd98a", "#ffa6d0"],
    motion: "drift", glyphs: ["☁️", "☁️", "🕊️", "☁️", "🎈"], scene: "sun", count: 9,
  },
  {
    id: "sakura", name: "樱花", emoji: "🌸",
    paper: "#fff0f6", cream: "#ffdcec", bar: "#ff8fc7", dot: "#f3c6dc",
    tint: "#ffd6ea", pattern: "petals",
    blobs: ["#ffc2de", "#ffe1ef", "#e4ccff"],
    motion: "fall", glyphs: ["🌸", "🌸", "🌷", "💮", "🌸", "🎀"], scene: "branch", count: 16,
  },
  {
    id: "night", name: "星夜", emoji: "🌙",
    paper: "#ebe6ff", cream: "#d8d0ff", bar: "#a78bfa", dot: "#c9bff0",
    tint: "#d2c8ff", pattern: "stars",
    blobs: ["#b9a8ff", "#8fb8ff", "#e0b6ff"],
    motion: "twinkle", glyphs: ["⭐", "✨", "🌟", "💫", "⭐", "✨"], scene: "moon", count: 20,
  },
];

export const themeOf = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

/* ───────── 底纹：每个主题一张 SVG 平铺图（颜色取自主题） ───────── */

const enc = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const svg = (w: number, body: string) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}' viewBox='0 0 ${w} ${w}'>${body}</svg>`;

function flower(cx: number, cy: number, r: number, pr: number, fill: string, core: string) {
  let out = "";
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * (Math.PI / 180);
    out += `<circle cx='${(cx + Math.cos(a) * r).toFixed(2)}' cy='${(cy + Math.sin(a) * r).toFixed(2)}' r='${pr}' fill='${fill}'/>`;
  }
  return out + `<circle cx='${cx}' cy='${cy}' r='${(pr * 0.55).toFixed(2)}' fill='${core}'/>`;
}

const star4 = (x: number, y: number, r: number, fill: string) =>
  `<path d='M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}Z' fill='${fill}'/>`;

export function patternOf(t: Theme): { image: string; size: number } {
  const d = t.dot;
  const b = t.bar;
  switch (t.pattern) {
    case "waves": {
      const row = (y: number, x0: number) =>
        `<path d='M${x0} ${y} q6 -7 12 0 t12 0 t12 0 t12 0 t12 0 t12 0' fill='none' stroke='${d}' stroke-width='2' stroke-linecap='round'/>`;
      return { image: enc(svg(48, row(8, -12) + row(32, 0) + `<circle cx='40' cy='20' r='1.6' fill='${b}' fill-opacity='.45'/>`)), size: 48 };
    }
    case "leaves":
      return {
        image: enc(
          svg(
            44,
            `<ellipse cx='11' cy='11' rx='6' ry='2.8' transform='rotate(-38 11 11)' fill='${d}'/><path d='M7 15L15 7' stroke='${b}' stroke-opacity='.55' stroke-width='1' />` +
              `<ellipse cx='33' cy='33' rx='6' ry='2.8' transform='rotate(38 33 33)' fill='${d}'/><circle cx='33' cy='10' r='1.8' fill='${b}' fill-opacity='.5'/><circle cx='9' cy='34' r='1.4' fill='${b}' fill-opacity='.5'/>`
          )
        ),
        size: 44,
      };
    case "stripes":
      return {
        image: enc(svg(30, `<path d='M-4 4L4 -4M-4 34L34 -4M26 34L34 26' stroke='${d}' stroke-width='3' stroke-linecap='round' fill='none'/><circle cx='22' cy='22' r='1.8' fill='${b}' fill-opacity='.5'/>`)),
        size: 30,
      };
    case "petals":
      return { image: enc(svg(52, flower(13, 13, 4, 2.6, d, b) + flower(39, 39, 3, 1.9, d, b) + `<circle cx='39' cy='10' r='1.3' fill='${d}'/><circle cx='10' cy='41' r='1.3' fill='${d}'/>`)), size: 52 };
    case "stars":
      return {
        image: enc(svg(56, star4(14, 14, 5, d) + star4(42, 40, 3.5, d) + `<circle cx='40' cy='12' r='1.4' fill='${b}' fill-opacity='.7'/><circle cx='12' cy='44' r='1.2' fill='${b}' fill-opacity='.7'/><circle cx='28' cy='28' r='1' fill='${d}'/>`)),
        size: 56,
      };
    default:
      return { image: enc(svg(26, `<circle cx='6.5' cy='6.5' r='2' fill='${d}'/><circle cx='19.5' cy='19.5' r='1.3' fill='${b}' fill-opacity='.4'/>`)), size: 26 };
  }
}
