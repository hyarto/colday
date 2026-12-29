import { holdOverlay } from "@/lib/platform";
import { Illus } from "./art/Illus";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { discardPhoto, encodeFrame, encodeImageFile, photoPath } from "@/lib/media";
import { enforceLimit, putPhoto } from "@/lib/photoStore";
import { locateWeather, permState, type Located } from "@/lib/weather";
import { playShutter } from "@/lib/sound";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";
import { RoundBtn } from "./ui";
import { WeatherLine } from "./WeatherBits";
import { Doo } from "@/components/art/Doo";

type Phase = "starting" | "live" | "shot" | "nocam";
const TIMERS = [0, 3, 5, 10] as const;
type TimerSec = (typeof TIMERS)[number];

function camErrText(e: unknown): string {
  const n = (e as { name?: string })?.name ?? "";
  if (n === "InsecureContext") return "摄像头只能在 https 页面使用";
  if (n === "NotAllowedError" || n === "SecurityError") return "没有摄像头权限(请在系统/浏览器设置里允许后重试)";
  if (n === "NotFoundError" || n === "OverconstrainedError") return "找不到摄像头";
  if (n === "NotReadableError" || n === "AbortError") return "摄像头被其它应用占用了";
  return "打不开摄像头";
}

/**
 * 天气打卡 + OOTD(一个按钮):前置摄像头拍照 → 压到长边 ≤960 的低质量 WebP,
 * 同时取位置 + 当日天气;保存后照片进本地缓存并(同步开启时)上传 bucket。
 */
