import type { CSSProperties, ReactNode } from "react";
import type { Theme } from "@/lib/themes";
import { CuteFace } from "./art/CuteFace";

/**
 * 角落 / 底部手绘氛围插画。
 *
 * 渲染约定(M32,安卓闪屏):动画类只能挂在 HTML 元素或最外层 <svg> 上,
 * **不要给 SVG 内部的 <g>/<path> 加动画**——那样浏览器每帧都要把整张大画布重绘一遍。
 * 需要独立运动的部分就单独拆一张小 <svg>。
 */
const INK = "#2b2a33";

function Layer({ anim, className, style, children }: { anim?: string | false; className: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={`absolute ${anim ? `${anim} ` : ""}${className}`} style={style}>
      {children}
    </div>
  );
}

function Cloud({ face = false, fill = "#fff" }: { face?: boolean; fill?: string }) {
  return (
    <svg viewBox="0 0 120 68" className="h-full w-full">
      <path
        d="M24 62h74a18 18 0 0 0 2-35.8A24 24 0 0 0 55 19a20 20 0 0 0-33 14A15 15 0 0 0 24 62Z"
        fill={fill}
        stroke={INK}
        strokeOpacity="0.3"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M32 29a13 13 0 0 1 12-9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      {face && <CuteFace x={62} y={43} s={1.15} opacity={0.6} />}
    </svg>
  );
}

function Flower({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 3v11" stroke="#4f8f3a" strokeWidth="2" strokeLinecap="round" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cy="-5" rx="3.4" ry="4.6" transform={`rotate(${a})`} fill={c} stroke={INK} strokeOpacity="0.28" strokeWidth="1" />
      ))}
      <circle r="2.6" fill="#ffd23f" />
    </g>
  );
}

