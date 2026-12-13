/* PWA：Service Worker、清单兜底、安装提示 */

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();

export const canInstall = () => !!deferred;
export const onInstallChange = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const r = await deferred.userChoice;
  deferred = null;
  listeners.forEach((f) => f());
  return r.outcome === "accepted";
}

export function setupPWA() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    listeners.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((f) => f());
  });

  // 若只部署了单个 index.html（清单文件缺失），用内联清单兜底
  fetch("/manifest.webmanifest", { cache: "no-store" })
    .then((r) => {
      if (!r.ok) throw new Error("no manifest");
    })
    .catch(() => {
      const svg =
        "data:image/svg+xml," +
        encodeURIComponent(
          `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='#ffd23f'/><rect x='22' y='24' width='56' height='54' rx='9' fill='#fff' stroke='#2b2a33' stroke-width='4'/><rect x='22' y='24' width='56' height='16' rx='9' fill='#ff7a70' stroke='#2b2a33' stroke-width='4'/><circle cx='38' cy='56' r='5' fill='#4ed8a8'/><circle cx='50' cy='56' r='5' fill='#55b8ff'/><circle cx='62' cy='56' r='5' fill='#a78bfa'/></svg>`
        );
      const m = {
        name: "ColDay 彩日",
        short_name: "ColDay",
        start_url: location.href.split("#")[0],
        display: "standalone",
        background_color: "#fff8e8",
        theme_color: "#ffd23f",
        icons: [{ src: svg, sizes: "any", type: "image/svg+xml", purpose: "any" }],
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: "application/manifest+json" }));
      let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "manifest";
        document.head.appendChild(link);
      }
      link.href = url;
    });

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* 预览环境可能不支持 */
      });
    });
  }
}
