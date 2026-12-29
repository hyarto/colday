// 全量画作总览:把应用内所有手绘组件渲染成 PNG 对照图,便于逐张目检。
// 用法:node scripts/preview-art.mjs [输出目录=.preview]
// 需要 esbuild(项目依赖里没有时:npm i --no-save esbuild)与 sharp(next 自带)。
// 会同时检查:分组里引用了但没有画的 key、同名 key 被多个图标库覆盖的情况。
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
const { build } = await import("esbuild");
const out = process.argv[2] ?? ".preview";

mkdirSync(".pv", { recursive: true });
mkdirSync(out, { recursive: true });
writeFileSync(
  ".pv/entry.tsx",
  `import { renderToStaticMarkup as html } from "react-dom/server";
import { ActivityIcon } from "../src/components/ActivityIcon";
import { DOODLE_GROUPS, MORE } from "../src/lib/doodles";
import { REFINED } from "../src/lib/doodles2";
import { PETS } from "../src/lib/doodlesPets";
import { LEISURE } from "../src/lib/doodlesLeisure";
import { CARE } from "../src/lib/doodlesCare";
import { CatIcon } from "../src/components/art/CatIcon";
import { MoodFace } from "../src/components/art/MoodFace";
import { Illus, Crown } from "../src/components/art/Illus";
import { WeatherScene } from "../src/components/art/WeatherArt";
import { SceneArt } from "../src/components/SceneArt";
import { Icon, ICON_NAMES } from "../src/components/Icon";
import { THEMES } from "../src/lib/themes";
import { Doo, DOO_KEYS } from "../src/components/art/Doo";

export const groups = DOODLE_GROUPS;
export const libs = { MORE, REFINED, PETS, LEISURE, CARE };
export const doodle = (k: string, color: string) => html(<ActivityIcon icon={{ t: "doodle", v: k }} color={color} size={80} />);
export const art = () => [
  ...["food", "drink", "move", "shop", "fun", "home", "health", "other"].map((id) => ({ label: "cat " + id, w: 96, h: 96, svg: html(<CatIcon id={id} size={88} />) })),
  ...[0, 1, 2, 3, 4].map((m) => ({ label: "mood " + m, w: 96, h: 96, svg: html(<MoodFace mood={m} size={88} />) })),
  { label: "crown", w: 96, h: 96, svg: html(<Crown size={88} />) },
  ...(["sun", "night", "partly", "cloud", "rain", "snow", "storm"] as const).map((k) => ({ label: "wx " + k, w: 144, h: 144, svg: html(<WeatherScene kind={k} size={128} />) })),
  ...(["chart", "money", "target", "crystal", "search", "note", "camera", "welcome"] as const).map((k) => ({ label: k, w: 240, h: 180, svg: html(<Illus kind={k} size={240} />) })),
];
export const ui = () => ICON_NAMES.map((n) => ({ label: n, w: 72, h: 72, svg: html(<Icon n={n} size={48} />) }));
export const doo = () => DOO_KEYS.map((e) => ({ label: e.codePointAt(0).toString(16), w: 48, h: 48, svg: html(<Doo e={e} size={40} />).replace(/^<span[^>]*>/, "").replace(/<\\/span>$/, "") }));
export const scenes = () => THEMES.map((t) => ({ theme: t, markup: html(<SceneArt scene={t.scene} animated={false} />) }));
`
);
await build({
  entryPoints: [".pv/entry.tsx"],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: ".pv/entry.mjs",
  jsx: "automatic",
  alias: { "@": "./src" },
  external: ["react", "react-dom"],
  logLevel: "error",
});
const m = await import(pathToFileURL(".pv/entry.mjs").href);

