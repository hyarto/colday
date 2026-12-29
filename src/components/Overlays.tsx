import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Tab } from "@/types";
import { UICtx, type UI } from "@/lib/uiCtx";
import { DayDetail } from "./DayDetail";
import { ExpensePad } from "./ExpensePad";
import { ActivityEditor } from "./ActivityEditor";
import { CheckinSheet } from "./CheckinSheet";
import { CheckinGallery } from "./CheckinGallery";
import { SearchSheet } from "./SearchSheet";

const TAB_ORDER: Record<Tab, number> = { log: 0, trend: 1, settings: 2 };

/** 弹层延迟卸载槽位:关闭时先置 open=false 播完退场动画,170ms 后再清空数据 */
function useSheetSlot<T>() {
  const [slot, setSlot] = useState<{ val: T | null; open: boolean }>({ val: null, open: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const show = useCallback((val: T) => {
    clearTimer();
    setSlot({ val, open: true });
  }, []);

  const update = useCallback((val: T) => {
    setSlot((s) => (s.open ? { val, open: true } : s));
  }, []);

  const close = useCallback(() => {
    clearTimer();
    setSlot((s) => (s.val === null ? s : { ...s, open: false }));
    timer.current = setTimeout(() => {
      timer.current = null;
      setSlot({ val: null, open: false });
    }, 210);
  }, []);

  return { val: slot.val, open: slot.open, show, update, close };
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [nav, setNav] = useState<{ tab: Tab; dir: -1 | 0 | 1 }>({ tab: "log", dir: 0 });
  const [anchor, setAnchor] = useState<string | null>(null);
  const day = useSheetSlot<string>();
  const exp = useSheetSlot<{ date: string; id?: string }>();
  const editor = useSheetSlot<string>();
  const gallery = useSheetSlot<{ date?: string }>();
  const search = useSheetSlot<boolean>();
  const cam = useSheetSlot<boolean>();
  // show 是稳定引用,单独取出来给下面的 useCallback 当依赖
  const { show: showDay } = day;
  const { show: showExp } = exp;
  const { show: showEditor } = editor;
  const { show: showGallery } = gallery;
  const { show: showSearch } = search;
  const { show: showCam } = cam;

  const setTab = useCallback((t: Tab, a?: string) => {
    setNav((prev) => {
      if (prev.tab === t) return prev;
      const diff = TAB_ORDER[t] - TAB_ORDER[prev.tab];
      return { tab: t, dir: diff > 0 ? 1 : diff < 0 ? -1 : 0 };
    });
    setAnchor(a ?? null);
  }, []);
  const openDay = useCallback((d: string) => showDay(d), [showDay]);
  const openExpense = useCallback((date: string, id?: string) => showExp({ date, id }), [showExp]);
  const openEditor = useCallback((id: string) => showEditor(id), [showEditor]);
  const openCheckin = useCallback(() => showCam(true), [showCam]);
  const openGallery = useCallback((date?: string) => showGallery({ date }), [showGallery]);
  const openSearch = useCallback(() => showSearch(true), [showSearch]);

  const value = useMemo<UI>(
    () => ({ tab: nav.tab, tabDir: nav.dir, setTab, anchor, camOpen: cam.open, openDay, openExpense, openEditor, openCheckin, openGallery, openSearch }),
    [nav.tab, nav.dir, setTab, anchor, cam.open, openDay, openExpense, openEditor, openCheckin, openGallery, openSearch]
  );

  return (
    <UICtx.Provider value={value}>
      {children}
      {day.val && <DayDetail open={day.open} date={day.val} onClose={day.close} onDate={day.update} />}
      {editor.val && <ActivityEditor key={editor.val} open={editor.open} id={editor.val} onClose={editor.close} />}
      {gallery.val && <CheckinGallery key={gallery.val.date ?? "all"} open={gallery.open} date={gallery.val.date} onClose={gallery.close} />}
      {search.val && <SearchSheet open={search.open} onClose={search.close} />}
      {cam.val && <CheckinSheet open={cam.open} onClose={cam.close} />}
      {exp.val && <ExpensePad key={exp.val.date + (exp.val.id ?? "")} open={exp.open} date={exp.val.date} id={exp.val.id} onClose={exp.close} />}
    </UICtx.Provider>
  );
}
