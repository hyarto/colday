import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { diffDays, dom, weekdayLabel } from "@/lib/date";
import { fmtTemp, loadForecast, readCachedForecast, wmo, type ForecastData, type ForecastDay } from "@/lib/weather";
import { followExpand } from "@/lib/scroll";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { RoundBtn } from "./ui";

type SkyKind = "sun" | "night" | "partly" | "cloud" | "rain" | "snow" | "storm";

function skyKind(code: number, isDay: boolean): SkyKind {
  if (code === 0) return isDay ? "sun" : "night";
  if (code === 1 || code === 2) return isDay ? "partly" : "night";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 || code === 82) return "storm";
  if (code >= 51) return "rain";
  return isDay ? "partly" : "night";
}

const SKY_STYLE: Record<SkyKind, { bg: string; accent: string }> = {
  sun: { bg: "linear-gradient(135deg, #fff3b8 0%, #ffe6a7 48%, #d9f1ff 100%)", accent: "#ffb703" },
  night: { bg: "linear-gradient(135deg, #e5e0ff 0%, #d8e7ff 55%, #eef2ff 100%)", accent: "#7c6cf0" },
  partly: { bg: "linear-gradient(135deg, #daf1ff 0%, #eef7ff 55%, #fff3c9 100%)", accent: "#55b8ff" },
  cloud: { bg: "linear-gradient(135deg, #e5ecf7 0%, #f2f5fb 60%, #e6eef8 100%)", accent: "#7b8fa6" },
  rain: { bg: "linear-gradient(135deg, #cde8ff 0%, #dcebff 52%, #e6e4ff 100%)", accent: "#3b9eff" },
  snow: { bg: "linear-gradient(135deg, #e0f5ff 0%, #eef7ff 55%, #f3eeff 100%)", accent: "#66c2ff" },
  storm: { bg: "linear-gradient(135deg, #d7dcf8 0%, #e5ddff 55%, #d6e4ff 100%)", accent: "#7c6cf0" },
};

