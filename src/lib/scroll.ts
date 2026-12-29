import { isLiteFx } from "./platform";

/** JS 触发的滚动也要尊重「减弱动态效果」(CSS 的全局降级管不到这里) */
export const smoothBehavior = (): ScrollBehavior => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

function findScroller(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node) {
    const oy = getComputedStyle(node).overflowY;
    if (oy === "auto" || oy === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

/**
 * 帧同步「边展开边跟滚」：
 * - 在 CSS 高度/grid-template-rows 过渡的每一帧跟踪元素底部与顶部；
 * - 若展开前底部已超出视口，按与 CSS 匹配的缓动曲线平滑吸收初始超出量，避免首帧突跳；
 * - 若展开过程中底部持续向下顶出视口，逐帧 1:1 跟滚，同时保证卡片头部不被滚出视口上方；
 * - 收起时（expand: false）仅在卡片头部滚出视口上方时柔和拉回；
 * - 用户手动滚轮或触屏滑动时立即中止，绝不与用户抢滚动。
 */
export function followExpand(
  el: HTMLElement | null,
  opts: { pad?: number; duration?: number; expand?: boolean } = {}
): () => void {
  if (!el || typeof window === "undefined") return () => {};
  const { pad = 16, duration = 230, expand = true } = opts;
  const scroller = findScroller(el);
  const target: HTMLElement | Window = scroller ?? window;

  const getScRect = () =>
    scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };

  // M33 安卓:面板高度是一步到位的,只需在下一帧做一次原生平滑滚动,不逐帧改 scrollTop
  if (isLiteFx()) {
    const id = requestAnimationFrame(() => {
      if (!el.isConnected) return;
      const r = el.getBoundingClientRect();
      const sc = getScRect();
      const head = r.top - (sc.top + pad);
      const dy = expand ? Math.max(Math.min(0, head), Math.min(r.bottom + pad - sc.bottom, head)) : Math.min(0, head);
      if (Math.abs(dy) > 1) target.scrollBy({ top: dy, behavior: smoothBehavior() });
    });
    return () => cancelAnimationFrame(id);
  }

  const elRect0 = el.getBoundingClientRect();
  const scRect0 = getScRect();
  const initBottom = expand
    ? Math.max(0, Math.min(elRect0.bottom + pad - scRect0.bottom, Math.max(0, elRect0.top - (scRect0.top + pad))))
    : 0;
  const initTop = Math.min(0, elRect0.top - (scRect0.top + pad));

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const effectiveDur = reduced ? 0 : duration;

  let raf = 0;
  let stopped = false;
  const start = performance.now();

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    target.removeEventListener("wheel", stop);
    target.removeEventListener("touchstart", stop);
  };

  target.addEventListener("wheel", stop, { passive: true });
  target.addEventListener("touchstart", stop, { passive: true });

  const tick = (now: number) => {
    if (stopped || !el.isConnected) {
      stop();
      return;
    }
    const elapsed = Math.max(0, now - start);
    const p = effectiveDur <= 0 ? 1 : Math.min(1, elapsed / effectiveDur);
    const ease = 1 - Math.pow(1 - p, 3.2);

    const elRect = el.getBoundingClientRect();
    const scRect = getScRect();
    let step = 0;

    if (expand) {
      const need = elRect.bottom + pad - scRect.bottom;
      const maxUp = Math.max(0, elRect.top - (scRect.top + pad));
      const clampedNeed = Math.min(need, maxUp);
      const remBottom = initBottom * (1 - ease);
      if (clampedNeed > remBottom + 0.5) {
        step = clampedNeed - remBottom;
      }
    }

    if (step === 0) {
      const topDiff = elRect.top - (scRect.top + pad);
      const remTop = initTop * (1 - ease);
      if (topDiff < remTop - 0.5) {
        step = topDiff - remTop;
      }
    }

    if (Math.abs(step) > 0.5) {
      if (scroller) scroller.scrollTop += step;
      else window.scrollBy({ top: step, behavior: "instant" });
    }

    if (elapsed < effectiveDur + 70) {
      raf = requestAnimationFrame(tick);
    } else {
      stop();
    }
  };

  raf = requestAnimationFrame(tick);
  return stop;
}
