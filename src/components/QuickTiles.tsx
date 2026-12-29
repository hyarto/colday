import { useState, useSyncExternalStore } from "react";
import type { Activity } from "@/types";
import { useStore } from "@/lib/store";
import { groupActs } from "@/lib/groups";
import { useUI } from "@/lib/uiCtx";
import { ActivityTile } from "./ActivityTile";
import { Icon } from "./Icon";
import { RoundBtn, Sheet } from "./ui";

/** 主页快捷区最多显示的行数(含「更多」占的那一格) */
export const QUICK_ROWS = 3;

const XL = "(min-width: 1280px)";
const subscribeXL = (cb: () => void) => {
  if (typeof window === "undefined") return () => {};
  const m = window.matchMedia(XL);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** 快捷区与「更多」弹层共用的列数(BUG-02):宽屏且 ≥1280px 为 4 列,否则 3 列 */
export function useQuickCols(wide: boolean) {
  const xl = useSyncExternalStore(
    subscribeXL,
    () => typeof window !== "undefined" && window.matchMedia(XL).matches,
    () => false
  );
  return wide && xl ? 4 : 3;
}

/**
 * 按「最近点过」排序:每个活动取其打卡记录(含取消打卡)的最近 updatedAt,没点过的按 order 排后面。
 * 注意:排序只在进入页面 / 关闭「更多」/ 活动增删时刷新,点击打卡后图标不会马上跳位置。
 */
function useRecentOrder(acts: Activity[], epoch: number) {
  const { db } = useStore();
  const rank = () => {
    const last = new Map<string, number>();
    for (const k in db.logs) {
      const l = db.logs[k];
      if ((last.get(l.activityId) ?? 0) < l.updatedAt) last.set(l.activityId, l.updatedAt);
    }
    return acts
      .map((a, i) => ({ a, t: last.get(a.id) ?? 0, i }))
      .sort((x, y) => y.t - x.t || x.i - y.i)
      .map((x) => x.a.id);
  };
  const key = acts.map((a) => a.id).join(",") + "#" + epoch;
  const [snap, setSnap] = useState(() => ({ key, ids: rank() }));
  if (snap.key !== key) setSnap({ key, ids: rank() });
  return snap.ids;
}

export function QuickTiles({ date }: { date: string }) {
  const { idx, layout } = useStore();
  const ui = useUI();
  const [more, setMore] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const cols = useQuickCols(layout === "wide");
  const slots = cols * QUICK_ROWS;
  const order = useRecentOrder(idx.acts, epoch);

  // 全部活动放得下就全显示,否则留最后一格给「更多」
  const overflow = idx.acts.length > slots;
  const shown = overflow ? order.slice(0, slots - 1) : order;
  const gridStyle = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` };

  const close = () => {
    setMore(false);
    setEpoch((n) => n + 1);
  };

  if (idx.acts.length === 0) {
    return (
      <div className="grid gap-3 p-4 pt-4" style={gridStyle}>
        <button
          type="button"
          onClick={() => ui.setTab("settings")}
          aria-label="设置"
          className="press flex min-h-[92px] items-center justify-center rounded-[20px] border-[2.5px] border-dashed border-ink/35 text-ink/45"
          style={{ gridColumn: `1 / -1` }}
        >
          <Icon n="gear" size={30} />
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-3 p-4 pt-4" style={gridStyle}>
        {shown.map((id) => {
          const a = idx.byId.get(id);
          return a ? <ActivityTile key={id} act={a} date={date} /> : null;
        })}
        {overflow && (
          <button
            type="button"
            onClick={() => setMore(true)}
            aria-label="更多"
            className="doodle press flex w-full flex-col items-center gap-1 bg-sun/40 px-1 pt-2.5 pb-2"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-ink/60 bg-white/70">
              <Icon n="grid" size={30} />
            </span>
            <span className="w-full truncate text-center text-[13px] leading-tight font-extrabold">
              更多 <span className="tabular-nums">+{idx.acts.length - shown.length}</span>
            </span>
          </button>
        )}
      </div>

      <Sheet open={more && overflow} onClose={close} z={55} maxW={640}>
        <div className="mb-3 flex items-center gap-2">
          <Icon n="grid" size={24} />
          <span className="flex-1 text-lg font-black">全部 · {idx.acts.length}</span>
          <RoundBtn icon="x" color="#ffd9d4" onClick={close} label="关闭" />
        </div>
        {groupActs(idx.acts).map((g, _, all) => (
          <section key={g.name}>
            {all.length > 1 && <h3 className="pt-2 text-sm font-black text-ink-soft">{g.name || "其他"}</h3>}
            <div className="grid gap-3 pt-2 pb-2" style={gridStyle}>
              {g.items.map((a) => (
                <ActivityTile key={a.id} act={a} date={date} />
              ))}
            </div>
          </section>
        ))}
      </Sheet>
    </>
  );
}
