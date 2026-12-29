export type Schedule =
  | { kind: "free" }
  | { kind: "daily" }
  | { kind: "weekly"; days: number[] } // 0=周一 … 6=周日
  | { kind: "monthly"; dates: number[] } // 1..31，0 = 月末
  | { kind: "interval"; every: number; anchor: string };

export type IconSpec =
  | { t: "doodle"; v: string }
  | { t: "emoji"; v: string }
  | { t: "img"; v: string };

export interface Stamped {
  updatedAt: number;
  deleted?: boolean;
}

export interface Activity extends Stamped {
  id: string;
  name: string;
  color: string;
  icon: IconSpec;
  schedule: Schedule;
  /** @deprecated 已移除“一天多次”，仅为兼容旧数据/旧同步文件保留 */
  multi?: boolean;
  order: number;
  /** 可选分组名(F-10);旧数据没有 */
  group?: string;
  archived?: boolean;
  createdAt: string; // YYYY-MM-DD
}

export interface Log extends Stamped {
  id: string; // `${date}|${activityId}`
  date: string;
  activityId: string;
  /** 恒为 1(做了)；0 + note 表示仅有备注 */
  count: number;
  /** @deprecated M19:活动级备注已废弃,启动时自动合并进当天的 DayMeta.note(见 lib/notes.ts) */
  note?: string;
}

export interface Expense extends Stamped {
  id: string;
  date: string;
  amount: number;
  cat: string;
  note?: string;
}

export interface DayMeta extends Stamped {
  id: string; // = date
  date: string;
  mood?: number; // 0..4
  note?: string;
}

/** 天气快照(Open-Meteo,单位:℃ / % / km/h) */
export interface Weather {
  code: number; // WMO 天气码
  temp: number; // 当前气温
  feels?: number; // 体感
  hi?: number; // 当日最高
  lo?: number; // 当日最低
  hum?: number; // 相对湿度
  wind?: number; // 风速
  pop?: number; // 当日最大降水概率
}

/** 天气打卡 + OOTD(每天一条,id = 日期;重拍覆盖) */
export interface Checkin extends Stamped {
  id: string; // = date
  date: string;
  ts: number; // 拍摄时间戳
  /** bucket 里的文件路径(ootd/<date>-<ts>.webp);没有照片(只记天气)时为空 */
  file?: string;
  /** 照片已上传到 bucket(别的设备只有看到 up 才去下载) */
  up?: boolean;
  w?: number;
  h?: number;
  bytes?: number;
  mime?: string;
  lat?: number; // 保留 2 位小数(约 1km),不记录精确位置
  lon?: number;
  place?: string;
  weather?: Weather;
}

export interface DB {
  v: 1;
  activities: Record<string, Activity>;
  logs: Record<string, Log>;
  expenses: Record<string, Expense>;
  days: Record<string, DayMeta>;
  /** M19 新增;旧数据/旧云端文件没有这个字段,读取处一律 `?? {}` */
  checkins: Record<string, Checkin>;
}

export type EndpointKind = "relay" | "direct" | "mirror" | "custom";

export interface SyncConfig {
  enabled: boolean;
  token: string;
  endpoint: EndpointKind;
  customUrl: string;
  writeDirect: boolean; // 使用镜像时，写入仍走直连
  owner: string;
  bucket: string;
  kind: "bucket" | "dataset";
  lastSync?: number;
}

export interface Prefs {
  layout: "auto" | "mobile" | "wide";
  currency: string;
  welcomed: boolean;
  theme: string;
  /** theme === "custom" 时生效(F-15) */
  custom?: { color: string; base: string; v: string[] };
  bgAnim: boolean;
  /** 极简 WebAudio 轻音效开关(默认关闭) */
  sound?: boolean;
  /** 每月消费预算(空/≤0 表示不启用) */
  budget?: number;
  /** 穿搭推荐「天气接近」的阈值(≈℃),缺省 4 */
  outfitRange?: number;
  /** 已提示过「安装版的数据存在 App 里」 */
  standaloneTip?: boolean;
  /** 收藏的自定义活动颜色(#rrggbb,最多 12 个)。M17 新增,可选:旧数据没有该字段 */
  customColors?: string[];
  /** 最近一次「清空」的时间戳;24h 内可在设置页撤销(BUG-18) */
  wipedAt?: number;
  /** 本机曾经有过记录(F-04:用来识别「数据不见了」) */
  hadData?: boolean;
  sync: SyncConfig;
}

export type Tab = "log" | "trend" | "settings";
