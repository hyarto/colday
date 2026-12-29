import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ColDay 彩日 · 活动与记账",
  description: "彩色的每日活动打卡、记账与趋势预测",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "ColDay", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  userScalable: false,
  themeColor: "#ffd23f",
};

// M33:首帧前判定是否启用安卓渲染降级(见 lib/platform.ts)
const FX_BOOT = `try{var u=navigator.userAgent;if(/Android/i.test(u)||(/Linux/i.test(u)&&navigator.maxTouchPoints>1))document.documentElement.classList.add("lite-fx")}catch(e){}`;

const THEME_BOOT = `try{var r=localStorage.getItem("colday:prefs:v1");if(r){var P=JSON.parse(r),t=P.theme;var M={candy:["#fffaf0","#fff2d6","#ffd23f","#ead7a8","#ffebc2"],ocean:["#eef9ff","#d7f1ff","#55b8ff","#b8dff4","#d0eeff"],forest:["#f3fbe8","#dff3cb","#82cf4c","#c6e1a7","#d9f0be"],sunset:["#fff3eb","#ffe2ce","#ff9d4d","#f1ccb4","#ffd4c2"],sakura:["#fff4f8","#ffe2ee","#ff8fc7","#f2c9de","#ffdbe9"],night:["#f1edff","#e1d9ff","#a78bfa","#cdc3f2","#d9d0ff"]}[t];var K=t;if(t==="custom"&&P.custom&&P.custom.v&&P.custom.v.length===5){M=P.custom.v;K=P.custom.base}if(M){var s=document.documentElement.style;s.setProperty("--color-paper",M[0]);s.setProperty("--color-cream",M[1]);s.setProperty("--color-sun",M[2]);s.setProperty("--dot",M[3]);s.setProperty("--scroll",M[3]);s.setProperty("--wash","linear-gradient(180deg,"+M[0]+" 0%,"+M[0]+" 38%,"+M[4]+" 100%)");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",M[2]);var ic=document.querySelector('link[rel="icon"]');if(ic)ic.setAttribute("href","/icons/fav-"+K+".png");var ap=document.querySelector('link[rel="apple-touch-icon"]');if(ap)ap.setAttribute("href","/icons/apple-"+K+".png");}}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FX_BOOT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
