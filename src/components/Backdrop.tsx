import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { patternOf, themeOf, type Theme } from "@/lib/themes";

/** 可复现的伪随机，保证同一主题每次渲染的粒子布局一致 */
function rnd(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function applyTheme(t: Theme) {
  const st = document.documentElement.style;
  st.setProperty("--color-paper", t.paper);
  st.setProperty("--color-cream", t.cream);
  st.setProperty("--color-sun", t.bar);
  st.setProperty("--dot", t.dot);
  st.setProperty("--scroll", t.dot);
  const pt = patternOf(t);
  st.setProperty("--pattern", pt.image);
  st.setProperty("--pattern-size", `${pt.size}px`);
  st.setProperty("--wash", `linear-gradient(180deg, ${t.paper} 0%, ${t.paper} 35%, ${t.tint} 100%)`);
  // BUG-04:同时更新所有 theme-color meta(含带 media 的),不存在就新建,PWA 标题栏随主题变化
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const m = document.createElement("meta");
    m.name = "theme-color";
    m.content = t.bar;
    document.head.appendChild(m);
  } else {
    metas.forEach((m) => m.setAttribute("content", t.bar));
  }
}

function SceneArt({ scene, theme }: { scene: Theme["scene"]; theme: Theme }) {
  if (scene === "waves")
    return (
      <div className="absolute inset-x-0 bottom-0 h-40 overflow-hidden opacity-70">
        {[0, 1, 2].map((i) => (
          <svg
            key={i}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="bd-wave absolute bottom-0 h-24 w-[200%]"
            style={{ animationDuration: `${14 + i * 6}s`, bottom: i * 14, opacity: 0.55 - i * 0.12 }}
          >
            <path
              d="M0 60 Q150 20 300 60 T600 60 T900 60 T1200 60 V120 H0Z"
              fill={["#7cc8ff", "#9fe0ff", "#c5f0ff"][i]}
              stroke="#2b2a33"
              strokeWidth="3"
              strokeOpacity="0.35"
            />
          </svg>
        ))}
      </div>
    );
  if (scene === "hills")
    return (
      <svg viewBox="0 0 800 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full opacity-60">
        <path d="M0 120 Q120 40 260 110 T520 100 T800 90 V200 H0Z" fill="#b6e68a" stroke="#2b2a33" strokeOpacity=".3" strokeWidth="3" />
        <path d="M0 160 Q160 100 330 150 T640 140 T800 150 V200 H0Z" fill="#8bd450" stroke="#2b2a33" strokeOpacity=".3" strokeWidth="3" />
      </svg>
    );
  if (scene === "sun")
    return (
      <div className="bd-sun absolute -bottom-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full border-[3px] border-ink/30" style={{ background: "radial-gradient(circle at 50% 40%, #fff2a8, #ffb35c 70%)" }} />
    );
  if (scene === "moon")
    return (
      <div className="bd-moon absolute top-16 right-[8%] text-6xl opacity-80" style={{ filter: `drop-shadow(0 0 18px ${theme.blobs[0]})` }}>
        🌙
      </div>
    );
  if (scene === "rainbow")
    return (
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax meet" className="bd-rainbow absolute -bottom-2 -right-10 h-56 w-[26rem] max-w-[90vw] opacity-60">
        {["#ff7a70", "#ff9f43", "#ffd23f", "#4ed8a8", "#55b8ff", "#a78bfa"].map((c, i) => (
          <path key={c} d={`M${20 + i * 16} 200 A${180 - i * 16} ${180 - i * 16} 0 0 1 ${380 - i * 16} 200`} fill="none" stroke={c} strokeWidth="14" />
        ))}
        <path d="M20 200 A180 180 0 0 1 380 200" fill="none" stroke="#2b2a33" strokeOpacity=".3" strokeWidth="2.5" />
        <path d="M116 200 A84 84 0 0 1 284 200" fill="none" stroke="#2b2a33" strokeOpacity=".3" strokeWidth="2.5" />
      </svg>
    );
  if (scene === "branch")
    return (
      <svg viewBox="0 0 300 220" className="bd-branch absolute -top-2 -right-4 h-52 w-72 opacity-70">
        <path d="M310 20 C230 30 170 60 120 120 S40 190 0 200" fill="none" stroke="#8a5a44" strokeWidth="5" strokeLinecap="round" />
        <path d="M200 52 C190 80 175 95 160 100" fill="none" stroke="#8a5a44" strokeWidth="3" strokeLinecap="round" />
        {[
          [250, 28], [222, 40], [196, 56], [168, 84], [148, 104], [120, 130], [190, 92], [160, 102], [100, 150],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${0.8 + (i % 3) * 0.2})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-7" rx="4.6" ry="6.4" transform={`rotate(${a})`} fill={i % 2 ? "#ffc2de" : "#ffadd2"} stroke="#2b2a33" strokeOpacity=".35" strokeWidth="1.2" />
            ))}
            <circle r="2.6" fill="#ffd23f" />
          </g>
        ))}
      </svg>
    );
  return null;
}

export function Backdrop() {
  const { prefs } = useStore();
  const theme = themeOf(prefs.theme);
  const animated = prefs.bgAnim;

  useEffect(() => applyTheme(theme), [theme]);

  const parts = useMemo(
    () =>
      Array.from({ length: theme.count }, (_, i) => {
        const s = i + theme.id.length * 31;
        return {
          g: theme.glyphs[i % theme.glyphs.length],
          x: Math.round(rnd(s + 1) * 100),
          y: Math.round(rnd(s + 7) * 100),
          size: 14 + Math.round(rnd(s + 3) * 20),
          dur: 9 + Math.round(rnd(s + 5) * 14),
          delay: -Math.round(rnd(s + 9) * 20),
          sway: 10 + Math.round(rnd(s + 11) * 40),
        };
      }),
    [theme]
  );

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {theme.blobs.map((c, i) => (
        <div
          key={i}
          className={animated ? "bd-blob" : ""}
          style={{
            position: "absolute",
            width: "62vmax",
            height: "62vmax",
            borderRadius: "50%",
            background: `radial-gradient(circle, ${c}99, transparent 66%)`,
            left: ["-18%", "52%", "18%"][i],
            top: ["-12%", "6%", "58%"][i],
            animationDuration: `${22 + i * 7}s`,
            animationDelay: `${-i * 6}s`,
          }}
        />
      ))}
      <SceneArt scene={theme.scene} theme={theme} />
      {parts.map((p, i) => (
        <span
          key={theme.id + i}
          className={animated ? `bd-p bd-${theme.motion}` : "bd-p"}
          style={
            {
              left: `${p.x}%`,
              top: animated && (theme.motion === "rise" || theme.motion === "fall") ? 0 : `${p.y}%`,
              fontSize: p.size,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--sway": `${p.sway}px`,
            } as React.CSSProperties
          }
        >
          {p.g}
        </span>
      ))}
    </div>
  );
}