/** 手绘涂鸦风动态天气插画 */
function WeatherScene({ kind }: { kind: SkyKind }) {
  return (
    <svg viewBox="0 0 72 72" className="h-[66px] w-[66px] shrink-0 overflow-visible" aria-hidden>
      {kind === "sun" && (
        <g>
          <g className="wx-spin">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line
                key={a}
                x1="36"
                y1="9"
                x2="36"
                y2="15"
                stroke="#2b2a33"
                strokeWidth="2.8"
                strokeLinecap="round"
                transform={`rotate(${a} 36 36)`}
              />
            ))}
          </g>
          <circle cx="36" cy="36" r="16" fill="#ffd23f" stroke="#2b2a33" strokeWidth="2.6" className="wx-pulse" />
          <circle cx="31" cy="34" r="1.6" fill="#2b2a33" />
          <circle cx="41" cy="34" r="1.6" fill="#2b2a33" />
          <path d="M32.5 39.5q3.5 3 7 0" fill="none" stroke="#2b2a33" strokeWidth="2" strokeLinecap="round" />
          <circle cx="57" cy="17" r="2.2" fill="#ff9f43" className="wx-pulse" />
        </g>
      )}

      {kind === "night" && (
        <g>
          <g className="wx-pulse">
            <path
              d="M44 18a17 17 0 1 0 11 29.5A14 14 0 1 1 44 18z"
              fill="#ffd966"
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          <path d="M18 22l1.6 3.4L23 27l-3.4 1.6L18 32l-1.6-3.4L13 27l3.4-1.6z" fill="#a78bfa" className="wx-pulse" />
          <circle cx="55" cy="22" r="2.3" fill="#fff" stroke="#2b2a33" strokeWidth="1.5" />
          <circle cx="23" cy="52" r="1.8" fill="#a78bfa" />
        </g>
      )}

      {kind === "partly" && (
        <g>
          <g className="wx-spin">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <line
                key={a}
                x1="46"
                y1="10"
                x2="46"
                y2="14.5"
                stroke="#2b2a33"
                strokeWidth="2.3"
                strokeLinecap="round"
                transform={`rotate(${a} 46 26)`}
              />
            ))}
          </g>
          <circle cx="46" cy="26" r="11.5" fill="#ffd23f" stroke="#2b2a33" strokeWidth="2.4" className="wx-pulse" />
          <g className="wx-drift">
            <path
              d="M19 52h32a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 26.2 29a11 11 0 0 0-7.2 23z"
              fill="#fff"
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {kind === "cloud" && (
        <g>
          <g className="wx-drift-slow">
            <path
              d="M27 36h25a8 8 0 0 0 1-15.9A10.5 10.5 0 0 0 32.5 18 8.5 8.5 0 0 0 27 36z"
              fill="#dce8f8"
              stroke="#2b2a33"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
          <g className="wx-drift">
            <path
              d="M17 53h35a10 10 0 0 0 1.3-19.9A13.5 13.5 0 0 0 27 30a11 11 0 0 0-10 23z"
              fill="#fff"
              stroke="#2b2a33"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {kind === "rain" && (
        <g>
          <g className="wx-drift">
            <path
              d="M18 44h34a9.5 9.5 0 0 0 1.2-18.9A13 13 0 0 0 28 22a10.5 10.5 0 0 0-10 22z"
              fill="#fff"
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          {[
            { x: 24, delay: "0s" },
            { x: 35, delay: "0.35s" },
            { x: 46, delay: "0.7s" },
          ].map((d) => (
            <line
              key={d.x}
              x1={d.x}
              y1="48"
              x2={d.x - 2.5}
              y2="56"
              stroke="#3b9eff"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="wx-rain"
              style={{ animationDelay: d.delay }}
            />
          ))}
        </g>
      )}

      {kind === "snow" && (
        <g>
          <g className="wx-drift">
            <path
              d="M18 43h34a9.5 9.5 0 0 0 1.2-18.9A13 13 0 0 0 28 21a10.5 10.5 0 0 0-10 22z"
              fill="#fff"
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          {[
            { x: 24, delay: "0s" },
            { x: 36, delay: "0.8s" },
            { x: 47, delay: "1.6s" },
          ].map((s) => (
            <g key={s.x} className="wx-snow" style={{ animationDelay: s.delay }}>
              <circle cx={s.x} cy="51" r="3" fill="#fff" stroke="#2b2a33" strokeWidth="1.7" />
            </g>
          ))}
        </g>
      )}

      {kind === "storm" && (
        <g>
          <g className="wx-drift">
            <path
              d="M18 42h34a9.5 9.5 0 0 0 1.2-18.9A13 13 0 0 0 28 20a10.5 10.5 0 0 0-10 22z"
              fill="#e4e7f8"
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          <path
            d="M38 42l-5 11h5l-3 10 10-13h-5.5l4-8z"
            fill="#ffd23f"
            stroke="#2b2a33"
            strokeWidth="2"
            strokeLinejoin="round"
            className="wx-flash"
          />
          <line x1="24" y1="47" x2="21.5" y2="55" stroke="#3b9eff" strokeWidth="2.6" strokeLinecap="round" className="wx-rain" />
          <line
            x1="49"
            y1="47"
            x2="46.5"
            y2="55"
            stroke="#3b9eff"
            strokeWidth="2.6"
            strokeLinecap="round"
            className="wx-rain"
            style={{ animationDelay: "0.45s" }}
          />
        </g>
      )}
    </svg>
  );
}

function dayTag(date: string, today: string): string {
  const d = diffDays(date, today);
  if (d === 0) return "今天";
  if (d === -1) return "昨天";
  if (d === -2) return "前天";
  if (d === 1) return "明天";
  if (d === 2) return "后天";
  return weekdayLabel(date);
}

const shortMD = (s: string) => `${Number(s.slice(5, 7))}/${dom(s)}`;

