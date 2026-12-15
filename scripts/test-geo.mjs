// 定位兜底自测:node scripts/test-geo.mjs(用 esbuild 把 weather.ts 打成临时 bundle,因为它按打包器风格省略了扩展名)
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k) };
let perm = "prompt";
let script = []; // 每次 getCurrentPosition / watchPosition 的结果:数字=错误码,对象=坐标
const mk = (r) => (ok, err) => (typeof r === "number" ? err({ code: r }) : ok({ coords: { latitude: r.lat, longitude: r.lon } }));
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    userAgent: "iPhone",
    geolocation: {
      getCurrentPosition: (ok, err) => setTimeout(() => mk(script.shift() ?? 2)(ok, err), 0),
      watchPosition: (ok, err) => {
        setTimeout(() => mk(script.shift() ?? 2)(ok, err), 0);
        return 1;
      },
      clearWatch: () => {},
    },
    permissions: { query: async () => ({ state: perm }) },
  },
});
let calls = [];
globalThis.fetch = async (url) => {
  calls.push(String(url));
  const u = String(url);
  if (u.includes("open-meteo")) return { ok: true, json: async () => ({ current: { temperature_2m: 21, weather_code: 1 }, daily: {} }) };
  if (u.includes("latitude=") && u.includes("bigdatacloud") && !u.includes("latitude=undefined")) return { ok: true, json: async () => ({ city: "深圳" }) };
  return { ok: true, json: async () => ({ latitude: 31.234, longitude: 121.471, city: "上海" }) }; // IP 反查
};

const out = join(mkdtempSync(join(tmpdir(), "geo-")), "weather.mjs");
await build({ entryPoints: ["src/lib/weather.ts"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const { getPosition, locateWeather, geoText, GeoError } = await import(pathToFileURL(out).href);

// 1) 第一次假拒绝(code 1),第二次成功 → 不报错,位置取 2 位小数
script = [1, { lat: 22.5431, lon: 114.0579 }];
assert.deepEqual(await getPosition(), { lat: 22.54, lon: 114.06 });
assert.ok(store.get("colday:lastpos:v1"));

// 2) 全部 code 1 且 Permissions 说 denied → denied + iOS 设置指引
script = [1, 1, 1];
perm = "denied";
await assert.rejects(getPosition(), (e) => e instanceof GeoError && e.code === "denied" && /设置/.test(geoText(e)));

// 3) 全部 code 1 但 Permissions 没说 denied → 不武断报「没权限」(unavailable + 提示检查设置)
script = [1, 1, 1];
perm = "prompt";
await assert.rejects(getPosition(), (e) => e.code === "unavailable" && /检查设置/.test(geoText(e)));

// 4) 定位失败 → 回退到上次位置,天气照样有
script = [1, 1, 1];
perm = "denied";
let r = await locateWeather();
assert.equal(r.src, "last");
assert.equal(r.lat, 22.54);
assert.ok(r.weather && r.error);

// 5) 没有上次位置 → 回退 IP 大致位置
store.clear();
script = [1, 1, 1];
r = await locateWeather();
assert.equal(r.src, "ip");
assert.equal(r.place, "上海");
assert.ok(r.weather);

// 6) allowFallback=false 只认真实定位
script = [1, 1, 1];
r = await locateWeather(false);
assert.ok(!r.weather && r.error);

// 7) 正常成功 → src=gps
script = [{ lat: 1.234, lon: 2.345 }];
r = await locateWeather();
assert.equal(r.src, "gps");
console.log("geo ok");
process.exit(0);
