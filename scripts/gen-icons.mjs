/**
 * 生成 ColDay 元气笑脸小日历 PWA 图标（含默认主图标 + 6 套主题专属图标）。
 * 运行：node scripts/gen-icons.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const INK = "#2b2a33";

export const ICON_THEMES = {
  candy: {
    bg: ["#ffe96e", "#ffc145", "#ff9e5e"],
    glow: "#fff9cc",
    header: "#ff7a70",
    dots: ["#4ed8a8", "#55b8ff", "#ffd23f", "#ff8fc7"],
    blush: "#ff85a1",
    spark: "#ffffff",
    wink: false,
  },
  ocean: {
    bg: ["#a6e7ff", "#55c2ff", "#3b9eff"],
    glow: "#e6faff",
    header: "#2dd4bf",
    dots: ["#ffd23f", "#ff8fc7", "#55b8ff", "#4ed8a8"],
    blush: "#ff8fa3",
    spark: "#fff7cc",
    wink: false,
  },
  forest: {
    bg: ["#ccf58c", "#82d957", "#4fc47a"],
    glow: "#f0ffd8",
    header: "#ffd23f",
    dots: ["#ff7a70", "#55b8ff", "#a78bfa", "#ff9f43"],
    blush: "#ff8c9e",
    spark: "#fff6b8",
    wink: false,
  },
  sunset: {
    bg: ["#ffd880", "#ff9b5e", "#ff758f"],
    glow: "#fff1cc",
    header: "#ff725c",
    dots: ["#ffd23f", "#4ed8a8", "#ff8fc7", "#55b8ff"],
    blush: "#ff7a99",
    spark: "#fff7d6",
    wink: false,
  },
  sakura: {
    bg: ["#ffe0f0", "#ffa8d4", "#ff7eb8"],
    glow: "#fff5fa",
    header: "#ff66b0",
    dots: ["#ffd23f", "#a78bfa", "#4ed8a8", "#55b8ff"],
    blush: "#ff6b9a",
    spark: "#fff8d6",
    wink: false,
  },
  night: {
    bg: ["#c4b0ff", "#8f7cf7", "#6366f1"],
    glow: "#ebe5ff",
    header: "#9d7df7",
    dots: ["#ffd23f", "#55b8ff", "#ff8fc7", "#4ed8a8"],
    blush: "#ff8cb8",
    spark: "#ffe57f",
    wink: true,
  },
};

function charmSvg(id) {
  switch (id) {
    case "ocean":
      return `
        <g transform="translate(396 112) rotate(10)">
          <path d="M0 -42 C24 -8 34 10 34 24 A34 34 0 1 1 -34 24 C-34 10 -24 -8 0 -42 Z"
            fill="#55c8ff" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/>
          <path d="M-12 18 A14 14 0 0 1 0 2" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
          <circle cx="36" cy="-26" r="10" fill="#fff" stroke="${INK}" stroke-width="7"/>
        </g>`;
    case "forest":
      return `
        <g transform="translate(398 118) rotate(8)">
          <path d="M-4 34 C-4 12 -4 2 0 -10" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
          <path d="M-2 10 C-36 10 -44 -20 -12 -32 C10 -22 12 4 -2 10 Z"
            fill="#82cf4c" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
          <path d="M0 4 C34 0 46 -28 16 -38 C-6 -26 -8 0 0 4 Z"
            fill="#4ed8a8" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
          <circle cx="-18" cy="-16" r="4.5" fill="#fff" opacity="0.8"/>
        </g>`;
    case "sunset":
      return `
        <g transform="translate(396 116)">
          ${[0, 45, 90, 135, 180, 225, 270, 315]
            .map(
              (a) =>
                `<line x1="0" y1="-44" x2="0" y2="-32" stroke="${INK}" stroke-width="11" stroke-linecap="round" transform="rotate(${a})"/>`
            )
            .join("")}
          <circle cx="0" cy="0" r="24" fill="#ffd23f" stroke="${INK}" stroke-width="12"/>
          <circle cx="-7" cy="-7" r="6" fill="#fff" opacity="0.75"/>
        </g>`;
    case "sakura":
      return `
        <g transform="translate(396 116) rotate(-8)">
          ${[0, 72, 144, 216, 288]
            .map(
              (a) =>
                `<ellipse cx="0" cy="-24" rx="15" ry="21" fill="#ffb3d9" stroke="${INK}" stroke-width="10" transform="rotate(${a})"/>`
            )
            .join("")}
          <circle cx="0" cy="0" r="13" fill="#ffd23f" stroke="${INK}" stroke-width="9"/>
          <circle cx="-3" cy="-3" r="3.5" fill="#fff"/>
        </g>`;
    case "night":
      return `
        <g transform="translate(396 116) rotate(-12)">
          <path d="M10 -34 A36 36 0 1 0 38 14 A27 27 0 1 1 10 -34 Z"
            fill="#ffe066" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
          <path d="M22 -24 L26 -14 L36 -10 L26 -6 L22 4 L18 -6 L8 -10 L18 -14 Z"
            fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
        </g>`;
    default:
      // candy: 元气彩虹小星星贴纸
      return `
        <g transform="translate(396 114) rotate(12)">
          <path d="M0 -40 L11 -13 L40 -10 L18 8 L25 36 L0 21 L-25 36 L-18 8 L-40 -10 L-11 -13 Z"
            fill="#ffd23f" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
          <circle cx="-8" cy="-8" r="6" fill="#fff" opacity="0.85"/>
        </g>`;
  }
}

export function buildIconSvg(id, mode = "rounded") {
  const t = ICON_THEMES[id] ?? ICON_THEMES.candy;
  const rx = mode === "rounded" ? 116 : 0;
  const scale = mode === "maskable" ? 0.78 : mode === "apple" ? 0.94 : 0.96;
  const clipId = `cal-clip-${id}-${mode}`;
  const bgId = `bg-${id}-${mode}`;
  const glowId = `glow-${id}-${mode}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="${bgId}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg[0]}"/>
      <stop offset="55%" stop-color="${t.bg[1]}"/>
      <stop offset="100%" stop-color="${t.bg[2]}"/>
    </linearGradient>
    <radialGradient id="${glowId}" cx="0.38" cy="0.32" r="0.65">
      <stop offset="0%" stop-color="${t.glow}" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="${t.glow}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${clipId}">
      <rect x="104" y="132" width="304" height="278" rx="64"/>
    </clipPath>
  </defs>

  <!-- 背景 -->
  <rect x="0" y="0" width="512" height="512" rx="${rx}" fill="url(#${bgId})"/>
  <rect x="0" y="0" width="512" height="512" rx="${rx}" fill="url(#${glowId})"/>

  <!-- 背景点缀微光 -->
  <g opacity="0.55">
    <circle cx="92" cy="108" r="11" fill="#fff"/>
    <circle cx="428" cy="402" r="14" fill="#fff"/>
    <circle cx="436" cy="242" r="7" fill="#fff"/>
  </g>

  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <!-- 主体：微倾元气笑脸小日历 -->
    <g transform="translate(256 270) rotate(-3.5) translate(-256 -270)">
      <!-- 漫画硬阴影 -->
      <rect x="118" y="148" width="304" height="278" rx="64" fill="${INK}"/>

      <!-- 日历底板 + 彩色顶条 -->
      <g clip-path="url(#${clipId})">
        <rect x="104" y="132" width="304" height="278" fill="#ffffff"/>
        <rect x="104" y="132" width="304" height="84" fill="${t.header}"/>
        <rect x="128" y="150" width="96" height="16" rx="8" fill="#ffffff" opacity="0.42"/>
        <line x1="104" y1="216" x2="408" y2="216" stroke="${INK}" stroke-width="15"/>
      </g>

      <!-- 日历粗描边 -->
      <rect x="104" y="132" width="304" height="278" rx="64" fill="none" stroke="${INK}" stroke-width="17"/>

      <!-- 顶部双金属装订环 -->
      <rect x="167" y="98" width="36" height="68" rx="18" fill="${INK}"/>
      <rect x="178" y="110" width="14" height="44" rx="7" fill="#fffaf0"/>
      <rect x="309" y="98" width="36" height="68" rx="18" fill="${INK}"/>
      <rect x="320" y="110" width="14" height="44" rx="7" fill="#fffaf0"/>

      <!-- 元气可爱笑脸 -->
      <!-- 左眼 -->
      <ellipse cx="202" cy="274" rx="15" ry="19" fill="${INK}"/>
      <circle cx="197" cy="267" r="6" fill="#ffffff"/>
      <circle cx="207" cy="281" r="2.8" fill="#ffffff"/>

      <!-- 右眼（星夜为俏皮眨眼） -->
      ${
        t.wink
          ? `<path d="M292 276 Q310 256 328 276" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>`
          : `<ellipse cx="310" cy="274" rx="15" ry="19" fill="${INK}"/>
             <circle cx="305" cy="267" r="6" fill="#ffffff"/>
             <circle cx="315" cy="281" r="2.8" fill="#ffffff"/>`
      }

      <!-- 腮红 -->
      <ellipse cx="164" cy="300" rx="20" ry="11" fill="${t.blush}" opacity="0.58"/>
      <ellipse cx="348" cy="300" rx="20" ry="11" fill="${t.blush}" opacity="0.58"/>

      <!-- 元气大笑嘴巴 -->
      <path d="M229 289 Q256 331 283 289 Z" fill="#ff7a70" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
      <ellipse cx="256" cy="306" rx="12" ry="5.5" fill="#ffb8b0"/>

      <!-- 底部 4 颗彩色元气打卡圆点 -->
      ${t.dots
        .map(
          (c, i) =>
            `<circle cx="${181 + i * 50}" cy="358" r="14.5" fill="${c}" stroke="${INK}" stroke-width="7.5"/>`
        )
        .join("")}
    </g>

    <!-- 右上角主题专属贴纸挂件 -->
    ${charmSvg(id)}

    <!-- 左下角元气四角星闪光 -->
    <g transform="translate(96 396) rotate(-10)">
      <path d="M0 -24 L6.5 -6.5 L24 0 L6.5 6.5 L0 24 L-6.5 6.5 L-24 0 L-6.5 -6.5 Z"
        fill="${t.spark}" stroke="${INK}" stroke-width="8.5" stroke-linejoin="round"/>
    </g>
  </g>
</svg>`;
}

async function main() {
  const pub = join(process.cwd(), "public");
  const dir = join(pub, "icons");
  mkdirSync(dir, { recursive: true });

  const render = async (svg, size, outPath) => {
    await sharp(Buffer.from(svg), { density: 288 })
      .resize(size, size)
      .png({ compressionLevel: 9, palette: false })
      .toFile(outPath);
  };

  // 默认主图标（candy 糖果元气版）
  await render(buildIconSvg("candy", "rounded"), 64, join(pub, "favicon.png"));
  await render(buildIconSvg("candy", "rounded"), 192, join(pub, "icon-192.png"));
  await render(buildIconSvg("candy", "rounded"), 512, join(pub, "icon-512.png"));
  await render(buildIconSvg("candy", "maskable"), 512, join(pub, "icon-maskable-512.png"));
  await render(buildIconSvg("candy", "apple"), 180, join(pub, "apple-touch-icon.png"));

  // 6 套主题专属图标（供 Safari 按主题安装到主屏幕 + 浏览器标签页联动）
  for (const id of Object.keys(ICON_THEMES)) {
    await render(buildIconSvg(id, "apple"), 180, join(dir, `apple-${id}.png`));
    await render(buildIconSvg(id, "rounded"), 64, join(dir, `fav-${id}.png`));
  }

  console.log("[gen-icons] generated default + 6 theme icons in public/ & public/icons/");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
