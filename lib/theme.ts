export type Theme = "light" | "dark";

const KEY = "sebi_theme_v1";

export function getTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem(KEY) as Theme | null;
  return saved === "dark" ? "dark" : "light";
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t);
  document.documentElement.setAttribute("data-theme", t);
}

export function initTheme() {
  const t = getTheme();
  document.documentElement.setAttribute("data-theme", t);
  return t;
}
