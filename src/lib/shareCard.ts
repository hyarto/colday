import type { Checkin } from "@/types";
import { fmtMD, weekdayLabel } from "./date";
import { getPhoto } from "./photoStore";
import { wmo } from "./weather";

const INK = "#2b2a33";

/** 把穿搭 + 天气合成一张图(刻意不带地名,避免分享时暴露位置) */
export async function buildShareImage(c: Checkin): Promise<Blob | null> {
  const blob = c.file ? await getPhoto(c.file) : null;
  if (!blob) return null;
  const img = await createImageBitmap(blob);
  const W = 900;
  const pad = 36;
  const ph = Math.round(((W - pad * 2) * img.height) / img.width);
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = ph + pad * 2 + 180;
  const g = cv.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#fff6dc";
  g.fillRect(0, 0, cv.width, cv.height);
  g.save();
  g.beginPath();
  g.roundRect(pad, pad, W - pad * 2, ph, 36);
  g.clip();
  g.drawImage(img, pad, pad, W - pad * 2, ph);
  g.restore();
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.beginPath();
  g.roundRect(pad, pad, W - pad * 2, ph, 36);
  g.stroke();
  img.close();

  const y = ph + pad * 2;
  g.fillStyle = INK;
  g.font = "900 56px system-ui, sans-serif";
  g.fillText(`${fmtMD(c.date)} ${weekdayLabel(c.date)}`, pad, y + 48);
  g.font = "700 40px system-ui, sans-serif";
  const w = c.weather;
  if (w) {
    const range = w.lo != null && w.hi != null ? ` · ${Math.round(w.lo)}~${Math.round(w.hi)}°` : "";
    g.fillText(`${wmo(w.code).emoji} ${wmo(w.code).label} ${Math.round(w.temp)}°${range}`, pad, y + 118);
  }
  g.textAlign = "right";
  g.font = "900 32px system-ui, sans-serif";
  g.fillText("ColDay 彩日", W - pad, y + 154);
  return new Promise((res) => cv.toBlob(res, "image/png"));
}

/** 优先走系统分享面板,不支持则下载 */
export async function shareOutfit(c: Checkin): Promise<"shared" | "saved" | "cancelled" | "nophoto"> {
  const blob = await buildShareImage(c);
  if (!blob) return "nophoto";
  const file = new File([blob], `colday-${c.date}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "saved";
}
