import { useState } from "react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/uiCtx";
import { readSnaps, totalEntries } from "@/lib/snapshots";
import { KEYS, safeGet, safeRemove } from "@/lib/storage";
import { downloadText } from "@/lib/export";

const btn = "press rounded-full border-2 border-ink px-3 py-1 text-xs font-black";

/** F-04:数据丢失引导。只在「检测到丢失」且当前库仍为空时出现 */
export function RecoverBanner() {
  const { db, replaceDB, toast } = useStore();
  const ui = useUI();
  const [lost, setLost] = useState(() => !!safeGet(KEYS.lost));
  const [snap] = useState(() => readSnaps()[0]);
  const [corrupt] = useState(() => safeGet(KEYS.corrupt));
  if (!lost || totalEntries(db) > 0) return null;

  const dismiss = () => {
    safeRemove(KEYS.lost);
    setLost(false);
  };

  return (
    <div role="alert" className="doodle space-y-2 bg-[#fff1ef] p-3">
      <div className="text-sm font-black">之前的记录不见了?可以找回来</div>
      <div className="flex flex-wrap gap-2">
        {snap && (
          <button
            type="button"
            className={`${btn} bg-mint`}
            onClick={() => {
              replaceDB(snap.db);
              dismiss();
              toast("记录找回来啦", "↩️");
            }}
          >
            用本地快照找回
          </button>
        )}
        <button type="button" className={`${btn} bg-sky`} onClick={() => ui.setTab("settings", "sync")}>
          从云端 / 备份文件恢复
        </button>
        {corrupt && (
          <button type="button" className={`${btn} bg-white`} onClick={() => downloadText(corrupt, "colday-damaged.json", "application/json")}>
            导出损坏的原始数据
          </button>
        )}
        <button type="button" className={`${btn} bg-white`} onClick={dismiss}>
          不用了
        </button>
      </div>
    </div>
  );
}
