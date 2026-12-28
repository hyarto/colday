import type { CSSProperties, ReactNode } from "react";

const INK = "#2b2a33";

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
    </div>
  );
}

/* ───── 堆叠柱状图（含预测） ───── */
export interface BarSeg {
  v: number;
  color: string;
  ghost?: boolean;
}
export interface BarItem {
  label: string;
  segs: BarSeg[];
  cur?: boolean;
  fc?: boolean;
}

export function BarChart({
  bars,
  height = 170,
  format = (v) => String(Math.round(v)),
}: {
  bars: BarItem[];
  height?: number;
  format?: (v: number) => string;
}) {
  const step = 44;
  const bw = 30;
  const padT = 20;
  const padB = 24;
  const W = bars.length * step + 8;
  const H = height;
  const plotH = H - padT - padB;
  const totals = bars.map((b) => b.segs.reduce((s, x) => s + x.v, 0));
  const max = Math.max(1e-6, ...totals) * 1.08;
  const firstFc = bars.findIndex((b) => b.fc);
  const y = (v: number) => padT + plotH - (v / max) * plotH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      {[0.5, 1].map((g) => (
        <line key={g} x1={0} x2={W} y1={y(max * g)} y2={y(max * g)} stroke="var(--dot, #e8dcb8)" strokeDasharray="3 5" strokeWidth={1.5} />
      ))}
      <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      {firstFc > 0 && (
        <g>
          <line x1={firstFc * step + 2} x2={firstFc * step + 2} y1={padT - 4} y2={y(0)} stroke={INK} strokeDasharray="4 4" strokeWidth={1.5} opacity={0.5} />
          <text x={firstFc * step + 8} y={11} fontSize={10} fontWeight={800} fill="#6b6878">
            预测 ›
          </text>
        </g>
      )}
      {bars.map((b, i) => {
        const x = i * step + (step - bw) / 2 + 4;
        let acc = 0;
        const total = totals[i];
        return (
          <g key={i}>
            <g
              style={{
                transformOrigin: `${x + bw / 2}px ${y(0)}px`,
                animation: `barUp 0.36s cubic-bezier(0.22, 1, 0.36, 1) ${i * 22}ms backwards`,
              }}
            >
              {b.segs.map((s, k) => {
                if (s.v <= 0) return null;
                const y1 = y(acc + s.v);
                const h = y(acc) - y1;
                acc += s.v;
                const first = k === 0;
                return (
                  <g key={k}>
                  <rect
                    x={x}
                    y={y1}
                    width={bw}
                    height={Math.max(h, 1)}
                    rx={first ? 5 : 3}
                    fill={s.color}
                    fillOpacity={s.ghost || b.fc ? 0.38 : 1}
                    stroke={INK}
                    strokeWidth={2}
                    strokeDasharray={s.ghost || b.fc ? "4 3" : undefined}
                  />
                  {!s.ghost && !b.fc && h >= 9 && <rect x={x + 4} y={y1 + 3} width={4} height={h - 6} rx={2} fill="#fff" opacity={0.55} />}
                  </g>
                );
              })}
            </g>
            {total > 0 && (
              <text
                x={x + bw / 2}
                y={y(total) - 5}
                textAnchor="middle"
                fontSize={10}
                fontWeight={800}
                fill={INK}
                style={{ animation: `fade 0.25s ease-out ${120 + i * 22}ms backwards` }}
              >
                {format(total)}
              </text>
            )}
            <text
              x={x + bw / 2}
              y={H - 6}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={b.cur ? 900 : 700}
              fill={b.cur ? INK : "#6b6878"}
            >
              {b.cur ? "今" : b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ───── 环形占比 ───── */
export function Donut({
  slices,
  size = 150,
  children,
}: {
  slices: { v: number; color: string }[];
  size?: number;
  children?: ReactNode;
}) {
  const stroke = 24;
  const r = (size - stroke) / 2 - 3;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.v, 0);
  let acc = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r + stroke / 2} fill="none" stroke={INK} strokeWidth={2.5} />
        <circle cx={size / 2} cy={size / 2} r={r - stroke / 2} fill="#fff" stroke={INK} strokeWidth={2.5} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-cream)" strokeWidth={stroke} />
        {total > 0 &&
          slices.map((s, i) => {
            const len = (s.v / total) * c;
            const seg = slices.length > 1 ? Math.max(len - 2, 0) : len;
            const el = (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                className="chart-arc-in"
                style={
                  {
                    "--d": `${seg}`,
                    "--c": `${c}`,
                    strokeDasharray: `${seg} ${c}`,
                    animationDelay: `${i * 45}ms`,
                  } as CSSProperties
                }
                strokeDashoffset={-acc}
              />
            );
            acc += len;
            return el;
          })}
        {total > 0 && <circle cx={size / 2} cy={size / 2} r={r + 5} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeDasharray={`${c * 0.16} ${c * 2}`} strokeDashoffset={-c * 0.62} opacity={0.7} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ───── 迷你趋势线（含预测虚线） ───── */
export function MiniTrend({
  vals,
  fc,
  color,
  height = 44,
}: {
  vals: number[];
  fc: number[];
  color: string;
  height?: number;
}) {
  const all = [...vals, ...fc];
  const W = 150;
  const H = height;
  const max = Math.max(1, ...all);
  const n = all.length;
  const px = (i: number) => 6 + (i / Math.max(n - 1, 1)) * (W - 12);
  const py = (v: number) => H - 6 - (v / max) * (H - 12);
  const line = (arr: number[], off: number) => arr.map((v, i) => `${i ? "L" : "M"}${px(i + off).toFixed(1)},${py(v).toFixed(1)}`).join("");
  const lastA = vals.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
      {vals.length > 1 && <path d={`${line(vals, 0)}L${px(vals.length - 1).toFixed(1)},${H - 2}L${px(0).toFixed(1)},${H - 2}Z`} fill={color} opacity={0.18} />}
      <path d={line(vals, 0)} pathLength={100} className="chart-line-in" fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d={line(vals, 0)} pathLength={100} className="chart-line-in" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {fc.length > 0 && lastA >= 0 && (
        <path
          d={`M${px(lastA).toFixed(1)},${py(vals[lastA]).toFixed(1)}` + fc.map((v, i) => `L${px(lastA + 1 + i).toFixed(1)},${py(v).toFixed(1)}`).join("")}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeDasharray="1 6"
          strokeLinecap="round"
        />
      )}
      {fc.map((v, i) => (
        <circle key={i} cx={px(lastA + 1 + i)} cy={py(v)} r={3.6} fill="#fff" stroke={INK} strokeWidth={2} />
      ))}
      {lastA >= 0 && <circle cx={px(lastA)} cy={py(vals[lastA])} r={4} fill={color} stroke={INK} strokeWidth={2} />}
    </svg>
  );
}
