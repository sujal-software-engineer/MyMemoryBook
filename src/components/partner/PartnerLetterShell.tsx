"use client";

import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { WaxSealMark } from "./WaxSealMark";

interface PartnerLetterShellProps {
  headerTitle: string;
  headerRight?: ReactNode;
  onBack: () => void;
  backLabel?: string;
  dateSubline: string;
  prompt: string;
  children: ReactNode;
  footer?: ReactNode;
  isSealing?: boolean;
  bottomOffsetPx?: number;
}

export function PartnerLetterShell({
  headerTitle,
  headerRight,
  onBack,
  backLabel = "Back to memories",
  dateSubline,
  prompt,
  children,
  footer,
  isSealing = false,
  bottomOffsetPx = 0,
}: PartnerLetterShellProps) {
  return (
    <div
      data-room="love"
      className="love-desk-surface relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip text-[var(--room-chrome-ink)]"
    >
      {/* Quiet top bar sitting on the dusk desk (Image 2 + Image 4) */}
      <header className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F8E1E4]/16 bg-[#491B3D]/70 text-[#F8E1E4] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={1.75} />
        </button>

        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="truncate text-lg italic tracking-wide text-[#F8E1E4]/92"
        >
          {headerTitle}
        </span>

        <div className="flex shrink-0 justify-end">{headerRight}</div>
      </header>

      {/* Letter sheet resting inside the #3A1430 dusk desk margins (Image 4) */}
      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col px-3 pb-3">
        <motion.article
          animate={
            isSealing
              ? {
                  scaleY: 0.36,
                  scaleX: 0.94,
                  y: -18,
                  opacity: 0,
                }
              : {
                  scaleY: 1,
                  scaleX: 1,
                  y: 0,
                  opacity: 1,
                }
          }
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "top center" }}
          className="love-paper-grain relative flex flex-1 flex-col overflow-hidden rounded-[12px] border border-[#F8E1E4]/55 text-[var(--room-ink)] shadow-[0_18px_42px_rgba(12,3,10,0.55)]"
        >
          {/* Top angled dusk V-flap & wax seal crowning the sheet (Image 1) */}
          <div className="relative shrink-0">
            <svg
              viewBox="0 0 406 34"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="block h-8 w-full"
            >
              <polygon points="0,0 406,0 203,32" fill="#3A1430" />
              <polyline
                points="0,0 203,32 406,0"
                fill="none"
                stroke="#FF7A93"
                strokeOpacity="0.48"
                strokeWidth="1.5"
              />
            </svg>
            <motion.div
              animate={
                isSealing
                  ? { scale: [1, 1.24, 1], opacity: 1 }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ duration: 0.35 }}
              className="pointer-events-none relative z-10 -mt-5 flex justify-center"
            >
              <WaxSealMark className="h-9 w-9 drop-shadow-[0_4px_8px_rgba(58,20,48,0.28)]" />
            </motion.div>
          </div>

          {/* Faint center fold crease across the unfolded paper (Image 1) */}
          <div
            aria-hidden="true"
            className="love-fold-crease pointer-events-none absolute inset-x-0 top-[52%] h-4"
          />

          {/* Unlined paper interior with left rose margin rule */}
          <div className="relative z-10 flex flex-1 flex-col px-5 pt-2 pb-5">
            <div className="border-l-2 border-[#FF7A93]/45 pl-4">
              <p
                style={{ fontFamily: "var(--room-display)" }}
                className="text-sm italic tracking-wide text-[#3A1430]/75"
              >
                {dateSubline}
              </p>
              <h1
                style={{ fontFamily: "var(--room-display)" }}
                className="mt-0.5 text-[29px] leading-[1.12] font-semibold text-[#3A1430]"
              >
                {prompt}
              </h1>
            </div>

            <div className="mt-5 flex flex-1 flex-col">{children}</div>
          </div>
        </motion.article>
      </main>

      {/* Bottom dusk dock (tracks visualViewport when keyboard is open) */}
      {footer ? (
        <footer
          style={
            bottomOffsetPx > 0
              ? { transform: `translateY(-${bottomOffsetPx}px)` }
              : undefined
          }
          className="sticky bottom-0 z-20 mx-auto w-full max-w-[430px] shrink-0 px-3 pt-1 pb-[max(0.9rem,env(safe-area-inset-bottom))] transition-transform duration-150"
        >
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
