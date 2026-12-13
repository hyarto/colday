import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { themeOf, type Theme } from "@/lib/themes";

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
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bar);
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
