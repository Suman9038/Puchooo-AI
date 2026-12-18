import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, X, Loader2, Sparkles } from "lucide-react";

/**
 * ConfirmReprocessModal — Neubrutalist modal for re-indexing / reprocessing videos.
 *
 * @param {boolean} isOpen - Whether modal is visible
 * @param {string} title - Heading
 * @param {string} videoTitle - Title or identifier of video being reprocessed
 * @param {string} description - Explanation of reprocessing action
 * @param {boolean} isProcessing - Loading state while async API call is executing
 * @param {function} onConfirm - Handler executed when user confirms
 * @param {function} onCancel - Handler executed when user cancels
 */
export default function ConfirmReprocessModal({
  isOpen,
  title = "Reprocess Video?",
  videoTitle,
  description = "This will re-fetch YouTube captions and regenerate 384-dim vector embeddings in the background.",
  confirmLabel = "Reprocess Now",
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  // Listen for Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !isProcessing) {
        onCancel();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, isProcessing, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop with smooth blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isProcessing && onCancel()}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.2 }}
            className="relative w-full max-w-md bg-white dark:bg-slate-900 border-cartoon shadow-neubrutalism-hover rounded-3xl p-6 sm:p-7 z-10 flex flex-col text-slate-900 dark:text-slate-100"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-reprocess-title"
          >
            {/* Close Button top-right */}
            <button
              onClick={onCancel}
              disabled={isProcessing}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>

            {/* Header Icon Badge */}
            <div className="w-16 h-16 rounded-2xl bg-pastel-yellow dark:bg-yellow-950/60 border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-slate-900 dark:text-yellow-300 mb-5 self-center transform rotate-3">
              <RefreshCw size={30} strokeWidth={2.5} className={isProcessing ? "animate-spin" : ""} />
            </div>

            {/* Title & Description */}
            <div className="text-center mb-6">
              <h2
                id="confirm-reprocess-title"
                className="text-2xl sm:text-3xl font-heading font-black tracking-tight text-slate-900 dark:text-slate-50 mb-2"
              >
                {title}
              </h2>

              {videoTitle && (
                <div className="inline-block my-2 px-3 py-1 bg-pastel-mint/30 dark:bg-emerald-950/50 border border-slate-900/30 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 dark:text-emerald-300 max-w-full truncate">
                  {videoTitle}
                </div>
              )}

              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {description}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 w-full">
              <button
                type="button"
                onClick={onCancel}
                disabled={isProcessing}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-heading font-black text-sm rounded-2xl border-cartoon shadow-neubrutalism-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onConfirm}
                disabled={isProcessing}
                className="flex-1 py-3 px-4 bg-pastel-yellow hover:bg-pastel-mint dark:bg-amber-400 dark:hover:bg-amber-300 text-slate-900 font-heading font-black text-sm rounded-2xl border-cartoon shadow-neubrutalism-sm hover:shadow-neubrutalism hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Queuing...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw size={16} strokeWidth={2.5} />
                    <span>{confirmLabel}</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
