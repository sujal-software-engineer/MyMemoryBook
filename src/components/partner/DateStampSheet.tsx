"use client";

import { Check, Minus, Plus } from "lucide-react";
import { Drawer } from "vaul";
import {
  formatLongLetterDate,
  getTodayIstString,
  shiftIstDate,
} from "@/lib/date-utils";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { CategoryKey } from "@/types/memory";

interface DateStampSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onChange: (ymd: string) => void;
  category?: CategoryKey;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function DateStampSheet({
  open,
  onOpenChange,
  value,
  onChange,
  category = "love",
}: DateStampSheetProps) {
  const theme = ROOM_SURFACE_THEMES[category];
  const today = getTodayIstString();
  const yesterday = shiftIstDate(today, -1);

  const [yStr, mStr, dStr] = value.split("-");
  const year = Number.parseInt(yStr ?? "2026", 10);
  const month = Number.parseInt(mStr ?? "1", 10);
  const day = Number.parseInt(dStr ?? "1", 10);

  const updateParts = (nextYear: number, nextMonth: number, nextDay: number) => {
    const safeYear = Math.max(2000, Math.min(2035, nextYear));
    const safeMonth = ((nextMonth - 1 + 12) % 12) + 1;
    const maxDays = new Date(Date.UTC(safeYear, safeMonth, 0)).getUTCDate();
    const safeDay = Math.max(1, Math.min(maxDays, nextDay));
    const nextYmd = `${safeYear}-${String(safeMonth).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
    onChange(nextYmd > today ? today : nextYmd);
  };

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]" />
        <Drawer.Content
          style={{
            backgroundColor: theme.drawerBg,
            color: theme.drawerInk,
            borderColor: theme.drawerBorder,
          }}
          className="no-scrollbar fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85dvh] max-w-[430px] overflow-y-auto rounded-t-3xl border-t px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none"
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25" />

          <Drawer.Title className="text-lg font-medium">
            {theme.drawerTitle}
          </Drawer.Title>
          <Drawer.Description className="mt-0.5 text-xs opacity-75">
            {formatLongLetterDate(value)}
          </Drawer.Description>

          <div className="mt-4 flex gap-2">
            {[
              { label: "Aaj", ymd: today },
              { label: "Kal", ymd: yesterday },
              { label: "Pichla hafta", ymd: shiftIstDate(today, -7) },
            ].map((preset) => {
              const active = value === preset.ymd;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange(preset.ymd)}
                  style={
                    active
                      ? {
                          backgroundColor: theme.drawerBtnBg,
                          color: theme.drawerBtnInk,
                          borderColor: theme.drawerBtnBg,
                        }
                      : {
                          backgroundColor: theme.drawerCardBg,
                          color: theme.drawerInk,
                          borderColor: theme.drawerBorder,
                        }
                  }
                  className="flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors"
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div
              style={{
                backgroundColor: theme.drawerCardBg,
                borderColor: theme.drawerBorder,
              }}
              className="flex flex-col items-center rounded-xl border p-2.5"
            >
              <span className="text-[11px] opacity-75">Din</span>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous day"
                  onClick={() => updateParts(year, month, day - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums">
                  {day}
                </span>
                <button
                  type="button"
                  aria-label="Next day"
                  onClick={() => updateParts(year, month, day + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              style={{
                backgroundColor: theme.drawerCardBg,
                borderColor: theme.drawerBorder,
              }}
              className="flex flex-col items-center rounded-xl border p-2.5"
            >
              <span className="text-[11px] opacity-75">Mahina</span>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => updateParts(year, month - 1, day)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold">
                  {MONTHS[month - 1]}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => updateParts(year, month + 1, day)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              style={{
                backgroundColor: theme.drawerCardBg,
                borderColor: theme.drawerBorder,
              }}
              className="flex flex-col items-center rounded-xl border p-2.5"
            >
              <span className="text-[11px] opacity-75">Saal</span>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous year"
                  onClick={() => updateParts(year - 1, month, day)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {year}
                </span>
                <button
                  type="button"
                  aria-label="Next year"
                  onClick={() => updateParts(year + 1, month, day)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            style={{
              backgroundColor: theme.drawerBtnBg,
              color: theme.drawerBtnInk,
            }}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold"
          >
            <Check className="h-4 w-4" />
            <span>Tareekh set karo</span>
          </button>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
