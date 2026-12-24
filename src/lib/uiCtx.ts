import { createContext, useContext } from "react";
import type { Tab } from "@/types";

export interface UI {
  tab: Tab;
  setTab: (t: Tab, anchor?: string) => void;
  anchor: string | null;
  openDay: (date: string) => void;
  openExpense: (date: string, id?: string) => void;
  openEditor: (id: string | "new") => void;
  /** 天气打卡 + OOTD:进入前置摄像头拍照页 */
  openCheckin: () => void;
  /** 回看天气/穿搭;可指定先看哪一天 */
  openGallery: (date?: string) => void;
  /** 全局轻搜索(备注/记账/天气地点) */
  openSearch: () => void;
}

export const UICtx = createContext<UI | null>(null);
export const useUI = () => {
  const u = useContext(UICtx);
  if (!u) throw new Error("UIProvider missing");
  return u;
};
