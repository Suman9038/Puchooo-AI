import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

export default function PasswordInput({
  value,
  onChange,
  name = "password",
  id,
  placeholder = "••••••••",
  required = false,
  className = "",
  showIcon = false,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <div className="relative w-full">
      {showIcon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10">
          <LockKeyhole size={20} />
        </div>
      )}

      <input
        type={showPassword ? "text" : "password"}
        name={name}
        id={id}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        className={`w-full ${
          showIcon ? "pl-12" : "pl-4"
        } pr-12 py-3 sm:py-3.5 rounded-2xl border-cartoon shadow-neubrutalism-sm focus:border-slate-900 focus:shadow-neubrutalism outline-none transition-all bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm sm:text-base ${className}`}
        {...props}
      />

      <motion.button
        type="button"
        onClick={toggleVisibility}
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.9 }}
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus:outline-none cursor-pointer z-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          {showPassword ? (
            <motion.div
              key="eye-off"
              initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex items-center justify-center text-purple-600"
            >
              <EyeOff size={20} strokeWidth={2.4} />
            </motion.div>
          ) : (
            <motion.div
              key="eye"
              initial={{ opacity: 0, scale: 0.6, rotate: 20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6, rotate: -20 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex items-center justify-center text-slate-500"
            >
              <Eye size={20} strokeWidth={2.4} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
