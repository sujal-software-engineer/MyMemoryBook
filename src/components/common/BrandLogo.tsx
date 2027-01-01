"use client";

import { motion, useReducedMotion } from "motion/react";

interface BrandLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

const PRISM_FILAMENTS = [
  { color: "#7FD1FF", d: "M60 60 C55 48, 47 40, 36 35", tip: [36, 35], delay: 0.28 },
  { color: "#F2C200", d: "M60 60 C57 46, 52 36, 46 28", tip: [46, 28], delay: 0.34 },
  { color: "#FF7A93", d: "M60 60 C60 45, 60 34, 60 24", tip: [60, 24], delay: 0.4 },
  { color: "#FFB347", d: "M60 60 C63 46, 68 36, 74 28", tip: [74, 28], delay: 0.46 },
  { color: "#E4572E", d: "M60 60 C65 48, 73 40, 84 35", tip: [84, 35], delay: 0.52 },
] as const;

function fourPointStarPath(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z`;
}

/**
 * Illuminated Keepsake Emblem for MyMemoryBook:
 * Open winged journal pages forming a natural "M" silhouette crowned by five
 * slender mood filaments, 4-point diamond stars, and a rose-gold spine seal.
 */
export function BrandLogo({
  size = 64,
  animated = false,
  className = "",
}: BrandLogoProps) {
  const prefersReducedMotion = useReducedMotion();
  const runMotion = animated && !prefersReducedMotion;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      {/* Ambient dusk-plum + starlight halo */}
      <motion.div
        aria-hidden="true"
        initial={runMotion ? { opacity: 0, scale: 0.65 } : { opacity: 0.85, scale: 1 }}
        animate={{ opacity: 0.9, scale: runMotion ? [0.85, 1.08, 1] : 1 }}
        transition={{ duration: 1.0, ease: "easeOut" }}
        className="pointer-events-none absolute inset-[-18%] rounded-full bg-[radial-gradient(circle,rgba(255,122,147,0.22)_0%,rgba(127,209,255,0.12)_48%,transparent_72%)] blur-md"
      />

      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
        className="relative overflow-visible"
      >
        <defs>
          <linearGradient id="mmb-cover-grad" x1="15" y1="44" x2="105" y2="98" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4A1D45" />
            <stop offset="50%" stopColor="#2A2038" />
            <stop offset="100%" stopColor="#162E47" />
          </linearGradient>
          <linearGradient id="mmb-page-left" x1="20" y1="48" x2="60" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF7F8" />
            <stop offset="100%" stopColor="#E6DCE6" />
          </linearGradient>
          <linearGradient id="mmb-page-right" x1="60" y1="48" x2="100" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F6EFF5" />
            <stop offset="100%" stopColor="#DCE7F5" />
          </linearGradient>
          <linearGradient id="mmb-clasp-grad" x1="52" y1="66" x2="68" y2="84" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB2C1" />
            <stop offset="52%" stopColor="#FF7A93" />
            <stop offset="100%" stopColor="#FFB347" />
          </linearGradient>
        </defs>

        {/* Five slender mood aurora filaments fanning from center spine */}
        {PRISM_FILAMENTS.map((item) => (
          <g key={item.color}>
            <motion.path
              d={item.d}
              stroke={item.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={
                runMotion
                  ? { pathLength: 0, opacity: 0 }
                  : { pathLength: 1, opacity: 0.92 }
              }
              animate={{ pathLength: 1, opacity: 0.92 }}
              transition={{
                duration: 0.52,
                delay: runMotion ? item.delay : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
            <motion.circle
              cx={item.tip[0]}
              cy={item.tip[1]}
              r="2.2"
              fill={item.color}
              initial={runMotion ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: 0.25,
                delay: runMotion ? item.delay + 0.34 : 0,
              }}
            />
          </g>
        ))}

        {/* Hardcover sculpted base forming the outer "M" frame */}
        <motion.path
          d="M15 53 C15 49, 19 46, 23 48 L55 60 C58 61, 62 61, 65 60 L97 48 C101 46, 105 49, 105 53 L105 91 C105 95, 101 97, 97 96 L64 86 C61 85, 59 85, 56 86 L23 96 C19 97, 15 95, 15 91 Z"
          fill="url(#mmb-cover-grad)"
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth="1.6"
          initial={
            runMotion
              ? { scale: 0.86, opacity: 0 }
              : { scale: 1, opacity: 1 }
          }
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Left open winged page (left arch of M) */}
        <motion.path
          d="M21 52 C29 48, 46 51, 58 63 L58 84 C46 78, 31 79, 21 87 Z"
          fill="url(#mmb-page-left)"
          initial={
            runMotion
              ? { opacity: 0, x: 5 }
              : { opacity: 1, x: 0 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.42, delay: runMotion ? 0.14 : 0 }}
        />

        {/* Right open winged page (right arch of M) */}
        <motion.path
          d="M99 52 C91 48, 74 51, 62 63 L62 84 C74 78, 89 79, 99 87 Z"
          fill="url(#mmb-page-right)"
          initial={
            runMotion
              ? { opacity: 0, x: -5 }
              : { opacity: 1, x: 0 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.42, delay: runMotion ? 0.14 : 0 }}
        />

        {/* Subtle ruled line shimmer inside pages */}
        <path
          d="M28 61 C36 59, 45 61, 52 66 M28 69 C36 67, 45 69, 52 73 M92 61 C84 59, 75 61, 68 66 M92 69 C84 67, 75 69, 68 73"
          stroke="rgba(58, 20, 48, 0.20)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Center spine bookmark seam */}
        <line
          x1="60"
          y1="61"
          x2="60"
          y2="87"
          stroke="#3A1430"
          strokeOpacity="0.42"
          strokeWidth="1.8"
        />

        {/* Expanding pulse ring on central jewel clasp */}
        {runMotion ? (
          <motion.circle
            cx="60"
            cy="75"
            r="9"
            stroke="#FF7A93"
            strokeWidth="1.5"
            initial={{ scale: 0.5, opacity: 0.85 }}
            animate={{ scale: 2.1, opacity: 0 }}
            transition={{ duration: 0.8, delay: 0.55, ease: "easeOut" }}
          />
        ) : null}

        {/* Rose-gold diamond clasp at spine center */}
        <motion.path
          d="M60 67 L67.4 75 L60 83 L52.6 75 Z"
          fill="url(#mmb-clasp-grad)"
          stroke="#17161C"
          strokeWidth="1.6"
          initial={runMotion ? { scale: 0.4, opacity: 0 } : { scale: 1, opacity: 1 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 340,
            damping: 18,
            delay: runMotion ? 0.52 : 0,
          }}
        />
        <circle cx="60" cy="75" r="2.1" fill="#FFF7F8" />

        {/* Delicate 4-point concave diamond stars */}
        <motion.g
          initial={runMotion ? { opacity: 0, scale: 0.4 } : { opacity: 0.9, scale: 1 }}
          animate={{ opacity: 0.92, scale: 1 }}
          transition={{ duration: 0.45, delay: runMotion ? 0.65 : 0 }}
        >
          <path d={fourPointStarPath(30, 24, 3.6)} fill="#EDEBF2" />
          <path d={fourPointStarPath(60, 14, 4.4)} fill="#FFF7F8" />
          <path d={fourPointStarPath(90, 24, 3.6)} fill="#EDEBF2" />
        </motion.g>
      </svg>
    </div>
  );
}
