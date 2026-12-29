export type Motion = "float" | "rise" | "fall" | "drift" | "twinkle";
export type Scene = "none" | "waves" | "hills" | "sun" | "moon" | "rainbow" | "branch";
export type Pattern = "polka" | "waves" | "leaves" | "stripes" | "petals" | "stars";
export type ParticleKind = "candy" | "ocean" | "forest" | "sunset" | "sakura" | "night";

export interface CustomThemeCfg {
  color: string;
  base: string;
  v: string[];
}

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
  particle: ParticleKind;
  scene: Scene;
  count: number;
  /** 自定义主题借用哪套内置图标 */
  icon?: string;
}

export const THEMES: Theme[] = [
  {
    id: "candy", name: "糖果", emoji: "🍭",
    paper: "#fffaf0", cream: "#fff2d6", bar: "#ffd23f", dot: "#ead7a8",
    tint: "#ffebc2", pattern: "polka",
    blobs: ["#ffc1b6", "#ffe794", "#b8ebff"],
    motion: "float", particle: "candy", scene: "rainbow", count: 11,
  },
  {
    id: "ocean", name: "海洋", emoji: "🌊",
    paper: "#eef9ff", cream: "#d7f1ff", bar: "#55b8ff", dot: "#b8dff4",
    tint: "#d0eeff", pattern: "waves",
    blobs: ["#9ad8ff", "#baf2eb", "#ccd8ff"],
    motion: "rise", particle: "ocean", scene: "waves", count: 12,
  },
  {
    id: "forest", name: "森林", emoji: "🌿",
    paper: "#f3fbe8", cream: "#dff3cb", bar: "#82cf4c", dot: "#c6e1a7",
    tint: "#d9f0be", pattern: "leaves",
    blobs: ["#bee896", "#fff2ae", "#a7e8cb"],
    motion: "fall", particle: "forest", scene: "hills", count: 11,
  },
  {
    id: "sunset", name: "晚霞", emoji: "🌇",
    paper: "#fff3eb", cream: "#ffe2ce", bar: "#ff9d4d", dot: "#f1ccb4",
    tint: "#ffd4c2", pattern: "stripes",
    blobs: ["#ffb7a3", "#ffe09e", "#ffb6d5"],
    motion: "drift", particle: "sunset", scene: "sun", count: 8,
  },
  {
    id: "sakura", name: "樱花", emoji: "🌸",
    paper: "#fff4f8", cream: "#ffe2ee", bar: "#ff8fc7", dot: "#f2c9de",
    tint: "#ffdbe9", pattern: "petals",
    blobs: ["#ffc8e2", "#ffe4f1", "#e6d2ff"],
    motion: "fall", particle: "sakura", scene: "branch", count: 12,
  },
  {
    id: "night", name: "星夜", emoji: "🌙",
    paper: "#f1edff", cream: "#e1d9ff", bar: "#a78bfa", dot: "#cdc3f2",
    tint: "#d9d0ff", pattern: "stars",
    blobs: ["#c4b5ff", "#a4c6ff", "#e6c4ff"],
    motion: "twinkle", particle: "night", scene: "moon", count: 15,
  },
];

const HEX = /^#[0-9a-f]{6}$/i;
const mix = (a: string, b: string, w: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - w) + parseInt(b.slice(i, i + 2), 16) * w).toString(16).padStart(2, "0")).join("");

