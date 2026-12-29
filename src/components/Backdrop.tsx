import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { useReducedMotion } from "@/lib/platform";
import { SceneArt } from "./SceneArt";
import { patternOf, themeOf, type ParticleKind, type Theme } from "@/lib/themes";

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
  st.setProperty("--wash", `linear-gradient(180deg, ${t.paper} 0%, ${t.paper} 38%, ${t.tint} 100%)`);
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
  // M31: 浏览器标签页 favicon 与 iOS 添加到主屏幕图标随主题联动
  const setLink = (rel: string, href: string) => {
    const links = document.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (links.length === 0) {
      const l = document.createElement("link");
      l.rel = rel;
      l.href = href;
      document.head.appendChild(l);
    } else {
      links.forEach((l) => l.setAttribute("href", href));
    }
  };
  setLink("icon", `/icons/fav-${t.icon ?? t.id}.png`);
  setLink("apple-touch-icon", `/icons/apple-${t.icon ?? t.id}.png`);
}

/** 轻手绘 SVG 漂浮粒子（替代高饱和系统 Emoji，与全站手绘风统一且不抢前景卡片） */
function ParticleArt({ kind, variant, size, theme }: { kind: ParticleKind; variant: number; size: number; theme: Theme }) {
  const c = theme.blobs[variant % 3];
  const ink = "#2b2a33";
  const v = variant % 3;

  if (kind === "candy") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {v === 0 && (
          <path d="M12 2.5 14.3 9.7 21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3Z" fill={c} stroke={ink} strokeOpacity="0.28" strokeWidth="1.5" strokeLinejoin="round" />
        )}
        {v === 1 && <circle cx="12" cy="12" r="6.5" stroke={theme.bar} strokeWidth="2.6" fill="none" />}
        {v === 2 && <rect x="7" y="7" width="10" height="10" rx="2.5" transform="rotate(45 12 12)" fill={c} stroke={ink} strokeOpacity="0.24" strokeWidth="1.4" />}
      </svg>
    );
  }
  if (kind === "ocean") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {v === 0 && (
          <>
            <circle cx="12" cy="12" r="8" fill="#ffffff" fillOpacity="0.45" stroke={theme.bar} strokeOpacity="0.55" strokeWidth="1.6" />
            <path d="M8.5 9.2a4.6 4.6 0 0 1 4.2-2.2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {v === 1 && (
          <>
            <circle cx="9.5" cy="14" r="5" fill="#ffffff" fillOpacity="0.4" stroke={theme.bar} strokeOpacity="0.5" strokeWidth="1.5" />
            <circle cx="16.5" cy="8.5" r="3" fill="#ffffff" fillOpacity="0.45" stroke={theme.bar} strokeOpacity="0.45" strokeWidth="1.4" />
          </>
        )}
        {v === 2 && (
          <path d="M5 12c2.5-3.2 7.5-3.2 10.5 0-3 3.2-8 3.2-10.5 0Zm10.5 0 4-3v6l-4-3Z" fill={c} stroke={ink} strokeOpacity="0.24" strokeWidth="1.4" strokeLinejoin="round" />
        )}
      </svg>
    );
  }
  if (kind === "forest") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {v === 0 && (
          <>
            <path d="M6 18C6 10 12 5 19 5c0 7-5 13-13 13Z" fill={c} stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M7 17 15.5 8.5" stroke={theme.bar} strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
        {v === 1 && (
          <ellipse cx="12" cy="12" rx="7.5" ry="4" transform="rotate(-32 12 12)" fill={c} stroke={ink} strokeOpacity="0.22" strokeWidth="1.4" />
        )}
        {v === 2 && (
          <>
            <circle cx="12" cy="10" r="3.5" fill="#ffffff" fillOpacity="0.7" stroke={theme.bar} strokeOpacity="0.55" strokeWidth="1.4" />
            <path d="M12 13.5V19" stroke={ink} strokeOpacity="0.25" strokeWidth="1.3" strokeLinecap="round" />
          </>
        )}
      </svg>
    );
  }
  if (kind === "sunset") {
    return (
      <svg width={size} height={size} viewBox="0 0 28 20" fill="none">
        {v === 0 && (
          <path d="M6 15h15a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 11 5.5a4.2 4.2 0 0 0-5 9.5Z" fill="#ffffff" fillOpacity="0.65" stroke={theme.bar} strokeOpacity="0.38" strokeWidth="1.5" />
        )}
        {v === 1 && (
          <path d="M14 3l1.6 4.8L20.5 9.5l-4.9 1.7L14 16l-1.6-4.8-4.9-1.7 4.9-1.7Z" fill={c} stroke={ink} strokeOpacity="0.2" strokeWidth="1.2" />
        )}
        {v === 2 && (
          <path d="M5 12c2.5-3 5.5-3 9 0 3.5-3 6.5-3 9 0" stroke={ink} strokeOpacity="0.26" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    );
  }
  if (kind === "sakura") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {v === 0 && (
          <g transform="translate(12 12)">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-5.2" rx="3.2" ry="4.6" transform={`rotate(${a})`} fill={c} stroke={ink} strokeOpacity="0.2" strokeWidth="1" />
            ))}
            <circle r="2" fill="#ffe28a" />
          </g>
        )}
        {v === 1 && (
          <path d="M12 4c4.5 2 6 6.5 3.5 11.5-2.5 2.5-5.5 2.5-7 0C6 10.5 7.5 6 12 4Z" fill={c} stroke={ink} strokeOpacity="0.2" strokeWidth="1.3" />
        )}
        {v === 2 && <circle cx="12" cy="12" r="4.5" fill={c} stroke="#ffffff" strokeWidth="1.6" />}
      </svg>
    );
  }
  // night
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {v === 0 && (
        <path d="M12 2.5 13.8 10.2 21.5 12l-7.7 1.8L12 21.5l-1.8-7.7L2.5 12l7.7-1.8Z" fill={theme.bar} fillOpacity="0.7" />
      )}
      {v === 1 && (
        <path d="M15.5 5.5A6.5 6.5 0 1 0 18.5 16.5a5 5 0 1 1-3-11Z" fill={c} stroke={ink} strokeOpacity="0.22" strokeWidth="1.3" />
      )}
      {v === 2 && <circle cx="12" cy="12" r="3" fill={theme.bar} fillOpacity="0.55" />}
    </svg>
  );
}

