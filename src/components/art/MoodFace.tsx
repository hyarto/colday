/** 心情表情(0=超开心 … 4=大哭),手绘版,各平台观感一致 */
const INK = "#2b2a33";
const FILL = ["#ffd23f", "#b8ec6a", "#a9dcff", "#c9b8ff", "#8fc4ff"];
export const MOOD_NAMES = ["超开心", "开心", "一般", "不太好", "难过"];

export function MoodFace({ mood, size = 28 }: { mood: number; size?: number }) {
  const i = Math.max(0, Math.min(4, mood));
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={MOOD_NAMES[i]} className="inline-block shrink-0" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="24" cy="25" r="19" fill={FILL[i]} />
      <path d="M11 19c2-5 6-8 11-8.5" stroke="#fff" strokeWidth="3.4" opacity="0.75" />
      <g stroke="none" fill="#ff7a9c" opacity="0.65">
        <ellipse cx="11.5" cy="29" rx="4" ry="2.6" />
        <ellipse cx="36.5" cy="29" rx="4" ry="2.6" />
      </g>
      {i === 0 && (
        <>
          <path d="M12.5 22.5 16.5 19l4 3.5M27.5 22.5 31.5 19l4 3.5" />
          <path d="M16 28h16c0 6-3.5 9.5-8 9.5S16 34 16 28Z" fill="#8c3a4a" />
          <path d="M20 35.5c2-2.6 6-2.6 8 0-2.4 2.4-5.6 2.4-8 0Z" fill="#ff8a95" stroke="none" />
        </>
      )}
      {i === 1 && (
        <>
          <g fill={INK} stroke="none">
            <circle cx="17" cy="22" r="2.8" />
            <circle cx="31" cy="22" r="2.8" />
          </g>
          <path d="M18 30q6 6 12 0" />
        </>
      )}
      {i === 2 && (
        <>
          <g fill={INK} stroke="none">
            <circle cx="17" cy="23" r="2.8" />
            <circle cx="31" cy="23" r="2.8" />
          </g>
          <path d="M19 32h10" />
        </>
      )}
      {i === 3 && (
        <>
          <path d="M13 18.5 20 16.5M35 18.5 28 16.5" />
          <g fill={INK} stroke="none">
            <circle cx="17" cy="23.5" r="2.6" />
            <circle cx="31" cy="23.5" r="2.6" />
          </g>
          <path d="M18.5 34q5.5-5 11 0" />
        </>
      )}
      {i === 4 && (
        <>
          <path d="M13 22q3.5 3 7 0M28 22q3.5 3 7 0" />
          <path d="M16.5 26v9M31.5 26v9" stroke="#fff" strokeWidth="4" />
          <path d="M19 35.5q5-7 10 0Z" fill="#8c3a4a" />
        </>
      )}
    </svg>
  );
}
