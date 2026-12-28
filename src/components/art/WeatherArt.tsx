import { CuteFace } from "./CuteFace";

export type SkyKind = "sun" | "night" | "partly" | "cloud" | "rain" | "snow" | "storm";

export function skyKind(code: number, isDay: boolean): SkyKind {
  if (code === 0) return isDay ? "sun" : "night";
  if (code === 1 || code === 2) return isDay ? "partly" : "night";
  if (code === 3 || code === 45 || code === 48) return "cloud";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 || code === 82) return "storm";
  if (code >= 51) return "rain";
  return isDay ? "partly" : "night";
}

/** 手绘涂鸦风动态天气插画（支持迷你与大号两种尺寸，局部配色联动主题） */
export function WeatherScene({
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
          <ellipse cx="27.5" cy="39" rx="2.8" ry="1.8" fill="#ff7a9c" opacity="0.65" />
          <ellipse cx="44.5" cy="39" rx="2.8" ry="1.8" fill="#ff7a9c" opacity="0.65" />
          <path d="M32.5 39.5q3.5 3 7 0" fill="none" stroke="#2b2a33" strokeWidth="2" strokeLinecap="round" />
          <circle cx="57" cy="17" r="2.3" fill={accent} className="wx-pulse" />
        </g>
      )}

      {kind === "night" && (
        <g>
          {/* 胖月牙:脸画在月亮身体里(以前脸压在轮廓外) */}
          <path
            d="M41 11C27 9 12 20 12 37s13 26 27 24c9-1 16-6 19-13-15 3-27-5-27-18 0-8 4-15 10-19z"
            fill={moonCore}
            stroke="#2b2a33"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <CuteFace x={26.5} y={41} s={0.72} sleepy />
          <path d="M51 17l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill={accent} stroke="#2b2a33" strokeWidth="1.6" strokeLinejoin="round" className="wx-pulse" />
          <circle cx="62" cy="38" r="2.3" fill="#fff" stroke="#2b2a33" strokeWidth="1.5" />
          <circle cx="11" cy="14" r="1.8" fill={accent} />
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
          <g className="wx-drift"><CuteFace x={34} y={44} s={0.85} /></g>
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
          <g className="wx-drift"><CuteFace x={37} y={39} /></g>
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
          <g className="wx-drift"><CuteFace x={36} y={32} s={0.9} /></g>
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
              <path
                d={`M${s.x} 49v9.6M${s.x - 4.1} 51.4l8.2 4.8M${s.x - 4.1} 56.2l8.2-4.8`}
                stroke="#3b9eff"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          ))}
          <g className="wx-drift"><CuteFace x={36} y={33} s={0.9} /></g>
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
          <g className="wx-drift"><CuteFace x={36} y={31} s={0.9} /></g>
        </g>
      )}
    </svg>
  );
}

/** 小尺寸静态天气图标(日历格、角标、列表用),替代各平台长得不一样的系统 emoji */
export function WxIcon({ code, size = 18, isDay = true }: { code: number; size?: number; isDay?: boolean }) {
  return (
    <span className="wx-still pointer-events-none inline-flex shrink-0 align-middle" style={{ width: size, height: size }}>
      <WeatherScene kind={skyKind(code, isDay)} size={size} />
    </span>
  );
}
