import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { diffDays, dom, weekdayLabel } from "@/lib/date";
import {
  fmtTemp,
  loadForecast,
  readCachedForecast,
  readWeatherHistory,
  wmo,
  type ForecastData,
  type ForecastDay,
} from "@/lib/weather";
import { patternOf, themeOf, type Theme } from "@/lib/themes";
import { followExpand } from "@/lib/scroll";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { RoundBtn } from "./ui";

type SkyKind = "sun" | "night" | "partly" | "cloud" | "rain" | "snow" | "storm";

interface TimelineDay extends ForecastDay {
  /** 来自本地天气打卡 / OOTD */
  fromCheckin?: boolean;
  /** 当天有 OOTD 照片 */
  hasPhoto?: boolean;
  /** 打卡时记录的地名 */
  place?: string;
}

function skyKind(code: number, isDay: boolean): SkyKind {
  if (code === 0) return isDay ? "sun" : "night";
  if (code === 1 || code === 2) return isDay ? "partly" : "night";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 || code === 82) return "storm";
  if (code >= 51) return "rain";
  return isDay ? "partly" : "night";
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(ar + (br - ar) * w);
  const g = Math.round(ag + (bg - ag) * w);
  const bl = Math.round(ab + (bb - ab) * w);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

const WX_TONE: Record<SkyKind, { a: string; b: string; hi: string; lo: string; rain: string }> = {
  sun: { a: "#fff0b3", b: "#ffe29c", hi: "#ff7a59", lo: "#55b8ff", rain: "#55b8ff" },
  night: { a: "#dfd7ff", b: "#d0e0ff", hi: "#a78bfa", lo: "#5b9df9", rain: "#7ea8ff" },
  partly: { a: "#d8f0ff", b: "#fff1c7", hi: "#ff8566", lo: "#4eaef7", rain: "#4eaef7" },
  cloud: { a: "#e3eaf5", b: "#eef3fa", hi: "#ff8c78", lo: "#6aa8dc", rain: "#6aa8dc" },
  rain: { a: "#c7e6ff", b: "#dde4ff", hi: "#ff8a73", lo: "#3b9eff", rain: "#3b9eff" },
  snow: { a: "#dcf4ff", b: "#efe9ff", hi: "#7b9cff", lo: "#52bdf6", rain: "#6cc7ff" },
  storm: { a: "#d3d8f8", b: "#e3d6ff", hi: "#9077f5", lo: "#4c8ff0", rain: "#5d7ff5" },
};

/** 融合当前天气气质与全局主题色，输出卡片专属渐变、曲线色与高亮色 */
function buildPalette(kind: SkyKind, theme: Theme) {
  const w = WX_TONE[kind];
  const g1 = mixHex(w.a, theme.cream, 0.36);
  const g2 = mixHex(w.b, theme.tint, 0.4);
  const g3 = mixHex(w.a, theme.blobs[0], 0.25);
  return {
    headerBg: `linear-gradient(135deg, ${g1} 0%, ${g2} 58%, ${g3} 100%)`,
    bodyTint: mixHex("#ffffff", theme.paper, 0.52),
    panelTint: mixHex("#ffffff", theme.cream, 0.45),
    pastTint: mixHex(theme.cream, theme.blobs[0], 0.28),
    pastSelected: mixHex(theme.tint, theme.blobs[2], 0.36),
    futureSelected: mixHex(w.a, theme.bar, 0.3),
    todayBg: mixHex(theme.bar, "#ffd23f", 0.3),
    todaySoft: mixHex(theme.bar, "#ffffff", 0.65),
    hiLine: mixHex(w.hi, theme.bar, 0.22),
    loLine: mixHex(w.lo, theme.blobs[2], 0.18),
    rainBar: mixHex(w.rain, theme.blobs[2], 0.16),
    accent: theme.bar,
    pastZone: theme.dot,
    sunCore: mixHex("#ffd23f", theme.bar, 0.24),
    moonCore: mixHex("#ffd966", theme.bar, 0.2),
    cloudBack: mixHex("#dce8f8", theme.tint, 0.45),
  };
}

