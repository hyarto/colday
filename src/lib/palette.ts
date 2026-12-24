/**
 * 活动颜色工具(M17)—— 纯函数,不依赖 React / DOM,可直接用 node --experimental-strip-types 自测。
 *
 * 兼容性约定:
 * - 数据里仍然只存 `Activity.color: string`;全站有很多地方会给它拼透明度后缀(`color + "30"`),
 *   所以存储格式固定为小写 `#rrggbb`。旧数据本来就是这个格式;如果读到别的写法(#abc、大写、非法值),
 *   由 `fixActivityColors` 在读取/合并时规范化,不需要数据迁移、不改 `updatedAt`。
 */

/** 原有的 10 个颜色(顺序不要动:旧版按 index 轮转分配) */
export const BASE_COLORS = [
  "#ff7a70", // coral
  "#ff9f43", // tang
  "#ffd23f", // sun
  "#4ed8a8", // mint
  "#55b8ff", // sky
  "#a78bfa", // grape
  "#ff8fc7", // bubble
  "#8bd450", // lime
  "#2fc7c7", // teal
  "#b48a6a", // cocoa
];

/** M17 新增的 14 个颜色(与原色相错开) */
export const EXTRA_COLORS = [
  "#e8505b", // cherry
  "#ff6f3c", // persimmon
  "#c9d94a", // pear
  "#3fcf6e", // clover
  "#3d8bfd", // cobalt
  "#5b6cff", // indigo
  "#c77dff", // orchid
  "#e879f9", // fuchsia
  "#ff6fa5", // rose
  "#ffb4a2", // peach
  "#9bd1ff", // ice
  "#b5ead7", // pistachio
  "#9aa5b1", // slate
  "#8d6e63", // mocha
];

export const PALETTE: readonly string[] = [...BASE_COLORS, ...EXTRA_COLORS];

export const DEFAULT_COLOR = BASE_COLORS[4];
export const MAX_CUSTOM_COLORS = 12;

/** 规范化成小写 #rrggbb;接受 #rgb / rgb / #rrggbb;不合法返回 null */
export function normHex(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let s = input.trim().toLowerCase();
  if (s.startsWith("#")) s = s.slice(1);
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(s) ? "#" + s : null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = normHex(hex) ?? DEFAULT_COLOR;
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

/** 颜色偏深时返回 true(用于卡片底色上自动切换白色文字,保证对比度) */
export function isDarkColor(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.32;
}

/** h: 0-360, s/l: 0-100 */
export function hexToHsl(hex: string): [number, number, number] {
  const [r8, g8, b8] = hexToRgb(hex);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, Math.round(l * 100)];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.min(100, Math.max(0, s)) / 100;
  const ll = Math.min(100, Math.max(0, l)) / 100;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return "#" + to(f(0)) + to(f(8)) + to(f(4));
}

const dist = (a: string, b: string) => {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  // 「redmean」近似,比纯欧氏距离更接近人眼
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
};

/** 当前在用的颜色集合:未删除的活动(含归档)。`exceptId` = 正在编辑的活动自己,不算「被占用」 */
export function usedColors(
  activities: Record<string, { id: string; color: string; deleted?: boolean }>,
  exceptId?: string
): Set<string> {
  const out = new Set<string>();
  for (const k in activities) {
    const a = activities[k];
    if (a.deleted || a.id === exceptId) continue;
    const c = normHex(a.color);
    if (c) out.add(c);
  }
  return out;
}

/**
 * 挑一个「没用过」的颜色。
 * 1) 先在 PALETTE 里随机挑一个既没被占用、也不在 avoid(刚试过的)里的;
 * 2) 都用完了就生成一个新色:随机采样 48 个候选,取「离所有已用/已试颜色最远」的那个。
 */
export function pickUnusedColor(
  used: Iterable<string>,
  avoid: Iterable<string> = [],
  rand: () => number = Math.random
): string {
  const taken = new Set<string>();
  for (const c of used) {
    const n = normHex(c);
    if (n) taken.add(n);
  }
  for (const c of avoid) {
    const n = normHex(c);
    if (n) taken.add(n);
  }
  const free = PALETTE.filter((c) => !taken.has(c));
  if (free.length) return free[Math.floor(rand() * free.length)];

  const others = [...taken];
  let best = "";
  let bestScore = -1;
  for (let i = 0; i < 48; i++) {
    const c = hslToHex(rand() * 360, 62 + rand() * 26, 56 + rand() * 16);
    if (taken.has(c)) continue;
    const score = others.length ? Math.min(...others.map((o) => dist(c, o))) : 1e9;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best || hslToHex(rand() * 360, 75, 64);
}

/** 读取 prefs.customColors:去非法、去重、去掉与预设重复的,最多 MAX_CUSTOM_COLORS 个 */
export function sanitizeCustomColors(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const x of list) {
    const c = normHex(x);
    if (c && !PALETTE.includes(c) && !out.includes(c)) out.push(c);
    if (out.length >= MAX_CUSTOM_COLORS) break;
  }
  return out;
}

/** 收藏一个自定义色(放最前面);预设色不收藏 */
export function addCustomColor(list: string[], color: string): string[] {
  const c = normHex(color);
  if (!c || PALETTE.includes(c)) return list;
  return [c, ...list.filter((x) => x !== c)].slice(0, MAX_CUSTOM_COLORS);
}

/**
 * 读取/合并后的防御:把活动颜色统一成 #rrggbb(非法值回落到默认色)。
 * 没有需要修的就原样返回同一个引用(不触发多余的重渲染/保存)。
 */
export function fixActivityColors<T extends { color: string }>(acts: Record<string, T>): Record<string, T> {
  let out: Record<string, T> | null = null;
  for (const k in acts) {
    const a = acts[k];
    const c = normHex(a.color) ?? DEFAULT_COLOR;
    if (c !== a.color) {
      out ??= { ...acts };
      out[k] = { ...a, color: c };
    }
  }
  return out ?? acts;
}
