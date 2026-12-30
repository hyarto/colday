import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { isLiteFx } from "./platform";
import { decidePage, lockAxis, type Axis } from "./swipe";

/** 相邻两页之间的缝(px),要 ≥ 视口左右内边距之和,静止时邻页才完全看不见 */
export const PAGE_GAP = 24;
const SETTLE_MS = 220;

interface Gesture {
  id: number;
  x: number;
  y: number;
  axis: Axis;
  /** [时间, clientX],只留最近 100ms,用来算松手速度 */
  trail: [number, number][];
}

/**
 * 跟手的左右翻页(触摸 / 鼠标 / 触控笔)。
 *
 * 用法:`view` 绑手势并裁剪;`track` 里放当前页(data-page="0"),`peek` 为真时再放
 * 前后两页(data-page="-1" / "1",绝对定位在两侧)。竖向手势交给页面滚动(配合 CSS touch-action: pan-y)。
 *
 * @param onStart 判定为横滑时调用
 * @param onPage 归位动画结束后调用,换到上一页(-1)/下一页(1)
 */
export function useSwipePager(onStart: () => void, onPage: (n: -1 | 1) => void) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const timer = useRef(0);
  const dragged = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** 归位动画还没播完时立刻结束它(连续快滑、点箭头时用) */
  const flush = () => pending.current?.();

  const settle = (page: -1 | 0 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const finish = () => {
      if (pending.current !== finish) return;
      pending.current = null;
      clearTimeout(timer.current);
      // 先同步换页再清位移,同一帧内完成,不会闪回旧页
      flushSync(() => {
        if (page) onPage(page);
        setPeek(false);
      });
      track.style.transition = track.style.transform = track.style.height = "";
    };
    pending.current = finish;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return finish();

    const ease = `${SETTLE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    const current = track.querySelector<HTMLElement>(':scope > [data-page="0"]');
    const next = page ? track.querySelector<HTMLElement>(`:scope > [data-page="${page}"]`) : null;
    // 5 行月 ↔ 6 行月:归位时顺带过渡高度(安卓不做逐帧高度动画,换页时一步到位)
    const resize = !isLiteFx() && current && next && current.offsetHeight !== next.offsetHeight;
    if (resize) {
      track.style.height = `${current.offsetHeight}px`;
      void track.offsetHeight;
    }
    track.style.transition = resize ? `transform ${ease}, height ${ease}` : `transform ${ease}`;
    track.style.transform = `translateX(${-page * (track.offsetWidth + PAGE_GAP)}px)`;
    if (resize) track.style.height = `${next.offsetHeight}px`;
    timer.current = window.setTimeout(finish, SETTLE_MS + 20);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    flush();
    dragged.current = false;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: null, trail: [[e.timeStamp, e.clientX]] };
  };

  const onPointerMove = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    // 鼠标在区域外松开时收不到 pointerup
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return end(e, true);
    const dx = e.clientX - g.x;
    if (!g.axis) {
      g.axis = lockAxis(dx, e.clientY - g.y);
      if (g.axis === "y") gesture.current = null;
      if (g.axis !== "x") return;
      dragged.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      flushSync(() => {
        onStart();
        setPeek(true);
      });
    }
    g.trail.push([e.timeStamp, e.clientX]);
    while (g.trail.length > 2 && e.timeStamp - g.trail[0][0] > 100) g.trail.shift();
    if (trackRef.current) trackRef.current.style.transform = `translateX(${dx}px)`;
  };

  function end(e: PointerEvent, cancelled: boolean) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (g.axis !== "x") return;
    const [t0, x0] = g.trail[0];
    const vx = e.timeStamp > t0 ? (e.clientX - x0) / (e.timeStamp - t0) : 0;
    settle(cancelled ? 0 : decidePage(e.clientX - g.x, vx, trackRef.current?.offsetWidth ?? 0));
  }

  const bind = {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e: PointerEvent) => end(e, false),
    onPointerCancel: (e: PointerEvent) => end(e, true),
    // 拖动结束时浏览器可能补发 click,别让它打开日详情(键盘触发的 click detail 为 0,放行)
    onClickCapture: (e: MouseEvent) => {
      if (!dragged.current || e.detail === 0) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  return { trackRef, peek, flush, bind };
}