/** 手绘涂鸦风动态天气插画（支持迷你与大号两种尺寸，局部配色联动主题） */
function WeatherScene({
  kind,
  size = 62,
  sunCore = "#ffd23f",
  moonCore = "#ffd966",
  cloudBack = "#dce8f8",
  accent = "#ff9f43",
}: {
  kind: SkyKind;
  size?: number;
  sunCore?: string;
  moonCore?: string;
  cloudBack?: string;
  accent?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" style={{ width: size, height: size }} className="shrink-0 overflow-visible" aria-hidden>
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
          <circle cx="36" cy="36" r="16" fill={sunCore} stroke="#2b2a33" strokeWidth="2.6" className="wx-pulse" />
          <circle cx="31" cy="34" r="1.6" fill="#2b2a33" />
          <circle cx="41" cy="34" r="1.6" fill="#2b2a33" />
          <path d="M32.5 39.5q3.5 3 7 0" fill="none" stroke="#2b2a33" strokeWidth="2" strokeLinecap="round" />
          <circle cx="57" cy="17" r="2.3" fill={accent} className="wx-pulse" />
        </g>
      )}

      {kind === "night" && (
        <g>
          <g className="wx-pulse">
            <path
              d="M44 18a17 17 0 1 0 11 29.5A14 14 0 1 1 44 18z"
              fill={moonCore}
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          <path d="M18 22l1.6 3.4L23 27l-3.4 1.6L18 32l-1.6-3.4L13 27l3.4-1.6z" fill={accent} className="wx-pulse" />
          <circle cx="55" cy="22" r="2.3" fill="#fff" stroke="#2b2a33" strokeWidth="1.5" />
          <circle cx="23" cy="52" r="1.8" fill={accent} />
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
          <circle cx="46" cy="26" r="11.5" fill={sunCore} stroke="#2b2a33" strokeWidth="2.4" className="wx-pulse" />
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
              fill={cloudBack}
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
              fill={cloudBack}
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
          <path
            d="M38 42l-5 11h5l-3 10 10-13h-5.5l4-8z"
            fill={sunCore}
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
  if (pts.length === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

function ribbonPath(hiP: [number, number][], loP: [number, number][]): string {
  if (hiP.length < 2) return "";
  let band = smoothPath(hiP);
  const revLo = [...loP].reverse();
  band += ` L${revLo[0][0].toFixed(1)},${revLo[0][1].toFixed(1)}`;
  for (let i = 0; i < revLo.length - 1; i++) {
    const [x0, y0] = revLo[i];
    const [x1, y1] = revLo[i + 1];
    const mx = (x0 + x1) / 2;
    band += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return band + " Z";
}

const CHART_STEP = 44;
const CHART_PAD_L = 24;
const CHART_PAD_R = 24;

function ForecastChart({
  days,
  today,
  selectedDate,
  onSelect,
  hiColor,
  loColor,
  rainColor,
  todayColor,
  pastZone,
}: {
  days: TimelineDay[];
  today: string;
  selectedDate: string;
  onSelect: (d: string) => void;
  hiColor: string;
  loColor: string;
  rainColor: string;
  todayColor: string;
  pastZone: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const initScrolled = useRef(false);

  const H = 144;
  const topY = 28;
  const botY = 90;
  const rainBaseY = 119;
  const rainMaxH = 20;
  // M32:宽屏/Pad 上数据少时曲线铺满卡片,不留半截空白
  const [boxW, setBoxW] = useState(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setBoxW(Math.max(0, el.clientWidth - 8));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const svgW = Math.max(300, boxW, CHART_PAD_L + CHART_PAD_R + Math.max(0, days.length - 1) * CHART_STEP);

  const { hiPts, loPts, runs, gaps, todayX, rainBars, pastCount } = useMemo(() => {
    const n = days.length;
    const stepX = n > 1 ? (svgW - CHART_PAD_L - CHART_PAD_R) / (n - 1) : 0;
    const allT = days.flatMap((d) => [d.hi, d.lo]);
    const minT = Math.min(...allT) - 1;
    const maxT = Math.max(...allT) + 1;
    const span = Math.max(4, maxT - minT);
    const yOf = (t: number) => botY - ((t - minT) / span) * (botY - topY);

    const hiP: [number, number][] = days.map((d, i) => [CHART_PAD_L + i * stepX, yOf(d.hi)]);
    const loP: [number, number][] = days.map((d, i) => [CHART_PAD_L + i * stepX, yOf(d.lo)]);

    // 按连续日期切分曲线段；若历史记录中间有断档(>1天)，断档处画虚线连接而不强行填色
    const rList: { hi: [number, number][]; lo: [number, number][] }[] = [];
    const gList: { hi: [[number, number], [number, number]]; lo: [[number, number], [number, number]] }[] = [];
    let curHi: [number, number][] = [];
    let curLo: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      if (i > 0 && diffDays(days[i].date, days[i - 1].date) > 1) {
        if (curHi.length) rList.push({ hi: curHi, lo: curLo });
        gList.push({
          hi: [hiP[i - 1], hiP[i]],
          lo: [loP[i - 1], loP[i]],
        });
        curHi = [hiP[i]];
        curLo = [loP[i]];
      } else {
        curHi.push(hiP[i]);
        curLo.push(loP[i]);
      }
    }
    if (curHi.length) rList.push({ hi: curHi, lo: curLo });

    const tIdx = days.findIndex((d) => d.date === today);
    const maxRain = Math.max(4, ...days.map((d) => d.rain ?? 0));
    const bars = days.map((d, i) => {
      const r = d.rain ?? 0;
      const p = d.pop ?? 0;
      const ratio = r > 0 ? Math.max(0.22, Math.min(1, r / maxRain)) : p >= 20 ? (p / 100) * 0.65 : 0;
      return { x: CHART_PAD_L + i * stepX, h: ratio * rainMaxH, has: ratio > 0 };
    });
    const pCnt = days.filter((d) => d.date < today).length;
    return {
      hiPts: hiP,
      loPts: loP,
      runs: rList,
      gaps: gList,
      todayX: tIdx >= 0 ? CHART_PAD_L + tIdx * stepX : null,
      rainBars: bars,
      pastCount: pCnt,
    };
  }, [days, today, svgW]);

  // 首次渲染滚动到最右侧(今天+未来预报在屏内，往左即可一路回滑所有历史记录)
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || initScrolled.current) return;
    initScrolled.current = true;
    el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
  }, [days.length, svgW]);

  // 外部点「回今天」或明细条选日期时，若节点在视口外则平滑滚到视野里
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !initScrolled.current) return;
    const idx = days.findIndex((d) => d.date === selectedDate);
    if (idx < 0 || !hiPts[idx]) return;
    const x = hiPts[idx][0];
    const left = el.scrollLeft;
    const right = left + el.clientWidth;
    if (x < left + 36 || x > right - 36) {
      el.scrollTo({ left: Math.max(0, x - el.clientWidth * 0.5), behavior: "smooth" });
    }
  }, [selectedDate, days, hiPts]);

  return (
    <div className="rounded-2xl border-2 border-ink/12 bg-white/85 pt-2 pb-1">
      <div className="mb-1 flex items-center justify-between px-3 text-[10.5px] font-black text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: hiColor }} />
            最高
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: loColor }} />
            最低
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm opacity-65" style={{ background: rainColor }} />
            降雨
          </span>
        </span>
        <span className="tabular-nums">
          {pastCount > 0 ? `← 左滑历史(${pastCount}天)` : "点节点切日期"}
        </span>
      </div>

      <div ref={scrollRef} className="no-scrollbar overflow-x-auto overscroll-x-contain px-1 [-webkit-overflow-scrolling:touch]">
        <svg width={svgW} height={H} viewBox={`0 0 ${svgW} ${H}`} className="block select-none">
          <defs>
            <linearGradient id="wxBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={hiColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={loColor} stopOpacity="0.15" />
            </linearGradient>
          </defs>

          {/* 过往区间底色 + 今日虚线分界 */}
          {todayX != null && (
            <>
              <rect x={4} y={6} width={Math.max(0, todayX - 4)} height={rainBaseY - 4} rx={8} fill={pastZone} fillOpacity="0.28" />
              <line x1={todayX} y1={8} x2={todayX} y2={rainBaseY + 2} stroke="#2b2a33" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="3 3" />
              {todayX > 52 && (
                <text x={todayX - 8} y={16} textAnchor="end" fontSize="8.8" fontWeight="800" fill="#6b6878">
                  ◀ 过往记录
                </text>
              )}
              {svgW - todayX > 52 && (
                <text x={todayX + 8} y={16} textAnchor="start" fontSize="8.8" fontWeight="800" fill={loColor}>
                  未来预报 ▶
                </text>
              )}
            </>
          )}

          {/* 最早记录边界标记 */}
          {pastCount > 3 && (
            <text x={CHART_PAD_L} y={16} textAnchor="start" fontSize="8.5" fontWeight="800" fill="#6b6878" opacity="0.8">
              起点 {shortMD(days[0].date)}
            </text>
          )}

          {/* 降雨柱状底条 */}
          {rainBars.map((b, i) => {
            if (!b.has) return null;
            const delay = Math.min(12, Math.max(0, days.length - 1 - i)) * 18;
            return (
              <rect
                key={days[i].date}
                x={b.x - 5}
                y={rainBaseY - b.h}
                width={10}
                height={b.h}
                rx={3}
                fill={rainColor}
                fillOpacity={days[i].date === selectedDate ? "0.88" : "0.45"}
                className="chart-bar-up"
                style={{ animationDelay: `${delay}ms` }}
              />
            );
          })}

          {/* 历史断档处的虚线连接 */}
          {gaps.map((g, i) => (
            <g key={`gap-${i}`} opacity="0.45">
              <line
                x1={g.hi[0][0]}
                y1={g.hi[0][1]}
                x2={g.hi[1][0]}
                y2={g.hi[1][1]}
                stroke={hiColor}
                strokeWidth="1.8"
                strokeDasharray="3 4"
              />
              <line
                x1={g.lo[0][0]}
                y1={g.lo[0][1]}
                x2={g.lo[1][0]}
                y2={g.lo[1][1]}
                stroke={loColor}
                strokeWidth="1.8"
                strokeDasharray="3 4"
              />
            </g>
          ))}

          {/* 连续区间温差彩带 + 双曲线 */}
          {runs.map((r, i) => (
            <g key={`run-${i}`}>
              {r.hi.length >= 2 && <path d={ribbonPath(r.hi, r.lo)} fill="url(#wxBand)" />}
              {r.hi.length >= 2 && (
                <path
                  d={smoothPath(r.hi)}
                  fill="none"
                  stroke={hiColor}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  pathLength={100}
                  className="chart-line-in"
                />
              )}
              {r.lo.length >= 2 && (
                <path
                  d={smoothPath(r.lo)}
                  fill="none"
                  stroke={loColor}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  pathLength={100}
                  className="chart-line-in"
                  style={{ animationDelay: "70ms" }}
                />
              )}
            </g>
          ))}

          {/* 可点击日期节点（每列 44px，每天都清晰显示高低温度与日期） */}
          {days.map((d, i) => {
            const [hx, hy] = hiPts[i];
            const [lx, ly] = loPts[i];
            const sel = d.date === selectedDate;
            const isT = d.date === today;
            const sameT = Math.abs(hy - ly) < 12;
            return (
              <g key={d.date} className="cursor-pointer" onClick={() => onSelect(d.date)}>
                <rect x={hx - CHART_STEP / 2} y={6} width={CHART_STEP} height={H - 8} fill="transparent" />
                {sel && (
                  <line
                    x1={hx}
                    y1={hy}
                    x2={lx}
                    y2={ly}
                    stroke={todayColor}
                    strokeWidth="3.2"
                    strokeOpacity="0.45"
                    strokeLinecap="round"
                  />
                )}
                <circle
                  cx={hx}
                  cy={hy}
                  r={sel ? 4.8 : 3.2}
                  fill={sel ? todayColor : "#fff"}
                  stroke="#2b2a33"
                  strokeWidth={sel ? 2.2 : 1.7}
                />
                {!sameT && (
                  <circle
                    cx={lx}
                    cy={ly}
                    r={sel ? 4.8 : 3.2}
                    fill={sel ? loColor : "#fff"}
                    stroke="#2b2a33"
                    strokeWidth={sel ? 2.2 : 1.7}
                  />
                )}
                <text x={hx} y={hy - 7.5} textAnchor="middle" fontSize="9.2" fontWeight={sel || isT ? "900" : "800"} fill="#2b2a33">
                  {Math.round(d.hi)}°
                </text>
                {!sameT && (
                  <text x={lx} y={ly + 12.5} textAnchor="middle" fontSize="8.6" fontWeight="800" fill="#6b6878">
                    {Math.round(d.lo)}°
                  </text>
                )}
                {d.fromCheckin && (
                  <circle cx={hx} cy={H - 17} r="2" fill={todayColor} stroke="#2b2a33" strokeWidth="0.9" />
                )}
                <text
                  x={hx}
                  y={H - 5}
                  textAnchor="middle"
                  fontSize="9.2"
                  fontWeight={sel || isT ? "900" : "700"}
                  fill={sel ? "#2b2a33" : isT ? hiColor : "#6b6878"}
                >
                  {isT ? "今" : shortMD(d.date)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function WeatherCard() {
  const { db, today, toast, prefs } = useStore();
  const ui = useUI();
  const theme = useMemo(() => themeOf(prefs.theme), [prefs.theme]);
  const pat = useMemo(() => patternOf(theme), [theme]);

  const [data, setData] = useState<ForecastData | null>(() => readCachedForecast());
  const [historyMap, setHistoryMap] = useState<Record<string, ForecastDay>>(() => readWeatherHistory());
  const [loading, setLoading] = useState(!readCachedForecast());
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>(today);
  const [detailOpen, setDetailOpen] = useState(false);

  const cardRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const todayBtnRef = useRef<HTMLButtonElement>(null);
  const centeredOnce = useRef(false);
  const wasDetailOpen = useRef(false);

  const fetchAll = async (opts: { force?: boolean; useGps?: boolean; notify?: boolean } = {}) => {
    if (opts.force) setRefreshing(true);
    else if (!data) setLoading(true);
    const r = await loadForecast(today, { force: opts.force, useGps: opts.useGps });
    if (r.data) {
      setData(r.data);
      setHistoryMap(readWeatherHistory());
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

  // 合并：OOTD 打卡保存的所有历史天气 + 本地历史天气归档 + 实时/近3天/未来5天预报
  const allDays = useMemo<TimelineDay[]>(() => {
    const map = new Map<string, TimelineDay>();

    // 1. 最底层：所有本地 OOTD 天气打卡(db.checkins)
    for (const ck of Object.values(db.checkins ?? {})) {
      if (!ck || ck.deleted || !ck.weather) continue;
      const w = ck.weather;
      map.set(ck.date, {
        date: ck.date,
        code: w.code,
        hi: w.hi ?? w.temp,
        lo: w.lo ?? w.temp,
        feelsHi: w.feels,
        feelsLo: w.feels,
        hum: w.hum,
        pop: w.pop,
        wind: w.wind,
        fromCheckin: true,
        hasPhoto: !!ck.file,
        place: ck.place,
      });
    }

    // 2. 中间层：本地自动归档的每日历史天气（补齐未拍 OOTD 的历史天，同时保留打卡标记）
    for (const d of Object.values(historyMap)) {
      if (!d?.date) continue;
      const prev = map.get(d.date);
      map.set(d.date, {
        ...d,
        fromCheckin: prev?.fromCheckin,
        hasPhoto: prev?.hasPhoto,
        place: prev?.place,
      });
    }

    // 3. 最顶层：Open-Meteo 最新拉取的过往 3 天 + 今天 + 未来 5 天
    for (const d of data?.days ?? []) {
      const prev = map.get(d.date);
      map.set(d.date, {
        ...d,
        fromCheckin: prev?.fromCheckin,
        hasPhoto: prev?.hasPhoto,
        place: prev?.place,
      });
    }

    return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }, [db.checkins, historyMap, data?.days]);

  // 首次展开明细时，把「今天」滚到横条中间偏左，过往与未来一眼同时可见
  useLayoutEffect(() => {
    if (!detailOpen || allDays.length === 0 || centeredOnce.current) return;
    const strip = stripRef.current;
    const btn = todayBtnRef.current;
    if (!strip || !btn) return;
    centeredOnce.current = true;
    const target = btn.offsetLeft - Math.max(16, (strip.clientWidth - btn.offsetWidth) * 0.42);
    strip.scrollLeft = Math.max(0, target);
  }, [detailOpen, allDays.length]);

  // 展开/收起明细时帧同步边展开边跟滚
  useEffect(() => {
    if (detailOpen === wasDetailOpen.current) return;
    wasDetailOpen.current = detailOpen;
    return followExpand(cardRef.current, {
      pad: 16,
      duration: detailOpen ? 230 : 190,
      expand: detailOpen,
    });
  }, [detailOpen]);

  if (loading && allDays.length === 0) {
    return (
      <section className="doodle overflow-hidden !p-0" aria-label="天气走势">
        <div className="animate-pulse p-3" style={{ background: theme.cream }}>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl border-2 border-ink/15 bg-white/75" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-28 rounded-full bg-white/80" />
              <div className="h-3 w-40 rounded-full bg-white/65" />
            </div>
          </div>
          <div className="mt-3 h-28 rounded-2xl bg-white/65" />
        </div>
      </section>
    );
  }

  if (allDays.length === 0) {
    return (
      <section className="doodle flex items-center gap-3 p-3" style={{ background: theme.paper }} aria-label="天气走势">
        <span className="animate-floaty text-3xl">⛅</span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-black">天气预报暂时连不上</div>
          <div className="truncate text-xs font-bold text-ink-soft">{err || "检查网络或位置权限后重试"}</div>
        </div>
        <RoundBtn
          icon="refresh"
          size={34}
          color={theme.bar}
          onClick={() => void fetchAll({ force: true, useGps: true, notify: true })}
          label="重试"
        />
      </section>
    );
  }

  const activeDay =
    allDays.find((d) => d.date === selected) ??
    allDays.find((d) => d.date === today) ??
    allDays[allDays.length - 1];
  const isToday = activeDay.date === today;
  const isPast = activeDay.date < today;
  const liveCurrent = isToday && data?.current ? data.current : null;
  const code = liveCurrent ? liveCurrent.code : activeDay.code;
  const info = wmo(code);
  const kind = skyKind(code, isToday && data ? data.isDay : true);
  const pal = buildPalette(kind, theme);

  const humVal = liveCurrent ? liveCurrent.hum ?? activeDay.hum : activeDay.hum;
  const windVal = liveCurrent ? liveCurrent.wind ?? activeDay.wind : activeDay.wind;
  const rainMm = activeDay.rain ?? (liveCurrent ? liveCurrent.rain : undefined);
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
  const placeLabel = activeDay.place || data?.place || "附近";
  const stale = !data || Date.now() - data.fetchedAt > 3600_000;
  const motion = detailOpen
    ? "duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
    : "duration-[180ms] ease-[cubic-bezier(0.4,0,0.2,1)]";

  return (
    <section ref={cardRef} className="doodle overflow-hidden !p-0" style={{ background: pal.bodyTint }} aria-label="天气走势">
      {/* 主题 × 天气联动顶栏（点击展开/收起明细） */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={detailOpen}
        onClick={() => setDetailOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDetailOpen((o) => !o);
          }
        }}
        className="relative flex cursor-pointer items-center gap-2.5 border-b-[2.5px] border-ink px-3 py-2.5 transition-all duration-300"
        style={{ background: pal.headerBg }}
      >
        {/* 主题轻印底纹叠层 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{ backgroundImage: pat.image, backgroundSize: `${pat.size}px ${pat.size}px` }}
        />

        <div key={`mini-${activeDay.date}-${kind}`} className="animate-swap relative z-[1] shrink-0">
          <WeatherScene
            kind={kind}
            size={42}
            sunCore={pal.sunCore}
            moonCore={pal.moonCore}
            cloudBack={pal.cloudBack}
            accent={pal.accent}
          />
        </div>

        <div className="relative z-[1] min-w-0 flex-1 leading-tight">
          <div className="flex flex-wrap items-center gap-1.5">
            <span key={`t-${activeDay.date}`} className="animate-num-pop text-lg font-black tabular-nums">
              {liveCurrent ? fmtTemp(liveCurrent.temp) : `${fmtTemp(activeDay.hi)}/${fmtTemp(activeDay.lo)}`}
            </span>
            <span className="text-sm font-black">{info.label}</span>
            <span
              className="inline-flex items-center gap-1 rounded-full border-2 border-ink px-1.5 py-0.5 text-[10px] leading-none font-black"
              style={{ background: isToday ? pal.todayBg : isPast ? pal.pastSelected : pal.futureSelected }}
            >
              {isToday && <span className="wx-live h-1.5 w-1.5 rounded-full bg-coral" />}
              {isToday ? "实时" : isPast ? `过往·${dayTag(activeDay.date, today)}` : `预报·${dayTag(activeDay.date, today)}`}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-bold text-ink/70 tabular-nums">
            <span className="max-w-[6.5rem] truncate">📍 {placeLabel}</span>
            <span>·</span>
            <span>
              {Math.round(activeDay.lo)}~{Math.round(activeDay.hi)}°
            </span>
            {humPct != null && (
              <>
                <span>·</span>
                <span>💧{humPct}%</span>
              </>
            )}
            {stale && <span className="rounded bg-white/75 px-1 text-[9.5px]">离线</span>}
          </div>
        </div>

        <div
          className="relative z-[1] flex shrink-0 items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelected(today)}
              className="press rounded-full border-2 border-ink px-2 py-0.5 text-[11px] font-black"
              style={{ background: pal.todayBg }}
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
          <button
            type="button"
            aria-label={detailOpen ? "收起天气明细" : "展开天气明细"}
            onClick={() => setDetailOpen((o) => !o)}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink/75"
          >
            <Icon n="down" size={17} sw={2.8} className={cn("transition-transform duration-200", detailOpen && "rotate-180")} />
          </button>
        </div>
      </div>

      {/* 默认展示：可一直向左回滑至最早历史天气记录的温度走势曲线 */}
      <div className="px-2.5 pt-2.5 pb-1.5">
        <ForecastChart
          days={allDays}
          today={today}
          selectedDate={activeDay.date}
          onSelect={setSelected}
          hiColor={pal.hiLine}
          loColor={pal.loLine}
          rainColor={pal.rainBar}
          todayColor={pal.todayBg}
          pastZone={pal.pastZone}
        />
      </div>

      {/* 可折叠明细抽屉：默认收起，点击顶栏或提示条平滑展开 */}
      <div
        className={cn("grid transition-[grid-template-rows,opacity]", motion, !detailOpen && "pointer-events-none")}
        style={{ gridTemplateRows: detailOpen ? "1fr" : "0fr", opacity: detailOpen ? 1 : 0 }}
        aria-hidden={!detailOpen}
      >
        <div className="min-h-0 overflow-hidden">
          <div className={cn("space-y-2.5 px-2.5 pt-1 pb-2.5 transition-transform", motion, detailOpen ? "translate-y-0" : "-translate-y-1.5")}>
            {/* 大号天气场景 + 核心指标卡 */}
            <div className="rounded-2xl border-2 border-ink/15 p-2.5 transition-colors duration-300" style={{ background: pal.headerBg }}>
              <div className="flex items-center gap-2.5">
                <div key={`big-${activeDay.date}-${kind}`} className="animate-swap">
                  <WeatherScene
                    kind={kind}
                    size={58}
                    sunCore={pal.sunCore}
                    moonCore={pal.moonCore}
                    cloudBack={pal.cloudBack}
                    accent={pal.accent}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div key={`hero-${activeDay.date}`} className="animate-num-pop flex items-baseline gap-1.5">
                    {liveCurrent ? (
                      <>
                        <span className="text-[32px] leading-none font-black tracking-tight tabular-nums">{fmtTemp(liveCurrent.temp)}</span>
                        <span className="text-xs font-black text-ink/70 tabular-nums">
                          {fmtTemp(activeDay.hi)} / {fmtTemp(activeDay.lo)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[28px] leading-none font-black tracking-tight tabular-nums">{fmtTemp(activeDay.hi)}</span>
                        <span className="text-sm font-black text-ink/55 tabular-nums">/ {fmtTemp(activeDay.lo)}</span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold text-ink/80">
                    <span>{info.label}</span>
                    <span className="opacity-45">·</span>
                    {liveCurrent ? (
                      <span className="tabular-nums">体感 {fmtTemp(liveCurrent.feels)}</span>
                    ) : activeDay.feelsHi != null && activeDay.feelsLo != null ? (
                      <span className="tabular-nums">
                        体感 {activeDay.feelsLo === activeDay.feelsHi ? fmtTemp(activeDay.feelsHi) : `${fmtTemp(activeDay.feelsLo)}~${fmtTemp(activeDay.feelsHi)}`}
                      </span>
                    ) : (
                      <span className="tabular-nums">{shortMD(activeDay.date)}</span>
                    )}
                    {activeDay.fromCheckin && (
                      <button
                        type="button"
                        onClick={() => (activeDay.hasPhoto ? ui.openGallery(activeDay.date) : ui.openDay(activeDay.date))}
                        className="rounded-full border border-ink/40 bg-white/80 px-1.5 py-0.5 text-[10.5px] font-black"
                      >
                        {activeDay.hasPhoto ? "📷 看当日穿搭" : "📝 看当日记录"}
                      </button>
                    )}
                    {isToday && (
                      <button
                        type="button"
                        onClick={() => void fetchAll({ force: true, useGps: true, notify: true })}
                        className="underline decoration-ink/35 underline-offset-2"
                      >
                        重新定位
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div key={`m-${activeDay.date}`} className="animate-swap mt-2.5 grid grid-cols-4 gap-1.5">
                <div className="rounded-xl border-2 border-ink/15 bg-white/85 px-1.5 py-1.5 text-center">
                  <div className="text-[10px] font-bold text-ink-soft">🌡️ {isToday ? "温差" : "日期"}</div>
                  <div className="mt-0.5 text-[12px] leading-tight font-black whitespace-nowrap tabular-nums">
                    {isToday ? `${Math.round(activeDay.lo)}~${Math.round(activeDay.hi)}°` : shortMD(activeDay.date)}
                  </div>
                  <div className="mt-0.5 text-[9.5px] font-bold text-ink-soft">
                    {isToday ? `差 ${Math.max(0, Math.round(activeDay.hi - activeDay.lo))}°` : weekdayLabel(activeDay.date)}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink/15 bg-white/85 px-1.5 py-1.5 text-center">
                  <div className="text-[10px] font-bold text-ink-soft">💧 湿度</div>
                  <div className="mt-0.5 text-[12px] leading-tight font-black tabular-nums">{humPct != null ? `${humPct}%` : "–"}</div>
                  <div className="mx-auto mt-1 h-1.5 w-10 overflow-hidden rounded-full border border-ink/25 bg-cream/80">
                    <div className="chart-bar-right h-full rounded-full" style={{ width: `${humPct ?? 0}%`, background: pal.loLine }} />
                  </div>
                </div>

                <div className="rounded-xl border-2 border-ink/15 bg-white/85 px-1.5 py-1.5 text-center">
                  <div className="text-[10px] font-bold text-ink-soft">☔ 降雨</div>
                  <div className="mt-0.5 text-[12px] leading-tight font-black whitespace-nowrap tabular-nums">{rainPrimary}</div>
                  <div className="mt-0.5 truncate text-[9.5px] font-bold text-ink-soft tabular-nums">{rainSub}</div>
                </div>

                <div className="rounded-xl border-2 border-ink/15 bg-white/85 px-1.5 py-1.5 text-center">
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

            {/* 历史全部记录 · 今天 · 未来 5 天 逐日切换横条 */}
            <div className="rounded-2xl border-2 border-ink/12 bg-white/85 px-2.5 pt-2 pb-1.5">
              <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-black text-ink-soft">
                <span className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-0.5">
                    <span className="h-2 w-2 rounded-full border border-ink/45" style={{ background: pal.pastSelected }} />
                    过往
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <span className="h-2 w-2 rounded-full border border-ink/60" style={{ background: pal.todayBg }} />
                    今天
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <span className="h-2 w-2 rounded-full border border-ink/45" style={{ background: pal.futureSelected }} />
                    预报
                  </span>
                </span>
                <span className="opacity-75">共 {allDays.length} 天</span>
              </div>

              <div ref={stripRef} className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pt-0.5 pb-1">
                {allDays.map((d) => {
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
                  const bg = sel
                    ? isT
                      ? pal.todayBg
                      : past
                        ? pal.pastSelected
                        : pal.futureSelected
                    : isT
                      ? pal.todaySoft
                      : past
                        ? pal.pastTint
                        : "#ffffff";
                  return (
                    <button
                      key={d.date}
                      ref={isT ? todayBtnRef : undefined}
                      type="button"
                      aria-pressed={sel}
                      onClick={() => setSelected(d.date)}
                      className={cn(
                        "press relative flex w-[62px] shrink-0 flex-col items-center rounded-2xl border-2 px-1 py-1.5 transition-all duration-150",
                        sel ? "border-ink shadow-hard-sm" : isT ? "border-ink/55" : "border-ink/15",
                        !sel && past && "text-ink/80"
                      )}
                      style={{ background: bg }}
                    >
                      {d.fromCheckin && (
                        <span className="absolute top-1 right-1 text-[8px] leading-none" title="含天气/穿搭打卡">
                          {d.hasPhoto ? "📷" : "•"}
                        </span>
                      )}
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
          </div>
        </div>
      </div>

      {/* 底部轻巧展开/收起条 */}
      <button
        type="button"
        aria-expanded={detailOpen}
        onClick={() => setDetailOpen((o) => !o)}
        className="flex w-full items-center justify-center gap-1 border-t-2 border-dashed border-ink/15 px-3 py-1.5 text-[11.5px] font-black text-ink/70 transition-colors hover:text-ink"
        style={{ background: pal.panelTint }}
      >
        <span>{detailOpen ? "收起天气明细" : "展开湿度 · 降雨 · 逐日明细"}</span>
        <Icon n="down" size={14} sw={2.8} className={cn("transition-transform duration-200", detailOpen && "rotate-180")} />
      </button>
    </section>
  );
}
