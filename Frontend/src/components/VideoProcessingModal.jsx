import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, 
  PlaySquare, 
  Brain, 
  CheckCircle2, 
  Loader2, 
  Layers, 
  Zap, 
  Flame,
  ArrowRight,
  X,
  Lightbulb,
  Rocket,
  Target
} from "lucide-react";

const STAGES = [
  {
    id: 1,
    title: "Checking YouTube Video URL",
    desc: "Fetching video info, metadata & captions...",
    icon: PlaySquare,
    color: "bg-pastel-yellow",
    textColor: "text-amber-800",
  },
  {
    id: 2,
    title: "Extracting Video Transcript",
    desc: "Parsing timed captions and structuring text segments...",
    icon: Layers,
    color: "bg-pastel-blue",
    textColor: "text-sky-800",
  },
  {
    id: 3,
    title: "Generating FastEmbed Vectors",
    desc: "Multi-lingual embeddings running on ONNX Runtime...",
    icon: Brain,
    color: "bg-pastel-lavender",
    textColor: "text-purple-800",
  },
  {
    id: 4,
    title: "Launching AI Conversation Studio",
    desc: "Connecting Qdrant vectors with Groq LLM...",
    icon: Sparkles,
    color: "bg-pastel-mint",
    textColor: "text-emerald-800",
  },
];

const TIPS = [
  {
    icon: Lightbulb,
    color: "text-amber-600",
    text: "Tip: You can ask Puchooo AI to summarize the entire video or jump to any timestamp.",
  },
  {
    icon: Zap,
    color: "text-yellow-600",
    text: "Powered by FastEmbed ONNX C++ for sub-second vector embeddings.",
  },
  {
    icon: Rocket,
    color: "text-purple-600",
    text: "Using Groq Llama 3.3 70B & Gemini fallback for real-time streaming answers.",
  },
  {
    icon: Target,
    color: "text-emerald-600",
    text: "Video chunks are stored in Qdrant Vector Cloud for sub-millisecond retrieval.",
  },
];

export default function VideoProcessingModal({ isOpen, videoUrl, onCancel }) {
  const [currentStage, setCurrentStage] = useState(1);
  const [progress, setProgress] = useState(15);
  const [tipIndex, setTipIndex] = useState(0);

  // Progressive stage timer to give lively visual feedback during backend processing
  useEffect(() => {
    if (!isOpen) {
      setCurrentStage(1);
      setProgress(15);
      return;
    }

    // Progress increments
    const progressTimer = setInterval(() => {
      setProgress((prev) => {
        if (prev < 40) return prev + 2.5;
        if (prev < 75) return prev + 1.2;
        if (prev < 94) return prev + 0.4;
        return prev;
      });
    }, 200);

    // Stage progression
    const stage1 = setTimeout(() => setCurrentStage(2), 2000);
    const stage2 = setTimeout(() => setCurrentStage(3), 4800);
    const stage3 = setTimeout(() => setCurrentStage(4), 8500);

    // Tips carousel
    const tipTimer = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % TIPS.length);
    }, 3500);

    return () => {
      clearInterval(progressTimer);
      clearTimeout(stage1);
      clearTimeout(stage2);
      clearTimeout(stage3);
      clearInterval(tipTimer);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Animated Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 25, rotate: -2 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 20 }}
          transition={{ type: "spring", stiffness: 350, damping: 25 }}
          className="relative z-10 w-full max-w-lg bg-white border-cartoon shadow-neubrutalism rounded-[2rem] p-6 sm:p-8 overflow-hidden"
        >
          {/* Top Decorative Floating Sticker */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="p-1.5 rounded-full hover:bg-slate-100 border border-slate-300 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                aria-label="Cancel"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pastel-peach via-pastel-yellow to-pastel-mint border-cartoon shadow-neubrutalism-sm flex items-center justify-center text-slate-900"
              >
                <Sparkles size={28} strokeWidth={2.5} />
              </motion.div>
              <motion.div
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="absolute -bottom-1 -right-1 p-1 bg-red-500 rounded-full border border-black text-white"
              >
                <Flame size={12} fill="currentColor" />
              </motion.div>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pastel-yellow border border-slate-900 shadow-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
                <span className="font-heading font-black text-xs uppercase tracking-wider text-slate-900">
                  Processing Video
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-heading font-black text-slate-900 tracking-tight">
                Preparing Your AI Chat
              </h3>
            </div>
          </div>

          {/* YouTube Link Pill */}
          {videoUrl && (
            <div className="mb-6 px-3.5 py-2 bg-slate-50 border-2 border-slate-200 rounded-xl flex items-center gap-2 text-xs font-bold text-slate-600 truncate">
              <PlaySquare size={16} className="text-red-500 shrink-0" />
              <span className="truncate">{videoUrl}</span>
            </div>
          )}

          {/* Dynamic Progress Bar */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-1.5 text-xs font-black text-slate-800">
              <span>Overall Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-3.5 bg-slate-100 border-2 border-slate-900 rounded-full overflow-hidden p-0.5 shadow-inner">
              <motion.div
                className="h-full bg-gradient-to-r from-pastel-peach via-pastel-yellow to-pastel-mint rounded-full border-r border-slate-900"
                initial={{ width: "15%" }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: "easeOut", duration: 0.3 }}
              />
            </div>
          </div>

          {/* Stepper Progression List */}
          <div className="flex flex-col gap-3 mb-6">
            {STAGES.map((stage) => {
              const isDone = currentStage > stage.id;
              const isCurrent = currentStage === stage.id;
              const isPending = currentStage < stage.id;
              const StageIcon = stage.icon;

              return (
                <motion.div
                  key={stage.id}
                  initial={false}
                  animate={{
                    scale: isCurrent ? 1.02 : 1,
                    opacity: isPending ? 0.45 : 1,
                  }}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${
                    isCurrent
                      ? "bg-slate-50 border-slate-900 shadow-neubrutalism-sm"
                      : isDone
                      ? "bg-green-50/50 border-green-300"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-slate-900 shadow-xs ${
                      isDone
                        ? "bg-emerald-400 text-slate-900"
                        : isCurrent
                        ? `${stage.color} text-slate-900`
                        : "bg-slate-100 text-slate-400 border-slate-300"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 size={20} strokeWidth={3} className="text-slate-900" />
                    ) : isCurrent ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
                      >
                        <StageIcon size={18} strokeWidth={2.5} />
                      </motion.div>
                    ) : (
                      <StageIcon size={18} strokeWidth={2} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-heading font-black text-xs sm:text-sm text-slate-900 truncate">
                        {stage.title}
                      </p>
                      {isCurrent && (
                        <span className="flex items-center gap-1 text-[11px] font-black text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                          <Loader2 size={10} className="animate-spin" /> In Progress
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-bold truncate">
                      {stage.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Animated Tips Footer with Lucide Icons (Zero Emojis) */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center min-h-[46px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={tipIndex}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2 text-xs font-bold text-amber-950 text-center"
              >
                {(() => {
                  const CurrentTip = TIPS[tipIndex];
                  const Icon = CurrentTip.icon;
                  return (
                    <>
                      <Icon size={16} className={`${CurrentTip.color} shrink-0`} />
                      <span>{CurrentTip.text}</span>
                    </>
                  );
                })()}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
