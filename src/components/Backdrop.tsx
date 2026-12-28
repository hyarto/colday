import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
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
  setLink("icon", `/icons/fav-${t.id}.png`);
  setLink("apple-touch-icon", `/icons/apple-${t.id}.png`);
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

/** 角落 / 底部柔和手绘水彩氛围插画（无原生 Emoji，压低对比不抢前景内容，开启「动态背景」时缓缓流动） */
function SceneArt({ scene, animated }: { scene: Theme["scene"]; animated: boolean }) {
  if (scene === "waves")
    return (
      <div className="absolute inset-x-0 bottom-0 h-40 overflow-hidden opacity-55">
        {[0, 1, 2].map((i) => (
          <svg
            key={i}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className={`${animated ? "bd-wave " : ""}absolute bottom-0 h-24 w-[200%]`}
            style={{ animationDuration: `${16 + i * 6}s`, bottom: i * 14, opacity: 0.52 - i * 0.12 }}
          >
            <path
              d="M0 60 Q150 22 300 60 T600 60 T900 60 T1200 60 V120 H0Z"
              fill={["#8fd3ff", "#b2e6ff", "#d4f4ff"][i]}
              stroke="#2b2a33"
              strokeWidth="2.5"
              strokeOpacity="0.2"
            />
            <path
              d="M25 58 Q150 28 275 58 M625 58 Q750 28 875 58"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
          </svg>
        ))}
      </div>
    );
  if (scene === "hills")
    return (
      <svg viewBox="0 0 800 210" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-44 w-full opacity-50">
        <g className={animated ? "bd-hill" : ""}>
          <path d="M-24 115 Q160 55 340 108 T660 92 T824 110 V220 H-24Z" fill="#d2f0b0" stroke="#2b2a33" strokeOpacity="0.16" strokeWidth="2.5" />
          <path d="M-24 140 Q140 85 290 130 T580 120 T824 128 V220 H-24Z" fill="#b7e58c" stroke="#2b2a33" strokeOpacity="0.18" strokeWidth="2.5" />
          <g fill="#7bc64a" fillOpacity="0.5" stroke="#2b2a33" strokeOpacity="0.18" strokeWidth="2">
            <circle cx="115" cy="108" r="14" />
            <path d="M115 122v14" />
            <circle cx="665" cy="96" r="16" />
            <path d="M665 112v16" />
            <circle cx="705" cy="108" r="11" />
            <path d="M705 119v12" />
          </g>
        </g>
        <path className={animated ? "bd-hill-2" : ""} d="M-24 172 Q190 122 390 162 T824 156 V220 H-24Z" fill="#9bd868" stroke="#2b2a33" strokeOpacity="0.18" strokeWidth="2.5" />
      </svg>
    );
  if (scene === "sun")
    return (
      <div className="absolute inset-x-0 bottom-0 h-52 overflow-hidden opacity-55">
        <div
          className={`${animated ? "bd-sun " : ""}absolute -bottom-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full border-[2.5px] border-ink/20`}
          style={{ background: "radial-gradient(circle at 50% 40%, #fff6be 0%, #ffc478 58%, #ff9d7a 100%)" }}
        />
        <svg viewBox="0 0 800 160" preserveAspectRatio="none" className={`${animated ? "bd-cloud-drift " : ""}absolute inset-x-0 bottom-0 h-32 w-full`}>
          <path d="M-40 96 Q140 76 300 94 T620 90 T840 96 V160 H-40Z" fill="#ffd9c4" fillOpacity="0.65" />
          <path d="M80 122 Q240 108 420 122 T760 118" fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="8" strokeLinecap="round" />
          <path d="M210 142 Q390 132 580 142" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>
    );
  if (scene === "moon")
    return (
      <svg viewBox="0 0 280 210" className={`${animated ? "bd-moon " : ""}absolute top-10 right-[4%] h-48 w-64 opacity-65`}>
        {/* 纤细星座连线 */}
        <path d="M26 74 L74 44 L126 62 L162 30" fill="none" stroke="#7c68c9" strokeOpacity="0.38" strokeWidth="1.6" strokeDasharray="3 4" strokeLinecap="round" />
        {[
          [26, 74, 3.2],
          [74, 44, 4],
          [126, 62, 3.2],
          [162, 30, 4.2],
        ].map(([x, y, r], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            fill="#fff9d6"
            stroke="#7c68c9"
            strokeOpacity="0.45"
            strokeWidth="1.3"
            className={animated ? "bd-twinkle" : ""}
            style={{ transformOrigin: `${x}px ${y}px`, animationDuration: `${4 + i}s`, animationDelay: `${-i * 1.1}s` }}
          />
        ))}
        {/* 手绘弯月 */}
        <path
          d="M216 42a34 34 0 1 0 36 52 26 26 0 1 1-36-52Z"
          fill="#fff3b8"
          stroke="#2b2a33"
          strokeOpacity="0.28"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* 柔和淡紫云雾 */}
        <path
          className={animated ? "bd-cloud-drift" : ""}
          d="M148 118h86a14 14 0 0 0 1-27.9A19 19 0 0 0 198 85a15 15 0 0 0-50 33Z"
          fill="#ffffff"
          fillOpacity="0.55"
          stroke="#7c68c9"
          strokeOpacity="0.25"
          strokeWidth="2"
        />
      </svg>
    );
  if (scene === "rainbow")
    return (
      <svg viewBox="0 0 420 210" preserveAspectRatio="xMidYMax meet" className={`${animated ? "bd-rainbow " : ""}absolute -right-10 -bottom-2 h-56 w-[26rem] max-w-[90vw] opacity-50`}>
        {["#ff9b93", "#ffbd78", "#ffe074", "#7ee4bf", "#8accff", "#c1adff"].map((c, i) => (
          <path key={c} d={`M${30 + i * 15} 200 A${175 - i * 15} ${175 - i * 15} 0 0 1 ${380 - i * 15} 200`} fill="none" stroke={c} strokeWidth="13" />
        ))}
        <path d="M30 200 A175 175 0 0 1 380 200" fill="none" stroke="#2b2a33" strokeOpacity="0.2" strokeWidth="2.2" />
        <path d="M120 200 A85 85 0 0 1 290 200" fill="none" stroke="#2b2a33" strokeOpacity="0.2" strokeWidth="2.2" />
        {/* 奶油小云朵 */}
        <g className={animated ? "bd-cloud-drift" : ""}>
          <path d="M18 202h92a14 14 0 0 0 2-27.8A20 20 0 0 0 74 166a16 16 0 0 0-56 36Z" fill="#ffffff" stroke="#2b2a33" strokeOpacity="0.22" strokeWidth="2.2" />
          <path d="M298 202h96a14 14 0 0 0 2-27.8A19 19 0 0 0 358 168a15 15 0 0 0-60 34Z" fill="#ffffff" stroke="#2b2a33" strokeOpacity="0.22" strokeWidth="2.2" />
        </g>
      </svg>
    );
  if (scene === "branch")
    return (
      <svg viewBox="0 0 300 220" className={`${animated ? "bd-branch " : ""}absolute -top-2 -right-4 h-52 w-72 opacity-58`}>
        <path d="M310 20 C230 30 170 60 120 120 S40 190 0 200" fill="none" stroke="#9e6d57" strokeOpacity="0.65" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M200 52 C190 80 175 95 160 100" fill="none" stroke="#9e6d57" strokeOpacity="0.6" strokeWidth="2.8" strokeLinecap="round" />
        {[
          [250, 28], [222, 40], [196, 56], [168, 84], [148, 104], [120, 130], [190, 92], [160, 102], [100, 150],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${0.78 + (i % 3) * 0.18})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-6.8" rx="4.4" ry="6.2" transform={`rotate(${a})`} fill={i % 2 ? "#ffc7e0" : "#ffb5d6"} stroke="#2b2a33" strokeOpacity="0.24" strokeWidth="1.1" />
            ))}
            <circle r="2.4" fill="#ffe074" />
          </g>
        ))}
        {/* 几片轻飘落瓣 */}
        <g className={animated ? "bd-petal-sway" : ""}>
          <ellipse cx="76" cy="182" rx="4.5" ry="2.6" transform="rotate(-24 76 182)" fill="#ffb5d6" />
          <ellipse cx="140" cy="158" rx="4" ry="2.4" transform="rotate(32 140 158)" fill="#ffc7e0" />
          <ellipse cx="222" cy="116" rx="3.8" ry="2.2" transform="rotate(-15 222 116)" fill="#ffb5d6" />
        </g>
      </svg>
    );
  return null;
}

export function Backdrop() {
  const { prefs } = useStore();
  const { camOpen } = useUI();
  const theme = themeOf(prefs.theme);
  const animated = prefs.bgAnim && !camOpen;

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
