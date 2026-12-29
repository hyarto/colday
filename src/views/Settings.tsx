import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DB, EndpointKind } from "@/types";
import { useStore, wipeSnapshotAt } from "@/lib/store";
import { GROUP_MAX, groupActs } from "@/lib/groups";
import { useUI } from "@/lib/uiCtx";
import { scheduleShort } from "@/lib/stats";
import { buildExpensesCSV, buildLogsCSV, downloadText } from "@/lib/export";
import { whoami, errText, diagnose, type DiagStep } from "@/lib/sync";
import { applyUpdate, canInstall, checkForUpdate, isIOS, isStandalone, onInstallChange, promptInstall, useUpdate } from "@/lib/pwa";
import { cn } from "@/utils/cn";
import { ActivityIcon } from "@/components/ActivityIcon";
import { Icon, type IconName } from "@/components/Icon";
import { Btn, RoundBtn, Seg, Sheet, Toggle } from "@/components/ui";
import { CustomTheme } from "@/components/CustomTheme";
import { DataSafety } from "@/components/DataSafety";
import { cleanImport } from "@/lib/snapshots";
import { THEMES, patternOf, themeOf } from "@/lib/themes";
import { playPop } from "@/lib/sound";
import { followExpand, smoothBehavior } from "@/lib/scroll";
import { PermPanel } from "@/components/PermPanel";
import { Doo } from "@/components/art/Doo";

const WIPE_PHRASE = "确认清空";

function Panel({
  icon,
  color,
  title,
  right,
  children,
  id,
  collapsible,
  open = true,
  onToggle,
}: {
  icon: IconName;
  color: string;
  title: string;
  right?: ReactNode;
  children: ReactNode;
  id?: string;
  collapsible?: boolean;
  open?: boolean;
  onToggle?: () => void;
}) {
  const secRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (!collapsible || open === wasOpen.current) return;
    wasOpen.current = open;
    return followExpand(secRef.current, {
      pad: 16,
      duration: open ? 230 : 190,
      expand: open,
    });
  }, [open, collapsible]);

  const headCls = cn(
    "flex min-h-[52px] w-full items-center gap-2 px-3 py-2 text-left",
    !collapsible || open ? "border-b-[2.5px] border-ink" : "border-b-0"
  );
  const motion = open
    ? "duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
    : "duration-[180ms] ease-[cubic-bezier(0.4,0,0.2,1)]";

  return (
    <section ref={secRef} id={id} className="doodle overflow-hidden !p-0">
      {collapsible ? (
        <button type="button" aria-expanded={open} onClick={onToggle} className={headCls} style={{ background: color }}>
          <Icon n={icon} size={22} />
          <div className="flex-1 text-base font-black">{title}</div>
          {right}
          <Icon n="down" size={18} sw={2.8} className={cn("shrink-0 text-ink/70 transition-transform duration-200", open && "rotate-180")} />
        </button>
      ) : (
        <div className={headCls} style={{ background: color }}>
          <Icon n={icon} size={22} />
          <div className="flex-1 text-base font-black">{title}</div>
          {right}
        </div>
      )}
      {collapsible ? (
        <div
          className={cn("fold grid transition-[grid-template-rows,opacity]", motion, open ? "fold-open" : "pointer-events-none")}
          style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
          aria-hidden={!open}
        >
          <div className="min-h-0 overflow-hidden">
            <div className={cn("p-3 transition-transform", motion, open ? "translate-y-0" : "-translate-y-1.5")}>
              {children}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-3">{children}</div>
      )}
    </section>
  );
}

