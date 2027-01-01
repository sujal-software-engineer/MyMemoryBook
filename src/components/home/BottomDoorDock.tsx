"use client";

import { RoomIcon } from "@/components/common/RoomIcon";
import { ROOM_ORDER, ROOMS } from "@/lib/rooms";
import type { CategoryKey } from "@/types/memory";

interface BottomDoorDockProps {
  onOpenRoom: (key: CategoryKey) => void;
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
              className="relative flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 shadow-sm transition-transform duration-150 active:scale-95"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: room.accent }}
                className="h-1 w-5 rounded-full"
              />
              <RoomIcon category={key} className="h-[19px] w-[19px]" />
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