export function Backdrop() {
  const { prefs } = useStore();
  const theme = themeOf(prefs.theme);
  // M33:弹层/相机打开时由 CSS 原地暂停(以前相机打开会摘掉类名,关掉后粒子整体跳位)
  const reduced = useReducedMotion();
  // 减弱动态效果时按静态布局摆放(否则飘落类粒子会全堆在顶部)
  const animated = prefs.bgAnim && !reduced;

  useEffect(() => applyTheme(theme), [theme]);

  const parts = useMemo(
    () =>
      Array.from({ length: theme.count }, (_, i) => {
        const s = i + theme.id.length * 31;
        return {
          variant: i,
          x: Math.round(rnd(s + 1) * 96) + 2,
          y: Math.round(rnd(s + 7) * 94) + 3,
          size: 16 + Math.round(rnd(s + 3) * 16),
          dur: 11 + Math.round(rnd(s + 5) * 14),
          delay: -Math.round(rnd(s + 9) * 20),
          sway: 10 + Math.round(rnd(s + 11) * 34),
        };
      }),
    [theme]
  );

  return (
    <div aria-hidden className="bd-root pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {theme.blobs.map((c, i) => (
        <div
          key={i}
          className={animated ? "bd-blob" : ""}
          style={{
            position: "absolute",
            width: "62vmax",
            height: "62vmax",
            borderRadius: "50%",
            background: `radial-gradient(circle, ${c}58, transparent 66%)`,
            left: ["-18%", "52%", "18%"][i],
            top: ["-12%", "6%", "58%"][i],
            animationDuration: `${22 + i * 7}s`,
            animationDelay: `${-i * 6}s`,
          }}
        />
      ))}
      <SceneArt scene={theme.scene} animated={animated} />
      {parts.map((p, i) => (
        <span
          key={theme.id + i}
          className={animated ? `bd-p bd-${theme.motion}` : "bd-p"}
          style={
            {
              left: `${p.x}%`,
              top: animated && (theme.motion === "rise" || theme.motion === "fall") ? 0 : `${p.y}%`,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--sway": `${p.sway}px`,
            } as React.CSSProperties
          }
        >
          <ParticleArt kind={theme.particle} variant={p.variant} size={p.size} theme={theme} />
        </span>
      ))}
    </div>
  );
}
