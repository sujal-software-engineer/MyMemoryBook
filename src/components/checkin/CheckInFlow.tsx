"use client";

import { AnimatePresence, motion } from "motion/react";
import { type TouchEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { RoomWritingScreen } from "@/components/rooms/RoomSwitchers";
import type { RoomSavePayload } from "@/hooks/useRoomComposer";
import { ROOM_ORDER, ROOMS } from "@/lib/rooms";
import type { CategoryKey } from "@/types/memory";

interface CheckInFlowProps {
  onExit: () => void;
  onSaveEntry: (category: CategoryKey, draft: RoomSavePayload) => void;
}

export function CheckInFlow({ onExit, onSaveEntry }: CheckInFlowProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentCategory = ROOM_ORDER[stepIndex] ?? "tech";
  const isLastStep = stepIndex >= ROOM_ORDER.length - 1;

  const advanceOrFinish = (justSaved = false) => {
    const nextSaved = justSaved ? savedCount + 1 : savedCount;
    if (isLastStep) {
      if (nextSaved > 0) {
        toast("Check-in poora hua — shubh ratri.");
      }
      onExit();
      return;
    }
    setStepIndex((prev) => prev + 1);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (Math.abs(dx) < 72 || Math.abs(dy) > Math.abs(dx) * 0.55) {
      return;
    }

    if (dx < 0) {
      advanceOrFinish(false);
    } else if (dx > 0 && stepIndex > 0) {
      setStepIndex((prev) => Math.max(0, prev - 1));
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex min-h-dvh flex-col bg-[#17161C]"
    >
      {/* Quiet 5-room step bar at top */}
      <div className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-3 bg-[#17161C] px-4 py-2 text-xs text-[#EDEBF2]">
        <div className="flex items-center gap-1.5">
          {ROOM_ORDER.map((key, idx) => {
            const room = ROOMS[key];
            const active = idx === stepIndex;
            const past = idx < stepIndex;
            return (
              <button
                key={key}
                type="button"
                aria-label={`Go to ${room.name}`}
                onClick={() => setStepIndex(idx)}
                style={{
                  backgroundColor: active
                    ? room.accent
                    : past
                      ? "rgba(237, 235, 242, 0.45)"
                      : "rgba(237, 235, 242, 0.16)",
                }}
                className={`h-1.5 rounded-full transition-all ${
                  active ? "w-6" : "w-2.5"
                }`}
              />
            );
          })}
          <span className="ml-1.5 text-[11px] tabular-nums text-[#B6B1C3]">
            {stepIndex + 1}/{ROOM_ORDER.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="rounded-full border border-white/15 bg-[#22202A] px-3 py-1 text-[11px] font-medium text-[#EDEBF2]"
        >
          Bas, ho gaya
        </button>
      </div>

      <div className="flex flex-1 flex-col [&_.min-h-dvh]:min-h-0 [&_.min-h-dvh]:flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentCategory}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-1 flex-col"
          >
            <RoomWritingScreen
              category={currentCategory}
              onClose={onExit}
              onSave={(draft) => {
                onSaveEntry(currentCategory, draft);
                setSavedCount((c) => c + 1);
                advanceOrFinish(true);
              }}
              footerActionLabel={isLastStep ? "Bas, ho gaya" : "Save & Next"}
              secondaryAction={{
                label: "Skip",
                onClick: () => advanceOrFinish(false),
              }}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
