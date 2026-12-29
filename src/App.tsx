import { isStandalone } from "@/lib/pwa";
import { Celebrate } from "@/components/Celebrate";
import { Illus } from "@/components/art/Illus";
import { useLayoutEffect, useRef, useState, useEffect } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { UIProvider } from "@/components/Overlays";
import { Icon, type IconName } from "@/components/Icon";
import { Backdrop } from "@/components/Backdrop";
import { THEMES, themeOf } from "@/lib/themes";
import { applyUpdate, useUpdate } from "@/lib/pwa";
import { useMediaSync } from "@/lib/media";
import type { Tab } from "@/types";
import { cn } from "@/utils/cn";
import Records from "@/views/Records";
import Trends from "@/views/Trends";
import Settings from "@/views/Settings";
import { Doo } from "@/components/art/Doo";

const TABS: { id: Tab; icon: IconName; color: string; label: string }[] = [
  { id: "log", icon: "home", color: "#ffd23f", label: "主页" },
  { id: "trend", icon: "trend", color: "#55b8ff", label: "趋势" },
  { id: "settings", icon: "gear", color: "#ff8fc7", label: "设置" },
];

const LOGO = ["#ff7a70", "#ffd23f", "#4ed8a8", "#55b8ff", "#a78bfa", "#ff8fc7"];

