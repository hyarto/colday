/** 左右滑动翻页的纯判定逻辑(M47),自测 scripts/test-swipe.mjs */

/** 手指移动超过这么多像素才判定方向,之前按「点击」对待 */
export const SLOP = 10;

export type Axis = "x" | "y" | null;

/** 方向锁定:横向要明显大于纵向才算翻页,否则让给页面滚动 */
export function lockAxis(dx: number, dy: number): Axis {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < SLOP && ay < SLOP) return null;
  return ax > ay * 1.2 ? "x" : "y";
}

/**
 * 松手时翻哪一页:1 = 下一页(向左滑),-1 = 上一页(向右滑),0 = 回弹。
 * 拖过 1/4 宽度(最多 110px),或快速轻扫(≥0.4px/ms 且至少 24px)都算翻页;
 * 松手前往回甩则取消。
 * @param vx 松手瞬间横向速度 px/ms(向右为正)
 */
export function decidePage(dx: number, vx: number, width: number): -1 | 0 | 1 {
  const dir = dx < 0 ? 1 : -1;
  const speed = Math.abs(vx);
  const sameWay = Math.sign(vx) === Math.sign(dx);
  if (speed >= 0.4 && !sameWay) return 0;
  if (Math.abs(dx) >= Math.min(width * 0.25, 110)) return dir;
  if (speed >= 0.4 && Math.abs(dx) >= 24) return dir;
  return 0;
}