export default function Settings() {
  const s = useStore();
  const ui = useUI();
  const { idx, prefs, sync, replaceDB, db, toast, layout, syncInfo } = s;
  const cfg = prefs.sync;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [showTok, setShowTok] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeText, setWipeText] = useState("");
  const [syncOpen, setSyncOpen] = useState(false);
  const syncOpenRef = useRef(syncOpen);
  const [prefOpen, setPrefOpen] = useState(false);
  const [installable, setInstallable] = useState(canInstall());
  const [iosGuide, setIosGuide] = useState(false);
  const [showOver, setShowOver] = useState(false);
  const canUndoWipe = !!prefs.wipedAt && wipeSnapshotAt() != null;
  const ios = isIOS();
  const standalone = isStandalone();
  const fileRef = useRef<HTMLInputElement>(null);
  const syncRef = useRef<HTMLDivElement>(null);
  const updRef = useRef<HTMLDivElement>(null);
  const upd = useUpdate();

  useEffect(() => {
    syncOpenRef.current = syncOpen;
  }, [syncOpen]);
  useEffect(() => onInstallChange(() => setInstallable(canInstall())), []);
  useEffect(() => {
    if (ui.anchor === "sync") {
      if (syncOpenRef.current) return followExpand(syncRef.current, { pad: 16, duration: 230, expand: true });
      setSyncOpen(true);
      return;
    }
    if (ui.anchor === "update") {
      const t = window.setTimeout(() => updRef.current?.scrollIntoView({ behavior: smoothBehavior() }), 120);
      return () => clearTimeout(t);
    }
  }, [ui.anchor]);

  const connect = async () => {
    if (!cfg.token.trim()) return setMsg("Token?");
    setBusy(true);
    setMsg(null);
    try {
      let owner = cfg.owner.trim();
      if (!owner) owner = await whoami({ ...cfg, token: cfg.token.trim() });
      s.setSyncCfg({ token: cfg.token.trim(), owner, bucket: cfg.bucket.trim() || "colday", enabled: true });
      toast(`${owner}/${cfg.bucket || "colday"}`, "☁️");
      setTimeout(() => void sync.run(), 80);
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setBusy(false);
    }
  };

  const [diag, setDiag] = useState<{ steps: DiagStep[]; usedDirect: boolean } | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);
  const runDiag = async () => {
    if (!cfg.token.trim()) return setMsg("Token?");
    setDiagBusy(true);
    setMsg(null);
    setDiag(null);
    try {
      setDiag(await diagnose({ ...cfg, token: cfg.token.trim() }));
    } catch (e) {
      setMsg(errText(e));
    } finally {
      setDiagBusy(false);
    }
  };

  const autoOwner = async () => {
    if (!cfg.token.trim()) return;
    try {
      const n = await whoami({ ...cfg, token: cfg.token.trim() });
      s.setSyncCfg({ owner: n });
    } catch (e) {
      setMsg(errText(e));
    }
  };

  const exportJSON = () => {
    downloadText(JSON.stringify(db), `colday-${s.today}.json`, "application/json");
  };

  const exportLogsCSV = () => {
    downloadText(buildLogsCSV(idx), `colday-logs-${s.today}.csv`, "text/csv;charset=utf-8");
    toast("已导出打卡 CSV", "📄");
  };

  const exportExpensesCSV = () => {
    downloadText(buildExpensesCSV(db), `colday-expenses-${s.today}.csv`, "text/csv;charset=utf-8");
    toast("已导出记账 CSV", "📄");
  };

  const importJSON = async (f?: File) => {
    if (!f) return;
    try {
      const res = cleanImport(JSON.parse(await f.text()));
      if (!res) throw new Error("bad");
      replaceDB(res.db);
      toast(res.skipped ? `已导入,跳过 ${res.skipped} 条损坏记录` : "导入成功", "📥");
    } catch {
      toast("文件不对", "🙈");
    }
  };

  const lastTxt = cfg.lastSync ? new Date(cfg.lastSync).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";
  const bound = cfg.enabled && !!cfg.token && !!cfg.owner;

  const mainPanel = (
    <>
      {/* 活动类型 */}
      <Panel
        icon="grid"
        title="活动类型"
        color="#d8f6ea"
        right={<RoundBtn icon="plus" color="#ffd23f" size={34} onClick={() => ui.openEditor("new")} label="新活动" />}
      >
        <div className="space-y-2">
          {groupActs(idx.all).map((g, _, all) => (
            <details key={g.name} open className="space-y-2">
              {/* 只有一节(没分组)时不显示组头 */}
              <summary className={cn("cursor-pointer text-sm font-black text-ink-soft", all.length < 2 && "hidden")}>
                {g.name || "其他"} · {g.items.length}
              </summary>
              {g.name && all.length > 0 && (
                <GroupTools
                  name={g.name}
                  first={all[0].name === g.name}
                  last={!all[all.findIndex((x) => x.name === g.name) + 1]?.name}
                />
              )}
              {g.items.map((a, i) => (
            <div
              key={a.id}
              className={cn("flex items-center gap-2 rounded-2xl border-2 border-ink/15 bg-white py-1.5 pr-1.5 pl-2", a.archived && "opacity-50")}
            >
              <button type="button" onClick={() => ui.openEditor(a.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-ink"
                  style={{ background: a.color }}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/80">
                    <ActivityIcon icon={a.icon} color={a.color} size={28} />
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-black">{a.name}</span>
                  <span className="flex items-center gap-1 text-xs font-bold text-ink-soft">
                    <Icon n="calendar" size={12} />
                    {scheduleShort(a)}
                  </span>
                </span>
              </button>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => s.moveActivity(a.id, -1)}
                  className="flex h-6 w-8 items-center justify-center rounded-lg border-2 border-ink/20 disabled:opacity-25"
                  aria-label="上移"
                >
                  <Icon n="up" size={14} sw={3} />
                </button>
                <button
                  type="button"
                  disabled={i === g.items.length - 1}
                  onClick={() => s.moveActivity(a.id, 1)}
                  className="flex h-6 w-8 items-center justify-center rounded-lg border-2 border-ink/20 disabled:opacity-25"
                  aria-label="下移"
                >
                  <Icon n="down" size={14} sw={3} />
                </button>
              </div>
            </div>
              ))}
            </details>
          ))}
          {idx.all.length === 0 && (
            <button type="button" onClick={() => ui.openEditor("new")} className="doodle press flex w-full items-center justify-center bg-sun py-5">
              <Icon n="plus" size={30} sw={3} />
            </button>
          )}
        </div>
      </Panel>

    </>
  );

  const sidePanels = (
    <>
      {/* 主题 */}
      <Panel icon="spark" title="主题" color="#ffc2de">
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => {
            const on = themeOf(prefs.theme).id === t.id;
            const pt = patternOf(t);
            const ps = Math.round(pt.size * 0.65);
            return (
              <button
                key={t.id}
                type="button"
                aria-label={t.name}
                aria-pressed={on}
                onClick={() => s.setPrefs({ theme: t.id })}
                className={cn(
                  "press relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2 transition-all duration-150",
                  on ? "scale-[1.02] border-ink shadow-hard-sm" : "border-ink/20 hover:border-ink/45"
                )}
                style={{
                  backgroundColor: t.paper,
                  backgroundImage: `${pt.image}, linear-gradient(180deg, ${t.paper} 0%, ${t.tint} 100%)`,
                  backgroundSize: `${ps}px ${ps}px, 100% 100%`,
                }}
              >
                <span className="flex w-full flex-col overflow-hidden rounded-lg border-2 border-ink bg-white/85">
                  <span className="h-2.5 w-full border-b border-ink/40" style={{ background: t.bar }} />
                  <span className="flex items-center justify-center gap-1.5 py-1.5">
                    {t.blobs.map((c) => (
                      <span key={c} className="h-2.5 w-2.5 rounded-full border border-ink/40" style={{ background: c }} />
                    ))}
                  </span>
                </span>
                <span className="flex items-center gap-1 leading-none">
                  <Doo e={t.emoji} size={18} />
                  <span className="text-xs font-black">{t.name}</span>
                </span>
                {on && (
                  <span className="animate-pop absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-white">
                    <Icon n="check" size={11} sw={3.4} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between border-t-2 border-dashed border-ink/15 pt-3">
          <span className="flex items-center gap-2 text-sm font-black">
            <Doo e="🎞️" size={24} />
            <span>动态背景</span>
          </span>
          <Toggle label="动态背景" on={prefs.bgAnim} onChange={(v) => s.setPrefs({ bgAnim: v })} />
        </div>
        <div className="mt-2.5 flex items-center justify-between border-t-2 border-dashed border-ink/15 pt-2.5">
          <span className="flex items-center gap-2 text-sm font-black">
            <Doo e="🔔" size={24} />
            <span>轻音效</span>
          </span>
          <Toggle
            label="轻音效"
            on={!!prefs.sound}
            onChange={(v) => {
              s.setPrefs({ sound: v });
              if (v) playPop();
            }}
          />
        </div>
        <CustomTheme />
      </Panel>

      {/* 应用更新 / 离线 */}
      <div ref={updRef}>
        <Panel
          id="update"
          icon="download"
          title="更新"
          color={upd.phase === "ready" ? "#4ed8a8" : "#b8e8ff"}
          right={
            <span className="doodle-sm flex items-center gap-1 bg-white px-2 py-0.5 text-xs font-black">
              <Doo e={upd.online ? "🟢" : "📴"} size={14} /> {upd.current ?? "—"}
            </span>
          }
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className={cn("text-4xl", upd.phase === "downloading" && "animate-floaty")}>
                <Doo e={upd.phase === "ready" ? "🎁" : upd.phase === "downloading" ? "📦" : upd.phase === "checking" ? "🔎" : upd.phase === "error" ? "😴" : upd.phase === "unsupported" ? "🚫" : "✅"} size={40} />
              </span>
              <div className="min-w-0 flex-1 text-sm font-bold text-ink-soft">
                {upd.phase === "ready" && <span className="text-ink">新版本 {upd.next ?? ""}</span>}
                {upd.phase === "downloading" && "下载中…"}
                {upd.phase === "checking" && "检查中…"}
                {upd.phase === "uptodate" && "已是最新"}
                {upd.phase === "idle" && (upd.offlineReady ? "离线可用" : "…")}
                {upd.phase === "error" && (upd.error ?? "失败")}
                {upd.phase === "unsupported" && "当前环境不支持离线/更新"}
                {upd.checkedAt && upd.phase !== "ready" && upd.phase !== "unsupported" && (
                  <div className="text-xs font-semibold opacity-70">{new Date(upd.checkedAt).toLocaleString()}</div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-black">
              <span className={cn("doodle-sm px-2 py-1", upd.offlineReady ? "bg-mint" : "bg-white text-ink-soft")}>
                <Icon n={upd.offlineReady ? "check" : "cloudOff"} size={14} className="mr-1 inline" />
                离线
              </span>
              {upd.persisted !== null && (
                <span className={cn("doodle-sm px-2 py-1", upd.persisted ? "bg-mint" : "bg-white text-ink-soft")}>
                  <Icon n="lock" size={14} className="mr-1 inline" />
                  {upd.persisted ? "已固定" : "未固定"}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Btn
                label="检查更新"
                color="#fff"
                disabled={upd.phase === "checking" || upd.phase === "downloading" || upd.phase === "unsupported"}
                onClick={() => void checkForUpdate(false)}
              >
                <Icon n="refresh" size={20} className={cn((upd.phase === "checking" || upd.phase === "downloading") && "animate-[spin360_1s_linear_infinite]")} />
              </Btn>
              <Btn
                label="立即更新"
                color="#4ed8a8"
                disabled={upd.phase !== "ready"}
                onClick={() => {
                  toast("更新中…", "🚀");
                  applyUpdate();
                }}
              >
                <Icon n="download" size={20} />
              </Btn>
            </div>
          </div>
        </Panel>
      </div>

      <PermPanel />

      {/* 云同步(默认折叠,点顶栏同步按钮跳转过来自动展开) */}
      <div ref={syncRef}>
        <Panel
          id="sync"
          icon={bound ? "cloud" : "cloudOff"}
          title="云同步"
          color="#d9efff"
          collapsible
          open={syncOpen}
          onToggle={() => setSyncOpen((v) => !v)}
          right={
            bound ? (
              <div className="flex shrink-0 items-center gap-1.5 text-xs font-black">
                {sync.status === "error" ? (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-coral">
                    <Icon n="x" size={14} sw={3.4} />
                  </span>
                ) : sync.status === "syncing" ? (
                  <Icon n="refresh" size={18} className="animate-[spin360_1s_linear_infinite]" />
                ) : (
                  <span className="flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2 py-0.5">
                    <Icon n="check" size={12} sw={3.4} />
                    {lastTxt}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs font-bold text-ink-soft">未开启</span>
            )
          }
        >
          <div className="space-y-3">
            <div className="relative">
              <Icon n="key" size={18} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft" />
              <input
                className="field !pr-11 !pl-9"
                type={showTok ? "text" : "password"}
                placeholder="hf_xxxxxxxx"
                autoComplete="off"
                spellCheck={false}
                value={cfg.token}
                onChange={(e) => s.setSyncCfg({ token: e.target.value })}
                onBlur={() => !cfg.owner && autoOwner()}
              />
              <button
                type="button"
                onClick={() => setShowTok(!showTok)}
                className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-ink-soft"
                aria-label="显示"
              >
                <Icon n={showTok ? "eyeOff" : "lock"} size={18} />
              </button>
            </div>

            <Seg<"bucket" | "dataset">
              className="w-full"
              value={cfg.kind}
              onChange={(v) => s.setSyncCfg({ kind: v })}
              options={[
                { v: "bucket", label: <><Doo e="🪣" size={16} /> Bucket</> },
                { v: "dataset", label: <><Doo e="📦" size={16} /> Dataset</> },
              ]}
            />

            <div className="flex items-center gap-1.5">
              <input
                className="field !px-2.5 !text-sm"
                placeholder="owner"
                value={cfg.owner}
                onChange={(e) => s.setSyncCfg({ owner: e.target.value.trim() })}
              />
              <span className="text-xl font-black">/</span>
              <input
                className="field !px-2.5 !text-sm"
                placeholder="colday"
                value={cfg.bucket}
                onChange={(e) => s.setSyncCfg({ bucket: e.target.value.trim() })}
              />
              <RoundBtn icon="refresh" size={40} color="#fff" onClick={autoOwner} label="自动" />
            </div>

            <Seg<EndpointKind>
              className="w-full"
              value={cfg.endpoint}
              onChange={(v) => s.setSyncCfg({ endpoint: v })}
              options={[
                { v: "relay", label: <><Doo e="🚀" size={15} /> 中转</> },
                { v: "direct", label: <><Doo e="🌐" size={15} /> 直连</> },
                { v: "mirror", label: <><Doo e="🪞" size={15} /> 镜像</> },
                { v: "custom", title: "自定义端点", label: <Doo e="✏️" size={18} /> },
              ]}
            />
            {cfg.endpoint === "custom" && (
              <input
                className="field !text-sm"
                placeholder="https://hf-mirror.com"
                value={cfg.customUrl}
                onChange={(e) => s.setSyncCfg({ customUrl: e.target.value.trim() })}
              />
            )}
            {cfg.endpoint === "mirror" && cfg.kind === "bucket" && (
              <div className="rounded-xl bg-cream px-3 py-2 text-sm font-black">镜像站不支持 Bucket,建议改用「中转」</div>
            )}
            {cfg.endpoint === "mirror" && (
              <div className="flex items-center justify-between rounded-xl bg-cream px-3 py-2">
                <span className="flex items-center gap-2 text-sm font-black">
                  <Icon n="upload" size={18} />
                  <span>写入走直连</span>
                </span>
                <Toggle label="写入走直连" on={cfg.writeDirect} onChange={(v) => s.setSyncCfg({ writeDirect: v })} />
              </div>
            )}

            {diag && (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-cream p-2 text-xs font-black">
                {diag.steps.map((st) => (
                  <div
                    key={st.id}
                    className={cn("flex items-center gap-1.5 rounded-lg border-2 border-ink px-2 py-1", st.ok ? "bg-mint" : "bg-[#ffe1dd]")}
                  >
                    <Doo e={{ net: "🌐", token: "🔑", bucket: "🪣", read: "📥" }[st.id]} size={18} />
                    <span className="min-w-0 break-words">
                      {st.note}
                      {st.ms != null && st.ms >= 20 && <span className="ml-1 text-[10px] text-ink-soft tabular-nums">{st.ms}ms</span>}
                    </span>
                  </div>
                ))}
                {diag.usedDirect && <div className="col-span-2 text-center">中转不可用,以上为直连结果</div>}
              </div>
            )}

            {(msg || (bound && sync.status === "error")) && (
              <div className="rounded-xl border-2 border-ink bg-[#ffe1dd] px-3 py-1.5 text-sm font-black break-words">
                {msg ?? sync.error}
              </div>
            )}

            {bound && syncInfo && (
              <div className="rounded-xl border-2 border-ink/25 bg-white px-3 py-1.5 text-xs font-bold text-ink-soft">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-nums">
                    ⬆ {syncInfo.pushed} · ⬇ {syncInfo.pulled} · ⚠️ {syncInfo.overwritten.length}
                  </span>
                  {syncInfo.overwritten.length > 0 && (
                    <button type="button" className="font-black text-ink underline" onClick={() => setShowOver((v) => !v)}>
                      {showOver ? "−" : "+"}
                    </button>
                  )}
                </div>
                {showOver && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-ink">
                    {syncInfo.overwritten.slice(0, 30).map((t, i) => (
                      <li key={i} className="break-words">
                        {t}
                      </li>
                    ))}
                    {syncInfo.overwritten.length > 30 && <li>…+{syncInfo.overwritten.length - 30}</li>}
                  </ul>
                )}
                {syncInfo.lost.length > 0 && (
                  <button
                    type="button"
                    className="press mt-1.5 rounded-full border-2 border-ink bg-mint px-3 py-1 font-black text-ink"
                    onClick={() => toast(`已恢复本地版本 ${s.restoreLost()} 条`, "↩️")}
                  >
                    用我的本地版本盖回去
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-2">
              {bound && (
                <RoundBtn
                  icon="x"
                  size={46}
                  color="#ffd9d4"
                  label="解除绑定"
                  onClick={() => {
                    s.setSyncCfg({ enabled: false });
                    setMsg(null);
                  }}
                />
              )}
              <RoundBtn icon="target" size={46} color="#fff" label="诊断" onClick={() => void runDiag()} />
              <button
                type="button"
                disabled={busy || sync.status === "syncing"}
                onClick={bound ? () => void sync.run() : connect}
                className="doodle press flex flex-1 items-center justify-center gap-2 bg-sky py-2.5 font-black disabled:opacity-60"
              >
                <Icon n={bound ? "refresh" : "link"} size={22} className={cn((busy || sync.status === "syncing") && "animate-[spin360_1s_linear_infinite]")} />
              </button>
            </div>
          </div>
        </Panel>
      </div>

      {/* 视图与数据(默认折叠) */}
      <Panel
        icon="gear"
        title="偏好与数据"
        color="#ffe28a"
        collapsible
        open={prefOpen}
        onToggle={() => setPrefOpen((v) => !v)}
        right={
          <span className="text-xs font-bold text-ink-soft tabular-nums">
            {prefs.currency}
            {prefs.budget ? ` · 预算 ${prefs.budget}` : ""}
          </span>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-black">穿搭推荐的「天气接近」</span>
            <Seg<"2" | "4" | "6">
              value={String(prefs.outfitRange ?? 4) as "2" | "4" | "6"}
              onChange={(v) => s.setPrefs({ outfitRange: Number(v) })}
              options={[
                { v: "2", label: "严" },
                { v: "4", label: "中" },
                { v: "6", label: "宽" },
              ]}
            />
          </div>
          <Seg<"auto" | "mobile" | "wide">
            className="w-full"
            value={prefs.layout}
            onChange={(v) => s.setPrefs({ layout: v })}
            options={[
              { v: "auto", title: "自动布局", icon: "auto" },
              { v: "mobile", title: "手机布局", icon: "phone" },
              { v: "wide", title: "宽屏布局", icon: "desktop" },
            ]}
          />
          <div className="flex items-center gap-2">
            <span className="w-8 text-center text-xl font-black">{prefs.currency}</span>
            <div className="flex flex-1 gap-1.5">
              {["¥", "$", "€", "£", "₩"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => s.setPrefs({ currency: c })}
                  className={cn(
                    "h-10 flex-1 rounded-xl border-2 text-lg font-black",
                    prefs.currency === c ? "border-ink bg-sun shadow-hard-sm" : "border-ink/20 bg-white"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm font-black"><Doo e="💰" size={18} /> 月预算</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="100"
              className="field !py-1.5 !text-sm tabular-nums"
              placeholder="不限（留空关闭提醒）"
              value={prefs.budget ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const n = Number(raw);
                s.setPrefs({ budget: raw && Number.isFinite(n) && n > 0 ? Math.round(n) : undefined });
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn color="#fff" onClick={exportJSON}>
              <Icon n="download" size={20} /> JSON
            </Btn>
            <Btn color="#fff" onClick={() => fileRef.current?.click()}>
              <Icon n="upload" size={20} /> JSON
            </Btn>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void importJSON(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn color="#fff" onClick={exportLogsCSV}>
              <Icon n="download" size={18} /> 打卡 CSV
            </Btn>
            <Btn color="#fff" onClick={exportExpensesCSV}>
              <Icon n="download" size={18} /> 记账 CSV
            </Btn>
          </div>
          <div className="text-[11px] font-bold text-ink-soft">
            ℹ️ JSON 备份仅含文字、打卡与记账数据，不含本地穿搭照片（照片请通过云同步备份）。
          </div>
          <DataSafety />
          {/* BUG-07/16:固定两个等宽格子 —— 左「安装 / 添加到主屏幕」,右「清空」 */}
          <div className="grid grid-cols-2 gap-2">
            {installable ? (
              <Btn color="#ffd23f" onClick={() => void promptInstall()}>
                <Icon n="download" size={20} /> App
              </Btn>
            ) : ios && !standalone ? (
              <Btn color="#ffd23f" onClick={() => setIosGuide(true)}>
                <Icon n="download" size={20} /> App
              </Btn>
            ) : (
              <Btn color="#fff" disabled>
                <Icon n={standalone ? "check" : "download"} size={20} /> App
              </Btn>
            )}
            <Btn
              color="#ffe1dd"
              onClick={() => {
                setWipeText("");
                setWipeOpen(true);
              }}
            >
              <Icon n="trash" size={20} /> 清空
            </Btn>
          </div>
          {canUndoWipe && (
            <Btn
              className="w-full"
              color="#d8f6ea"
              onClick={() => {
                if (s.undoWipe()) toast("已恢复", "↩️");
                else toast("快照已过期", "⌛");
              }}
            >
              <Icon n="refresh" size={20} /> ↩ 24h
            </Btn>
          )}
        </div>
      </Panel>
    </>
  );

  const modals = (
    <>
      <Sheet
        open={wipeOpen}
        onClose={() => {
          setWipeOpen(false);
          setWipeText("");
        }}
        z={70}
        maxW={420}
      >
        <div className="mb-3 flex items-center gap-2">
          <Doo e="⚠️" size={30} />
          <span className="flex-1 text-lg font-black">清空全部数据</span>
          <RoundBtn
            icon="x"
            color="#ffd9d4"
            onClick={() => {
              setWipeOpen(false);
              setWipeText("");
            }}
            label="关闭"
          />
        </div>
        <div className="mb-3 rounded-2xl border-2 border-ink bg-[#fff1ef] p-3 text-xs leading-relaxed font-bold text-ink">
          当前共有 <span className="font-black tabular-nums">{idx.all.length}</span> 个活动、
          <span className="font-black tabular-nums">{Object.values(db.logs).filter((l) => !l.deleted && l.count > 0).length}</span> 条打卡、
          <span className="font-black tabular-nums">{Object.values(db.expenses).filter((e) => !e.deleted).length}</span> 笔记账、
          <span className="font-black tabular-nums">{[...idx.days.values()].filter((d) => d.note?.trim()).length}</span> 条备注。
          清空后会保留 24 小时本地撤销快照；若已开启云同步，清空操作也会同步到云端。
        </div>
        <label className="mb-2 block text-xs font-bold text-ink-soft">
          请输入{" "}
          <code className="rounded-lg border border-ink/30 bg-cream px-1.5 py-0.5 font-black text-ink select-all">
            {WIPE_PHRASE}
          </code>{" "}
          以继续：
        </label>
        <input
          autoFocus
          autoComplete="off"
          className="field mb-3"
          placeholder={WIPE_PHRASE}
          value={wipeText}
          onChange={(e) => setWipeText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && wipeText.trim() === WIPE_PHRASE) {
              s.wipe();
              setWipeOpen(false);
              setWipeText("");
              toast("已清空(24h 内可撤销)", "🧹");
            }
          }}
        />
        <div className="grid grid-cols-2 gap-2">
          <Btn
            color="#fff"
            onClick={() => {
              setWipeOpen(false);
              setWipeText("");
            }}
          >
            取消
          </Btn>
          <Btn
            color="#ff7a70"
            disabled={wipeText.trim() !== WIPE_PHRASE}
            onClick={() => {
              s.wipe();
              setWipeOpen(false);
              setWipeText("");
              toast("已清空(24h 内可撤销)", "🧹");
            }}
          >
            确认清空全部数据
          </Btn>
        </div>
      </Sheet>
      <Sheet open={iosGuide} onClose={() => setIosGuide(false)} z={70} maxW={420}>
        <div className="mb-3 flex items-center gap-2">
          <Icon n="download" size={24} />
          <span className="flex-1 text-lg font-black">ColDay → 主屏幕</span>
          <RoundBtn icon="x" color="#ffd9d4" onClick={() => setIosGuide(false)} label="关闭" />
        </div>
        <div className="doodle-sm mb-3 flex items-center gap-3 bg-white p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/icons/apple-${themeOf(prefs.theme).icon ?? themeOf(prefs.theme).id}.png`}
            alt="当前主题桌面图标预览"
            width={52}
            height={52}
            className="shrink-0 rounded-[14px] border-2 border-ink shadow-hard-sm"
            draggable={false}
          />
          <div className="min-w-0 flex-1 text-xs leading-relaxed font-bold text-ink-soft">
            将使用当前 <span className="font-black text-ink">「{themeOf(prefs.theme).name}」</span> 主题图标安装到主屏幕；换主题后删掉重装即可换图标（重装前记得先云同步或导出备份）。
          </div>
        </div>
        <ol className="space-y-3 pb-2">
          <li className="doodle-sm flex items-center gap-3 bg-white p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun text-xl font-black">1</span>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#2b2a33" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 15V3" />
              <path d="M8 7l4-4 4 4" />
              <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
            </svg>
            <span className="flex-1 text-sm font-bold">Safari 底部「分享」</span>
          </li>
          <li className="doodle-sm flex items-center gap-3 bg-white p-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mint text-xl font-black">2</span>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#2b2a33" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            <span className="flex-1 text-sm font-bold">「添加到主屏幕」→「添加」</span>
          </li>
        </ol>
      </Sheet>
    </>
  );

  if (layout === "wide") {
    return (
      <>
        <div className="h-full overflow-y-auto p-5">
          {/* M32:不用 CSS columns(安卓 Chrome 多列 + 圆角裁切/动画会丢内容、闪屏) */}
          <div className="mx-auto grid max-w-[1100px] grid-cols-2 items-start gap-5 pb-2">
            <div className="min-w-0 space-y-5">{mainPanel}</div>
            <div className="min-w-0 space-y-5">{sidePanels}</div>
          </div>
        </div>
        {modals}
      </>
    );
  }
  return (
    <>
      <div className="space-y-4 p-4">
        {mainPanel}
        {sidePanels}
      </div>
      {modals}
    </>
  );
}

/** 组头下方的小工具条:改名 / 整组上下移(不放进 summary,避免交互元素嵌套) */
function GroupTools({ name, first, last }: { name: string; first: boolean; last: boolean }) {
  const s = useStore();
  const [draft, setDraft] = useState<string | null>(null);
  const btn = "flex h-7 items-center justify-center gap-1 rounded-lg border-2 border-ink/20 bg-white px-2 text-xs font-black disabled:opacity-25";

  if (draft !== null) {
    return (
      <form
        className="flex items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          s.renameGroup(name, draft);
          setDraft(null);
        }}
      >
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(Array.from(e.target.value).slice(0, GROUP_MAX).join(""))}
          onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
          aria-label="组名(留空则解散该组)"
          placeholder="留空 = 解散该组"
          className="h-7 min-w-0 flex-1 rounded-lg border-2 border-ink bg-white px-2 text-sm font-black"
        />
        <button type="submit" className={cn(btn, "border-ink bg-sun")}>
          好
        </button>
        <button type="button" className={btn} onClick={() => setDraft(null)}>
          取消
        </button>
      </form>
    );
  }
  return (
    <div className="flex justify-end gap-1.5">
      <button type="button" className={btn} onClick={() => setDraft(name)}>
        <Icon n="edit" size={12} /> 改组名
      </button>
      <button type="button" className={btn} disabled={first} onClick={() => s.moveGroup(name, -1)} aria-label={`整组上移:${name}`}>
        <Icon n="up" size={12} sw={3} /> 整组
      </button>
      <button type="button" className={btn} disabled={last} onClick={() => s.moveGroup(name, 1)} aria-label={`整组下移:${name}`}>
        <Icon n="down" size={12} sw={3} /> 整组
      </button>
    </div>
  );
}
