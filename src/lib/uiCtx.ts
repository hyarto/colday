import { createContext, useContext } from "react";
import type { Tab } from "@/types";

export interface UI {
  tab: Tab;
  setTab: (t: Tab, anchor?: string) => void;
  anchor: string | null;
  openDay: (date: string) => void;
  openExpense: (date: string, id?: string) => void;
  openEditor: (id: string | "new") => void;
}

export const UICtx = createContext<UI | null>(null);
export const useUI = () => {
  const u = useContext(UICtx);
  if (!u) throw new Error("UIProvider missing");
  return u;
};