/** 由应援色推出整套浅色调;深色会自动提亮,保证黑字可读。v = [paper, cream, bar, dot, tint](layout.tsx 首帧脚本直接读) */
export function makeCustom(color: string, base: string): CustomThemeCfg {
  const c = HEX.test(color) ? color.toLowerCase() : "#2ec4b6";
  const lum = [1, 3, 5].reduce((s, i, k) => s + parseInt(c.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0);
  const bar = lum < 140 ? mix(c, "#ffffff", Math.min(0.65, (140 - lum) / 140 + 0.15)) : c;
  return { color: c, base, v: [mix("#ffffff", bar, 0.07), mix("#ffffff", bar, 0.2), bar, mix("#ffffff", bar, 0.42), mix("#ffffff", bar, 0.25)] };
}

let custom: CustomThemeCfg | undefined;
let customTheme: Theme | undefined;
export function setCustomTheme(cfg: CustomThemeCfg | undefined) {
  if (cfg === custom) return;
  custom = cfg;
  customTheme = undefined;
  if (!cfg || !Array.isArray(cfg.v) || cfg.v.length !== 5 || !cfg.v.every((x) => HEX.test(x))) return;
  const b = THEMES.find((t) => t.id === cfg.base) ?? THEMES[0];
  const [paper, cream, bar, dot, tint] = cfg.v;
  customTheme = { ...b, id: "custom", name: "我的", paper, cream, bar, dot, tint, icon: b.id, blobs: [mix("#ffffff", bar, 0.45), mix("#ffffff", bar, 0.3), dot] };
}

export const themeOf = (id: string): Theme => (id === "custom" && customTheme) || (THEMES.find((t) => t.id === id) ?? THEMES[0]);

/* ───────── 底纹：每个主题一张细腻轻印 SVG 平铺图（颜色取自主题） ───────── */

const enc = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const svg = (w: number, body: string) =>
  `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${w}' viewBox='0 0 ${w} ${w}'><g opacity='0.78'>${body}</g></svg>`;

function flower(cx: number, cy: number, r: number, pr: number, fill: string, core: string) {
  let out = "";
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * (Math.PI / 180);
    out += `<circle cx='${(cx + Math.cos(a) * r).toFixed(2)}' cy='${(cy + Math.sin(a) * r).toFixed(2)}' r='${pr}' fill='${fill}'/>`;
  }
  return out + `<circle cx='${cx}' cy='${cy}' r='${(pr * 0.55).toFixed(2)}' fill='${core}'/>`;
}

const star4 = (x: number, y: number, r: number, fill: string) =>
  `<path d='M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z' fill='${fill}'/>`;

export function patternOf(t: Theme): { image: string; size: number } {
  const d = t.dot;
  const b = t.bar;
  switch (t.pattern) {
    case "waves": {
      const row = (y: number, x0: number) =>
        `<path d='M${x0} ${y} q6 -6 12 0 t12 0 t12 0 t12 0 t12 0 t12 0' fill='none' stroke='${d}' stroke-width='1.8' stroke-linecap='round'/>`;
      return { image: enc(svg(48, row(8, -12) + row(32, 0) + `<circle cx='40' cy='20' r='1.5' fill='${b}' fill-opacity='.38'/>`)), size: 48 };
    }
    case "leaves":
      return {
        image: enc(
          svg(
            44,
            `<ellipse cx='11' cy='11' rx='5.6' ry='2.5' transform='rotate(-38 11 11)' fill='${d}'/><path d='M7.5 14.5L14.5 7.5' stroke='${b}' stroke-opacity='.45' stroke-width='1' />` +
              `<ellipse cx='33' cy='33' rx='5.6' ry='2.5' transform='rotate(38 33 33)' fill='${d}'/><circle cx='33' cy='10' r='1.6' fill='${b}' fill-opacity='.42'/><circle cx='9' cy='34' r='1.3' fill='${b}' fill-opacity='.42'/>`
          )
        ),
        size: 44,
      };
    case "stripes":
      return {
        image: enc(svg(30, `<path d='M-4 4L4 -4M-4 34L34 -4M26 34L34 26' stroke='${d}' stroke-width='2.4' stroke-linecap='round' fill='none'/><circle cx='22' cy='22' r='1.6' fill='${b}' fill-opacity='.42'/>`)),
        size: 30,
      };
    case "petals":
      return { image: enc(svg(52, flower(13, 13, 3.8, 2.4, d, b) + flower(39, 39, 2.8, 1.8, d, b) + `<circle cx='39' cy='10' r='1.2' fill='${d}'/><circle cx='10' cy='41' r='1.2' fill='${d}'/>`)), size: 52 };
    case "stars":
      return {
        image: enc(svg(56, star4(14, 14, 4.8, d) + star4(42, 40, 3.4, d) + `<circle cx='40' cy='12' r='1.3' fill='${b}' fill-opacity='.55'/><circle cx='12' cy='44' r='1.1' fill='${b}' fill-opacity='.55'/><circle cx='28' cy='28' r='0.9' fill='${d}'/>`)),
        size: 56,
      };
    default:
      return { image: enc(svg(26, `<circle cx='6.5' cy='6.5' r='1.8' fill='${d}'/><circle cx='19.5' cy='19.5' r='1.2' fill='${b}' fill-opacity='.35'/>`)), size: 26 };
  }
}