export function CheckinSheet({ onClose, open = true }: { onClose: () => void; open?: boolean }) {
  const s = useStore();
  const { today, db, prefs, toast } = s;
  const prev = db.checkins?.[today] && !db.checkins[today].deleted ? db.checkins[today] : undefined;

  useEffect(() => (open ? holdOverlay() : undefined), [open]);

  const [phase, setPhase] = useState<Phase>("starting");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [timer, setTimer] = useState<TimerSec>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [camErr, setCamErr] = useState("");
  const [shot, setShot] = useState<{ blob: Blob; w: number; h: number; url: string } | null>(null);
  const [loc, setLoc] = useState<Located | null>(null); // null = 还在取
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const locP = useRef<Promise<Located> | null>(null);
  const alive = useRef(true);
  const shotUrl = useRef<string | null>(null);
  const cdRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelCountdown = useCallback(() => {
    if (cdRef.current) {
      clearTimeout(cdRef.current);
      cdRef.current = null;
    }
    setCountdown(null);
  }, []);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const ensureLoc = useCallback((force = false) => {
    if (locP.current && !force) return locP.current;
    if (force) setLoc(null);
    const p = locateWeather();
    locP.current = p;
    void p.then((r) => alive.current && locP.current === p && setLoc(r));
    return p;
  }, []);

  const startCam = useCallback(async (mode: "user" | "environment" = "user") => {
    setPhase("starting");
    stopStream();
    try {
      const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
      if (!md?.getUserMedia) throw Object.assign(new Error("unsupported"), { name: window.isSecureContext === false ? "InsecureContext" : "NotFoundError" });
      let st: MediaStream;
      try {
        st = await md.getUserMedia({ video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      } catch (e) {
        if ((e as { name?: string }).name !== "OverconstrainedError") throw e;
        st = await md.getUserMedia({ video: true, audio: false });
      }
      if (!alive.current) {
        st.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = st;
      const v = videoRef.current;
      if (v) {
        v.srcObject = st;
        await v.play().catch(() => {});
      }
      setCamErr("");
      setPhase("live");
    } catch (e) {
      if (!alive.current) return;
      setCamErr(camErrText(e));
      setPhase("nocam");
    }
  }, []);

  const flipCam = () => {
    cancelCountdown();
    const next = facing === "user" ? "environment" : "user";
    setFacing(next);
    void startCam(next);
  };

  useEffect(() => {
    alive.current = true;
    // iOS 对定位请求很挑剔:必须在点击手势里(同步)发起,且不能排在摄像头弹窗之后(会被直接当成「拒绝」)。
    // 所以先发起定位;如果位置权限还没决定(会弹窗),等用户答完(最多 8 秒)再开摄像头,两个弹窗不叠在一起。
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 必须在打开手势里同步发起(见上),不能挪到回调里
    const first = ensureLoc();
    void (async () => {
      const st = await permState("geolocation");
      if (st !== "granted" && st !== "denied") await Promise.race([first, new Promise((r) => setTimeout(r, 8000))]);
      if (alive.current) void startCam();
    })();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (cdRef.current) {
        cancelCountdown();
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      alive.current = false;
      window.removeEventListener("keydown", onKey);
      cancelCountdown();
      stopStream();
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const snap = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      setFlash(true);
      setTimeout(() => alive.current && setFlash(false), 280);
      if (navigator.vibrate) navigator.vibrate(25);
      if (prefs.sound) playShutter();
      const r = await encodeFrame(v);
      if (!alive.current) return;
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
      const url = URL.createObjectURL(r.blob);
      shotUrl.current = url;
      setShot({ ...r, url });
      setPhase("shot");
    } catch (e) {
      toast(e instanceof Error ? e.message : "拍照失败", "⚠️");
    }
  }, [toast, prefs.sound]);

  const onShutter = () => {
    if (countdown !== null) {
      cancelCountdown();
      return;
    }
    if (phase !== "live") return;
    if (timer === 0) {
      void snap();
      return;
    }
    let left: number = timer;
    setCountdown(left);
    if (navigator.vibrate) navigator.vibrate(12);
    const tick = () => {
      left -= 1;
      if (!alive.current) return;
      if (left <= 0) {
        cdRef.current = null;
        setCountdown(null);
        void snap();
        return;
      }
      setCountdown(left);
      if (navigator.vibrate) navigator.vibrate(12);
      cdRef.current = setTimeout(tick, 1000);
    };
    cdRef.current = setTimeout(tick, 1000);
  };

  const pickFile = async (f?: File) => {
    if (!f) return;
    try {
      const r = await encodeImageFile(f);
      if (!alive.current) return;
      if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
      const url = URL.createObjectURL(r.blob);
      shotUrl.current = url;
      setShot({ ...r, url });
      setPhase("shot");
    } catch (e) {
      toast(e instanceof Error ? e.message : "图片无法读取", "⚠️");
    }
  };

  const retake = () => {
    if (shotUrl.current) URL.revokeObjectURL(shotUrl.current);
    shotUrl.current = null;
    setShot(null);
    if (streamRef.current) {
      setPhase("live");
      void videoRef.current?.play().catch(() => {});
    } else {
      setPhase("nocam");
    }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    // 定位/天气自带超时;这里再封顶 12 秒,避免一直卡在「等天气」
    const l: Located = loc ?? (await Promise.race([ensureLoc(), new Promise<Located>((r) => setTimeout(() => r({ error: "定位超时,先只记照片" }), 12000))]));
    const ts = Date.now();
    let photo: { file?: string; up?: boolean; w?: number; h?: number; bytes?: number; mime?: string } = {};
    if (shot) {
      const mime = shot.blob.type || "image/webp";
      const file = photoPath(today, ts, mime);
      if (await putPhoto(file, shot.blob, false)) {
        photo = { file, up: false, w: shot.w, h: shot.h, bytes: shot.blob.size, mime };
        if (prev) discardPhoto(prev, prefs.sync); // 重拍:丢掉旧图(本地 + 云端)
      } else {
        toast("照片没存下来(存储空间不足?),只记录了天气", "⚠️");
      }
    }
    if (!photo.file && prev?.file) photo = { file: prev.file, up: prev.up, w: prev.w, h: prev.h, bytes: prev.bytes, mime: prev.mime }; // 只记天气:保留原照片
    s.saveCheckin(today, {
      ts,
      ...photo,
      lat: l.lat ?? prev?.lat,
      lon: l.lon ?? prev?.lon,
      place: l.place ?? prev?.place,
      weather: l.weather ?? prev?.weather,
    });
    void enforceLimit().then((r) => r.over > 0 && toast(`本地超过 300 张,${r.over} 张未上传的先保留(开启同步自动腾空间)`, "📷"));
    toast(l.weather ? "打卡成功" : "已打卡(天气没取到)", "📸");
    onClose();
  };

  const weatherOnly = async () => {
    setShot(null);
    await save();
  };

  const loading = loc === null;
  const err = loc?.error;
  const leaving = !open;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[80] flex flex-col bg-black text-white",
        leaving ? "pointer-events-none animate-fade-out" : "animate-fade"
      )}
      role="dialog"
      aria-modal="true"
      aria-label="天气打卡与穿搭拍照"
    >
      {/* 顶栏:关闭 + 天气 */}
      <div className="relative z-10 flex items-center gap-3 px-3 pb-2 land:mr-28" style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.75rem)" }}>
        <RoundBtn icon="x" size={40} color="#fff" onClick={onClose} label="关闭" />
        <div className="min-w-0 flex-1 rounded-full bg-black/55 px-3 py-1.5">
          <WeatherLine w={loc?.weather} place={loc?.place} loading={loading} className="text-white" />
          {err && !loading && <div className="line-clamp-3 text-[11px] leading-tight font-bold text-sun">{err}</div>}
        </div>
        {!loading && (err || loc?.src !== "gps") && (
          <button type="button" onClick={() => void ensureLoc(true)} aria-label="重新定位" className="doodle-sm press flex h-10 shrink-0 items-center gap-1 bg-sky px-3 text-sm font-black text-ink">
            <Icon n="target" size={18} /> 定位
          </button>
        )}
      </div>

      {/* 取景 / 预览 */}
      <div className="relative min-h-0 flex-1 land:mr-28">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={cn(
            "absolute inset-0 h-full w-full object-contain",
            facing === "user" && "-scale-x-100",
            phase === "live" ? "opacity-100" : "opacity-0"
          )}
        />
        {phase === "shot" && shot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="刚拍的照片" className="absolute inset-0 h-full w-full object-contain" />
        )}
        {phase === "starting" && <div className="absolute inset-0 flex items-center justify-center text-5xl"><span className="animate-pulse"><Doo e="📷" size={64} /></span></div>}
        {phase === "nocam" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <div className="rounded-3xl bg-white/95 p-2">
              <Illus kind="camera" size={150} />
            </div>
            <div className="text-base font-black">{camErr}</div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={() => fileRef.current?.click()} className="doodle-sm press flex items-center gap-1.5 bg-mint px-4 py-2 font-black text-ink">
                <Icon n="image" size={18} /> 从相册选图
              </button>
              <button type="button" onClick={() => void startCam(facing)} className="doodle-sm press bg-sun px-4 py-2 font-black text-ink">
                重试
              </button>
              <button type="button" onClick={() => void weatherOnly()} disabled={saving} className="doodle-sm press bg-sky px-4 py-2 font-black text-ink disabled:opacity-50">
                {saving ? "保存中…" : "只记录天气"}
              </button>
            </div>
          </div>
        )}
        {prev && phase !== "nocam" && countdown === null && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-bold">今天已打卡,重拍会覆盖</div>
        )}
        {countdown !== null && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
            <span
              key={countdown}
              className="animate-pop text-[116px] leading-none font-black text-white tabular-nums drop-shadow-[0_6px_0_rgba(43,42,51,0.85)]"
            >
              {countdown}
            </span>
          </div>
        )}
        {flash && <div className="shutter-flash pointer-events-none absolute inset-0 bg-white/85" />}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void pickFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* 延迟拍摄档位:关 / 3s / 5s / 10s */}
      {phase === "live" && countdown === null && (
        <div className="relative z-10 flex justify-center pt-2 land:mr-28 land:pb-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/55 p-1">
            <span className="pl-2 pr-0.5 text-xs leading-none" aria-hidden>
              ⏱️
            </span>
            {TIMERS.map((sec) => {
              const on = timer === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTimer(sec)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-black tabular-nums transition-colors duration-150",
                    on ? "bg-sun text-ink" : "text-white/80 hover:text-white"
                  )}
                >
                  {sec === 0 ? "关" : `${sec}s`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 底栏:相册 / 快门 / 切换镜头 或 重拍+保存 */}
      <div className="relative z-10 flex items-center justify-center gap-8 px-6 pt-3 land:absolute land:inset-y-0 land:right-[env(safe-area-inset-right)] land:w-28 land:flex-col-reverse land:gap-5 land:!p-2" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}>
        {phase === "shot" ? (
          <>
            <button type="button" onClick={retake} disabled={saving} className="doodle-sm press flex h-14 items-center gap-1.5 bg-white px-5 font-black text-ink disabled:opacity-50">
              <Icon n="refresh" size={22} /> 重拍
            </button>
            <button type="button" onClick={() => void save()} disabled={saving} className="doodle-sm press flex h-14 items-center gap-1.5 bg-mint px-6 text-lg font-black text-ink disabled:opacity-70">
              <Icon n="check" size={24} sw={3} /> {saving ? (loading ? "等天气…" : "保存中…") : "保存"}
            </button>
          </>
        ) : (
          phase !== "nocam" && (
            <>
              <button
                type="button"
                onClick={() => {
                  cancelCountdown();
                  fileRef.current?.click();
                }}
                disabled={countdown !== null}
                aria-label="从相册选图"
                className="press flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/70 bg-white/15 text-white disabled:opacity-35"
              >
                <Icon n="image" size={24} />
              </button>
              <button
                type="button"
                onClick={onShutter}
                disabled={phase !== "live" && countdown === null}
                aria-label={countdown !== null ? "取消倒计时" : timer > 0 ? `延迟 ${timer} 秒拍照` : "拍照"}
                className="press relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-4 border-white disabled:opacity-40"
              >
                {countdown !== null ? (
                  <span className="flex h-[46px] w-[46px] items-center justify-center rounded-2xl bg-coral text-white">
                    <Icon n="x" size={26} sw={3.2} />
                  </span>
                ) : (
                  <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-white text-sm font-black text-ink tabular-nums">
                    {timer > 0 ? `${timer}s` : ""}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={flipCam}
                disabled={phase === "starting" || countdown !== null}
                aria-label={facing === "user" ? "切换到后置摄像头" : "切换到前置摄像头"}
                className="press flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/70 bg-white/15 text-white disabled:opacity-35"
              >
                <Icon n="refresh" size={24} />
              </button>
            </>
          )
        )}
      </div>
    </div>
  );
}
