import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { LockKeyhole, CheckCircle2, Eye, EyeOff, Circle } from "lucide-react";
import gsap from "gsap";
import { useAuthStore } from "../store/useAuthStore";
import AnimatedBackButton from "../components/AnimatedBackButton";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState(null);
  const { resetPassword } = useAuthStore();
  const iconRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  const isMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*]/.test(password);
  const isValid = isMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  useEffect(() => {
    gsap.to(iconRef.current, {
      y: -10,
      rotation: 5,
      duration: 2,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token || !isValid) return;
    setIsLoading(true);
    setError(null);
    try {
      await resetPassword(token, password);
      setIsSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.detail || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FDFBF7] px-4">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Invalid Reset Link</h2>
        <p className="text-slate-500 mb-6">The password reset link is missing or invalid.</p>
        <Link to="/forgot-password" className="px-6 py-3 bg-slate-800 text-white rounded-xl font-bold border-cartoon shadow-neubrutalism-sm">
          Request new link
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-[#FDFBF7] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="w-full flex justify-start mb-3">
          <AnimatedBackButton to="/login" label="Back to Login" />
        </div>
        <motion.div
          layout
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-8 rounded-[2.5rem] border-cartoon shadow-neubrutalism"
        >
          {isSuccess ? (
            <div className="flex flex-col items-center justify-center text-center py-6">
              <div className="w-24 h-24 bg-pastel-mint rounded-full flex items-center justify-center mb-6 border-cartoon shadow-neubrutalism-sm rotate-[-5deg]">
                <CheckCircle2 size={48} className="text-slate-800" />
              </div>
              <h2 className="text-3xl font-heading text-slate-800 mb-4 tracking-tight">Password Updated!</h2>
              <p className="text-slate-600 mb-8 font-medium px-2">
                Your password has been successfully reset. Redirecting to login...
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center mb-8">
                <div ref={iconRef} className="w-16 h-16 bg-pastel-peach rounded-2xl flex items-center justify-center mb-6 border-cartoon shadow-neubrutalism-sm rotate-[10deg]">
                  <LockKeyhole size={32} className="text-slate-800" />
                </div>
                <h2 className="text-3xl font-heading text-slate-800 mb-2">Create New Password</h2>
                <p className="text-slate-500 font-medium">Please enter your new strong password.</p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="floating-label relative">
                  <LockKeyhole size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-4 rounded-2xl border-2 border-slate-300 focus:border-slate-800 focus:ring-0 outline-none transition-colors bg-slate-50 font-medium placeholder-shown:text-slate-400"
                    placeholder=" "
                  />
                  <label className="ml-10 text-slate-500">New Password</label>
                  <motion.button
                    type="button"
                    onClick={togglePasswordVisibility}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-500 hover:text-slate-900 transition-colors z-10 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {showPassword ? (
                        <motion.div
                          key="eye-off"
                          initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
                          transition={{ duration: 0.15 }}
                          className="text-purple-600"
                        >
                          <EyeOff size={20} strokeWidth={2.4} />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="eye"
                          initial={{ opacity: 0, scale: 0.6, rotate: 20 }}
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.6, rotate: -20 }}
                          transition={{ duration: 0.15 }}
                        >
                          <Eye size={20} strokeWidth={2.4} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>

                {password.length > 0 && (
                  <div className="p-3 bg-slate-50 rounded-2xl border-2 border-slate-200 text-xs flex flex-col gap-1.5 transition-all">
                    <p className="font-bold text-slate-500 mb-0.5">Password Requirements:</p>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {isMinLength ? (
                        <CheckCircle2 size={14} className="text-green-600 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Circle size={14} className="text-slate-400 shrink-0" strokeWidth={2} />
                      )}
                      <span className={isMinLength ? "text-green-700" : "text-slate-500"}>
                        At least 8 characters
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {hasUppercase ? (
                        <CheckCircle2 size={14} className="text-green-600 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Circle size={14} className="text-slate-400 shrink-0" strokeWidth={2} />
                      )}
                      <span className={hasUppercase ? "text-green-700" : "text-slate-500"}>
                        One uppercase letter (A-Z)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {hasLowercase ? (
                        <CheckCircle2 size={14} className="text-green-600 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Circle size={14} className="text-slate-400 shrink-0" strokeWidth={2} />
                      )}
                      <span className={hasLowercase ? "text-green-700" : "text-slate-500"}>
                        One lowercase letter (a-z)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {hasNumber ? (
                        <CheckCircle2 size={14} className="text-green-600 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Circle size={14} className="text-slate-400 shrink-0" strokeWidth={2} />
                      )}
                      <span className={hasNumber ? "text-green-700" : "text-slate-500"}>
                        One number (0-9)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-xs">
                      {hasSpecial ? (
                        <CheckCircle2 size={14} className="text-green-600 shrink-0" strokeWidth={2.5} />
                      ) : (
                        <Circle size={14} className="text-slate-400 shrink-0" strokeWidth={2} />
                      )}
                      <span className={hasSpecial ? "text-green-700" : "text-slate-500"}>
                        One special character (!@#$%^&*)
                      </span>
                    </div>
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={isLoading || !isValid}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full py-4 mt-4 bg-slate-800 rounded-2xl border-cartoon shadow-neubrutalism-sm font-bold text-lg text-white hover:bg-slate-700 transition-colors disabled:opacity-70 disabled:hover:scale-100 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.747z" />
                      </svg>
                      "Saving..."
                    </>
                  ) : (
                    "Update Password"
                  )}
                </motion.button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}