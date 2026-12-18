import React, { useEffect, useRef, useState } from "react";
import { Outlet, Link, useNavigate } from "react-router-dom";
import Lenis from "lenis";
import { useAuthStore } from "../store/useAuthStore";
import { motion } from "framer-motion";
import { LogOut, Shield, Settings, Sparkles } from "lucide-react";
import { cn, isExtension } from "../lib/utils";
import { getBlobatar } from "../lib/avatar";
import SettingsModal from "./SettingsModal";
import PullCordTheme from "./PullCordTheme";
import BrandLogo from "./BrandLogo";

export default function Layout() {
  const lenisRef = useRef(null);
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    // Only initialize smooth scrolling on non-touch desktop screens to preserve native touch scrolling on mobile
    const isTouch = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth < 1024);
    if (isTouch) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smooth: true,
    });
    lenisRef.current = lenis;

    let rafId;

    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-[100dvh] flex flex-col relative">
      {/* Fixed Navbar Container */}
      <header className="fixed top-2 sm:top-4 inset-x-0 z-50 flex justify-center pointer-events-none px-2 sm:px-4">
        <nav 
          className={cn(
            "pointer-events-auto flex items-center justify-between bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-cartoon shadow-neubrutalism-sm transition-all",
            isExtension 
              ? "w-full max-w-md p-2 rounded-2xl" 
              : "w-full max-w-4xl px-3 py-2 sm:px-5 sm:py-2.5 rounded-2xl sm:rounded-3xl"
          )}
        >
          <Link to="/dashboard" className="flex items-center gap-2 shrink-0 group">
            <BrandLogo
              variant="symbol"
              alt="Puchooo AI Logo"
              className="h-8 sm:h-10 w-auto object-contain drop-shadow-sm transition-transform group-hover:scale-105"
            />
            <span className="font-heading font-black text-lg sm:text-2xl text-slate-900 dark:text-white tracking-tight">
              Puchooo<span className="text-purple-600 dark:text-purple-400">.AI</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Pull Cord Dark/Light Mode Switch */}
            <PullCordTheme className="mr-0.5 sm:mr-1" />

            {isAuthenticated ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                {user?.role === "admin" && (
                  <Link to="/admin">
                    <motion.button 
                      whileHover={{ scale: 1.05, rotate: -3 }}
                      whileTap={{ scale: 0.95 }}
                      className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-pastel-blue rounded-xl border-cartoon shadow-neubrutalism-sm text-slate-900 flex items-center gap-1.5 hover:bg-blue-300 transition-colors cursor-pointer"
                      title="Access Admin Console"
                    >
                      <Shield size={18} className="text-slate-900" />
                      <span className="font-heading font-black text-xs sm:text-sm text-slate-900">Admin</span>
                    </motion.button>
                  </Link>
                )}

                <img
                  src={getBlobatar(user?.email, 120)}
                  alt={user?.username || "User"}
                  title={`Logged in as ${user?.username || "User"}`}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.username || "U")}&background=4ade80&color=000&size=100`;
                  }}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-[2.5px] border-slate-900 shadow-neubrutalism-sm object-cover bg-pastel-yellow/40 hover:scale-105 transition-transform shrink-0"
                />

                <motion.button
                  whileHover={{ scale: 1.05, rotate: -5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsSettingsOpen(true)}
                  className="p-1.5 sm:p-2 bg-slate-100 dark:bg-slate-800 rounded-xl border-cartoon shadow-neubrutalism-sm text-slate-900 dark:text-white flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  title="Settings"
                >
                  <Settings size={18} />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05, rotate: 3 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogout}
                  className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-pastel-peach rounded-xl border-cartoon shadow-neubrutalism-sm text-slate-900 flex items-center gap-1.5 hover:bg-pink-300 transition-colors cursor-pointer"
                  title="Logout from Puchooo.AI"
                >
                  <LogOut size={18} className="text-slate-900" />
                  <span className="font-heading font-black text-xs sm:text-sm text-slate-900">Logout</span>
                </motion.button>
              </div>
            ) : (
              <Link to="/login">
                <motion.button
                  whileHover={{ scale: 1.05, rotate: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-3.5 py-1.5 sm:px-4 sm:py-2 bg-pastel-yellow text-slate-900 font-heading font-black text-xs sm:text-sm rounded-xl border-cartoon shadow-neubrutalism-sm hover:bg-yellow-300 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles size={16} />
                  <span>Get Started</span>
                </motion.button>
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-grow w-full relative z-10 flex flex-col">
        <Outlet />
      </main>

      {/* Decorative Background Elements */}
      <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden opacity-40">
        <div className="absolute top-[5%] left-[10%] w-[500px] h-[500px] bg-pastel-mint rounded-full mix-blend-multiply filter blur-[120px] animate-blob"></div>
        <div className="absolute top-[20%] right-[10%] w-[600px] h-[600px] bg-pastel-lavender rounded-full mix-blend-multiply filter blur-[120px] animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-[5%] left-[20%] w-[700px] h-[700px] bg-pastel-peach rounded-full mix-blend-multiply filter blur-[120px] animate-blob animation-delay-4000"></div>
      </div>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
