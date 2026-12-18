import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";
import HoldButton from "./ui/HoldButton";

/**
 * ConfirmDeleteModal — Accessible, Neubrutalist confirmation modal for destructive admin actions.
 * @param {boolean} isOpen - Whether modal is open
 * @param {string} title - Main header (e.g., "Delete User?", "Purge Video?")
 * @param {string} itemName - Target item label to highlight
 * @param {string} description - Explanation of destructive consequences
 * @param {boolean} isDeleting - Loading state while async delete is processing
 * @param {function} onConfirm - Handler executed when user confirms deletion
 * @param {function} onCancel - Handler executed when user cancels or dismisses
 */
export default function ConfirmDeleteModal({
  isOpen,
  title = "Are you sure?",
  itemName,
  description = "This action is permanent and cannot be undone.",
  confirmLabel = "Yes, Delete",
  isDeleting = false,
  onConfirm,
  onCancel,
}) {
  // Listen for Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !isDeleting) {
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
  }, [isOpen, isDeleting, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop with smooth blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isDeleting && onCancel()}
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
            aria-labelledby="confirm-delete-title"
          >
            {/* Close Button top-right */}
            <button
              onClick={onCancel}
              disabled={isDeleting}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>

            {/* Header Icon Badge */}
            <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-red-600 dark:text-red-400 mb-5 self-center transform -rotate-3">
              <AlertTriangle size={32} strokeWidth={2.5} />
            </div>

            {/* Title & Description */}
            <div className="text-center mb-6">
              <h2
                id="confirm-delete-title"
                className="text-2xl sm:text-3xl font-heading font-black tracking-tight text-slate-900 dark:text-slate-50 mb-2"
              >
                {title}
              </h2>

              {itemName && (
                <div className="inline-block my-2 px-3 py-1 bg-pastel-yellow/60 dark:bg-yellow-950/50 border border-slate-900/30 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 dark:text-yellow-200 max-w-full truncate">
                  {itemName}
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
                disabled={isDeleting}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-heading font-black text-sm rounded-2xl border-cartoon shadow-neubrutalism-sm hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                Cancel
              </button>

              <HoldButton
                onHoldComplete={onConfirm}
                holdDuration={1100}
                isLoading={isDeleting}
                disabled={isDeleting}
                holdingLabel="Hold to confirm..."
                completeLabel="Deleted!"
                className="flex-1 py-3 px-4 rounded-2xl border-cartoon shadow-neubrutalism-sm hover:shadow-neubrutalism text-sm"
              >
                {confirmLabel}
              </HoldButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
