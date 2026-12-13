export const WEEK_CN = ["一", "二", "三", "四", "五", "六", "日"];

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const fmt = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const utc = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export const todayStr = () => fmt(new Date());

export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return fmt(d);
};

/** a - b（天） */
export const diffDays = (a: string, b: string) => Math.round((utc(a) - utc(b)) / 864e5);

/** 周一 = 0 */
export const wd = (s: string) => (parse(s).getDay() + 6) % 7;
export const weekStart = (s: string) => addDays(s, -wd(s));
export const monthStart = (s: string) => s.slice(0, 8) + "01";
export const dom = (s: string) => Number(s.slice(8, 10));
export const daysInMonth = (s: string) => {
  const [y, m] = s.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};
export const monthEnd = (s: string) => s.slice(0, 8) + pad2(daysInMonth(s));
export const addMonths = (s: string, n: number) => {
  const d = parse(monthStart(s));
  d.setMonth(d.getMonth() + n);
  return fmt(d);
};
export const isLastDay = (s: string) => dom(s) === daysInMonth(s);

export const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export const fmtMD = (s: string) => `${Number(s.slice(5, 7))}月${dom(s)}日`;
export const fmtYM = (s: string) => `${s.slice(0, 4)}年${Number(s.slice(5, 7))}月`;
export const weekdayLabel = (s: string) => `周${WEEK_CN[wd(s)]}`;

export const uid = () =>
  Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 8);
