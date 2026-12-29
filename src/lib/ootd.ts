import type { Checkin, Weather } from "@/types";

/**
 * M20:相似天气的历史 OOTD 推荐。纯函数(无 React/DOM),可
 * `node --experimental-strip-types scripts/test-ootd.mjs` 自测。
 */

export type WxKind = "clear" | "cloud" | "fog" | "rain" | "snow" | "storm";

/** WMO 天气码 → 粗分类(只关心穿衣差别:晴/阴/雾/雨/雪/雷) */
export function wxKind(code: number): WxKind {
  if (code === 0 || code === 1) return "clear";
  if (code === 2 || code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code === 82 || code >= 95) return "storm";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 81)) return "rain";
  return "cloud";
}

const wet = (w: Weather) => {
  const k = wxKind(w.code);
  return k === "rain" || k === "storm" || (w.pop ?? 0) >= 60;
};

/** 穿衣参考温度:有最高/最低时取日均与体感的加权,否则体感/当前气温 */
export function refTemp(w: Weather): number {
  const now = w.feels ?? w.temp;
  return w.hi != null && w.lo != null ? ((w.hi + w.lo) / 2) * 0.6 + now * 0.4 : now;
}

/** 两个天气的「穿衣距离」,越小越像(≈ 摄氏度差 + 日较差差 + 降水/雪/雷的类别惩罚) */
export function wxDistance(a: Weather, b: Weather): number {
  let d = Math.abs(refTemp(a) - refTemp(b));
  if (a.hi != null && a.lo != null && b.hi != null && b.lo != null) {
    d += Math.abs(a.hi - b.hi) * 0.2 + Math.abs(a.lo - b.lo) * 0.2;
  }
  if (wet(a) !== wet(b)) d += 5; // 一边下雨一边不下:即使同温也不算「接近」(> 默认阈值 4)
  const ka = wxKind(a.code);
  const kb = wxKind(b.code);
  if ((ka === "snow") !== (kb === "snow")) d += 5;
  if ((ka === "storm") !== (kb === "storm")) d += 1;
  if (a.wind != null && b.wind != null && Math.abs(a.wind - b.wind) > 20) d += 1; // 风差很大
  return d;
}

export interface Match {
  c: Checkin;
  dist: number;
}

export interface PickOpts {
  /** 排除的日期(今天、刚展示过的) */
  exclude?: string[];
  /** 「接近」的阈值,默认 4 */
  maxDist?: number;
  /** 没有接近的时,放宽到这个距离再挑最近的几张(默认 8) */
  looseDist?: number;
  rnd?: () => number;
}

export interface Pick {
  match: Match;
  /** 阈值内的候选总数(含被排除的);0 表示是放宽后挑的 */
  pool: number;
  loose: boolean;
}

/** 可作为推荐的历史打卡:有照片 + 有天气,且不是今天 */
export function candidates(checkins: Record<string, Checkin> | undefined, today: string): Checkin[] {
  return Object.values(checkins ?? {}).filter((c) => !c.deleted && !!c.file && !!c.weather && c.date !== today);
}

/** 按相似度排序(近 → 远) */
export function rank(w: Weather, list: Checkin[]): Match[] {
  return list.map((c) => ({ c, dist: wxDistance(w, c.weather!) })).sort((x, y) => x.dist - y.dist || y.c.date.localeCompare(x.c.date));
}

/**
 * 选一张:阈值内的候选里**随机**挑一张(优先避开 exclude 里的);
 * 阈值内一张都没有时,放宽到 looseDist,从最近的 3 张里随机。都没有返回 null。
 */
export function pickOutfit(w: Weather, list: Checkin[], o: PickOpts = {}): Pick | null {
  const rnd = o.rnd ?? Math.random;
  const maxDist = o.maxDist ?? 4;
  const looseDist = o.looseDist ?? 8;
  const ex = new Set(o.exclude ?? []);
  const ranked = rank(w, list);
  const near = ranked.filter((m) => m.dist <= maxDist);
  const choose = (arr: Match[]) => {
    const fresh = arr.filter((m) => !ex.has(m.c.date));
    const from = fresh.length ? fresh : arr;
    return from[Math.floor(rnd() * from.length)];
  };
  if (near.length) return { match: choose(near), pool: near.length, loose: false };
  const loose = ranked.filter((m) => m.dist <= looseDist).slice(0, 3);
  if (loose.length) return { match: choose(loose), pool: 0, loose: true };
  return null;
}

/** 一句话说明为什么推荐这张 */
export function whyText(today: Weather, c: Checkin, loose: boolean): string {
  const w = c.weather!;
  const dt = Math.round(refTemp(w) - refTemp(today));
  const t = dt === 0 ? "温度差不多" : dt > 0 ? `那天高 ${dt}°` : `那天低 ${-dt}°`;
  return loose ? `天气不算很像(${t})` : `天气接近 · ${t}`;
}

/** 回看页按穿衣温度筛选 */
export type WxBand = "cold" | "cool" | "warm" | "hot" | "wet";
export const WX_BANDS: { v: WxBand; label: string }[] = [
  { v: "cold", label: "冷 <10°" },
  { v: "cool", label: "凉 10–18°" },
  { v: "warm", label: "暖 18–26°" },
  { v: "hot", label: "热 ≥26°" },
  { v: "wet", label: "雨雪" },
];
export function inBand(w: Weather | undefined, b: WxBand): boolean {
  if (!w) return false;
  if (b === "wet") return wet(w) || wxKind(w.code) === "snow";
  const t = refTemp(w);
  return b === "cold" ? t < 10 : b === "cool" ? t >= 10 && t < 18 : b === "warm" ? t >= 18 && t < 26 : t >= 26;
}
