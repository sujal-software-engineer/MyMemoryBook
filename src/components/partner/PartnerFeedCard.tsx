"use client";

import { MessageCircleHeart } from "lucide-react";
import { VoiceNoteRibbon } from "@/components/audio/VoiceNoteRibbon";
import { CachedPhotoImg } from "@/components/common/CachedPhotoImg";
import { RichNoteText } from "@/components/common/RichNoteText";
import { SyncBadge } from "@/components/common/SyncBadge";
import { formatLongLetterDate, formatTimeLabel } from "@/lib/date-utils";
import type { MemoryEntry } from "@/types/memory";
import { WaxSealMark } from "./WaxSealMark";

interface PartnerFeedCardProps {
  entry: MemoryEntry;
  onOpen: (entry: MemoryEntry) => void;
}

export function PartnerFeedCard({ entry, onOpen }: PartnerFeedCardProps) {
  const firstPhoto = entry.photos[0];
  const firstAudio = entry.audio[0];

  return (
    <article
      data-room="love"
      onClick={() => onOpen(entry)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(entry);
        }
      }}
      className="love-paper-grain group relative cursor-pointer overflow-hidden rounded-[12px] border border-[#F8E1E4]/55 text-[var(--room-ink)] shadow-[0_10px_28px_rgba(8,4,10,0.45)] transition-transform active:scale-[0.985]"
    >
      {/* Mini dusk envelope lip & wax seal mark at top of card */}
      <div className="relative">
        <svg
          viewBox="0 0 400 20"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-5 w-full"
        >
          <polygon points="0,0 400,0 200,19" fill="#3A1430" />
          <polyline
            points="0,0 200,19 400,0"
            fill="none"
            stroke="#FF7A93"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>
        <div className="pointer-events-none relative z-10 -mt-3.5 flex justify-center">
          <WaxSealMark className="h-6 w-6" />
        </div>
      </div>

      <div className="px-4 pt-1 pb-4">
        <div className="flex items-baseline justify-between gap-2 border-l-2 border-[#FF7A93]/45 pl-3">
          <span
            style={{ fontFamily: "var(--room-display)" }}
            className="text-xs italic text-[#3A1430]/75"
          >
            {formatLongLetterDate(entry.entryDate)} · {formatTimeLabel(entry.createdAt)}
          </span>
          <div className="flex items-center gap-2">
            <SyncBadge category="love" status={entry.syncStatus} />
            <span className="text-[10px] font-semibold tracking-[0.14em] text-[#3A1430]/70 uppercase">
              Partner
            </span>
          </div>
        </div>

        {entry.text ? (
          <RichNoteText
            text={entry.text}
            compact
            style={{ fontFamily: "var(--room-body)" }}
            className="mt-2.5 text-[15px] leading-[1.68] text-[#3A1430]"
          />
        ) : null}

        {firstAudio ? (
          <div className="mt-3">
            <VoiceNoteRibbon audio={firstAudio} compact />
          </div>
        ) : null}

        {firstPhoto ? (
          <div className="mt-3 flex items-center gap-3">
            <div className="relative w-14 shrink-0 -rotate-2 rounded-[3px] bg-white p-1 pb-2 shadow-[0_3px_8px_rgba(58,20,48,0.16)]">
              <div
                aria-hidden="true"
                className="absolute -top-1.5 right-2 h-3 w-1.5 rounded-full border border-[#3A1430]/45"
              />
              <div className="aspect-[4/3] overflow-hidden rounded-[1px]">
                <CachedPhotoImg
                  photo={firstPhoto}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <span className="text-xs text-[#3A1430]/75">
              {entry.photos.length === 1
                ? firstPhoto.label
                : `${entry.photos.length} photos attached`}
            </span>
          </div>
        ) : null}

        {entry.followUps.length > 0 ? (
          <div className="mt-3 flex items-center gap-1.5 border-t border-[#3A1430]/10 pt-2.5 text-xs font-medium text-[#3A1430]/80">
            <MessageCircleHeart className="h-3.5 w-3.5" />
            <span>
              Baad mein ({entry.followUps.length}):{" "}
              <span className="font-normal italic">
                {entry.followUps[entry.followUps.length - 1]?.text}
              </span>
            </span>
          </div>
        ) : null}
      </div>
    </article>
  );
}
