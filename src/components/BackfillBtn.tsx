import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { encodeImageFile, photoPath } from "@/lib/media";
import { enforceLimit, putPhoto } from "@/lib/photoStore";
import { readWeatherHistory } from "@/lib/weather";
import { Icon } from "./Icon";

/** 过去某天从相册补一张穿搭;天气取本机历史归档,没有就只存照片 */
export function BackfillBtn({ date }: { date: string }) {
  const s = useStore();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const r = await encodeImageFile(f);
      const mime = r.blob.type;
      const file = photoPath(date, Date.now(), mime);
      if (!(await putPhoto(file, r.blob, false))) throw new Error("store");
      const h = readWeatherHistory()[date];
      s.saveCheckin(date, {
        ts: new Date(`${date}T12:00:00`).getTime(),
        file,
        up: false,
        w: r.w,
        h: r.h,
        bytes: r.blob.size,
        mime,
        weather: h ? { code: h.code, temp: Math.round((h.hi + h.lo) / 2), hi: h.hi, lo: h.lo, hum: h.hum, pop: h.pop, wind: h.wind } : undefined,
      });
      void enforceLimit();
      s.toast("穿搭补上了", "📷");
    } catch {
      s.toast("这张图存不下来", "⚠️");
    }
    setBusy(false);
  };

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className="doodle-sm press mb-4 flex w-full items-center justify-center gap-1.5 border-dashed bg-white py-2 text-sm font-black text-ink-soft disabled:opacity-50"
      >
        <Icon n="image" size={18} /> {busy ? "处理中…" : "从相册补一张穿搭"}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="补穿搭照片"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}
