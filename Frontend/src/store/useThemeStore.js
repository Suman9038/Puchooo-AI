import { create } from "zustand";
import { persist } from "zustand/middleware";

const applyThemeToDOM = (theme) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
};

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: "light",

      toggle: () => {
        const next = get().theme === "light" ? "dark" : "light";
        applyThemeToDOM(next);
        set({ theme: next });
        return next;
      },

      setTheme: (newTheme) => {
        const valid = newTheme === "dark" ? "dark" : "light";
        applyThemeToDOM(valid);
        set({ theme: valid });
      },

      init: () => {
        const stored = get().theme;
        const prefersDark =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches;
        const effectiveTheme = stored || (prefersDark ? "dark" : "light");
        applyThemeToDOM(effectiveTheme);
        set({ theme: effectiveTheme });
      },
    }),
    {
      name: "puchooo-theme",
    }
  )
);
