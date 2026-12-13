"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { setupPWA } from "@/lib/pwa";

const App = dynamic(() => import("@/App"), { ssr: false });

export default function Page() {
  useEffect(() => {
    setupPWA();
  }, []);
  return (
    <div id="root">
      <App />
    </div>
  );
}
