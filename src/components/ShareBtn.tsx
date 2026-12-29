import { useState } from "react";
import type { Checkin } from "@/types";
import { useStore } from "@/lib/store";
import { shareOutfit } from "@/lib/shareCard";
import { Icon } from "./Icon";

export function ShareBtn({ c }: { c: Checkin }) {
  const { toast } = useStore();
  const [busy, setBusy] = useState(false);
  if (!c.file) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await shareOutfit(c).catch(() => null);
        setBusy(false);
        if (r === "saved") toast("分享图已保存", "🖼️");
        else if (r === "nophoto") toast("这张照片还没下载到本机", "⚠️");
        else if (r === null) toast("生成分享图失败", "⚠️");
      }}
      className="doodle-sm press mx-auto mb-2 flex items-center gap-1.5 bg-white px-4 py-2 text-sm font-black disabled:opacity-50"
    >
      <Icon n="upload" size={18} /> {busy ? "生成中…" : "分享成图"}
    </button>
  );
}
