import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const INK = "#2b2a33";
const SOFT = "#6b6878";

/** 按容器实际宽度作图:文字/描边不随屏宽被整体放大 */
export function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setW(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** 图表里的小表情(与 art/CuteFace 同款神态,直接画在 svg 坐标里) */
export function MiniFace({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">
      <circle cx={-4} cy={0} r={1.6} fill={INK} />
      <circle cx={4} cy={0} r={1.6} fill={INK} />
      <path d="M-2.4 2.6 Q0 5.4 2.4 2.6" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <ellipse cx={-7} cy={3} rx={2} ry={1.3} fill="#ff7a9c" opacity={0.65} />
      <ellipse cx={7} cy={3} rx={2} ry={1.3} fill="#ff7a9c" opacity={0.65} />
    </g>
  );
}

/* ───── 环形进度 ───── */
export function Ring({
  value,
  size = 72,
  stroke = 9,
  color,
  children,
}: {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  color: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="#fff" stroke={INK} strokeWidth={stroke + 4} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-cream)" strokeWidth={stroke} />
        {v > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            className="chart-arc-in"
            style={
              {
                "--d": `${c * v}`,
                "--c": `${c}`,
                strokeDasharray: `${c * v} ${c}`,
                transition: "stroke-dasharray .45s cubic-bezier(0.22, 1, 0.36, 1)",
              } as CSSProperties
            }
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
      {value >= 1 && (
        <svg aria-hidden className="pointer-events-none absolute -top-1.5 -right-1.5" width={18} height={18} viewBox="0 0 18 18">
          <path d="M9 1l2 5.5 5.5 2.5-5.5 2-2 6-2-6-5.5-2 5.5-2.500z" fill="#ffd23f" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

/* ───── 堆叠柱状图（含预测,可点按看明细） ───── */
export interface BarSeg {
  v: number;
  color: string;
  ghost?: boolean;
  name?: string;
}
export interface BarItem {
  label: string;
  segs: BarSeg[];
  cur?: boolean;
  fc?: boolean;
}

/** 圆顶柱形轮廓 */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(9, w / 2, h);
  const b = Math.min(3, h / 2);
  return `M${x},${y + h - b}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - b}Q${x + w},${y + h} ${x + w - b},${y + h}H${x + b}Q${x},${y + h} ${x},${y + h - b}Z`;
}

export function BarChart({
  bars,
  height = 180,
  format = (v) => String(Math.round(v)),
}: {
  bars: BarItem[];
  height?: number;
  format?: (v: number) => string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [boxRef, W] = useWidth<HTMLDivElement>(340);
  const [picked, setPicked] = useState<number | null>(null);
  const sel = picked != null && picked < bars.length ? picked : null;

  const n = Math.max(1, bars.length);
  const step = W / n;
  const bw = Math.min(42, Math.max(14, step - 8));
  const padT = 28;
  const padB = 24;
  const H = height;
  const plotH = H - padT - padB;
  const sum = (segs: BarSeg[]) => segs.reduce((s, x) => s + x.v, 0);
  const totals = bars.map((b) => sum(b.segs));
  const max = Math.max(1e-6, ...totals) * 1.06;
  const firstFc = bars.findIndex((b) => b.fc);
  const y = (v: number) => padT + plotH - (v / max) * plotH;
  const base = y(0);

  // 过往完整周期的均值 & 最高的一根(戴笑脸)
  const past = bars.map((b, i) => ({ i, t: totals[i], b })).filter((o) => !o.b.fc && !o.b.cur && o.t > 0);
  const avg = past.length >= 2 ? past.reduce((s, o) => s + o.t, 0) / past.length : 0;
  const best = past.length ? past.reduce((a, o) => (o.t > a.t ? o : a)).i : -1;

  const picks = sel != null ? bars[sel] : null;
  const detail = new Map<string, { color: string; real: number; plan: number }>();
  if (picks) {
    for (const s of picks.segs) {
      if (s.v <= 0) continue;
      const key = s.name ?? "";
      const d = detail.get(key) ?? { color: s.color, real: 0, plan: 0 };
      if (s.ghost || picks.fc) d.plan += s.v;
      else d.real += s.v;
      detail.set(key, d);
    }
  }

  return (
    <div ref={boxRef} className="w-full">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full select-none" role="group" aria-label="柱状图">
        {[0.5, 1].map((g) => (
          <line key={g} x1={0} x2={W} y1={y((max / 1.06) * g)} y2={y((max / 1.06) * g)} stroke="var(--dot, #e8dcb8)" strokeDasharray="2 6" strokeWidth={2} strokeLinecap="round" />
        ))}
        {bars.map((b, i) =>
          b.cur || sel === i ? (
            <rect key={`bg${i}`} x={i * step + 1} y={14} width={step - 2} height={H - 15} rx={10} fill={sel === i ? "#ffd23f" : "var(--color-cream)"} opacity={sel === i ? 0.35 : 0.9} />
          ) : null
        )}
        {firstFc > 0 && (
          <g>
            <line x1={firstFc * step} x2={firstFc * step} y1={6} y2={base} stroke={INK} strokeDasharray="3 5" strokeWidth={1.5} opacity={0.4} />
            <text x={firstFc * step + 5} y={11} fontSize={10} fontWeight={800} fill={SOFT}>
              预测 ›
            </text>
          </g>
        )}
        {bars.map((b, i) => {
          const x = i * step + (step - bw) / 2;
          const total = totals[i];
          const solid = b.fc ? [] : b.segs.filter((s) => !s.ghost && s.v > 0);
          const plan = b.segs.filter((s) => (b.fc || s.ghost) && s.v > 0);
          const solidSum = sum(solid);
          const planSum = sum(plan);
          const clip = `${uid}-${i}`;
          const fullTop = y(total);
          const fullH = Math.max(base - fullTop, 4);
          const solidTop = y(solidSum);
          const solidH = Math.max(base - solidTop, 4);
          let acc = 0;
          const rects = (list: BarSeg[], faded: boolean) =>
            list.map((s, k) => {
              const y1 = y(acc + s.v);
              const h = y(acc) - y1;
              acc += s.v;
              return (
                <g key={`${faded}${k}`}>
                  <rect x={x} y={y1} width={bw} height={h + 0.5} fill={s.color} fillOpacity={faded ? 0.32 : 1} />
                  {!faded && k > 0 && <line x1={x} x2={x + bw} y1={y1 + h} y2={y1 + h} stroke={INK} strokeWidth={1.3} opacity={0.8} />}
                </g>
              );
            });
          const solidRects = rects(solid, false);
          const planRects = rects(plan, true);
          const showPlan = planSum > 0 && (b.fc || y(solidSum) - fullTop >= 2);
          return (
            <g key={i}>
              {total > 0 ? (
                <g style={{ transformOrigin: `${x + bw / 2}px ${base}px`, animation: `barUp 0.36s cubic-bezier(0.22, 1, 0.36, 1) ${i * 22}ms backwards` }}>
                  <clipPath id={clip}>
                    <path d={barPath(x, fullTop, bw, fullH)} />
                  </clipPath>
                  <g clipPath={`url(#${clip})`}>
                    {solidRects}
                    {planRects}
                    {solidSum > 0 && solidH > 14 && <rect x={x + 3.5} y={solidTop + 5} width={3.5} height={solidH - 10} rx={1.75} fill="#fff" opacity={0.55} />}
                  </g>
                  {showPlan && <path d={barPath(x, fullTop, bw, fullH)} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="3 3.5" strokeLinecap="round" opacity={0.75} />}
                  {solidSum > 0 && <path d={barPath(x, solidTop, bw, solidH)} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
                  {i === best && solidH >= 24 && bw >= 18 && <MiniFace x={x + bw / 2} y={solidTop + 11} s={Math.min(1, bw / 26)} />}
                </g>
              ) : (
                !b.fc && <circle cx={x + bw / 2} cy={base - 5} r={2.5} fill={SOFT} opacity={0.4} />
              )}
              {total > 0 && (
                <text x={x + bw / 2} y={Math.min(fullTop, base - 4) - 5} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={b.fc ? SOFT : INK} style={{ animation: `fade 0.25s ease-out ${120 + i * 22}ms backwards` }}>
                  {planSum > 0.05 ? "≈" : ""}
                  {format(total)}
                </text>
              )}
              <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize={step < 38 ? 9 : 10.5} fontWeight={b.cur ? 900 : 700} fill={b.cur ? INK : SOFT}>
                {b.cur ? "今" : b.label}
              </text>
            </g>
          );
        })}
        <line x1={0} x2={W} y1={base} y2={base} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        {avg > 0 && (
          <g pointerEvents="none">
            <line x1={0} x2={firstFc > 0 ? firstFc * step : W} y1={y(avg)} y2={y(avg)} stroke="#ff6f91" strokeWidth={2} strokeDasharray="6 5" strokeLinecap="round" opacity={0.85} />
          </g>
        )}
        {bars.map((b, i) => (
          <rect
            key={`hit${i}`}
            x={i * step}
            y={0}
            width={step}
            height={H}
            fill="transparent"
            role="button"
            tabIndex={0}
            aria-label={`${b.cur ? "本期" : b.label} ${b.fc ? "预计 " : ""}${format(totals[i])}`}
            aria-pressed={sel === i}
            className="cursor-pointer"
            onClick={() => setPicked(sel === i ? null : i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setPicked(sel === i ? null : i);
              }
            }}
          />
        ))}
      </svg>

      <div className="mt-1 flex min-h-7 flex-wrap items-center justify-center gap-1.5 text-[11px] font-black tabular-nums" aria-live="polite">
        {picks && sel != null ? (
          <>
            <span className="rounded-full border-2 border-ink bg-sun px-2 py-0.5">
              {picks.cur ? "本期" : picks.label}
              {picks.fc ? " 预测" : ""}
            </span>
            {detail.size === 0 && <span className="text-ink-soft">没有记录</span>}
            {[...detail.entries()].map(([name, d]) => (
              <span key={name} className="animate-swap inline-flex items-center gap-1 rounded-full border-2 border-ink/15 bg-white px-2 py-0.5">
                <span className="h-2.5 w-2.5 rounded-full border border-ink" style={{ background: d.color }} />
                {name}
                {d.real > 0 && <span>{format(d.real)}</span>}
                {d.plan > 0.05 && <span className="text-ink-soft">{d.real > 0 ? `→≈${format(d.real + d.plan)}` : `≈${format(d.plan)}`}</span>}
              </span>
            ))}
          </>
        ) : (
          <span className="flex items-center gap-2 font-bold text-ink-soft">
            {avg > 0 && (
              <span className="inline-flex items-center gap-1">
                <span className="w-4 border-t-2 border-dashed border-[#ff6f91]" />
                往期平均 {format(avg)}
              </span>
            )}
            <span>点柱子看明细</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* ───── 环形占比 ───── */
export function Donut({
  slices,
  size = 150,
  active = null,
  onPick,
  children,
}: {
  slices: { v: number; color: string }[];
  size?: number;
  active?: number | null;
  onPick?: (i: number) => void;
  children?: ReactNode;
}) {
  const stroke = 24;
  const r = (size - stroke) / 2 - 5;
  const c = 2 * Math.PI * r;
  const mid = size / 2;
  const vs = slices.map((s) => Math.max(0, s.v || 0));
  const total = vs.reduce((s, x) => s + x, 0);
  const parts = slices.map((s, i) => {
    const before = vs.slice(0, i).reduce((a, x) => a + x, 0);
    return { ...s, start: total > 0 ? before / total : 0, len: total > 0 ? (vs[i] / total) * c : 0 };
  });
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        <circle cx={mid} cy={mid} r={r + stroke / 2} fill="none" stroke={INK} strokeWidth={2.5} />
        <circle cx={mid} cy={mid} r={r - stroke / 2} fill="#fff" stroke={INK} strokeWidth={2.5} />
        <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--color-cream)" strokeWidth={stroke - 2.5} />
        {total > 0 &&
          parts.map((s, i) => (
            <circle
              key={i}
              cx={mid}
              cy={mid}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={active === i ? stroke + 7 : stroke - 2.5}
              className="chart-arc-in cursor-pointer"
              style={{ "--d": `${s.len}`, "--c": `${c}`, strokeDasharray: `${s.len} ${c}`, animationDelay: `${i * 45}ms`, transition: "stroke-width .18s" } as CSSProperties}
              strokeDashoffset={-s.start * c}
              opacity={active == null || active === i ? 1 : 0.45}
              onClick={() => onPick?.(i)}
            />
          ))}
        {total > 0 &&
          parts.length > 1 &&
          parts.map((s, i) => {
            const a = s.start * 2 * Math.PI;
            const r1 = r - stroke / 2;
            const r2 = r + stroke / 2;
            return <line key={i} x1={mid + r1 * Math.cos(a)} y1={mid + r1 * Math.sin(a)} x2={mid + r2 * Math.cos(a)} y2={mid + r2 * Math.sin(a)} stroke={INK} strokeWidth={2.2} />;
          })}
        {total > 0 && <circle cx={mid} cy={mid} r={r + 5} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${c * 0.16} ${c * 2}`} strokeDashoffset={-c * 0.62} opacity={0.7} pointerEvents="none" />}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ───── 迷你趋势线:实线=已完成周期,虚线=本期预估与未来预测 ───── */
export function MiniTrend({
  vals,
  proj,
  fc,
  color,
  height = 46,
}: {
  vals: number[];
  proj: number;
  fc: number[];
  color: string;
  height?: number;
}) {
  const [boxRef, W] = useWidth<HTMLDivElement>(180);
  const all = [...vals, proj, ...fc];
  const H = height;
  const max = Math.max(1, ...all);
  const px = (i: number) => 7 + (i / Math.max(all.length - 1, 1)) * (W - 14);
  const py = (v: number) => H - 6 - (v / max) * (H - 15);
  const path = (from: number, to: number) =>
    all
      .slice(from, to + 1)
      .map((v, i) => `${i ? "L" : "M"}${px(i + from).toFixed(1)},${py(v).toFixed(1)}`)
      .join("");
  const last = vals.length - 1;
  const cur = vals.length;
  return (
    <div ref={boxRef} className="w-full">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full" aria-hidden>
        <line x1={4} x2={W - 4} y1={H - 3} y2={H - 3} stroke={INK} opacity={0.12} strokeWidth={2} strokeLinecap="round" />
        {last > 0 && <path d={`${path(0, last)}L${px(last).toFixed(1)},${H - 3}L${px(0).toFixed(1)},${H - 3}Z`} fill={color} opacity={0.22} />}
        {last >= 0 && <path d={path(last, all.length - 1)} fill="none" stroke={color} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" />}
        <path d={path(0, last)} pathLength={100} className="chart-line-in" fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path(0, last)} pathLength={100} className="chart-line-in" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {vals.slice(0, -1).map((v, i) => (
          <circle key={i} cx={px(i)} cy={py(v)} r={2.6} fill="#fff" stroke={INK} strokeWidth={1.6} />
        ))}
        {fc.map((v, i) => (
          <circle key={i} cx={px(cur + 1 + i)} cy={py(v)} r={3.6} fill="#fff" stroke={color} strokeWidth={2.4} />
        ))}
        <circle cx={px(cur)} cy={py(proj)} r={3.8} fill="#fff" stroke={INK} strokeWidth={2} strokeDasharray="2.5 2" />
        {last >= 0 && (
          <g>
            <circle cx={px(last)} cy={py(vals[last])} r={6.5} fill={color} stroke={INK} strokeWidth={2} />
            <circle cx={px(last) - 2.2} cy={py(vals[last]) - 0.6} r={1.1} fill={INK} />
            <circle cx={px(last) + 2.2} cy={py(vals[last]) - 0.6} r={1.1} fill={INK} />
            <path d={`M${px(last) - 1.8},${py(vals[last]) + 2} q1.8,2 3.6,0`} fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}

/* ───── 星期分布:胖胖柱 + 平均线,最高那天戴皇冠笑脸 ───── */
export function WeekdayChart({ values, labels, today, crown }: { values: number[]; labels: string[]; today: number; crown: ReactNode }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  const top = total > 0 ? values.indexOf(Math.max(...values)) : -1;
  const AREA = 96;
  const avgH = (total / 7 / max) * AREA;
  return (
    <div>
      <div className="relative flex items-end justify-between gap-2 px-1 pt-9">
        {values.map((v, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <span className="relative text-[11px] font-black tabular-nums">
              {i === top && <span className="absolute -top-5 left-1/2 -translate-x-1/2 leading-none">{crown}</span>}
              {v}
            </span>
            <div className="flex w-full items-end" style={{ height: AREA }}>
              <div
                className={v > 0 ? "bar-shine relative w-full origin-bottom rounded-t-2xl rounded-b-md border-2 border-ink" : "w-full rounded-md border-2 border-dashed border-ink/25"}
                style={{
                  height: v > 0 ? Math.max(Math.round((v / max) * AREA), 10) : 8,
                  background: v === 0 ? "transparent" : i === top ? "#ffd23f" : i >= 5 ? "#ff8fc7" : "#55b8ff",
                  animation: `barUp 0.36s cubic-bezier(0.22, 1, 0.36, 1) ${i * 28}ms backwards`,
                }}
              >
                {i === top && v / max > 0 && (
                  <svg className="absolute top-2 left-1/2 -translate-x-1/2" width={24} height={14} viewBox="-12 -4 24 14" aria-hidden>
                    <MiniFace x={0} y={0} />
                  </svg>
                )}
              </div>
            </div>
            <span className={i === today ? "flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-sun text-xs font-black" : "flex h-5 w-5 items-center justify-center text-xs font-black"}>{labels[i]}</span>
          </div>
        ))}
        {total > 0 && <div aria-hidden className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#ff6f91]/70" style={{ bottom: 24 + avgH }} />}
      </div>
    </div>
  );
}
