import type { Weather } from "@/types";
import { KEYS, readJSON, writeJSON } from "./storage";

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
  /** 失败时 Permissions API 报告的状态:denied 才是真被拒绝;granted/prompt 说明多半是瞬时失败 */
  state: PermState;
  /** 请求过程中出现过 code 1(拒绝),但 Permissions API 没确认 → 可能是假拒绝,也可能是真没权限 */
  sawDenied: boolean;
  constructor(code: GeoFail, state: PermState = "unknown", sawDenied = false) {
    super(code);
    this.code = code;
    this.state = state;
    this.sawDenied = sawDenied;
  }
}

const IOS = () => typeof navigator !== "undefined" && /iP(hone|ad|od)/.test(navigator.userAgent || "");

export const GEO_TEXT: Record<GeoFail, string> = {
  denied: "没有位置权限(可在系统/浏览器设置里打开)",
  unavailable: "暂时拿不到位置",
  timeout: "定位超时",
  unsupported: "这个浏览器不支持定位",
};

/** 面向用户的失败原因;iOS 上「真拒绝」给出具体设置路径 */
export function geoText(e: unknown): string {
  if (!(e instanceof GeoError)) return GEO_TEXT.unavailable;
  if (e.code === "denied") {
    return IOS()
      ? "位置被拒绝:设置 → 隐私与安全性 → 定位服务 → Safari 网站(或本 App)选「使用期间」,再点重新定位"
      : GEO_TEXT.denied;
  }
  if (e.code === "unavailable" && e.sawDenied) return "没拿到位置(系统可能没给本页定位权限,请检查设置后重新定位)";
  return GEO_TEXT[e.code];
}

/** 经纬度只保留 2 位小数(约 1km):够查天气,又不记录精确位置 */
const r2 = (n: number) => Math.round(n * 100) / 100;

type Pos = { lat: number; lon: number };

/** 最近一次成功的位置(已是 2 位小数);用于定位偶发失败时兜底 */
export function lastKnownPos(): (Pos & { ts: number }) | null {
  const v = readJSON<{ lat?: number; lon?: number; ts?: number } | null>(KEYS.lastPos, null);
  if (!v || typeof v.lat !== "number" || typeof v.lon !== "number") return null;
  return { lat: v.lat, lon: v.lon, ts: typeof v.ts === "number" ? v.ts : 0 };
}
const rememberPos = (p: Pos) => writeJSON(KEYS.lastPos, { ...p, ts: Date.now() });

function once(opts: PositionOptions): Promise<Pos> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: r2(p.coords.latitude), lon: r2(p.coords.longitude) }),
      (e) => reject(Object.assign(new Error("geo"), { c: e.code })),
      opts
    );
  });
}

/** watchPosition 兜底:有些 iOS 上 getCurrentPosition 反复失败但 watch 能出结果 */
function watchOnce(ms: number): Promise<Pos> {
  return new Promise((resolve, reject) => {
    let id: number | null = null;
    const done = (fn: () => void) => {
      if (id != null) navigator.geolocation.clearWatch(id);
      clearTimeout(t);
      fn();
    };
    const t = setTimeout(() => done(() => reject(Object.assign(new Error("geo"), { c: 3 }))), ms);
    id = navigator.geolocation.watchPosition(
      (p) => done(() => resolve({ lat: r2(p.coords.latitude), lon: r2(p.coords.longitude) })),
      (e) => done(() => reject(Object.assign(new Error("geo"), { c: e.code }))),
      { enableHighAccuracy: false, timeout: ms, maximumAge: 0 }
    );
  });
}

const codeOf = (e: unknown): number => (e as { c?: number })?.c ?? 2;

/**
 * 取当前位置。iOS(尤其主屏幕 App)常见:系统定位已开,但第一次请求被当成「拒绝」(code 1)或瞬时失败。
 * 所以:① 低精度(允许 10 分钟缓存) → ② 高精度、不用缓存 → ③ watchPosition。
 * 只有三步都失败、且 Permissions API 确认 denied 才报「没有权限」;其余按「暂时拿不到」处理并走兜底。
 */
