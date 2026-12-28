import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  home: <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h5v-5.5h3V20h5V9.5" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
    </>
  ),
  trend: <path d="M3.5 17 9 11.5l4 4L20.5 7M15 7h5.5v5.5" />,
  gear: (
    <>
      <path d="M10.31 5.21 10.53 2.72 13.47 2.72 13.69 5.21 15.61 6.0 17.53 4.4 19.6 6.47 18.0 8.39 18.79 10.31 21.28 10.53 21.28 13.47 18.79 13.69 18.0 15.61 19.6 17.53 17.53 19.6 15.61 18.0 13.69 18.79 13.47 21.28 10.53 21.28 10.31 18.79 8.39 18.0 6.47 19.6 4.4 17.53 6.0 15.61 5.21 13.69 2.72 13.47 2.72 10.53 5.21 10.31 6.0 8.39 4.4 6.47 6.47 4.4 8.39 6.0z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  left: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  right: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  down: <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />,
  up: <path d="m5.5 14.5 6.5-6.5 6.5 6.5" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  cloud: <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5a3.8 3.8 0 0 1-.5 7.5z" />,
  cloudOff: (
    <>
      <path d="M7 18a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 3-3.6M18 10.5a3.8 3.8 0 0 1 .5 7.5H9.5" />
      <path d="M4 4l16 16" />
    </>
  ),
  refresh: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.5H15" />,
  bell: <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  coin: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 9 12 12.5 14.5 9M9.5 13h5M9.5 15.5h5M12 12.5V17" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5" />,
  edit: <path d="M5 19l.8-4L16.5 4.3a1.6 1.6 0 0 1 2.2 0l1 1a1.6 1.6 0 0 1 0 2.2L9 18.2zM14.5 6.5l3 3" />,
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  week: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="3" />
      <path d="M4 12h16" />
    </>
  ),
  month: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="3" />
      <path d="M4 9.7h16M4 14.3h16M9.3 5v14M14.7 5v14" />
    </>
  ),
  image: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="3" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m5 17 4.5-4.5L13 16l2.5-2.5L19.5 17" />
    </>
  ),
  eyeOff: <path d="M4 4l16 16M10 6.2A9 9 0 0 1 12 6c4.5 0 7.5 3.5 8.5 6a11 11 0 0 1-2.4 3.4M6.5 8A11 11 0 0 0 3.5 12c1 2.5 4 6 8.5 6a9 9 0 0 0 3-.5" />,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  upload: <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />,
  flame: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2.5 1.5 2.5C10 9 11 6 12 3z" />,
  flag: <path d="M6 20V4.5M6 5h11l-2.5 3.5L17 12H6" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  key: (
    <>
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.5 12.5 19 4M15.5 8l2.5 2.5M17.5 6l2 2" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3.5" width="10" height="17" rx="2.6" />
      <path d="M11 17.5h2" />
    </>
  ),
  desktop: (
    <>
      <rect x="3.5" y="6.5" width="17" height="11" rx="2.6" />
      <path d="M9 20h6M17 12h.01" />
    </>
  ),
  auto: <path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  zzz: <path d="M5 6h6l-6 6h6M13 13h5l-5 5h5" />,
  backspace: <path d="M9 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-6-6.5zM12.5 9.5l5 5M17.5 9.5l-5 5" />,
  lock: (
    <>
      <rect x="5.5" y="11" width="13" height="9" rx="2.5" />
      <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5l1.5 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="12.6" r="3.4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  spark: <path d="M12 3c.8 5 3 7.2 8 8-5 .8-7.2 3-8 8-.8-5-3-7.2-8-8 5-.8 7.2-3 8-8z" />,
};

export type IconName = keyof typeof P;

/** duo:线标下垫一层色块(导航选中态用),让图标更饱满 */
const TONE: Partial<Record<IconName, ReactNode>> = {
  home: <path d="M5.500 9.500 12 4l6.500 5.500V20h-5v-5.500h-3V20h-5z" />,
  trend: <path d="M3.500 17 9 11.500l4 4L20.500 7v13h-17z" />,
  gear: <path fillRule="evenodd" d="M10.31 5.21 10.53 2.72 13.47 2.72 13.69 5.21 15.61 6.0 17.53 4.4 19.6 6.47 18.0 8.39 18.79 10.31 21.28 10.53 21.28 13.47 18.79 13.69 18.0 15.61 19.6 17.53 17.53 19.6 15.61 18.0 13.69 18.79 13.47 21.28 10.53 21.28 10.31 18.79 8.39 18.0 6.47 19.6 4.4 17.53 6.0 15.61 5.21 13.69 2.72 13.47 2.72 10.53 5.21 10.31 6.0 8.39 4.4 6.47 6.47 4.4 8.39 6.0zM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0z" />,
};

export function Icon({
  n,
  duo,
  size = 22,
  sw = 2.4,
  className,
}: {
  n: IconName;
  size?: number;
  sw?: number;
  className?: string;
  duo?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {duo && TONE[n] && (
        <g fill="#fff" stroke="none">
          {TONE[n]}
        </g>
      )}
      {P[n]}
    </svg>
  );
}

/** 画作总览脚本(scripts/preview-art.mjs)用 */
export const ICON_NAMES = Object.keys(P) as (keyof typeof P)[];
