/**
 * 极简 WebAudio 轻音效合成（零外部音频资源，完全离线可用）。
 * 在 SSR、浏览器未解锁或不支持 WebAudio 时静默降级，永不抛错。
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  f0: number,
  f1: number,
  dur: number,
  peak: number,
  type: OscillatorType = "sine",
  delay = 0
) {
  const c = audio();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  } catch {
    /* ignore */
  }
}

/** 打卡成功 / 记账保存：55ms 柔和气泡轻弹 */
export const playPop = () => tone(520, 780, 0.055, 0.09, "sine");

/** 取消打卡：45ms 柔和低音轻点 */
export const playUncheck = () => tone(380, 260, 0.045, 0.06, "sine");

/** 今日预定活动全清：双音轻盈闪亮和弦 */
export const playCrown = () => {
  tone(660, 700, 0.075, 0.08, "sine", 0);
  tone(990, 1050, 0.09, 0.08, "sine", 0.07);
};

/** 拍照快门：35ms 清脆轻按 */
export const playShutter = () => tone(900, 300, 0.035, 0.07, "triangle");