const INK = "#2b2a33";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// librsvg 不认 currentColor 继承和内联 style 尺寸,这里统一补上
const fix = (svg, w, h) => {
  // Doo 的天气类图标是多层 <span> 包 <svg>,只取 svg 部分
  let s = svg.slice(svg.indexOf("<svg"), svg.lastIndexOf("</svg>") + 6).replace(/currentColor/g, INK);
  if (!/<svg[^>]*\swidth=/.test(s)) s = s.replace("<svg", `<svg width="${w}" height="${h}"`);
  if (!/<svg[^>]*xmlns=/.test(s)) s = s.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
};

async function sheet(name, items, cols, cw, ch, bg = "#fff8e8") {
  const rows = Math.ceil(items.length / cols);
  const layers = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = (i % cols) * cw;
    const y = Math.floor(i / cols) * ch;
    const png = await sharp(Buffer.from(fix(it.svg, it.w, it.h))).png().toBuffer();
    const meta = await sharp(png).metadata();
    layers.push({ input: png, left: x + Math.max(0, Math.floor((cw - meta.width) / 2)), top: y + 4 });
    layers.push({
      input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="16"><text x="${cw / 2}" y="12" font-size="11" font-family="sans-serif" text-anchor="middle" fill="#777">${esc(it.label)}</text></svg>`),
      left: x,
      top: y + ch - 18,
    });
  }
  await sharp({ create: { width: cols * cw, height: rows * ch, channels: 4, background: bg } }).composite(layers).png().toFile(`${out}/${name}.png`);
}

const COLORS = ["#55b8ff", "#ff7a70", "#ffd23f", "#4ed8a8", "#a78bfa", "#ff8fc7"];
const seen = new Set();
const all = [];
for (const g of m.groups) for (const k of g.keys) if (!seen.has(k)) (seen.add(k), all.push(k));
const PER = 48;
for (let p = 0; p * PER < all.length; p++) {
  await sheet(`doodles-${p + 1}`, all.slice(p * PER, (p + 1) * PER).map((k, i) => ({ label: k, w: 80, h: 80, svg: m.doodle(k, COLORS[i % COLORS.length]) })), 8, 100, 104);
}
await sheet("doo", m.doo(), 10, 60, 68);
await sheet("art", m.art(), 5, 250, 204);
await sheet("ui-icons", m.ui(), 10, 76, 80);

// 场景插画:每个主题把各层摆进一个模拟手机屏
const scenes = m.scenes();
writeFileSync(`${out}/scenes.json`, JSON.stringify(scenes.map((s) => ({ id: s.theme.id, markup: s.markup }))));

// 越界检查:把画布放大到 -12..60 渲染,统计不透明像素是否超出 48×48(描边被裁)
const clipped = [];
for (const k of all) {
  const svg = m.doodle(k, "#55b8ff").replace('viewBox="0 0 48 48"', 'viewBox="-12 -12 72 72"').replace('width="80" height="80"', 'width="288" height="288"');
  const { data, info } = await sharp(Buffer.from(fix(svg, 288, 288))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 60) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
  const u = (p) => Math.round((p / 4 - 12) * 10) / 10;
  const box = [u(x0), u(y0), u(x1 + 1), u(y1 + 1)];
  if (box[0] < -0.3 || box[1] < -0.3 || box[2] > 48.3 || box[3] > 48.3) clipped.push(`${k}[${box.join(" ")}]`);
}
console.log(`clipped=${clipped.join(" ") || "无"}`);

// 缺图 / 重名检查
const norm = (k) => m.doodle(k, "#000000").replace(/ag[a-zA-Z0-9_-]+/g, "");
const fallback = norm("__none__");
const missing = all.filter((k) => k !== "star" && norm(k) === fallback);
const dup = [];
const names = Object.entries(m.libs);
for (let i = 0; i < names.length; i++)
  for (let j = i + 1; j < names.length; j++)
    for (const k of Object.keys(names[i][1])) if (k in names[j][1]) dup.push(`${k}(${names[i][0]}+${names[j][0]})`);
console.log(`doodles=${all.length} missing=${missing.join(",") || "无"} overlap=${dup.join(" ") || "无"}`);
rmSync(".pv", { recursive: true, force: true });
