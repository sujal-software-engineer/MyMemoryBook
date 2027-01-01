"use client";

import {
  FilePenLine,
  History,
  LockKeyhole,
  Mic,
  Moon,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import { useMemo } from "react";
import { RichNoteText } from "@/components/common/RichNoteText";
import { RoomFeedCard } from "@/components/rooms/RoomSwitchers";
import {
  formatDateGroupHeading,
  getTimeBasedGreeting,
  getTodayIstString,
  isAfterNinePm,
  shiftIstDate,
} from "@/lib/date-utils";
import type { RecoverableRecording, StoredDraftRow } from "@/lib/db";
import { ROOMS } from "@/lib/rooms";
import { findUsDinThrowback } from "@/lib/us-din";
import type {
  CategoryKey,
  FeedFilterState,
  MemoryEntry,
} from "@/types/memory";
import { BottomDoorDock } from "./BottomDoorDock";

interface HomeFeedProps {
  entries: MemoryEntry[];
  filter: FeedFilterState;
  afterNinePreview: boolean;
  checkInDismissed: boolean;
  recoverableRecordings: RecoverableRecording[];
  resumableDrafts: StoredDraftRow[];
  onRecoverRecording: (sessionId: string) => void;
  onDiscardRecording: (sessionId: string) => void;
  onResumeDraft: (category: CategoryKey) => void;
  onDismissCheckIn: () => void;
  onStartCheckIn: () => void;
  onOpenRoom: (key: CategoryKey) => void;
  onOpenEntry: (entry: MemoryEntry) => void;
  onOpenFilter: () => void;
  onOpenSettings: () => void;
  onLockNow: () => void;
  exportReminderDot?: boolean;
}

export function HomeFeed({
  entries,
  filter,
  afterNinePreview,
  checkInDismissed,
  recoverableRecordings,
  resumableDrafts,
  onRecoverRecording,
  onDiscardRecording,
  onResumeDraft,
  onDismissCheckIn,
  onStartCheckIn,
  onOpenRoom,
  onOpenEntry,
  onOpenFilter,
  onOpenSettings,
  onLockNow,
  exportReminderDot = false,
}: HomeFeedProps) {
  const today = getTodayIstString();
  const greeting = getTimeBasedGreeting();
  const showEveningCard =
    (isAfterNinePm() || afterNinePreview) && !checkInDismissed;

  const isFiltered =
    filter.category !== "all" || filter.dateRange !== "all";

  const usDin = useMemo(
    () => findUsDinThrowback(entries, today),
    [entries, today]
  );

  const visibleEntries = useMemo(() => {
    const weekAgo = shiftIstDate(today, -6);
    const monthPrefix = today.slice(0, 7);

    return entries
      .filter((entry) => {
        if (filter.category !== "all" && entry.category !== filter.category) {
          return false;
        }
        if (filter.dateRange === "today" && entry.entryDate !== today) {
          return false;
        }
        if (filter.dateRange === "week" && entry.entryDate < weekAgo) {
          return false;
        }
        if (
          filter.dateRange === "month" &&
          !entry.entryDate.startsWith(monthPrefix)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.entryDate !== b.entryDate) {
          return b.entryDate.localeCompare(a.entryDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [entries, filter, today]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, MemoryEntry[]>();
    for (const entry of visibleEntries) {
      const list = map.get(entry.entryDate);
      if (list) {
        list.push(entry);
      } else {
        map.set(entry.entryDate, [entry]);
      }
    }
    return Array.from(map.entries());
  }, [visibleEntries]);

  const usDinRoom = usDin ? ROOMS[usDin.entry.category] : null;
  const topRecoverable = recoverableRecordings[0] ?? null;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-[#17161C] px-4 pt-4 pb-28 text-[#EDEBF2]">
      {/* Quiet top bar */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-medium tracking-tight text-[#EDEBF2]">
            {greeting.title}
          </h1>
          <p className="mt-0.5 text-xs leading-relaxed text-[#B6B1C3]">
            {greeting.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenFilter}
            aria-label="Filter memories"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#22202A] text-[#EDEBF2]"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            {isFiltered ? (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#FF7A93]"
              />
            ) : null}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#22202A] text-[#EDEBF2]"
          >
            <Settings2 className="h-4 w-4" strokeWidth={1.75} />
            {exportReminderDot ? (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#FFB347]"
              />
            ) : null}
          </button>

          <button
            type="button"
            onClick={onLockNow}
            aria-label="Lock book"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#22202A] text-[#EDEBF2]"
          >
            <LockKeyhole className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Interrupted voice recording recovery prompt */}
      {topRecoverable ? (
        <section className="mt-4 rounded-2xl border border-[#FF7A93]/35 bg-[#2A1926] p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF7A93] text-[#3A1430]">
              <Mic className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#F8E1E4]">
                Adhoori voice recording mili
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#F8E1E4]/80">
                {ROOMS[topRecoverable.category].name} · lagbhag{" "}
                {topRecoverable.estimatedSec}s audio local storage mein safe
                hai.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRecoverRecording(topRecoverable.sessionId)}
                  className="h-9 rounded-xl bg-[#FF7A93] px-3.5 text-xs font-semibold text-[#3A1430]"
                >
                  Recover &amp; Open
                </button>
                <button
                  type="button"
                  onClick={() => onDiscardRecording(topRecoverable.sessionId)}
                  className="h-9 rounded-xl px-3 text-xs text-[#F8E1E4]/75"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Resumable auto-saved drafts */}
      {resumableDrafts.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {resumableDrafts.map((draft) => {
            const room = ROOMS[draft.category];
            return (
              <button
                key={draft.id}
                type="button"
                onClick={() => onResumeDraft(draft.category)}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#22202A] px-3 py-1.5 text-xs text-[#EDEBF2]"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: room.accent }}
                  className="h-2 w-2 rounded-full"
                />
                <FilePenLine className="h-3.5 w-3.5 opacity-80" />
                <span>Adhoora draft: {room.shortName}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Evening check-in: soft card after 9 PM, small button before */}
      <div className="mt-4">
        {showEveningCard ? (
          <section className="rounded-2xl border border-white/10 bg-[#22202A] p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3A1430] text-[#F8E1E4]">
                <Moon className="h-4 w-4 text-[#FF7A93]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#EDEBF2]">
                  Daily check-in
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#B6B1C3]">
                  Kisi room mein aaj ki koi baat add karni hai?
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onStartCheckIn}
                    className="h-9 rounded-xl bg-[#FF7A93] px-4 text-xs font-semibold text-[#3A1430]"
                  >
                    Shuru karo
                  </button>
                  <button
                    type="button"
                    onClick={onDismissCheckIn}
                    className="h-9 rounded-xl px-3 text-xs text-[#B6B1C3]"
                  >
                    Abhi nahi
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <button
            type="button"
            onClick={onStartCheckIn}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#22202A] px-3.5 text-xs font-medium text-[#EDEBF2]/90"
          >
            <Moon className="h-3.5 w-3.5 text-[#FF7A93]" />
            <span>Daily check-in</span>
          </button>
        )}
      </div>

      {/* Real "Us din" throwback card */}
      {usDin && usDinRoom && !isFiltered ? (
        <button
          type="button"
          onClick={() => onOpenEntry(usDin.entry)}
          className="mt-4 flex w-full items-start gap-3 rounded-2xl border border-white/10 bg-[#1F1C26] p-3.5 text-left transition-colors hover:bg-[#25212E]"
        >
          <div
            style={{ backgroundColor: usDinRoom.bg }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          >
            <History
              style={{ color: usDinRoom.accent }}
              className="h-4 w-4"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p
              style={{ color: usDinRoom.accent }}
              className="text-[11px] font-medium tracking-wide"
            >
              Us din · {usDin.label} · {usDinRoom.name}
            </p>
            {usDin.entry.text ? (
              <RichNoteText
                text={usDin.entry.text}
                compact
                className="mt-1 text-xs leading-relaxed text-[#EDEBF2]/90"
              />
            ) : (
              <p className="mt-1 text-xs italic text-[#B6B1C3]">
                Voice ya photo memory
              </p>
            )}
          </div>
        </button>
      ) : null}

      {/* Active filter summary */}
      {isFiltered ? (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#22202A] px-3 py-2 text-xs text-[#B6B1C3]">
          <span>
            Filter:{" "}
            {filter.category === "all"
              ? "Sabhi rooms"
              : ROOMS[filter.category].name}{" "}
            · {filter.dateRange}
          </span>
          <button
            type="button"
            onClick={onOpenFilter}
            className="font-medium text-[#EDEBF2]"
          >
            Badlo
          </button>
        </div>
      ) : null}

      {/* Date-grouped feed */}
      <div className="mt-6 space-y-6">
        {groupedByDate.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#201E28] px-5 py-8 text-center">
            <p className="text-sm font-medium text-[#EDEBF2]">
              {isFiltered
                ? "Is selection mein abhi koi yaad nahi hai"
                : "Abhi koi yaad nahi hai"}
            </p>
            <p className="mt-1 text-xs text-[#B6B1C3]">
              Neeche kisi bhi room door par tap karke likhna shuru karo.
            </p>
          </div>
        ) : (
          groupedByDate.map(([ymd, items]) => (
            <section key={ymd} className="space-y-3">
              <h2 className="px-1 text-xs font-medium tracking-wide text-[#B6B1C3]">
                {formatDateGroupHeading(ymd, today)}
              </h2>
              <div className="space-y-3.5">
                {items.map((entry) => (
                  <RoomFeedCard
                    key={entry.id}
                    entry={entry}
                    onOpen={onOpenEntry}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      <BottomDoorDock onOpenRoom={onOpenRoom} />
    </div>
  );
}
