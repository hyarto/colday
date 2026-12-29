import type { DB } from "@/types";

const TABLES = ["activities", "logs", "expenses", "days", "checkins"] as const;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/**
 * 解析本地主库原文。结构不对(非对象 / 某张表不是对象 / 条目不是对象)一律抛错,
 * 交给调用方备份原文,而不是悄悄当成空库(BUG-21)。旧数据缺表则补空表。
 */
export function parseDB(raw: string): DB {
  const o: unknown = JSON.parse(raw);
  if (!isObj(o)) throw new Error("not a db");
  const out: Record<string, unknown> = { ...o, v: 1 };
  for (const t of TABLES) {
    const m = o[t] ?? {};
    if (!isObj(m) || !Object.values(m).every(isObj)) throw new Error(`bad table ${t}`);
    out[t] = m;
  }
  return out as unknown as DB;
}
