import { WxIcon } from "@/components/art/WeatherArt";
import { useState, type ReactNode } from "react";
import type { Checkin, Weather } from "@/types";
import { usePhoto } from "@/lib/media";
import { fmtTemp, wmo } from "@/lib/weather";
import { cn } from "@/utils/cn";
import { Doo } from "@/components/art/Doo";

/** 一行天气:☀️ 23° 晴 · 深圳 */
export function WeatherLine({ w, place, loading, className }: { w?: Weather; place?: string; loading?: boolean; className?: string }) {
  if (loading) return <span className={cn("animate-pulse text-sm font-black", className)}><Doo e="📍" size={15} /> 定位中…</span>;
  if (!w) return <span className={cn("text-sm font-black opacity-80", className)}>{place ? <><Doo e="📍" size={15} /> {place}</> : <><Doo e="🌡️" size={15} /> 暂无天气</>}</span>;
  const m = wmo(w.code);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-black", className)}>
      <WxIcon code={w.code} size={24} />
      <span className="tabular-nums">{fmtTemp(w.temp)}</span>
      <span>{m.label}</span>
      {place && <span className="max-w-[8rem] truncate opacity-80">· {place}</span>}
    </span>
  );
}

/** 天气明细(回看用):体感 / 最高最低 / 湿度 / 风速 / 降水概率 */
export function WeatherDetail({ c }: { c: Checkin }) {
  const w = c.weather;
  if (!w) return null;
  const items: [string, string][] = [
    ["体感", fmtTemp(w.feels)],
    ["最高", fmtTemp(w.hi)],
    ["最低", fmtTemp(w.lo)],
    ["湿度", w.hum != null ? `${Math.round(w.hum)}%` : "–"],
    ["风速", w.wind != null ? `${Math.round(w.wind)}km/h` : "–"],
    ["降水", w.pop != null ? `${Math.round(w.pop)}%` : "–"],
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map(([k, v]) => (
        <div key={k} className="doodle-sm bg-white py-1.5 text-center">
          <div className="text-[11px] font-bold text-ink-soft">{k}</div>
          <div className="text-base font-black tabular-nums">{v}</div>
        </div>
      ))}
    </div>
  );
}

/** 打卡照片:本地有就显示;没有时占位(☁️ 云端 / 天气 emoji)。remote=true 才会去 bucket 下载 */
export function PhotoImg({ c, remote = false, className, fit = "cover" }: { c: Checkin; remote?: boolean; className?: string; fit?: "cover" | "contain" }) {
  const p = usePhoto(c, remote);
  // 挂载时已经有图(缓存命中)就不做淡入,避免翻页/重开时闪一下
  const [instant] = useState(() => !!p.url);
  const w = c.weather ? wmo(c.weather.code) : null;
  if (p.url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={p.url}
        alt={`${c.date} 穿搭`}
        draggable={false}
        className={cn(!instant && "img-in", "h-full w-full", fit === "cover" ? "object-cover" : "object-contain", className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-1 bg-sky/40 text-center",
        className
      )}
    >
      <span className={cn("text-4xl", p.status === "loading" && "late-in")}>{p.status === "loading" ? <Doo e="⏳" size={44} /> : p.status === "cloud" ? <Doo e="☁️" size={48} /> : p.status === "error" ? <Doo e="⚠️" size={44} /> : (c.weather ? <WxIcon code={c.weather.code} size={44} /> : <Doo e="🌡️" size={44} />)}</span>
      {p.status === "error" && p.err && <span className="px-2 text-[11px] font-bold text-ink-soft">{p.err}</span>}
      {p.status === "error" && (
        <button type="button" onClick={p.retry} className="doodle-sm press bg-white px-2 py-0.5 text-xs font-black">
          重试
        </button>
      )}
    </div>
  );
}

/**
 * 大图舞台:按照片真实宽高比算出尺寸,整张完整显示。
 * M33:旧写法 `aspect-[3/4] max-h-[58dvh] w-full` 在横屏/Pad 上比例被压坏,
 * 图片靠百分比 h-full 定高,部分安卓内核算成 auto → 下半身被裁掉。
 * 现在只限宽(由可用高度反推),图片绝对定位铺满,不依赖百分比高度。
 */
export function PhotoStage({ c, maxH, maxW, children }: { c: Checkin; maxH: string; maxW: string; children?: ReactNode }) {
  const ratio = c.file && c.w && c.h ? c.w / c.h : 3 / 4;
  return (
    <div className="doodle relative mx-auto shrink-0 overflow-hidden bg-white !p-0" style={{ width: `min(100%, ${maxW}, calc(${maxH} * ${ratio.toFixed(4)}))`, aspectRatio: ratio }}>
      {children ?? <PhotoImg c={c} remote fit="contain" className="absolute inset-0" />}
    </div>
  );
}
