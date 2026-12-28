import { useSyncExternalStore } from "react";

/**
 * 平台与渲染降级(M33)。
 *
 * 安卓 Chrome(含"桌面版网站"模式的安卓平板,UA 伪装成 Linux)在合成层过多或逐帧整页重排时
 * 会丢图块 → 闪屏。`html.lite-fx` 由 layout.tsx 的首帧脚本挂上;iOS / 桌面保持原动效。
 */
export const isLiteFx = () => typeof document !== "undefined" && document.documentElement.classList.contains("lite-fx");

let overlays = 0;

/**
 * 有弹层盖住页面时暂停底下看不清的循环动画(省 GPU,避免遮罩下持续合成)。
 * 返回释放函数;支持多层弹层叠加。
 */
export function holdOverlay(): () => void {
  overlays++;
  document.documentElement.dataset.overlay = "1";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--overlays <= 0) {
      overlays = 0;
      delete document.documentElement.dataset.overlay;
    }
  };
}

const RM = "(prefers-reduced-motion: reduce)";
/** 系统「减弱动态效果」开关(实时跟随) */
export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(RM);
      m.addEventListener?.("change", cb);
      return () => m.removeEventListener?.("change", cb);
    },
    () => window.matchMedia(RM).matches,
    () => false
  );
}
