import { useEffect, useState, useSyncExternalStore } from "react";

/** key 变化时在渲染期重置本地状态(React 推荐写法,代替 effect 里 setState,少一帧旧内容) */
export function useOnChange<T>(key: T, reset: () => void) {
  const [seen, setSeen] = useState(key);
  if (!Object.is(seen, key)) {
    setSeen(key);
    reset();
  }
}

/** 定时刷新的「现在」:渲染里不直接调 Date.now() */
export function useNow(every = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

const watchOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export const useOnline = () =>
  useSyncExternalStore(
    watchOnline,
    () => navigator.onLine !== false,
    () => true
  );
