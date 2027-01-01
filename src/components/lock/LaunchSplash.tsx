"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { BrandLogo } from "@/components/common/BrandLogo";

interface LaunchSplashProps {
  onComplete: () => void;
}

const SPARK_DOTS = [
  { top: "30%", left: "22%", color: "#7FD1FF", delay: 0.25 },
  { top: "24%", right: "24%", color: "#F2C200", delay: 0.35 },
  { bottom: "32%", left: "26%", color: "#FFB347", delay: 0.45 },
  { bottom: "28%", right: "22%", color: "#E4572E", delay: 0.55 },
] as const;

export function LaunchSplash({ onComplete }: LaunchSplashProps) {
  const prefersReducedMotion = useReducedMotion();
  const completedRef = useRef(false);

  useEffect(() => {
    const durationMs = prefersReducedMotion ? 220 : 1400;
    const timer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [onComplete, prefersReducedMotion]);

  const handleSkip = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  };

  return (
    <motion.div
      role="presentation"
      onClick={handleSkip}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.03 }}
      transition={{ duration: 0.32, ease: "easeInOut" }}
      className="fixed inset-0 z-[120] mx-auto flex max-w-[430px] cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#14121A] px-6 text-[#EDEBF2]"
    >
      {/* Breathing dusk nebula glow */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={
          prefersReducedMotion
            ? { opacity: 0.6, scale: 1 }
            : { opacity: [0.3, 0.85, 0.65], scale: [0.8, 1.15, 1] }
        }
        transition={{ duration: 1.25, ease: "easeOut" }}
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,122,147,0.20)_0%,rgba(58,20,48,0.28)_42%,transparent_72%)] blur-2xl"
      />

      {/* Floating ambient mood sparks */}
      {!prefersReducedMotion
        ? SPARK_DOTS.map((dot, idx) => (
            <motion.span
              key={idx}
              aria-hidden="true"
              style={{
                top: "top" in dot ? dot.top : undefined,
                bottom: "bottom" in dot ? dot.bottom : undefined,
                left: "left" in dot ? dot.left : undefined,
                right: "right" in dot ? dot.right : undefined,
                backgroundColor: dot.color,
              }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0, 0.85, 0],
                scale: [0.4, 1.1, 0.6],
                y: [6, -12],
              }}
              transition={{
                duration: 1.15,
                delay: dot.delay,
                ease: "easeOut",
              }}
              className="pointer-events-none absolute h-1.5 w-1.5 rounded-full blur-[0.5px]"
            />
          ))
        : null}

      <div className="relative flex flex-col items-center text-center">
        <BrandLogo size={108} animated />

        <motion.h1
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 0, y: 10, letterSpacing: "0.08em" }
          }
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.015em" }}
          transition={{
            duration: 0.55,
            delay: prefersReducedMotion ? 0 : 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-5 bg-gradient-to-r from-[#FFF5F6] via-[#EDEBF2] to-[#CFE8EA] bg-clip-text text-2xl font-semibold text-transparent"
        >
          MyMemoryBook
        </motion.h1>

        <motion.p
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 0.78, y: 0 }}
          transition={{
            duration: 0.45,
            delay: prefersReducedMotion ? 0 : 0.68,
            ease: "easeOut",
          }}
          className="mt-1.5 text-xs tracking-wide text-[#B6B1C3]"
        >
          Tere dil ki har baat, ek jagah
        </motion.p>
      </div>
    </motion.div>
  );
}
