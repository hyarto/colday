import { useCallback, useEffect, useState } from "react";
import { geoText, getPosition, permState, type PermState } from "@/lib/weather";
import { useStore } from "@/lib/store";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { MAX_LOCAL, listMeta } from "@/lib/photoStore";
import { Doo } from "@/components/art/Doo";

const LABEL: Record<PermState, string> = { granted: "已允许", denied: "已拒绝", prompt: "未询问", unknown: "未知" };
const COLOR: Record<PermState, string> = { granted: "#4ed8a8", denied: "#ff7a70", prompt: "#ffd23f", unknown: "#e5e2ee" };

/** 设置页「权限」:主动申请摄像头 / 位置(天气打卡 + OOTD 用),并显示本地照片缓存用量 */
export function PermPanel() {
  const { toast } = useStore();
  const [cam, setCam] = useState<PermState>("unknown");
  const [geo, setGeo] = useState<PermState>("unknown");
  const [busy, setBusy] = useState<"" | "cam" | "geo">("");
  const [cached, setCached] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    setCam(await permState("camera"));
    setGeo(await permState("geolocation"));
    setCached((await listMeta()).length);
  }, []);
  useEffect(() => {
    void permState("camera").then(setCam);
    void permState("geolocation").then(setGeo);
    void listMeta().then((m) => setCached(m.length));
  }, []);

  const askCam = async () => {
    setBusy("cam");
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      st.getTracks().forEach((t) => t.stop());
      toast("摄像头已允许", "📷");
    } catch (e) {
      const n = (e as { name?: string }).name;
      toast(window.isSecureContext === false ? "摄像头只能在 https 页面使用" : n === "NotFoundError" ? "找不到摄像头" : "摄像头没有被允许", "⚠️");
    }
    setBusy("");
    void refresh();
  };
  const askGeo = async () => {
    setBusy("geo");
    try {
      await getPosition(15000);
      toast("位置已允许", "📍");
    } catch (e) {
      toast(geoText(e), "⚠️");
    }
    setBusy("");
    void refresh();
  };

  const row = (icon: "camera" | "target", name: string, st: PermState, onAsk: () => void, b: boolean) => (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-white">
        <Icon n={icon} size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-black">{name}</div>
        <span className="inline-block rounded-full border-2 border-ink px-2 text-[11px] font-black" style={{ background: COLOR[st] }}>
          {LABEL[st]}
        </span>
      </div>
      <button
        type="button"
        onClick={onAsk}
        disabled={b || st === "granted"}
        className={cn("doodle-sm press px-3 py-1.5 text-sm font-black disabled:opacity-40", st === "denied" ? "bg-white" : "bg-sun")}
      >
        {b ? "…" : st === "granted" ? "✓" : "申请"}
      </button>
    </div>
  );

  return (
    <section className="doodle overflow-hidden !p-0">
      <div className="flex min-h-[52px] items-center gap-2 border-b-[2.5px] border-ink bg-sky/60 px-3 py-2">
        <Icon n="camera" size={22} />
        <div className="flex-1 text-base font-black">权限 · 天气打卡</div>
      </div>
      <div className="space-y-3 p-3">
        {row("camera", "摄像头(穿搭拍照)", cam, () => void askCam(), busy === "cam")}
        {row("target", "位置(查当日天气)", geo, () => void askGeo(), busy === "geo")}
        {(cam === "denied" || geo === "denied") && <div className="text-xs font-bold text-ink-soft">被拒绝后只能在系统 / 浏览器的网站设置里重新打开。</div>}
        <div className="text-xs font-bold text-ink-soft">
          <Doo e="📷" size={14} /> 本地缓存 {cached ?? "–"}/{MAX_LOCAL} 张(超出自动清理已上传的最早照片,云端仍保留)
        </div>
      </div>
    </section>
  );
}
