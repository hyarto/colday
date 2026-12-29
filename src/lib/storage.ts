/**
 * localStorage 的唯一入口(BUG-17):
 * - SSR / 隐私模式 / 配额满 都不会抛异常,统一返回默认值 / false
 * - key 集中在 KEYS,方便快照、清理与审计
 * 组件和视图里禁止裸 `localStorage.`(F-08 的架构 lint 会检查)。
 */

export const KEYS = {
  db: "colday:db:v1",
  prefs: "colday:prefs:v1",
  snap: "colday:snap:v1", // 清空前的快照(撤销用)
  dismiss: "colday:dismiss",
  snaps: "colday:snaps:v1", // 滚动快照(F-01)
  corrupt: "colday:corrupt:v1", // 解析失败的主库原文(BUG-21),供用户导出
  lost: "colday:lost:v1", // 检测到数据丢失、尚未处理(F-04)
  calMode: "colday:calmode",
  updateChecked: "colday:update-checked:v1",
  lastPos: "colday:lastpos:v1", // 最近一次成功的位置(2 位小数),定位失败时兜底
  wxCache: "colday:wx:v1", // 主页推荐用的最近一次天气(1 小时内复用)
  wxForecast: "colday:wx-forecast:v1", // 趋势页天气预报卡片(过往+未来,30 分钟缓存)
  wxHistory: "colday:wx-history:v1", // 本地归档的过往每日天气(与 OOTD 打卡天气合并展示)
  ootdPush: "colday:ootd-push:v1", // 穿搭推荐:今天已展示的卡片
} as const;

const ok = () => {
  try {
    return typeof localStorage !== "undefined";
  } catch {
    return false;
  }
};

export function safeGet(key: string): string | null {
  if (!ok()) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSet(key: string, value: string): boolean {
  if (!ok()) return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false; // 配额满等
  }
}

export function safeRemove(key: string): void {
  if (!ok()) return;
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  const raw = safeGet(key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  return safeSet(key, JSON.stringify(value));
}
