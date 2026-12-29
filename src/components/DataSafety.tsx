import { useState } from "react";
import { useStore } from "@/lib/store";
import { countDB, readSnaps } from "@/lib/snapshots";
import { KEYS, safeGet } from "@/lib/storage";
import { CHANGELOG } from "@/lib/changelog";

const when = (t: number) => new Date(t).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** 备份恢复(F-01)+ 存储占用(F-04)+ 更新日志(F-18) */
export function DataSafety() {
  const { replaceDB, toast } = useStore();
  const [snaps] = useState(readSnaps);
  const [kb] = useState(() => Math.round((((safeGet(KEYS.db)?.length ?? 0) + (safeGet(KEYS.snaps)?.length ?? 0)) * 2) / 1024));
  const box = "rounded-xl border-2 border-ink/15 bg-white px-3 py-2";
  return (
    <div className="space-y-2">
      <details className={box}>
        <summary className="cursor-pointer text-sm font-black">
          本地快照 {snaps.length} 份<span className="ml-1 text-[11px] font-bold text-ink-soft">· 占用约 {kb} KB</span>
        </summary>
        <div className="mt-2 space-y-1.5">
          {snaps.length === 0 && <div className="text-xs font-bold text-ink-soft">有记录后会自动保存,最多 5 份。</div>}
          {snaps.map((s) => {
            const c = countDB(s.db);
            return (
              <div key={s.at} className="flex items-center gap-2 text-xs font-bold">
                <span className="min-w-0 flex-1">
                  <b>{when(s.at)}</b> · 活动 {c.acts} · 打卡 {c.logs} · 记账 {c.expenses}
                </span>
                <button
                  type="button"
                  className="press shrink-0 rounded-full border-2 border-ink bg-mint px-2.5 py-1 font-black"
                  onClick={() => {
                    replaceDB(s.db);
                    toast("快照里的记录找回来啦", "↩️");
                  }}
                >
                  找回
                </button>
              </div>
            );
          })}
          <div className="text-[11px] font-bold text-ink-soft">找回会补回快照中的记录(同一条以快照为准),之后新增的保留。快照存在本机,清除浏览器数据会一起丢失。</div>
        </div>
      </details>
      <details className={box}>
        <summary className="cursor-pointer text-sm font-black">最近更新</summary>
        {CHANGELOG.map((c) => (
          <div key={c.v} className="mt-2 text-xs font-bold">
            <div className="font-black">{c.v}</div>
            <ul className="list-disc pl-4 text-ink-soft">
              {c.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </div>
  );
}