function Logo({ compact }: { compact?: boolean }) {
  const { prefs, setPrefs } = useStore();
  const cur = themeOf(prefs.theme);
  const next = () => {
    const i = THEMES.findIndex((t) => t.id === cur.id);
    setPrefs({ theme: THEMES[(i + 1) % THEMES.length].id });
  };
  return (
    <div role="button" aria-label="换主题" onClick={next} className="press flex cursor-pointer items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- 本地/data URL,静态导出不走图片优化 */}
      <img
        key={cur.id}
        src={`/icons/fav-${cur.icon ?? cur.id}.png`}
        alt=""
        width={34}
        height={34}
        className="animate-pop rounded-xl"
        draggable={false}
      />
      {!compact && (
        <span className="text-[22px] leading-none font-black tracking-tight">
          {"ColDay".split("").map((c, i) => (
            <span key={i} style={{ color: LOGO[i], WebkitTextStroke: "0.8px #2b2a33" }}>
              {c}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/** 更新/离线状态：新版本下载中（转圈）、已就绪（点一下更新）、离线（📴） */
function UpdateBtn({ size = 40 }: { size?: number }) {
  const u = useUpdate();
  const ui = useUI();
  const { toast } = useStore();
  if (u.phase === "ready") {
    return (
      <button
        type="button"
        aria-label="新版本"
        onClick={() => {
          toast("更新中…", "🚀");
          if (!applyUpdate()) ui.setTab("settings", "update");
        }}
        className="doodle-sm press animate-floaty relative flex items-center justify-center rounded-full"
        style={{ width: size, height: size, background: "#4ed8a8" }}
      >
        <Icon n="download" size={size * 0.5} />
        <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-coral" />
      </button>
    );
  }
  if (u.phase === "downloading") {
    return (
      <button
        type="button"
        aria-label="下载更新中"
        onClick={() => ui.setTab("settings", "update")}
        className="doodle-sm press flex items-center justify-center rounded-full bg-white"
        style={{ width: size, height: size }}
      >
        <Icon n="refresh" size={size * 0.5} className="animate-[spin360_1s_linear_infinite]" />
      </button>
    );
  }
  if (!u.online) {
    return (
      <span
        aria-label="离线"
        className="flex items-center justify-center rounded-full border-2 border-ink/40 bg-white/70 text-base"
        style={{ width: size * 0.8, height: size * 0.8 }}
      >
        <Doo e="📴" size={22} />
      </span>
    );
  }
  return null;
}

function SearchBtn({ size = 40 }: { size?: number }) {
  const ui = useUI();
  return (
    <button
      type="button"
      aria-label="搜索"
      onClick={() => ui.openSearch()}
      className="doodle-sm press flex items-center justify-center rounded-full bg-white"
      style={{ width: size, height: size }}
    >
      <Icon n="search" size={size * 0.5} />
    </button>
  );
}

function SyncBtn({ size = 40 }: { size?: number }) {
  const { sync } = useStore();
  const ui = useUI();
  const st = sync.status;
  const dot = st === "ok" ? "#4ed8a8" : st === "error" ? "#ff7a70" : st === "syncing" ? "#ffd23f" : "transparent";
  return (
    <button
      type="button"
      aria-label="同步"
      onClick={() => (st === "off" ? ui.setTab("settings", "sync") : st === "error" ? ui.setTab("settings", "sync") : void sync.run())}
      className="doodle-sm press relative flex items-center justify-center rounded-full"
      style={{ width: size, height: size }}
    >
      <Icon
        n={st === "off" ? "cloudOff" : st === "syncing" ? "refresh" : "cloud"}
        size={size * 0.52}
        className={cn(st === "syncing" && "animate-[spin360_1s_linear_infinite]", st === "off" && "text-ink/40")}
      />
      {st !== "off" && (
        <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-ink" style={{ background: dot }} />
      )}
    </button>
  );
}

function Welcome() {
  const s = useStore();
  const ui = useUI();
  const skip = () => s.setPrefs({ welcomed: true });
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade bg-ink/50" />
      <div className="doodle relative max-h-[calc(100dvh-2rem)] w-full max-w-sm animate-sheet overflow-y-auto bg-paper p-5">
        <div className="animate-floaty mb-3 flex justify-center">
          <Illus kind="welcome" size={190} />
        </div>
        <div className="mb-4 flex justify-center">
          <Logo />
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              skip();
              ui.openEditor("new");
            }}
            className="doodle press flex w-full items-center gap-3 bg-sun p-3"
          >
            <Doo e="🌱" size={36} />
            <span className="flex-1 text-left text-lg font-black">新建活动</span>
            <Icon n="plus" size={22} />
          </button>
          <button
            type="button"
            onClick={() => {
              skip();
              ui.setTab("settings", "sync");
            }}
            className="doodle press flex w-full items-center gap-3 bg-sky p-3"
          >
            <Doo e="☁️" size={40} />
            <span className="flex-1 text-left text-lg font-black">Hugging Face</span>
            <Icon n="right" size={22} />
          </button>
        </div>
        <button type="button" onClick={skip} className="mx-auto mt-3 block p-1 text-sm font-bold text-ink-soft" aria-label="跳过">
          <Icon n="x" size={20} />
        </button>
      </div>
    </div>
  );
}

/** 后台:OOTD 照片补传 + 本地缓存清理(不渲染任何东西) */
function MediaSync() {
  useMediaSync();
  return null;
}

function SideNav() {
  const ui = useUI();
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const readyRef = useRef(false);
  const [pill, setPill] = useState<{ top: number; height: number; anim: boolean } | null>(null);
  const activeIdx = TABS.findIndex((t) => t.id === ui.tab);
  const activeColor = TABS[activeIdx]?.color ?? "#ffd23f";

  useLayoutEffect(() => {
    const measure = (anim: boolean) => {
      const btn = btnRefs.current[activeIdx];
      if (!btn) return;
      setPill({ top: btn.offsetTop, height: btn.offsetHeight, anim });
    };
    measure(readyRef.current);
    readyRef.current = true;
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [activeIdx]);

  return (
    <div ref={wrapRef} className="relative mt-2 flex flex-1 flex-col gap-3 short:mt-0 short:gap-1">
      {pill && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-0 left-0 rounded-2xl border-[2.5px] border-ink shadow-hard-sm"
          style={{
            height: pill.height,
            background: activeColor,
            transform: `translateY(${pill.top}px)`,
            transition: pill.anim
              ? "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease"
              : "none",
          }}
        />
      )}
      {TABS.map((t, i) => {
        const on = ui.tab === t.id;
        return (
          <button
            key={t.id}
            ref={(el) => {
              btnRefs.current[i] = el;
            }}
            type="button"
            aria-label={t.label}
            aria-current={on ? "page" : undefined}
            onClick={() => ui.setTab(t.id)}
            className={cn(
              "press relative z-[1] flex w-[64px] flex-col items-center gap-0.5 rounded-2xl border-[2.5px] py-2 transition-colors duration-150 short:py-1",
              on ? (pill ? "border-transparent text-ink" : "border-ink shadow-hard-sm") : "border-transparent text-ink/60 hover:text-ink"
            )}
            style={{ background: on && !pill ? t.color : "transparent" }}
          >
            <span key={on ? "on" : "off"} className={cn("flex", on && "animate-wiggle")}>
              <Icon n={t.icon} size={26} duo={on} />
            </span>
            <span className="text-[11px] font-black">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function BottomNav() {
  const ui = useUI();
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const readyRef = useRef(false);
  const [pill, setPill] = useState<{ left: number; anim: boolean } | null>(null);
  const activeIdx = TABS.findIndex((t) => t.id === ui.tab);
  const activeColor = TABS[activeIdx]?.color ?? "#ffd23f";

  useLayoutEffect(() => {
    const measure = (anim: boolean) => {
      const btn = btnRefs.current[activeIdx];
      if (!btn) return;
      setPill({ left: btn.offsetLeft + btn.offsetWidth / 2 - 28, anim });
    };
    measure(readyRef.current);
    readyRef.current = true;
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure(false));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [activeIdx]);

  return (
    <nav
      className="shrink-0 border-t-[2.5px] border-ink bg-cream px-2 pt-1.5 shadow-[0_-2px_10px_rgba(43,42,51,0.06)]"
      style={{ paddingBottom: "calc(0.4rem + env(safe-area-inset-bottom))" }}
    >
      <div ref={wrapRef} className="relative flex items-stretch justify-around">
        {pill && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 h-9 w-14 rounded-full border-2 border-ink shadow-hard-sm"
            style={{
              background: activeColor,
              transform: `translate(${pill.left}px, -4px)`,
              transition: pill.anim
                ? "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease"
                : "none",
            }}
          />
        )}
        {TABS.map((t, i) => {
          const on = ui.tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              type="button"
              aria-label={t.label}
              aria-current={on ? "page" : undefined}
              onClick={() => ui.setTab(t.id)}
              className="relative z-[1] flex flex-1 flex-col items-center gap-0.5"
            >
              <span
                className={cn(
                  "flex h-9 w-14 items-center justify-center rounded-full border-2 transition-transform duration-150",
                  on ? (pill ? "-translate-y-1 border-transparent text-ink" : "-translate-y-1 border-ink shadow-hard-sm") : "border-transparent text-ink/55"
                )}
                style={{ background: on && !pill ? t.color : "transparent" }}
              >
                <span key={on ? "on" : "off"} className={cn("flex", on && "animate-wiggle")}>
                  <Icon n={t.icon} size={24} duo={on} />
                </span>
              </span>
              <span className={cn("text-[10.5px] font-black transition-colors duration-150", on ? "text-ink" : "text-ink-soft")}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function Shell() {
  const { layout, toasts, prefs, idx } = useStore();
  const ui = useUI();
  const wide = layout === "wide";
  const page = ui.tab === "log" ? <Records /> : ui.tab === "trend" ? <Trends /> : <Settings />;
  const showWelcome = !prefs.welcomed && idx.all.length === 0;
  const pageAnim = ui.tabDir > 0 ? "animate-page-right" : ui.tabDir < 0 ? "animate-page-left" : "";

  return (
    <>
    <MediaSync />
      <StandaloneTip />
    <Celebrate />
      <Backdrop />
    <div
      className={cn("app-shell fixed inset-0 z-[1] flex overflow-hidden", wide ? "flex-row" : "flex-col")}
      style={{ paddingTop: "env(safe-area-inset-top)", paddingLeft: wide ? "env(safe-area-inset-left)" : 0 }}
    >
      {/* 顶栏 / 侧栏 */}
      {wide ? (
        <nav className="no-scrollbar flex min-h-0 w-[84px] shrink-0 flex-col items-center gap-3 overflow-y-auto border-r-[2.5px] border-ink bg-cream py-4 transition-colors duration-200 short:gap-1.5 short:py-2 [&>*]:shrink-0 short:[&_button]:!my-0">
          <Logo compact />
          <SideNav />
          <SearchBtn size={44} />
          <UpdateBtn size={44} />
          <SyncBtn />
        </nav>
      ) : (
        <header className="flex shrink-0 items-center justify-between border-b-[2.5px] border-ink bg-sun px-4 py-2 transition-colors duration-200">
          <Logo />
          <div className="flex items-center gap-2">
            <SearchBtn size={38} />
            <UpdateBtn size={38} />
            <SyncBtn size={38} />
          </div>
        </header>
      )}

      <main
        key={ui.tab}
        className={cn("min-h-0 flex-1", pageAnim, wide ? "overflow-hidden" : "overflow-y-auto overscroll-contain")}
      >
        {page}
      </main>

      {!wide && <BottomNav />}

      {/* 轻提示(移动端置于顶栏下方,不遮挡 Logo 与操作按钮) */}
      <div
        className={cn("pointer-events-none fixed left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2", wide ? "top-3" : "top-[60px]")}
        style={{ marginTop: "env(safe-area-inset-top)" }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "doodle-sm flex items-center gap-2 bg-white px-3 py-1.5 text-sm font-black",
              t.leaving ? "animate-toast-out" : "animate-toast-in"
            )}
          >
            <span className="animate-pop inline-flex text-lg"><Doo e={t.emoji} size={22} /></span>
            {t.text}
          </div>
        ))}
      </div>

      {showWelcome && <Welcome />}
    </div>
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <UIProvider>
        <Shell />
      </UIProvider>
    </StoreProvider>
  );
}

/** 首次以安装版打开时提示一次:数据在本机,记得备份(F-17 余项) */
function StandaloneTip() {
  const { prefs, setPrefs, toast } = useStore();
  const need = !prefs.standaloneTip && !prefs.sync.enabled;
  useEffect(() => {
    if (!need || !isStandalone()) return;
    setPrefs({ standaloneTip: true });
    toast("数据只存在这台设备,记得开同步或导出备份", "💾");
  }, [need, setPrefs, toast]);
  return null;
}
