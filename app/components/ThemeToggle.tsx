// app/components/ThemeToggle.tsx
"use client";

import { useEffect, useState } from "react";
import { initTheme, setTheme, type Theme } from "@/lib/theme";

export default function ThemeToggle() {
  const [theme, setT] = useState<Theme>("light");

  useEffect(() => {
    const t = initTheme();
    setT(t);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setT(next);
    setTheme(next);
  }

  return (
    <button
      onClick={toggle}
      style={{
        padding: "8px 10px",
        borderRadius: 12,
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--text)",
        fontWeight: 900,
        cursor: "pointer",
      }}
      title="Toggle theme"
    >
      {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
    </button>
  );
}
