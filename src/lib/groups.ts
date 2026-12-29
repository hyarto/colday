// F-10 活动分组:纯函数,自测 scripts/test-groups.mjs
export const GROUP_MAX = 6;
export const GROUP_SUGGESTIONS = ["运动", "健康", "学习", "家务", "宠物", "娱乐"];
/** 筛选值:活动 id,或 `g:组名` */
export const GROUP_PREFIX = "g:";

type Grouped = { group?: unknown };

/** 归一化组名;外来数据里的非字符串一律当作未分组 */
export const groupOf = (a: Grouped): string => (typeof a.group === "string" ? Array.from(a.group.trim()).slice(0, GROUP_MAX).join("") : "");

/** 出现过的组名(按传入活动的顺序) */
export const listGroups = (acts: Grouped[]): string[] => [...new Set(acts.map(groupOf).filter(Boolean))];

/** 分节:各组按首次出现排序,未分组垫底;完全没分组时只有一节 */
export function groupActs<T extends Grouped>(acts: T[]): { name: string; items: T[] }[] {
  const names = listGroups(acts);
  if (acts.some((a) => !groupOf(a))) names.push("");
  return names.map((name) => ({ name, items: acts.filter((a) => groupOf(a) === name) }));
}

export const matchFilter = (a: Grouped & { id: string }, filter: string | null): boolean =>
  !filter || (filter.startsWith(GROUP_PREFIX) ? groupOf(a) === filter.slice(GROUP_PREFIX.length) : a.id === filter);
