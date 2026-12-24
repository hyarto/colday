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

const TABS: { id: Tab; icon: IconName; color: string; label: string }[] = [
  { id: "log", icon: "home", color: "#ffd23f", label: "主页" },
  { id: "trend", icon: "trend", color: "#55b8ff", label: "趋势" },
  { id: "settings", icon: "gear", color: "#ff8fc7", label: "设置" },
];

const LOGO = ["#ff7a70", "#ffd23f", "#4ed8a8", "#55b8ff", "#a78bfa", "#ff8fc7"];

function Logo({ compact }: { compact?: boolean }) {
  const { prefs, setPrefs } = useStore();
  const next = () => {
    const i = THEMES.findIndex((t) => t.id === themeOf(prefs.theme).id);
    setPrefs({ theme: THEMES[(i + 1) % THEMES.length].id });
  };
  return (
    <div role="button" aria-label="换主题" onClick={next} className="press flex cursor-pointer items-center gap-2">
      <img src="/favicon.png" alt="" width={32} height={32} className="rounded-lg" draggable={false} />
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
        📴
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
      <div className="doodle relative w-full max-w-sm animate-sheet bg-paper p-5">
        <div className="animate-floaty mb-3 text-center text-6xl">🌈</div>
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
            <span className="text-3xl">🌱</span>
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
            <span className="text-3xl">☁️</span>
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

function Shell() {
  const { layout, toasts, prefs, idx } = useStore();
  const ui = useUI();
  const wide = layout === "wide";
  const page = ui.tab === "log" ? <Records /> : ui.tab === "trend" ? <Trends /> : <Settings />;
  const showWelcome = !prefs.welcomed && idx.all.length === 0;

  return (
    <>
    <MediaSync />
    <Backdrop />
    <div
      className={cn("fixed inset-0 z-[1] flex", wide ? "flex-row" : "flex-col")}
      style={{ paddingTop: "env(safe-area-inset-top)", paddingLeft: wide ? "env(safe-area-inset-left)" : 0 }}
    >
      {/* 顶栏 / 侧栏 */}
      {wide ? (
        <nav className="flex w-[84px] shrink-0 flex-col items-center gap-3 border-r-[2.5px] border-ink bg-cream py-4">
          <Logo compact />
          <div className="mt-2 flex flex-1 flex-col gap-3">
            {TABS.map((t) => {
              const on = ui.tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-label={t.label}
                  onClick={() => ui.setTab(t.id)}
                  className={cn(
                    "press flex w-[64px] flex-col items-center gap-0.5 rounded-2xl border-[2.5px] py-2 transition-all duration-150",
                    on ? "border-ink shadow-hard-sm" : "border-transparent text-ink/60"
                  )}
                  style={{ background: on ? t.color : "transparent" }}
                >
                  <Icon n={t.icon} size={26} />
                  <span className="text-[11px] font-black">{t.label}</span>
                </button>
              );
            })}
          </div>
          <SearchBtn size={44} />
          <UpdateBtn size={44} />
          <SyncBtn />
        </nav>
      ) : (
        <header className="flex shrink-0 items-center justify-between border-b-[2.5px] border-ink bg-sun px-4 py-2">
          <Logo />
          <div className="flex items-center gap-2">
            <SearchBtn size={38} />
            <UpdateBtn size={38} />
            <SyncBtn size={38} />
          </div>
        </header>
      )}

      <main key={ui.tab} className={cn("min-h-0 flex-1 animate-swap", wide ? "overflow-hidden" : "overflow-y-auto overscroll-contain")}>
        {page}
      </main>

      {!wide && (
        <nav
          className="flex shrink-0 items-stretch justify-around border-t-[2.5px] border-ink bg-cream px-2 pt-1.5"
          style={{ paddingBottom: "calc(0.4rem + env(safe-area-inset-bottom))" }}
        >
          {TABS.map((t) => {
            const on = ui.tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-label={t.label}
                onClick={() => ui.setTab(t.id)}
                className="flex flex-1 flex-col items-center gap-0.5"
              >
                <span
                  className={cn(
                    "flex h-9 w-14 items-center justify-center rounded-full border-2 transition-all",
                    on ? "-translate-y-1 border-ink shadow-hard-sm" : "border-transparent text-ink/55"
                  )}
                  style={{ background: on ? t.color : "transparent" }}
                >
                  <Icon n={t.icon} size={24} />
                </span>
                <span className={cn("text-[10.5px] font-black", on ? "text-ink" : "text-ink/50")}>{t.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* 轻提示 */}
      <div className="pointer-events-none fixed top-3 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2" style={{ marginTop: "env(safe-area-inset-top)" }}>
        {toasts.map((t) => (
          <div key={t.id} className="doodle-sm animate-pop flex items-center gap-2 bg-white px-3 py-1.5 text-sm font-black">
            <span className="text-lg">{t.emoji}</span>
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
