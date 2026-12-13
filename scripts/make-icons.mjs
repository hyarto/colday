// 生成 PWA 图标（纯 Node，无依赖）：node scripts/make-icons.mjs
import zlib from "node:zlib";
import fs from "node:fs";

const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const png = (w, h, rgba) => {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const INK = hex("#2b2a33");
const sdRR = (x, y, cx, cy, hw, hh, r) => {
  const qx = Math.abs(x - cx) - hw + r;
  const qy = Math.abs(y - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const sdC = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;

// 返回 [r,g,b,a]，坐标 0..1
function shade(x, y, maskable) {
  let col = null;
  // 背景
  if (maskable) {
    const t = (x + y) / 2;
    col = mix(hex("#ffd23f"), hex("#ff9f43"), t);
  } else if (sdRR(x, y, 0.5, 0.5, 0.5, 0.5, 0.225) < 0) {
    const t = (x + y) / 2;
    col = mix(hex("#ffd23f"), hex("#ff9f43"), t);
  } else return [0, 0, 0, 0];

  // 内容缩放（maskable 留安全区）
  const k = maskable ? 0.78 : 1;
  const X = (x - 0.5) / k + 0.5;
  const Y = (y - 0.5) / k + 0.5;

  // 卡片阴影
  if (sdRR(X, Y, 0.53, 0.55, 0.285, 0.27, 0.075) < 0) col = INK;
  // 卡片描边
  if (sdRR(X, Y, 0.5, 0.52, 0.292, 0.282, 0.082) < 0) col = INK;
  // 卡片
  if (sdRR(X, Y, 0.5, 0.52, 0.272, 0.262, 0.068) < 0) {
    col = Y < 0.4 ? hex("#ff7a70") : hex("#ffffff");
    const dots = [
      [0.385, 0.5, "#4ed8a8"],
      [0.5, 0.5, "#55b8ff"],
      [0.615, 0.5, "#a78bfa"],
      [0.385, 0.62, "#ff8fc7"],
      [0.5, 0.62, "#ffd23f"],
      [0.615, 0.62, "#ff9f43"],
    ];
    for (const [dx, dy, c] of dots) {
      const d = sdC(X, Y, dx, dy, 0.042);
      if (d < 0.012) col = INK;
      if (d < 0) col = hex(c);
    }
  }
  // 装订环
  for (const rx of [0.4, 0.6]) {
    if (sdRR(X, Y, rx, 0.27, 0.022, 0.05, 0.022) < 0) col = INK;
  }
  return [...col, 255];
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function render(size, maskable) {
  const SS = 3;
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = shade((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size, maskable);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      const o = (py * size + px) * 4;
      if (a > 0) {
        buf[o] = Math.round(r / a);
        buf[o + 1] = Math.round(g / a);
        buf[o + 2] = Math.round(b / a);
        buf[o + 3] = Math.round(a / (SS * SS));
      }
    }
  }
  return png(size, size, buf);
}

fs.mkdirSync("public", { recursive: true });
fs.writeFileSync("public/icon-192.png", render(192, false));
fs.writeFileSync("public/icon-512.png", render(512, false));
fs.writeFileSync("public/icon-maskable-512.png", render(512, true));
fs.writeFileSync("public/apple-touch-icon.png", render(180, true));
fs.writeFileSync("public/favicon.png", render(64, false));
console.log("icons ok");