export function SceneArt({ scene, animated }: { scene: Theme["scene"]; animated: boolean }) {
  const a = (cls: string) => animated && cls;

  if (scene === "waves")
    return (
      <div className="absolute inset-x-0 bottom-0 h-40 overflow-hidden opacity-60">
        {/* 探头的小鲸鱼,藏在波浪后面 */}
        <Layer anim={a("bd-moon")} className="right-[7%] bottom-10 h-24 w-32">
          <svg viewBox="0 0 120 90" className="h-full w-full">
            <path d="M46 16c-2-7-9-9-13-5M46 16c3-8 11-8 13-3" fill="none" stroke="#55b8ff" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M8 62c0-22 18-36 42-36 22 0 36 13 40 28 6-2 12-10 12-20 10 3 16 12 12 22-3 7-9 9-18 10-5 14-20 22-40 22C28 88 8 80 8 62Z" fill="#8fd3ff" stroke={INK} strokeOpacity="0.4" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M12 68c12 12 50 14 70-2" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            <CuteFace x={38} y={54} s={1.2} opacity={0.75} />
          </svg>
        </Layer>
        {[0, 1, 2].map((i) => (
          <svg
            key={i}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className={`${animated ? "bd-wave " : ""}absolute bottom-0 h-24 w-[200%]`}
            style={{ animationDuration: `${16 + i * 6}s`, bottom: i * 14, opacity: 0.56 - i * 0.12 }}
          >
            <path d="M0 60 Q150 22 300 60 T600 60 T900 60 T1200 60 V120 H0Z" fill={["#8fd3ff", "#b2e6ff", "#d4f4ff"][i]} stroke={INK} strokeWidth="2.5" strokeOpacity="0.22" />
            <path d="M25 58 Q150 28 275 58 M625 58 Q750 28 875 58" fill="none" stroke="#fff" strokeWidth="3" strokeOpacity="0.55" strokeLinecap="round" />
          </svg>
        ))}
      </div>
    );

  if (scene === "hills")
    return (
      <div className="absolute inset-x-0 bottom-0 h-44 opacity-55">
        <Layer anim={a("bd-hill")} className="-inset-x-4 inset-y-0">
          <svg viewBox="0 0 800 210" preserveAspectRatio="none" className="h-full w-full">
            <path d="M0 115 Q184 55 364 108 T684 92 T800 110 V220 H0Z" fill="#d2f0b0" stroke={INK} strokeOpacity="0.18" strokeWidth="2.5" />
            <path d="M0 140 Q164 85 314 130 T604 120 T800 128 V220 H0Z" fill="#b7e58c" stroke={INK} strokeOpacity="0.2" strokeWidth="2.5" />
          </svg>
        </Layer>
        <Layer anim={a("bd-hill-2")} className="-inset-x-4 inset-y-0">
          <svg viewBox="0 0 800 210" preserveAspectRatio="none" className="h-full w-full">
            <path d="M0 172 Q214 122 414 162 T800 156 V220 H0Z" fill="#9bd868" stroke={INK} strokeOpacity="0.2" strokeWidth="2.5" />
          </svg>
        </Layer>
        {/* 小树与花单独成层(不随 preserveAspectRatio=none 拉扁) */}
        {[
          { side: "left-[9%]", s: 1 },
          { side: "right-[12%]", s: 1.2 },
        ].map((t) => (
          <Layer key={t.side} className={`bottom-12 ${t.side}`} style={{ width: 56 * t.s, height: 70 * t.s }}>
            <svg viewBox="0 0 56 70" className="h-full w-full">
              <path d="M28 42v24" stroke="#8a5a3c" strokeWidth="5" strokeLinecap="round" />
              <path d="M14 46C2 44 2 27 13 24 11 10 27 2 37 10c12-2 19 13 10 21 4 11-9 20-18 14-4 4-11 4-15 1Z" fill="#8bd45a" stroke={INK} strokeOpacity="0.4" strokeWidth="2.4" strokeLinejoin="round" />
              <CuteFace x={28} y={29} s={0.85} opacity={0.7} />
            </svg>
          </Layer>
        ))}
        <svg viewBox="0 0 300 40" className="absolute bottom-1 left-[22%] h-10 w-72">
          <Flower x={20} y={18} c="#fff" />
          <Flower x={90} y={24} c="#ffb5d6" s={0.8} />
          <Flower x={190} y={16} c="#fff" s={1.1} />
          <Flower x={270} y={24} c="#ffd27a" s={0.85} />
        </svg>
      </div>
    );

  if (scene === "sun")
    return (
      <div className="absolute inset-x-0 bottom-0 h-52 overflow-hidden opacity-60">
        <Layer anim={a("bd-sun")} className="-bottom-24 left-1/2 h-72 w-72 -translate-x-1/2">
          <svg viewBox="0 0 200 200" className="h-full w-full">
            <circle cx="100" cy="100" r="92" fill="#ffc478" stroke={INK} strokeOpacity="0.22" strokeWidth="2" />
            <circle cx="100" cy="92" r="70" fill="#ffd98a" />
            <circle cx="100" cy="82" r="44" fill="#fff0b0" />
            <CuteFace x={100} y={58} s={2.2} opacity={0.65} />
          </svg>
        </Layer>
        <svg viewBox="0 0 800 160" preserveAspectRatio="none" className={`${animated ? "bd-cloud-drift " : ""}absolute -inset-x-3 bottom-0 h-32 w-[calc(100%+24px)]`}>
          <path d="M0 96 Q180 76 340 94 T660 90 T800 96 V160 H0Z" fill="#ffd9c4" fillOpacity="0.75" />
          <path d="M80 122 Q240 108 420 122 T760 118" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="8" strokeLinecap="round" />
          <path d="M210 142 Q390 132 580 142" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>
    );

  if (scene === "moon")
    return (
      <div className="absolute top-10 right-[4%] h-48 w-64 opacity-70">
        <svg viewBox="0 0 280 210" className="absolute inset-0 h-full w-full">
          <path d="M26 74 L74 44 L122 62 L168 28" fill="none" stroke="#7c68c9" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="3 5" />
          {[
            [26, 74],
            [74, 44],
            [122, 62],
            [168, 28],
          ].map(([x, y], i) => (
            <path
              key={i}
              d="M0-9 2.6-2.6 9 0 2.6 2.6 0 9-2.6 2.6-9 0-2.6-2.6Z"
              transform={`translate(${x} ${y}) scale(${i % 2 ? 0.8 : 1})`}
              fill="#ffe58a"
              stroke="#7c68c9"
              strokeOpacity="0.55"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          ))}
        </svg>
        <Layer anim={a("bd-moon")} className="inset-0">
          <svg viewBox="0 0 280 210" className="h-full w-full">
            <path d="M216 42a40 40 0 1 0 40 58 32 32 0 0 1-40-58Z" fill="#fff0a6" stroke={INK} strokeOpacity="0.35" strokeWidth="2.6" strokeLinejoin="round" />
            <CuteFace x={206} y={90} s={1.25} sleepy opacity={0.7} />
          </svg>
        </Layer>
        <Layer anim={a("bd-cloud-drift")} className="bottom-6 left-1/2 h-16 w-28">
          <Cloud />
        </Layer>
      </div>
    );

  if (scene === "rainbow")
    return (
      <div className="absolute -right-10 -bottom-2 h-56 w-[26rem] max-w-[90vw] opacity-55">
        <svg viewBox="0 0 420 210" preserveAspectRatio="xMidYMax meet" className={`${animated ? "bd-rainbow " : ""}absolute inset-0 h-full w-full`}>
          {["#ff9b93", "#ffbd78", "#ffe074", "#7ee4bf", "#8accff", "#c1adff"].map((c, i) => (
            <path key={c} d={`M${30 + i * 15} 200 A${175 - i * 15} ${175 - i * 15} 0 0 1 ${380 - i * 15} 200`} fill="none" stroke={c} strokeWidth="15.5" />
          ))}
          <path d="M22 200 A183 183 0 0 1 388 200" fill="none" stroke={INK} strokeOpacity="0.2" strokeWidth="2.2" />
          <path d="M113 200 A92 92 0 0 1 297 200" fill="none" stroke={INK} strokeOpacity="0.2" strokeWidth="2.2" />
        </svg>
        <Layer anim={a("bd-cloud-drift")} className="bottom-0 left-0 h-20 w-36">
          <Cloud face />
        </Layer>
        <Layer anim={a("bd-cloud-drift")} className="right-2 bottom-0 h-20 w-36" style={{ animationDelay: "-6s" }}>
          <Cloud face />
        </Layer>
      </div>
    );

  if (scene === "branch")
    return (
      <svg viewBox="0 0 300 220" className={`${animated ? "bd-branch " : ""}absolute -top-2 -right-4 h-52 w-72 opacity-65`}>
        <path d="M310 20 C230 30 170 60 120 120 S40 190 0 200" fill="none" stroke="#9e6d57" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 52 C190 80 175 95 160 100" fill="none" stroke="#9e6d57" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
        {[
          [250, 28], [222, 40], [196, 56], [168, 84], [148, 104], [120, 130], [190, 92], [160, 102], [100, 150],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${0.85 + (i % 3) * 0.22})`}>
            {[0, 72, 144, 216, 288].map((r) => (
              <path key={r} d="M0 0C-7-3-7-12-2-12L0-10l2-2c5 0 5 9-2 12Z" transform={`rotate(${r})`} fill={i % 2 ? "#ffc7e0" : "#ffaed2"} stroke={INK} strokeOpacity="0.28" strokeWidth="1.1" strokeLinejoin="round" />
            ))}
            <circle r="3" fill="#ffe074" />
            {i % 3 === 2 && <CuteFace x={0} y={0} s={0.3} opacity={0.8} />}
          </g>
        ))}
        {[
          [76, 182, -24],
          [140, 158, 32],
          [222, 116, -15],
        ].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx="5" ry="3" transform={`rotate(${r} ${x} ${y})`} fill="#ffb5d6" />
        ))}
      </svg>
    );

  return null;
}
