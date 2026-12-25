import { createContext, useContext } from "react";
import type { Tab } from "@/types";

export interface UI {
  tab: Tab;
  /** 最近一次主标签切换方向: 1=向右切, -1=向左切, 0=首次/同页 */
  tabDir: -1 | 0 | 1;
  setTab: (t: Tab, anchor?: string) => void;
  anchor: string | null;
  /** 全屏拍照页是否打开(用于暂停底层动态背景省电) */
  camOpen: boolean;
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
