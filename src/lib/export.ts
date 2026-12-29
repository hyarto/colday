import type { DB } from "@/types";
import { catOf, MOODS } from "./consts";
import { groupOf } from "./groups";
import { scheduleShort, type Index } from "./stats";

const BOM = "\uFEFF";

function esc(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCSV(headers: string[], rows: unknown[][]): string {
  return BOM + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}

/** 导出活动打卡明细 CSV(UTF-8 BOM,Excel 直接打开不乱码) */
export function buildLogsCSV(idx: Index): string {
  const rows: unknown[][] = [];
  const dates = [...idx.logsByDate.keys()].sort((a, b) => b.localeCompare(a));
  for (const date of dates) {
    const meta = idx.days.get(date);
    const mood = meta?.mood != null ? (MOODS[meta.mood] ?? "") : "";
    const note = meta?.note?.trim() ?? "";
    const logs = (idx.logsByDate.get(date) ?? [])
      .map((l) => idx.byId.get(l.activityId))
      .filter((a): a is NonNullable<typeof a> => !!a)
      .sort((a, b) => a.order - b.order);
    for (const a of logs) {
      rows.push([date, a.name, groupOf(a), scheduleShort(a), mood, note]);
    }
  }
  return toCSV(["日期", "活动", "分组", "频率", "心情", "当日备注"], rows);
}

/** 导出记账明细 CSV(UTF-8 BOM) */
export function buildExpensesCSV(db: DB): string {
  const list = Object.values(db.expenses)
    .filter((e) => !e.deleted)
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
  const rows = list.map((e) => [e.date, catOf(e.cat).name, e.amount, e.note ?? ""]);
  return toCSV(["日期", "分类", "金额", "备注"], rows);
}

export function downloadText(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
