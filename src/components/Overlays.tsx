import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Tab } from "@/types";
import { UICtx, type UI } from "@/lib/uiCtx";
import { DayDetail } from "./DayDetail";
import { ExpensePad } from "./ExpensePad";
import { ActivityEditor } from "./ActivityEditor";

export function UIProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<Tab>("home");
  const [anchor, setAnchor] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [exp, setExp] = useState<{ date: string; id?: string } | null>(null);
  const [editor, setEditor] = useState<string | null>(null);

  const setTab = useCallback((t: Tab, a?: string) => {
    setTabState(t);
    setAnchor(a ?? null);
  }, []);
  const openDay = useCallback((d: string) => setDay(d), []);
  const openExpense = useCallback((date: string, id?: string) => setExp({ date, id }), []);
  const openEditor = useCallback((id: string) => setEditor(id), []);

  const value = useMemo<UI>(
    () => ({ tab, setTab, anchor, openDay, openExpense, openEditor }),
    [tab, setTab, anchor, openDay, openExpense, openEditor]
  );

  return (
    <UICtx.Provider value={value}>
      {children}
      {day && <DayDetail date={day} onClose={() => setDay(null)} onDate={setDay} />}
      {editor && <ActivityEditor key={editor} id={editor} onClose={() => setEditor(null)} />}
      {exp && <ExpensePad key={exp.date + (exp.id ?? "")} date={exp.date} id={exp.id} onClose={() => setExp(null)} />}
    </UICtx.Provider>
  );
}
