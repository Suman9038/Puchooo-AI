import React from "react";
import symbolLight from "../assets/logo-symbol-light.svg";
import symbolDark from "../assets/logo-symbol-dark.svg";
import horizontalLight from "../assets/logo-horizontal-light.svg";
import horizontalDark from "../assets/logo-horizontal-dark.svg";
import { cn } from "../lib/utils";

export default function BrandLogo({
  variant = "symbol",
  className = "",
  alt = "Puchooo AI Logo",
}) {
  const lightSrc = variant === "horizontal" ? horizontalLight : symbolLight;
  const darkSrc = variant === "horizontal" ? horizontalDark : symbolDark;

  return (
    <>
      <img
        src={lightSrc}
        alt={alt}
        className={cn("dark:hidden", className)}
      />
      <img
        src={darkSrc}
        alt={alt}
        className={cn("hidden dark:block", className)}
      />
    </>
  );
}
