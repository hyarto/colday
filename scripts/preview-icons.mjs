// 图标预览:node scripts/preview-icons.mjs <key1,key2,...|group:<id>> [out.png] [color]
// 原理:esbuild 把 ActivityIcon 打包到 .pv/(必须在项目目录内,否则找不到 react),renderToStaticMarkup → 拼 SVG → sharp 转 PNG。
// 依赖 node_modules 里已有的 esbuild/sharp(drizzle-kit/next 带入),用完会清理 .pv。
import { build } from "esbuild";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
const [, , spec = "group:travel", out = "/tmp/icons.png", color = "#55b8ff"] = process.argv;

mkdirSync(".pv", { recursive: true });
writeFileSync(
  ".pv/entry.tsx",
  `import { renderToStaticMarkup } from "react-dom/server";
import { ActivityIcon } from "../src/components/ActivityIcon";
import { DOODLE_GROUPS } from "../src/lib/doodles";
export function render(spec: string, color: string) {
  const keys = spec.startsWith("group:") ? (DOODLE_GROUPS.find((g) => g.id === spec.slice(6))?.keys ?? []) : spec.split(",");
  const cols = 6, cell = 96, rows = Math.ceil(keys.length / cols);
  const cells = keys.map((k, i) => {
    const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
    const svg = renderToStaticMarkup(<ActivityIcon icon={{ t: "doodle", v: k }} color={color} size={80} />);
    return '<g transform="translate(' + (x + 8) + ' ' + (y + 8) + ')">' + svg.replace("<svg", "<svg x='0' y='0'") + "</g>";
  });
  return { keys, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + cols * cell + '" height="' + rows * cell + '"><rect width="100%" height="100%" fill="#fff8e8"/>' + cells.join("") + "</svg>" };
}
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
const { render } = await import(pathToFileURL(".pv/entry.mjs").href);
const { keys, svg } = render(spec, color);
await sharp(Buffer.from(svg)).png().toFile(out);
console.log("rendered", keys.length, "icons →", out, "\norder (6/row):", keys.join(" "));
rmSync(".pv", { recursive: true, force: true });
