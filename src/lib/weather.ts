import type { Weather } from "@/types";

/* ───────── WMO 天气码 → emoji + 文案 ───────── */

const WMO: [number[], string, string][] = [
  [[0], "☀️", "晴"],
  [[1], "🌤️", "晴间多云"],
  [[2], "⛅", "多云"],
  [[3], "☁️", "阴"],
  [[45, 48], "🌫️", "雾"],
  [[51, 53, 55], "🌦️", "毛毛雨"],
  [[56, 57], "🌧️", "冻雨"],
  [[61, 63], "🌧️", "小到中雨"],
  [[65], "🌧️", "大雨"],
  [[66, 67], "🌧️", "冻雨"],
  [[71, 73], "🌨️", "小到中雪"],
  [[75, 77], "❄️", "大雪"],
  [[80, 81], "🌦️", "阵雨"],
  [[82], "⛈️", "暴雨"],
  [[85, 86], "🌨️", "阵雪"],
  [[95], "⛈️", "雷雨"],
  [[96, 99], "⛈️", "雷暴冰雹"],
];

export function wmo(code: number): { emoji: string; label: string } {
  const hit = WMO.find(([cs]) => cs.includes(code));
  return hit ? { emoji: hit[1], label: hit[2] } : { emoji: "🌡️", label: "天气" };
}

export const fmtTemp = (n: number | undefined) => (n == null || !Number.isFinite(n) ? "–" : `${Math.round(n)}°`);

/* ───────── 定位 ───────── */

export type GeoFail = "denied" | "unavailable" | "timeout" | "unsupported";
export class GeoError extends Error {
  code: GeoFail;
  constructor(code: GeoFail) {
    super(code);
    this.code = code;
  }
}

export const GEO_TEXT: Record<GeoFail, string> = {
  denied: "没有位置权限(可在系统/浏览器设置里打开)",
  unavailable: "暂时拿不到位置",
  timeout: "定位超时",
  unsupported: "这个浏览器不支持定位",
};

/** 经纬度只保留 2 位小数(约 1km):够查天气,又不记录精确位置 */
const r2 = (n: number) => Math.round(n * 100) / 100;

export function getPosition(timeoutMs = 10000): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject(new GeoError("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: r2(p.coords.latitude), lon: r2(p.coords.longitude) }),
      (e) => reject(new GeoError(e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "unavailable")),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 10 * 60 * 1000 }
    );
  });
}

/* ───────── 网络(必须有超时) ───────── */

async function getJSON(url: string, ms = 9000): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const num = (x: unknown): number | undefined => (typeof x === "number" && Number.isFinite(x) ? x : undefined);

/** Open-Meteo(免 key、支持 CORS):当前天气 + 当日最高/最低/降水概率 */
export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const q =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;
  const j = (await getJSON(q)) as {
    current?: Record<string, unknown>;
    daily?: Record<string, unknown[]>;
  };
  const c = j.current;
  if (!c || num(c.temperature_2m) == null) throw new Error("天气数据为空");
  const d = j.daily ?? {};
  return {
    code: num(c.weather_code) ?? -1,
    temp: num(c.temperature_2m)!,
    feels: num(c.apparent_temperature),
    hum: num(c.relative_humidity_2m),
    wind: num(c.wind_speed_10m),
    hi: num(d.temperature_2m_max?.[0]),
    lo: num(d.temperature_2m_min?.[0]),
    pop: num(d.precipitation_probability_max?.[0]),
  };
}

/** 反查地名(BigDataCloud 免 key);失败返回 undefined,界面只显示经纬度 */
export async function reverseGeocode(lat: number, lon: number): Promise<string | undefined> {
  try {
    const j = (await getJSON(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh`,
      6000
    )) as { city?: string; locality?: string; principalSubdivision?: string };
    return j.city || j.locality || j.principalSubdivision || undefined;
  } catch {
    return undefined;
  }
}

export interface Located {
  lat?: number;
  lon?: number;
  place?: string;
  weather?: Weather;
  /** 面向用户的失败原因(定位失败 / 天气失败) */
  error?: string;
}

/** 一次拿齐:位置 → (天气 ‖ 地名)。任何一步失败都不抛错,返回已拿到的部分 + error */
export async function locateWeather(): Promise<Located> {
  let pos: { lat: number; lon: number };
  try {
    pos = await getPosition();
  } catch (e) {
    return { error: e instanceof GeoError ? GEO_TEXT[e.code] : GEO_TEXT.unavailable };
  }
  const [w, place] = await Promise.allSettled([fetchWeather(pos.lat, pos.lon), reverseGeocode(pos.lat, pos.lon)]);
  return {
    ...pos,
    weather: w.status === "fulfilled" ? w.value : undefined,
    place: place.status === "fulfilled" ? place.value : undefined,
    error: w.status === "rejected" ? "天气获取失败(网络不通?)" : undefined,
  };
}

/** 权限状态(Permissions API 不支持时返回 unknown) */
export type PermState = "granted" | "denied" | "prompt" | "unknown";
export async function permState(name: "camera" | "geolocation"): Promise<PermState> {
  try {
    const r = await navigator.permissions.query({ name: name as PermissionName });
    return r.state as PermState;
  } catch {
    return "unknown";
  }
}
