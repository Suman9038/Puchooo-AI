import React, { useState, useRef, useEffect } from "react";
import { motion, useAnimation } from "framer-motion";
import { Trash2, AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

/**
 * Kokonut UI Hold Button (Hold to Delete / Hold to Confirm)
 * An interactive press-and-hold button designed to prevent accidental destructive actions.
 * Features an animated progress fill, haptic/tactile bounce, and release-to-cancel mechanism.
 *
 * @param {function} onHoldComplete - Callback fired ONLY when holdDuration completes
 * @param {number} holdDuration - Duration in milliseconds (default: 1200ms)
 * @param {ReactNode} children - Button label (default: "Delete")
 * @param {string} holdingLabel - Label while pressing down (default: "Hold to confirm...")
 * @param {string} completeLabel - Label once confirmed (default: "Deleted!")
 * @param {boolean} disabled - Whether button is disabled
 * @param {boolean} isLoading - Loading state during async operations
 * @param {string} className - Optional Tailwind classes
 * @param {string} variant - "danger" | "warning" | "default"
 */
export default function HoldButton({
  onHoldComplete,
  holdDuration = 1200,
  children = "Delete",
  holdingLabel = "Keep holding...",
  completeLabel = "Confirmed!",
  disabled = false,
  isLoading = false,
  className,
  variant = "danger",
}) {
  const [isHolding, setIsHolding] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [progress, setProgress] = useState(0);

  const startTimeRef = useRef(null);
  const animationFrameRef = useRef(null);
  const controls = useAnimation();

  const cancelHold = () => {
    if (isCompleted || disabled || isLoading) return;
    setIsHolding(false);
    setProgress(0);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const startHold = () => {
    if (disabled || isLoading || isCompleted) return;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const updateProgress = (now) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min((elapsed / holdDuration) * 100, 100);
      setProgress(pct);

      if (pct >= 100) {
        setIsHolding(false);
        setIsCompleted(true);
        if (onHoldComplete) {
          onHoldComplete();
        }
        // Auto reset complete state after 2 seconds if still mounted
        setTimeout(() => {
          setIsCompleted(false);
          setProgress(0);
        }, 2000);
      } else {
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    };

    animationFrameRef.current = requestAnimationFrame(updateProgress);
  };

  // Keyboard accessibility: hold space or enter
  const handleKeyDown = (e) => {
    if (e.repeat) return; // Prevent multiple keydown events
    if ((e.key === " " || e.key === "Enter") && !isHolding) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      cancelHold();
    }
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <motion.button
      type="button"
      disabled={disabled || isLoading}
      onMouseDown={startHold}
      onMouseUp={cancelHold}
      onMouseLeave={cancelHold}
      onTouchStart={startHold}
      onTouchEnd={cancelHold}
      onTouchCancel={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      whileHover={{ scale: disabled || isLoading ? 1 : 1.03 }}
      whileTap={{ scale: disabled || isLoading ? 1 : 0.97 }}
      className={cn(
        "relative overflow-hidden font-heading font-black text-xs sm:text-sm select-none border-2 border-slate-900 rounded-xl shadow-neubrutalism-sm transition-all cursor-pointer flex items-center justify-center gap-2 px-3 py-2 sm:px-4 sm:py-2",
        variant === "danger" &&
          "bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/70",
        isHolding && "shadow-none translate-x-[2px] translate-y-[2px]",
        (disabled || isLoading) && "opacity-60 cursor-not-allowed shadow-none",
        className
      )}
      role="button"
      aria-label={typeof children === "string" ? children : "Hold to delete"}
    >
      {/* Animated Fill Progress Bar */}
      <motion.div
        className={cn(
          "absolute inset-0 pointer-events-none z-0",
          variant === "danger" ? "bg-red-500 dark:bg-red-600" : "bg-amber-500"
        )}
        style={{
          width: `${progress}%`,
          transition: isHolding ? "none" : "width 0.25s ease-out",
        }}
      />

      {/* Button Content / Label */}
      <span
        className={cn(
          "relative z-10 flex items-center gap-1.5 transition-colors",
          progress > 45 ? "text-white" : ""
        )}
      >
        {isLoading ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            <span>Processing...</span>
          </>
        ) : isCompleted ? (
          <>
            <Check size={15} strokeWidth={3} className="text-white" />
            <span className="text-white">{completeLabel}</span>
          </>
        ) : isHolding ? (
          <>
            <motion.div
              animate={{ rotate: [-6, 6, -6] }}
              transition={{ repeat: Infinity, duration: 0.2 }}
            >
              <AlertTriangle size={15} strokeWidth={2.5} />
            </motion.div>
            <span>{holdingLabel}</span>
          </>
        ) : (
          <>
            <Trash2 size={15} strokeWidth={2.5} />
            <span>{children}</span>
          </>
        )}
      </span>

      {/* Subtle Hold Hint Progress Ring / Pulse */}
      {isHolding && (
        <span
          className="absolute inset-0 border-2 border-red-600 dark:border-red-400 rounded-xl pointer-events-none animate-pulse"
        />
      )}
    </motion.button>
  );
}
