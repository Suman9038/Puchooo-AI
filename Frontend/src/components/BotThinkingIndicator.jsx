import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Sparkles, Brain, Cpu, Zap } from "lucide-react";

const THINKING_STEPS = [
  "Puchooo is thinking...",
  "Scanning video transcript...",
  "Finding key timestamps...",
  "Formulating concise answer...",
];

export default function BotThinkingIndicator() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % THINKING_STEPS.length);
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      className="flex gap-3 sm:gap-4 w-full justify-start items-start my-2"
    >
      {/* Animated Bot Avatar with Pulsing Aura */}
      <div className="relative shrink-0">
        <motion.div
          animate={{
            scale: [1, 1.25, 1],
            rotate: [0, 180, 360],
            opacity: [0.35, 0.7, 0.35],
          }}
          transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
          className="absolute -inset-1 rounded-full bg-gradient-to-r from-pastel-peach via-pastel-yellow to-pastel-mint blur-xs pointer-events-none"
        />
        <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-pastel-yellow border-cartoon shadow-neubrutalism-sm text-slate-900">
          <motion.div
            animate={{ rotate: [-8, 8, -8] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
          >
            <Bot size={20} strokeWidth={2.5} />
          </motion.div>
          <motion.div
            animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.6, 1, 0.6] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
            className="absolute -top-1 -right-1 text-purple-600"
          >
            <Sparkles size={13} strokeWidth={3} fill="currentColor" />
          </motion.div>
        </div>
      </div>

      {/* Modern Neubrutalist Thinking Card */}
      <div className="relative flex flex-col gap-1.5 max-w-sm sm:max-w-md bg-white border-cartoon shadow-neubrutalism-sm rounded-2xl sm:rounded-3xl p-3 sm:p-4 overflow-hidden">
        {/* Subtle background animated shimmer */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-50/60 to-transparent -translate-x-full animate-[shimmer_2.5s_infinite] pointer-events-none" />

        <div className="flex items-center gap-2.5">
          <motion.div
            animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.12, 1] }}
            transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
            className="p-1 rounded-lg bg-pastel-lavender/40 border border-slate-900/40 text-purple-700"
          >
            <Brain size={16} strokeWidth={2.5} />
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.span
              key={stepIndex}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2 }}
              className="font-heading font-black text-xs sm:text-sm text-slate-900 tracking-tight"
            >
              {THINKING_STEPS[stepIndex]}
            </motion.span>
          </AnimatePresence>

          {/* Equalizer Soundwave bouncing pills */}
          <div className="ml-auto flex items-center gap-1">
            <motion.span
              animate={{ scaleY: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 0.9, delay: 0 }}
              className="w-1 h-3.5 bg-pastel-peach rounded-full"
            />
            <motion.span
              animate={{ scaleY: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 0.9, delay: 0.2 }}
              className="w-1 h-4 bg-pastel-yellow rounded-full"
            />
            <motion.span
              animate={{ scaleY: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 0.9, delay: 0.4 }}
              className="w-1 h-3 bg-pastel-mint rounded-full"
            />
          </div>
        </div>

        <p className="text-[11px] sm:text-xs text-slate-500 font-bold ml-0.5">
          FastEmbed ONNX & Groq AI are synthesizing your answer...
        </p>
      </div>
    </motion.div>
  );
}
