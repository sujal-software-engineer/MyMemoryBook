"use client";

import { RotateCcw } from "lucide-react";
import { Drawer } from "vaul";
import { RoomIcon } from "@/components/common/RoomIcon";
import { ROOM_ORDER, ROOMS } from "@/lib/rooms";
import type { DateRangeFilter, FeedFilterState } from "@/types/memory";

interface FilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filter: FeedFilterState;
  onChange: (next: FeedFilterState) => void;
}

const DATE_RANGES: Array<{ key: DateRangeFilter; label: string }> = [
  { key: "all", label: "Sabhi" },
  { key: "today", label: "Aaj" },
  { key: "week", label: "7 din" },
  { key: "month", label: "Is mahine" },
];

export function FilterSheet({
  open,
  onOpenChange,
  filter,
  onChange,
}: FilterSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]" />
        <Drawer.Content className="no-scrollbar fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-[430px] overflow-y-auto rounded-t-3xl border-t border-white/12 bg-[#1E1C25] px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#EDEBF2] outline-none">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25" />

          <div className="flex items-center justify-between">
            <div>
              <Drawer.Title className="text-base font-medium">
                Yaadein chhanto
              </Drawer.Title>
              <Drawer.Description className="text-xs text-[#B6B1C3]">
                Mood aur waqt ke hisaab se dekho
              </Drawer.Description>
            </div>
            <button
              type="button"
              onClick={() => onChange({ category: "all", dateRange: "all" })}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-2.5 text-xs text-[#EDEBF2]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="mt-5">
            <p className="text-xs font-medium text-[#B6B1C3]">Room</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...filter, category: "all" })}
                className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                  filter.category === "all"
                    ? "border-[#EDEBF2] bg-[#EDEBF2] text-[#17161C]"
                    : "border-white/12 bg-[#282532] text-[#EDEBF2]"
                }`}
              >
                Sabhi
              </button>
              {ROOM_ORDER.map((key) => {
                const room = ROOMS[key];
                const active = filter.category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChange({ ...filter, category: key })}
                    className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                      active
                        ? "border-[#EDEBF2] bg-[#EDEBF2] text-[#17161C]"
                        : "border-white/12 bg-[#282532] text-[#EDEBF2]"
                    }`}
                  >
                    <span
                      style={{
                        color: active
                          ? "#17161C"
                          : key === "wander"
                            ? "#E4572E"
                            : room.accent,
                      }}
                      className="flex shrink-0 items-center"
                    >
                      <RoomIcon category={key} className="h-3.5 w-3.5" />
                    </span>
                    <span>{room.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-medium text-[#B6B1C3]">Waqt</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {DATE_RANGES.map((item) => {
                const active = filter.dateRange === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onChange({ ...filter, dateRange: item.key })}
                    className={`rounded-xl border px-2 py-2.5 text-xs font-medium ${
                      active
                        ? "border-[#EDEBF2] bg-[#EDEBF2] text-[#17161C]"
                        : "border-white/12 bg-[#282532] text-[#EDEBF2]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-6 h-11 w-full rounded-xl bg-[#EDEBF2] text-sm font-semibold text-[#17161C]"
          >
            Dekho
          </button>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