function smoothPath(pts: [number, number][]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

function ForecastChart({
  days,
  today,
  selectedDate,
  onSelect,
}: {
  days: ForecastDay[];
  today: string;
  selectedDate: string;
  onSelect: (d: string) => void;
}) {
  const W = 320;
  const H = 136;
  const padL = 20;
  const padR = 20;
  const topY = 24;
  const botY = 86;
  const rainBaseY = 114;
  const rainMaxH = 20;

  const { hiPts, loPts, bandPath, hiPath, loPath, todayX, rainBars } = useMemo(() => {
    const n = days.length;
    const stepX = n > 1 ? (W - padL - padR) / (n - 1) : 0;
    const allT = days.flatMap((d) => [d.hi, d.lo]);
    const minT = Math.min(...allT) - 1;
    const maxT = Math.max(...allT) + 1;
    const span = Math.max(4, maxT - minT);
    const yOf = (t: number) => botY - ((t - minT) / span) * (botY - topY);

    const hiP: [number, number][] = days.map((d, i) => [padL + i * stepX, yOf(d.hi)]);
    const loP: [number, number][] = days.map((d, i) => [padL + i * stepX, yOf(d.lo)]);
    const hPath = smoothPath(hiP);
    const lPath = smoothPath(loP);
    const revLo = [...loP].reverse();
    let band = hPath;
    if (revLo.length > 0) {
      band += ` L${revLo[0][0].toFixed(1)},${revLo[0][1].toFixed(1)}`;
      for (let i = 0; i < revLo.length - 1; i++) {
        const [x0, y0] = revLo[i];
        const [x1, y1] = revLo[i + 1];
        const mx = (x0 + x1) / 2;
        band += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      band += " Z";
    }
    const tIdx = days.findIndex((d) => d.date === today);
    const maxRain = Math.max(4, ...days.map((d) => d.rain ?? 0));
    const bars = days.map((d, i) => {
      const r = d.rain ?? 0;
      const p = d.pop ?? 0;
      const ratio = r > 0 ? Math.max(0.22, Math.min(1, r / maxRain)) : p >= 20 ? (p / 100) * 0.65 : 0;
      return { x: padL + i * stepX, h: ratio * rainMaxH, has: ratio > 0 };
    });
    return {
      hiPts: hiP,
      loPts: loP,
      bandPath: band,
      hiPath: hPath,
      loPath: lPath,
      todayX: tIdx >= 0 ? padL + tIdx * stepX : null,
      rainBars: bars,
    };
  }, [days, today]);

  return (
    <div className="rounded-2xl border-2 border-ink/15 bg-white/85 px-1.5 pt-2 pb-1">
      <div className="mb-1 flex items-center justify-between px-2 text-[10.5px] font-black text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-coral" />
            最高
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky" />
            最低
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-sky/55" />
            降雨
          </span>
        </span>
        <span>点击节点切换日期</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none">
        <defs>
          <linearGradient id="wxBand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff9f43" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#55b8ff" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {/* 过往区间底色 + 今日虚线分界 */}
        {todayX != null && (
          <>
            <rect x={4} y={6} width={Math.max(0, todayX - 4)} height={rainBaseY - 4} rx={8} fill="#2b2a33" fillOpacity="0.04" />
            <line x1={todayX} y1={8} x2={todayX} y2={rainBaseY + 2} stroke="#2b2a33" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="3 3" />
            <text x={Math.max(12, todayX / 2)} y={15} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#6b6878">
              过往
            </text>
            <text x={Math.min(W - 14, todayX + (W - todayX) / 2)} y={15} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#3b9eff">
              预报
            </text>
          </>
        )}

        {/* 降雨柱状底条 */}
        {rainBars.map((b, i) =>
          b.has ? (
            <rect
              key={days[i].date}
              x={b.x - 5}
              y={rainBaseY - b.h}
              width={10}
              height={b.h}
              rx={3}
              fill="#55b8ff"
              fillOpacity={days[i].date === selectedDate ? "0.85" : "0.45"}
              className="chart-bar-up"
              style={{ animationDelay: `${i * 25}ms` }}
            />
          ) : null
        )}

        {/* 温差彩带 + 两条折线 */}
        <path d={bandPath} fill="url(#wxBand)" />
        <path d={hiPath} fill="none" stroke="#ff7a70" strokeWidth="2.5" strokeLinecap="round" pathLength={100} className="chart-line-in" />
        <path
          d={loPath}
          fill="none"
          stroke="#55b8ff"
          strokeWidth="2.5"
          strokeLinecap="round"
          pathLength={100}
          className="chart-line-in"
          style={{ animationDelay: "70ms" }}
        />

        {/* 可点击日期节点 */}
        {days.map((d, i) => {
          const [hx, hy] = hiPts[i];
          const [lx, ly] = loPts[i];
          const sel = d.date === selectedDate;
          const isT = d.date === today;
          return (
            <g key={d.date} className="cursor-pointer" onClick={() => onSelect(d.date)}>
              <rect x={hx - 16} y={6} width={32} height={H - 8} fill="transparent" />
              <circle
                cx={hx}
                cy={hy}
                r={sel ? 4.5 : 3}
                fill={sel ? "#ffd23f" : "#fff"}
                stroke="#2b2a33"
                strokeWidth={sel ? 2.2 : 1.7}
              />
              <circle
                cx={lx}
                cy={ly}
                r={sel ? 4.5 : 3}
                fill={sel ? "#55b8ff" : "#fff"}
                stroke="#2b2a33"
                strokeWidth={sel ? 2.2 : 1.7}
              />
              {(sel || isT || i === 0 || i === days.length - 1) && (
                <>
                  <text x={hx} y={hy - 7} textAnchor="middle" fontSize="9" fontWeight="900" fill="#2b2a33">
                    {Math.round(d.hi)}°
                  </text>
                  <text x={lx} y={ly + 12} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#6b6878">
                    {Math.round(d.lo)}°
                  </text>
                </>
              )}
              <text
                x={hx}
                y={H - 5}
                textAnchor="middle"
                fontSize="9"
                fontWeight={sel || isT ? "900" : "700"}
                fill={sel ? "#2b2a33" : isT ? "#ff7a70" : "#6b6878"}
              >
                {isT ? "今" : shortMD(d.date)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function WeatherCard() {
  const { today, toast } = useStore();
  const [data, setData] = useState<ForecastData | null>(() => readCachedForecast());
  const [loading, setLoading] = useState(!readCachedForecast());
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>(today);
  const [chartOpen, setChartOpen] = useState(false);

  const cardRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const todayBtnRef = useRef<HTMLButtonElement>(null);
  const centeredOnce = useRef(false);
  const wasChartOpen = useRef(false);

  const fetchAll = async (opts: { force?: boolean; useGps?: boolean; notify?: boolean } = {}) => {
    if (opts.force) setRefreshing(true);
    else if (!data) setLoading(true);
    const r = await loadForecast(today, { force: opts.force, useGps: opts.useGps });
    if (r.data) {
      setData(r.data);
      setErr(null);
      if (opts.notify) toast(r.data.place ? `已更新 ${r.data.place} 天气` : "天气已更新", "🌤️");
    } else if (r.error) {
      setErr(r.error);
      if (opts.notify) toast(r.error, "☁️");
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    setSelected(today);
    void fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  // 首次拿到数据后把「今天」滚到横条中间偏左，过往与未来一眼同时可见
  useLayoutEffect(() => {
    if (!data || centeredOnce.current) return;
    const strip = stripRef.current;
    const btn = todayBtnRef.current;
    if (!strip || !btn) return;
    centeredOnce.current = true;
    const target = btn.offsetLeft - Math.max(16, (strip.clientWidth - btn.offsetWidth) * 0.42);
    strip.scrollLeft = Math.max(0, target);
  }, [data]);

  // 展开温差降雨曲线时帧同步边展开边跟滚
  useEffect(() => {
    if (chartOpen === wasChartOpen.current) return;
    wasChartOpen.current = chartOpen;
    return followExpand(cardRef.current, {
      pad: 16,
      duration: chartOpen ? 230 : 190,
      expand: chartOpen,
    });
  }, [chartOpen]);

  if (loading && !data) {
    return (
      <section className="doodle overflow-hidden !p-0" aria-label="天气预报">
        <div className="animate-pulse bg-sky/25 p-3">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-2xl border-2 border-ink/15 bg-white/70" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-28 rounded-full bg-white/80" />
              <div className="h-7 w-20 rounded-full bg-white/80" />
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-white/60" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="doodle flex items-center gap-3 p-3" aria-label="天气预报">
        <span className="animate-floaty text-3xl">⛅</span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-black">天气预报暂时连不上</div>
          <div className="truncate text-xs font-bold text-ink-soft">{err || "检查网络或位置权限后重试"}</div>
        </div>
        <RoundBtn icon="refresh" size={34} color="#ffd23f" onClick={() => void fetchAll({ force: true, useGps: true, notify: true })} label="重试" />
      </section>
    );
  }

  const activeDay = data.days.find((d) => d.date === selected) ?? data.days.find((d) => d.date === today) ?? data.days[0];
  const isToday = activeDay.date === today;
  const isPast = activeDay.date < today;
  const code = isToday ? data.current.code : activeDay.code;
  const info = wmo(code);
  const kind = skyKind(code, isToday ? data.isDay : true);
  const sky = SKY_STYLE[kind];

  const humVal = isToday ? data.current.hum ?? activeDay.hum : activeDay.hum;
  const windVal = isToday ? data.current.wind ?? activeDay.wind : activeDay.wind;
  const rainMm = activeDay.rain ?? (isToday ? data.current.rain : undefined);
  const rainPop = activeDay.pop;
  const rainPrimary =
    rainPop != null
      ? `${Math.round(rainPop)}%`
      : rainMm != null && rainMm >= 0.1
        ? `${rainMm.toFixed(1)}mm`
        : "0mm";
  const rainSub =
    rainPop != null && rainMm != null && rainMm >= 0.1
      ? `${rainMm.toFixed(1)}mm`
      : isPast
        ? rainMm != null && rainMm >= 0.1
          ? "实测降雨"
          : "无降雨"
        : rainPop != null && rainPop >= 50
          ? "记得带伞"
          : "降雨概率";
  const humPct = humVal != null ? Math.max(0, Math.min(100, Math.round(humVal))) : null;
  const stale = Date.now() - data.fetchedAt > 3600_000;
  const motion = chartOpen
    ? "duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
    : "duration-[180ms] ease-[cubic-bezier(0.4,0,0.2,1)]";

  return (
    <section ref={cardRef} className="doodle overflow-hidden !p-0" aria-label="天气预报">
      {/* 顶部动态天空区 */}
      <div className="border-b-[2.5px] border-ink p-3 transition-all duration-300" style={{ background: sky.bg }}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void fetchAll({ force: true, useGps: true, notify: true })}
            className="press inline-flex min-w-0 items-center gap-1 rounded-full border-2 border-ink bg-white/85 px-2 py-0.5 text-xs font-black"
            title="点击重新定位并刷新天气"
          >
            <span>📍</span>
            <span className="max-w-[6.5rem] truncate">{data.place || "附近"}</span>
          </button>

          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border-2 border-ink px-2 py-0.5 text-[11px] font-black",
              isToday ? "bg-sun" : isPast ? "bg-[#f2ecff]" : "bg-sky/50"
            )}
          >
            {isToday && <span className="wx-live h-1.5 w-1.5 rounded-full bg-coral" />}
            {isToday ? "实时" : isPast ? `过往 · ${dayTag(activeDay.date, today)}` : `预报 · ${dayTag(activeDay.date, today)}`}
          </span>

          <div className="flex-1" />

          {!isToday && (
            <button
              type="button"
              onClick={() => setSelected(today)}
              className="press rounded-full border-2 border-ink bg-sun px-2 py-0.5 text-[11px] font-black"
            >
              回今天
            </button>
          )}
          <RoundBtn
            icon="refresh"
            size={30}
            color="#fff"
            disabled={refreshing}
            onClick={() => void fetchAll({ force: true, useGps: true, notify: true })}
            label="刷新天气"
            className={refreshing ? "[&_svg]:animate-[spin360_0.9s_linear_infinite]" : undefined}
          />
        </div>

        {/* 主温度与手绘天气动画 */}
        <div className="mt-2 flex items-center gap-2.5">
          <div key={`${activeDay.date}-${kind}`} className="animate-swap">
            <WeatherScene kind={kind} />
          </div>
          <div className="min-w-0 flex-1">
            <div key={activeDay.date} className="animate-num-pop flex items-baseline gap-1.5">
              {isToday ? (
                <>
                  <span className="text-[36px] leading-none font-black tracking-tight tabular-nums">{fmtTemp(data.current.temp)}</span>
                  <span className="text-xs font-black text-ink/70 tabular-nums">
                    {fmtTemp(activeDay.hi)} / {fmtTemp(activeDay.lo)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[32px] leading-none font-black tracking-tight tabular-nums">{fmtTemp(activeDay.hi)}</span>
                  <span className="text-base font-black text-ink/55 tabular-nums">/ {fmtTemp(activeDay.lo)}</span>
                </>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold text-ink/80">
              <span>{info.label}</span>
              <span className="opacity-45">·</span>
              {isToday ? (
                <span className="tabular-nums">体感 {fmtTemp(data.current.feels)}</span>
              ) : activeDay.feelsHi != null && activeDay.feelsLo != null ? (
                <span className="tabular-nums">
                  体感 {fmtTemp(activeDay.feelsLo)}~{fmtTemp(activeDay.feelsHi)}
                </span>
              ) : (
                <span className="tabular-nums">{shortMD(activeDay.date)}</span>
              )}
              {stale && <span className="rounded bg-white/75 px-1 text-[10px] font-bold text-ink-soft">缓存</span>}
            </div>
          </div>
        </div>

        {/* 4 项关键指标：温差/体感、湿度、降雨、风速 */}
        <div key={`m-${activeDay.date}`} className="animate-swap mt-2.5 grid grid-cols-4 gap-1.5">
          <div className="rounded-xl border-2 border-ink/15 bg-white/80 px-1.5 py-1.5 text-center">
            <div className="text-[10px] font-bold text-ink-soft">🌡️ {isToday ? "温差" : "日期"}</div>
            <div className="mt-0.5 text-[12px] leading-tight font-black whitespace-nowrap tabular-nums">
              {isToday ? `${Math.round(activeDay.lo)}~${Math.round(activeDay.hi)}°` : shortMD(activeDay.date)}
            </div>
            <div className="mt-0.5 text-[9.5px] font-bold text-ink-soft">
              {isToday ? `差 ${Math.max(0, Math.round(activeDay.hi - activeDay.lo))}°` : weekdayLabel(activeDay.date)}
            </div>
          </div>

          <div className="rounded-xl border-2 border-ink/15 bg-white/80 px-1.5 py-1.5 text-center">
            <div className="text-[10px] font-bold text-ink-soft">💧 湿度</div>
            <div className="mt-0.5 text-[12px] leading-tight font-black tabular-nums">{humPct != null ? `${humPct}%` : "–"}</div>
            <div className="mx-auto mt-1 h-1.5 w-10 overflow-hidden rounded-full border border-ink/25 bg-cream/80">
              <div
                className="chart-bar-right h-full rounded-full bg-sky"
                style={{ width: `${humPct ?? 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border-2 border-ink/15 bg-white/80 px-1.5 py-1.5 text-center">
            <div className="text-[10px] font-bold text-ink-soft">☔ 降雨</div>
            <div className="mt-0.5 text-[12px] leading-tight font-black whitespace-nowrap tabular-nums">{rainPrimary}</div>
            <div className="mt-0.5 truncate text-[9.5px] font-bold text-ink-soft tabular-nums">{rainSub}</div>
          </div>

          <div className="rounded-xl border-2 border-ink/15 bg-white/80 px-1.5 py-1.5 text-center">
            <div className="text-[10px] font-bold text-ink-soft">💨 风速</div>
            <div className="mt-0.5 text-[12px] leading-tight font-black whitespace-nowrap tabular-nums">
              {windVal != null ? `${Math.round(windVal)}km/h` : "–"}
            </div>
            <div className="mt-0.5 text-[9.5px] font-bold text-ink-soft">
              {windVal == null ? "–" : windVal >= 30 ? "大风" : windVal >= 15 ? "微风" : "轻风"}
            </div>
          </div>
        </div>
      </div>

      {/* 过往 3 天 · 今天 · 未来 5 天 交互时间轴 */}
      <div className="bg-white px-3 pt-2.5 pb-2">
        <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-0.5">
              <span className="h-2 w-2 rounded-full border border-ink/50 bg-[#e5dcff]" />
              过往
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <span className="h-2 w-2 rounded-full border border-ink/60 bg-sun" />
              今天
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <span className="h-2 w-2 rounded-full border border-ink/50 bg-sky/70" />
              预报
            </span>
          </span>
          <span className="opacity-75">左右滑动切换</span>
        </div>

        <div ref={stripRef} className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pt-0.5 pb-1">
          {data.days.map((d) => {
            const sel = d.date === activeDay.date;
            const isT = d.date === today;
            const past = d.date < today;
            const dm = wmo(d.code);
            const hasRain = (d.rain ?? 0) >= 0.1 || (d.pop ?? 0) >= 20;
            const rainChip =
              (d.pop ?? 0) >= 20
                ? `${Math.round(d.pop!)}%`
                : (d.rain ?? 0) >= 0.1
                  ? `${d.rain!.toFixed(1)}mm`
                  : null;
            return (
              <button
                key={d.date}
                ref={isT ? todayBtnRef : undefined}
                type="button"
                aria-pressed={sel}
                onClick={() => setSelected(d.date)}
                className={cn(
                  "press flex w-[62px] shrink-0 flex-col items-center rounded-2xl border-2 px-1 py-1.5 transition-all duration-150",
                  sel
                    ? isT
                      ? "border-ink bg-sun shadow-hard-sm"
                      : past
                        ? "border-ink bg-[#f2ecff] shadow-hard-sm"
                        : "border-ink bg-sky/35 shadow-hard-sm"
                    : isT
                      ? "border-ink/55 bg-sun/35"
                      : past
                        ? "border-ink/12 bg-cream/45 text-ink/75"
                        : "border-ink/15 bg-white"
                )}
              >
                <span className="text-[11px] leading-tight font-black">{dayTag(d.date, today)}</span>
                <span className="text-[9.5px] leading-tight font-bold text-ink-soft tabular-nums">{shortMD(d.date)}</span>
                <span className="my-1 text-lg leading-none">{dm.emoji}</span>
                <span className="text-[10.5px] leading-tight font-black whitespace-nowrap tabular-nums">
                  {Math.round(d.hi)}°/{Math.round(d.lo)}°
                </span>
                <span className={cn("mt-0.5 text-[9.5px] leading-none font-black tabular-nums", hasRain ? "text-[#2684d4]" : "text-ink/20")}>
                  {rainChip ? `💧${rainChip}` : "·"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 可折叠：9 天温差与降雨趋势曲线 */}
      <div className="border-t-2 border-dashed border-ink/15 bg-cream/30">
        <button
          type="button"
          aria-expanded={chartOpen}
          onClick={() => setChartOpen((o) => !o)}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-black text-ink/75"
        >
          <span>📈 温差与降雨趋势曲线</span>
          <Icon n="down" size={16} sw={2.8} className={cn("transition-transform duration-200", chartOpen && "rotate-180")} />
        </button>
        <div
          className={cn("grid transition-[grid-template-rows,opacity]", motion, !chartOpen && "pointer-events-none")}
          style={{ gridTemplateRows: chartOpen ? "1fr" : "0fr", opacity: chartOpen ? 1 : 0 }}
          aria-hidden={!chartOpen}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={cn("px-2.5 pb-2.5 transition-transform", motion, chartOpen ? "translate-y-0" : "-translate-y-1.5")}>
              {chartOpen && (
                <ForecastChart days={data.days} today={today} selectedDate={activeDay.date} onSelect={setSelected} />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