export async function getPosition(timeoutMs = 8000): Promise<Pos> {
  if (typeof navigator === "undefined" || !navigator.geolocation) throw new GeoError("unsupported");
  const steps: (() => Promise<Pos>)[] = [
    () => once({ enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 10 * 60 * 1000 }),
    () => once({ enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }),
    () => watchOnce(Math.min(timeoutMs, 5000)),
  ];
  let last = 2;
  let denials = 0;
  for (let i = 0; i < steps.length; i++) {
    try {
      const p = await steps[i]();
      rememberPos(p);
      return p;
    } catch (e) {
      last = codeOf(e);
      if (last === 1) denials++; // 真被拒时浏览器会立刻失败、不弹窗,所以三步都试一遍没有代价;iOS 的 Permissions 状态偶尔过期,不能只信它
    }
  }
  const st = await permState("geolocation");
  if (st === "denied") throw new GeoError("denied", st, true);
  // 其余情况(含三次都是 code 1 但 Permissions API 没说 denied):不武断地报「没权限」,让上层走兜底并给出提示
  throw new GeoError(last === 3 ? "timeout" : "unavailable", st, denials > 0);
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

/** BigDataCloud 无参数调用 = 按 IP 反查大致位置(城市级)。最后的兜底 */
async function ipPosition(): Promise<(Pos & { place?: string }) | null> {
  try {
    const j = (await getJSON("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=zh", 6000)) as {
      latitude?: number;
      longitude?: number;
      city?: string;
      locality?: string;
      principalSubdivision?: string;
    };
    if (typeof j.latitude !== "number" || typeof j.longitude !== "number") return null;
    return { lat: r2(j.latitude), lon: r2(j.longitude), place: j.city || j.locality || j.principalSubdivision || undefined };
  } catch {
    return null;
  }
}

export interface Located {
  lat?: number;
  lon?: number;
  place?: string;
  weather?: Weather;
  /** 位置来源:gps=本次定位成功;last=沿用上次位置;ip=按网络大致位置 */
  src?: "gps" | "last" | "ip";
  /** 面向用户的失败原因(定位失败 / 天气失败) */
  error?: string;
}

async function weatherAt(pos: Pos, hint?: string): Promise<Pick<Located, "weather" | "place" | "error">> {
  const [w, place] = await Promise.allSettled([fetchWeather(pos.lat, pos.lon), hint ? Promise.resolve(hint) : reverseGeocode(pos.lat, pos.lon)]);
  return {
    weather: w.status === "fulfilled" ? w.value : undefined,
    place: place.status === "fulfilled" ? place.value : undefined,
    error: w.status === "rejected" ? "天气获取失败(网络不通?)" : undefined,
  };
}

/**
 * 一次拿齐:位置 → (天气 ‖ 地名)。任何一步失败都不抛错,返回已拿到的部分 + error。
 * 定位失败时依次兜底:上次位置 → IP 大致位置(此时 error 里说明原因,天气仍然可用)。
 * allowFallback=false 时只认真实定位。
 */
export async function locateWeather(allowFallback = true): Promise<Located> {
  let pos: Pos;
  try {
    pos = await getPosition();
  } catch (e) {
    const why = geoText(e);
    if (!allowFallback) return { error: why };
    const lp = lastKnownPos();
    if (lp) {
      const r = await weatherAt(lp);
      return { lat: lp.lat, lon: lp.lon, ...r, src: "last", error: `${why};先用了上次的位置` };
    }
    const ip = await ipPosition();
    if (ip) {
      const r = await weatherAt(ip, ip.place);
      return { lat: ip.lat, lon: ip.lon, ...r, src: "ip", error: `${why};先用了网络大致位置` };
    }
    return { error: why };
  }
  const r = await weatherAt(pos);
  return { ...pos, ...r, src: "gps" };
}

/**
 * 不弹任何权限窗的「静默取天气」(主页推荐用):Permissions 已 granted 才真定位,
 * 否则用上次位置 → IP 大致位置。结果缓存 1 小时。
 */
export async function quietWeather(): Promise<{ weather: Weather; place?: string } | null> {
  const c = readJSON<{ ts?: number; weather?: Weather; place?: string } | null>(KEYS.wxCache, null);
  if (c?.weather && typeof c.ts === "number" && Date.now() - c.ts < 3600_000) return { weather: c.weather, place: c.place };
  let pos: (Pos & { place?: string }) | null = null;
  if ((await permState("geolocation")) === "granted") {
    try {
      pos = await getPosition(6000);
    } catch {
      /* 走兜底 */
    }
  }
  pos ??= lastKnownPos() ?? (await ipPosition());
  if (!pos) return null;
  const r = await weatherAt(pos, pos.place);
  if (!r.weather) return null;
  writeJSON(KEYS.wxCache, { ts: Date.now(), weather: r.weather, place: r.place });
  return { weather: r.weather, place: r.place };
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

/* ───────── 过往 + 未来天气预报(主页天气卡片用) ───────── */

export interface ForecastDay {
  date: string;
  code: number;
  hi: number;
  lo: number;
  feelsHi?: number;
  feelsLo?: number;
  hum?: number;
  rain?: number;
  pop?: number;
  wind?: number;
}

export interface ForecastData {
  fetchedAt: number;
  lat: number;
  lon: number;
  place?: string;
  src: "gps" | "last" | "ip";
  isDay: boolean;
  current: Weather & { rain?: number };
  days: ForecastDay[];
}

const FORECAST_TTL = 30 * 60 * 1000;
const MAX_HISTORY_DAYS = 365;

export function readCachedForecast(): ForecastData | null {
  const c = readJSON<ForecastData | null>(KEYS.wxForecast, null);
  if (!c || !c.current || !Array.isArray(c.days) || c.days.length === 0) return null;
  return c;
}

/** 读取本地归档的历史每日天气(按日期索引) */
export function readWeatherHistory(): Record<string, ForecastDay> {
  const raw = readJSON<Record<string, ForecastDay> | null>(KEYS.wxHistory, null);
  return raw && typeof raw === "object" ? raw : {};
}

/** 将过往与今日的每日天气写入本地历史归档(最多保留 365 天) */
function saveWeatherHistory(days: ForecastDay[], today: string) {
  const cur = readWeatherHistory();
  let changed = false;
  for (const d of days) {
    if (d.date <= today) {
      cur[d.date] = d;
      changed = true;
    }
  }
  if (!changed) return;
  const keys = Object.keys(cur).sort();
  if (keys.length > MAX_HISTORY_DAYS) {
    for (const k of keys.slice(0, keys.length - MAX_HISTORY_DAYS)) delete cur[k];
  }
  writeJSON(KEYS.wxHistory, cur);
}

/** Open-Meteo 免费预报 API:当前实时 + 过往 3 天 + 今天 + 未来 5 天 */
export async function fetchForecast(lat: number, lon: number): Promise<Pick<ForecastData, "current" | "days" | "isDay">> {
  const q =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,precipitation_probability_max,relative_humidity_2m_mean,wind_speed_10m_max` +
    `&timezone=auto&past_days=3&forecast_days=6`;
  const j = (await getJSON(q, 10000)) as {
    current?: Record<string, unknown>;
    daily?: Record<string, unknown[]>;
  };
  const c = j.current;
  const d = j.daily;
  if (!c || num(c.temperature_2m) == null || !d || !Array.isArray(d.time)) throw new Error("预报数据为空");

  const times = d.time as string[];
  const days: ForecastDay[] = [];
  for (let i = 0; i < times.length; i++) {
    const date = times[i];
    const hi = num(d.temperature_2m_max?.[i]);
    const lo = num(d.temperature_2m_min?.[i]);
    if (typeof date !== "string" || hi == null || lo == null) continue;
    days.push({
      date,
      code: num(d.weather_code?.[i]) ?? -1,
      hi,
      lo,
      feelsHi: num(d.apparent_temperature_max?.[i]),
      feelsLo: num(d.apparent_temperature_min?.[i]),
      hum: num(d.relative_humidity_2m_mean?.[i]),
      rain: num(d.precipitation_sum?.[i]),
      pop: num(d.precipitation_probability_max?.[i]),
      wind: num(d.wind_speed_10m_max?.[i]),
    });
  }
  if (days.length === 0) throw new Error("预报列表为空");

  const todayIdx = Math.min(3, days.length - 1);
  const td = days[todayIdx];
  const current: Weather & { rain?: number } = {
    code: num(c.weather_code) ?? td.code,
    temp: num(c.temperature_2m)!,
    feels: num(c.apparent_temperature),
    hum: num(c.relative_humidity_2m),
    wind: num(c.wind_speed_10m),
    rain: num(c.precipitation),
    hi: td.hi,
    lo: td.lo,
    pop: td.pop,
  };
  return { current, days, isDay: c.is_day !== 0 };
}

/**
 * 加载主页天气预报(含过往与未来):
 * - 默认不弹权限窗(已授权才走 GPS,否则用上次位置 → IP 大致位置);
 * - useGps=true(用户主动点刷新/定位)时主动尝试 GPS,失败再平滑兜底;
 * - 命中 30 分钟内缓存且包含 today 时直接返回;成功后同步更新 wxCache 供穿搭推荐复用。
 */
export async function loadForecast(
  today: string,
  opts: { force?: boolean; useGps?: boolean } = {}
): Promise<{ data?: ForecastData; error?: string }> {
  const { force = false, useGps = false } = opts;
  const cached = readCachedForecast();
  if (
    !force &&
    cached &&
    Date.now() - cached.fetchedAt < FORECAST_TTL &&
    cached.days.some((d) => d.date === today)
  ) {
    return { data: cached };
  }

  let pos: (Pos & { place?: string }) | null = null;
  let src: "gps" | "last" | "ip" = "last";

  if (useGps || (await permState("geolocation")) === "granted") {
    try {
      pos = await getPosition(useGps ? 8000 : 6000);
      src = "gps";
    } catch {
      /* 走兜底 */
    }
  }
  if (!pos) {
    const lp = lastKnownPos();
    if (lp) {
      pos = lp;
      src = "last";
    }
  }
  if (!pos) {
    const ip = await ipPosition();
    if (ip) {
      pos = ip;
      src = "ip";
    }
  }
  if (!pos) return { data: cached ?? undefined, error: "暂时获取不到位置" };

  const [fx, pl] = await Promise.allSettled([
    fetchForecast(pos.lat, pos.lon),
    pos.place ? Promise.resolve(pos.place) : reverseGeocode(pos.lat, pos.lon),
  ]);
  if (fx.status === "rejected") {
    return { data: cached ?? undefined, error: "天气获取失败(网络不通?)" };
  }

  const place = pl.status === "fulfilled" ? pl.value : cached?.place;
  const todayDay = fx.value.days.find((d) => d.date === today);
  const current = todayDay
    ? { ...fx.value.current, hi: todayDay.hi, lo: todayDay.lo, pop: todayDay.pop }
    : fx.value.current;
  const data: ForecastData = {
    fetchedAt: Date.now(),
    lat: pos.lat,
    lon: pos.lon,
    place,
    src,
    isDay: fx.value.isDay,
    current,
    days: fx.value.days,
  };
  writeJSON(KEYS.wxForecast, data);
  writeJSON(KEYS.wxCache, { ts: data.fetchedAt, weather: current, place });
  saveWeatherHistory(data.days, today);
  return { data };
}
