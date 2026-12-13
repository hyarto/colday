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
  archived?: boolean;
  createdAt: string; // YYYY-MM-DD
}

export interface Log extends Stamped {
  id: string; // `${date}|${activityId}`
  date: string;
  activityId: string;
  /** 恒为 1(做了)；0 + note 表示仅有备注 */
  count: number;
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

export interface DB {
  v: 1;
  activities: Record<string, Activity>;
  logs: Record<string, Log>;
  expenses: Record<string, Expense>;
  days: Record<string, DayMeta>;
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
  bgAnim: boolean;
  /** 收藏的自定义活动颜色(#rrggbb,最多 12 个)。M17 新增,可选:旧数据没有该字段 */
  customColors?: string[];
  /** 最近一次「清空」的时间戳;24h 内可在设置页撤销(BUG-18) */
  wipedAt?: number;
  sync: SyncConfig;
}

export type Tab = "log" | "trend" | "settings";
