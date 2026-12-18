import React, { useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { cn } from "../../lib/utils";

/**
 * Kokonut UI Pull Cord Component
 * Interactive physics-inspired lamp switch cord toggle for Dark/Light mode.
 * Supports both drag-to-pull and click-to-pull gestures with elastic spring bounce.
 */
export default function PullCord({
  checked = false,
  onCheckedChange,
  className,
  label = "Toggle light switch"
}) {
  const [isPulling, setIsPulling] = useState(false);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [clickPulling, setClickPulling] = useState(false);

  // Motion value for vertical pull drag
  const yDrag = useMotionValue(0);
  const ySpring = useSpring(yDrag, { stiffness: 600, damping: 16 });

  // Compact resting cord length (14px) extending to 30px on pull
  const cordHeight = useTransform(ySpring, [0, 35], [14, 32]);

  const PULL_THRESHOLD = 18;

  const triggerToggle = () => {
    if (onCheckedChange) {
      onCheckedChange(!checked);
    }
  };

  const handleDrag = (_, info) => {
    const currentY = info.offset.y;
    if (currentY >= PULL_THRESHOLD && !hasTriggered) {
      setHasTriggered(true);
      triggerToggle();
    }
  };

  const handleDragEnd = () => {
    setIsPulling(false);
    setHasTriggered(false);
    yDrag.set(0);
  };

  const handleClick = () => {
    if (isPulling) return;
    setClickPulling(true);
    triggerToggle();
    setTimeout(() => {
      setClickPulling(false);
    }, 350);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      className={cn("relative flex flex-col items-center select-none group cursor-pointer", className)}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      title={checked ? "Pull cord to switch to Light Mode" : "Pull cord to switch to Dark Mode"}
    >
      {/* Top Ceiling / Fixture Mount */}
      <div className="w-4 h-1.5 bg-slate-800 dark:bg-slate-200 rounded-t-sm border border-black shadow-xs z-20" />

      {/* Dynamic Animated Cord Line */}
      <motion.div
        style={{ height: cordHeight }}
        animate={clickPulling ? { height: [14, 28, 11, 16, 14] } : {}}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-[2px] bg-slate-700 dark:bg-slate-300 relative z-10 flex flex-col items-center"
      >
        {/* Tiny beaded joint on cord */}
        <div className="w-1 h-1 rounded-full bg-slate-600 dark:bg-slate-400 -mt-0.5" />
      </motion.div>

      {/* Pull Handle / Bead at bottom */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 25 }}
        dragElastic={0.12}
        onDragStart={() => setIsPulling(true)}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        animate={
          clickPulling
            ? { y: [0, 16, -3, 1, 0], rotate: [0, 8, -6, 2, 0] }
            : { y: 0 }
        }
        transition={{ type: "spring", stiffness: 700, damping: 14 }}
        onClick={handleClick}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.92 }}
        className={cn(
          "cursor-grab active:cursor-grabbing w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-slate-900 shadow-neubrutalism-sm flex items-center justify-center transition-colors relative z-20 shrink-0",
          checked
            ? "bg-pastel-yellow text-slate-900 ring-2 ring-yellow-400/50"
            : "bg-pastel-lavender text-slate-900 ring-2 ring-purple-400/30",
          isPulling && "shadow-none"
        )}
      >
        {/* Subtle Lamp Bulb / Mode Icon inside bead */}
        {checked ? (
          <Sun size={12} strokeWidth={3} className="text-amber-800" />
        ) : (
          <Moon size={12} strokeWidth={3} className="text-indigo-950" />
        )}

        {/* Tactile Sparkle/Flash Ring when toggled */}
        <motion.span
          initial={false}
          animate={clickPulling || hasTriggered ? { scale: [0.8, 1.8], opacity: [0.8, 0] } : { opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="absolute inset-0 rounded-full border-2 border-yellow-400 pointer-events-none"
        />
      </motion.div>

      {/* Floating tooltip/hint on hover */}
      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm pointer-events-none">
        {checked ? "Light" : "Dark"}
      </span>
    </div>
  );
}
