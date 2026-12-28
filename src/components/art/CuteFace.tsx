/** 全站统一的小表情(豆豆眼 + 弧形嘴 + 腮红),插画里加上它就“活”了。以 (x,y) 为脸中心,s=1 时约 20×10。 */
export function CuteFace({
  x,
  y,
  s = 1,
  sleepy = false,
  blush = true,
  opacity = 1,
}: {
  x: number;
  y: number;
  s?: number;
  sleepy?: boolean;
  blush?: boolean;
  opacity?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity} strokeLinecap="round" strokeLinejoin="round">
      {blush && (
        <>
          <ellipse cx="-9.5" cy="3" rx="3" ry="1.9" fill="#ff7a9c" opacity="0.6" stroke="none" />
          <ellipse cx="9.5" cy="3" rx="3" ry="1.9" fill="#ff7a9c" opacity="0.6" stroke="none" />
        </>
      )}
      {sleepy ? (
        <path d="M-8-1q2.5 2.5 5 0M3-1q2.5 2.5 5 0" fill="none" stroke="#2b2a33" strokeWidth="1.6" />
      ) : (
        <>
          <circle cx="-5.5" cy="-1" r="1.9" fill="#2b2a33" stroke="none" />
          <circle cx="5.5" cy="-1" r="1.9" fill="#2b2a33" stroke="none" />
        </>
      )}
      <path d="M-2.8 2.6q2.8 3 5.6 0" fill="none" stroke="#2b2a33" strokeWidth="1.6" />
    </g>
  );
}
