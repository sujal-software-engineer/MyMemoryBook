"use client";

import { DraftingCompass } from "lucide-react";
import type { ReactNode } from "react";
import { ROOM_ORDER, ROOMS } from "@/lib/rooms";
import type { CategoryKey } from "@/types/memory";

interface BottomDoorDockProps {
  onOpenRoom: (key: CategoryKey) => void;
}

function BarbellIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.5 6.5v11" />
      <path d="M17.5 6.5v11" />
      <path d="M4 8.5v7" />
      <path d="M20 8.5v7" />
      <path d="M6.5 12h11" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
    </svg>
  );
}

function SealedLetterIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="5" width="18" height="14" rx="2.2" />
      <path d="M3.5 6.5 12 13l8.5-6.5" />
      <circle cx="12" cy="13" r="1.6" fill="currentColor" />
    </svg>
  );
}

function AlbumPhotoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <rect x="6.8" y="6.3" width="10.4" height="9.2" rx="1" />
      <path d="m7.5 14 2.8-3 2.5 2.4 1.8-1.8 2.1 2.4" />
      <circle cx="10" cy="9.2" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PostcardIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M12 8v8" strokeOpacity="0.6" />
      <rect x="15.2" y="7.8" width="3.6" height="4" rx="0.5" />
      <path d="M5.5 10h4" />
      <path d="M5.5 13.5h3.5" />
    </svg>
  );
}

function renderRoomIcon(key: CategoryKey): ReactNode {
  const cls = "h-[18px] w-[18px]";
  switch (key) {
    case "tech":
      return <DraftingCompass className={cls} strokeWidth={1.75} />;
    case "gym":
      return <BarbellIcon className={cls} />;
    case "love":
      return <SealedLetterIcon className={cls} />;
    case "circle":
      return <AlbumPhotoIcon className={cls} />;
    case "wander":
      return <PostcardIcon className={cls} />;
  }
}

export function BottomDoorDock({ onOpenRoom }: BottomDoorDockProps) {
  return (
    <nav
      aria-label="Memory rooms"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[430px] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-white/12 bg-[#1E1C25]/92 p-1.5 shadow-[0_-8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md">
        {ROOM_ORDER.map((key) => {
          const room = ROOMS[key];

          return (
            <button
              key={key}
              type="button"
              onClick={() => onOpenRoom(key)}
              aria-label={`Open ${room.name}`}
              style={{
                backgroundColor: room.bg,
                color: room.chromeInk,
                borderColor:
                  key === "wander"
                    ? "rgba(18, 52, 59, 0.22)"
                    : "rgba(255, 255, 255, 0.14)",
              }}
              className="relative flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 shadow-sm transition-transform active:scale-95"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: room.accent }}
                className="h-1 w-5 rounded-full"
              />
              {renderRoomIcon(key)}
              <span className="max-w-full truncate text-[10.5px] font-medium leading-none">
                {room.shortName}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
