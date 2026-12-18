import React from "react";
import { useThemeStore } from "../store/useThemeStore";
import PullCord from "./ui/PullCord";

export default function PullCordTheme({ className }) {
  const { theme, toggle } = useThemeStore();
  const isDark = theme === "dark";

  return (
    <PullCord
      checked={isDark}
      onCheckedChange={() => toggle()}
      className={className}
      label="Toggle Dark/Light Mode"
    />
  );
}
