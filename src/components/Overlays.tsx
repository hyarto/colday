import { useCallback, useMemo, useState, type ReactNode } from "react";
import type { Tab } from "@/types";
import { UICtx, type UI } from "@/lib/uiCtx";
import { DayDetail } from "./DayDetail";
import { ExpensePad } from "./ExpensePad";
import { ActivityEditor } from "./ActivityEditor";
import { CheckinSheet } from "./CheckinSheet";
import { CheckinGallery } from "./CheckinGallery";
import { SearchSheet } from "./SearchSheet";

export function UIProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<Tab>("log");
  const [anchor, setAnchor] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [exp, setExp] = useState<{ date: string; id?: string } | null>(null);
  const [editor, setEditor] = useState<string | null>(null);
  const [cam, setCam] = useState(false);
  const [gallery, setGallery] = useState<{ date?: string } | null>(null);
  const [search, setSearch] = useState(false);

  const setTab = useCallback((t: Tab, a?: string) => {
    setTabState(t);
    setAnchor(a ?? null);
  }, []);
  const openDay = useCallback((d: string) => setDay(d), []);
  const openExpense = useCallback((date: string, id?: string) => setExp({ date, id }), []);
  const openEditor = useCallback((id: string) => setEditor(id), []);
  const openCheckin = useCallback(() => setCam(true), []);
  const openGallery = useCallback((date?: string) => setGallery({ date }), []);
  const openSearch = useCallback(() => setSearch(true), []);

  const value = useMemo<UI>(
    () => ({ tab, setTab, anchor, openDay, openExpense, openEditor, openCheckin, openGallery, openSearch }),
    [tab, setTab, anchor, openDay, openExpense, openEditor, openCheckin, openGallery, openSearch]
  );

  return (
    <UICtx.Provider value={value}>
      {children}
      {day && <DayDetail date={day} onClose={() => setDay(null)} onDate={setDay} />}
      {editor && <ActivityEditor key={editor} id={editor} onClose={() => setEditor(null)} />}
      {gallery && <CheckinGallery key={gallery.date ?? "all"} date={gallery.date} onClose={() => setGallery(null)} />}
      {search && <SearchSheet onClose={() => setSearch(false)} />}
      {cam && <CheckinSheet onClose={() => setCam(false)} />}
      {exp && <ExpensePad key={exp.date + (exp.id ?? "")} date={exp.date} id={exp.id} onClose={() => setExp(null)} />}
    </UICtx.Provider>
  );
}
