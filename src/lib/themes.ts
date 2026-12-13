export type Motion = "float" | "rise" | "fall" | "drift" | "twinkle";
export type Scene = "none" | "waves" | "hills" | "sun" | "moon";

export interface Theme {
  id: string;
  name: string;
  emoji: string;
  paper: string; // 页面底色
  cream: string; // 导航底色
  bar: string; // 顶栏/强调色
  dot: string; // 底纹圆点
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
    blobs: ["#ffb3a8", "#ffe27a", "#a8e8ff"],
    motion: "float", glyphs: ["⭐", "🔵", "🟡", "🔴", "✨", "🟣", "💛"], scene: "none", count: 14,
  },
  {
    id: "ocean", name: "海洋", emoji: "🌊",
    paper: "#e8f7ff", cream: "#cdeeff", bar: "#55b8ff", dot: "#b6dcf0",
    blobs: ["#8fd3ff", "#b9f2ea", "#c9d4ff"],
    motion: "rise", glyphs: ["🫧", "🫧", "🐠", "🐚", "🫧", "🐟", "🦀"], scene: "waves", count: 16,
  },
  {
    id: "forest", name: "森林", emoji: "🌿",
    paper: "#f0fae0", cream: "#dcf3c4", bar: "#8bd450", dot: "#c6e2a0",
    blobs: ["#b8ec8a", "#fff0a0", "#9fe6c8"],
    motion: "fall", glyphs: ["🍃", "🍂", "🍀", "🌱", "🐞", "🍃", "🦋"], scene: "hills", count: 14,
  },
  {
    id: "sunset", name: "晚霞", emoji: "🌇",
    paper: "#fff0e4", cream: "#ffdcc2", bar: "#ff9f43", dot: "#f2cfae",
    blobs: ["#ffb199", "#ffd98a", "#ffa6d0"],
    motion: "drift", glyphs: ["☁️", "☁️", "🕊️", "☁️", "🎈"], scene: "sun", count: 9,
  },
  {
    id: "sakura", name: "樱花", emoji: "🌸",
    paper: "#fff0f6", cream: "#ffdcec", bar: "#ff8fc7", dot: "#f3c6dc",
    blobs: ["#ffc2de", "#ffe1ef", "#e4ccff"],
    motion: "fall", glyphs: ["🌸", "🌸", "🌷", "💮", "🌸", "🎀"], scene: "none", count: 16,
  },
  {
    id: "night", name: "星夜", emoji: "🌙",
    paper: "#ebe6ff", cream: "#d8d0ff", bar: "#a78bfa", dot: "#c9bff0",
    blobs: ["#b9a8ff", "#8fb8ff", "#e0b6ff"],
    motion: "twinkle", glyphs: ["⭐", "✨", "🌟", "💫", "⭐", "✨"], scene: "moon", count: 20,
  },
];

export const themeOf = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];
