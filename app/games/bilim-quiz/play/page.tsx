"use client";

import { useEffect } from "react";

export default function PlayRedirectPage() {
  useEffect(() => {
    const search = typeof window !== "undefined" ? window.location.search : "";
    const params = new URLSearchParams(search);
    if (!params.get("role")) {
      params.set("role", "player");
    }
    window.location.replace(`/games/bilim-quiz?${params.toString()}`);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-sky-100 text-slate-900 font-bold text-sm">
      Оюнчу барагына өтүүдө...
    </div>
  );
}
