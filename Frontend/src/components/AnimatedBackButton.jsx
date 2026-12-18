import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function AnimatedBackButton({
  to,
  onClick,
  label = "Back",
  className = "",
  variant = "white",
}) {
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
      return;
    }
    if (to) {
      navigate(to);
    } else {
      navigate(-1);
    }
  };

  const variantBg = {
    white: "bg-white hover:bg-pastel-yellow",
    yellow: "bg-pastel-yellow hover:bg-[#fde047]",
    mint: "bg-pastel-mint hover:bg-[#86efac]",
    lavender: "bg-pastel-lavender hover:bg-[#c4b5fd]",
  }[variant] || "bg-white hover:bg-pastel-yellow";

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      variants={{
        initial: { scale: 1, x: 0 },
        hover: { scale: 1.02, x: -2 },
        tap: { scale: 0.96 },
      }}
      className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl border-cartoon shadow-neubrutalism-sm hover:shadow-neubrutalism text-slate-900 font-heading font-black text-xs sm:text-sm tracking-wide transition-all cursor-pointer ${variantBg} ${className}`}
      aria-label={label}
    >
      <motion.span
        variants={{
          initial: { x: 0 },
          hover: { x: -4 },
        }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className="flex items-center justify-center"
      >
        <ArrowLeft size={18} strokeWidth={3} className="text-slate-900" />
      </motion.span>
      <span>{label}</span>
    </motion.button>
  );
}
