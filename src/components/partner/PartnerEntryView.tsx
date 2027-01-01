"use client";

import { Pencil, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { VoiceNoteRibbon } from "@/components/audio/VoiceNoteRibbon";
import { CachedPhotoImg } from "@/components/common/CachedPhotoImg";
import { FollowUpThread } from "@/components/common/FollowUpThread";
import { PhotoLightbox } from "@/components/common/PhotoLightbox";
import { RichNoteText } from "@/components/common/RichNoteText";
import { formatLongLetterDate, formatTimeLabel } from "@/lib/date-utils";
import { ROOMS } from "@/lib/rooms";
import type { MemoryEntry, PhotoAttachment } from "@/types/memory";
import { PartnerLetterShell } from "./PartnerLetterShell";

interface PartnerEntryViewProps {
  entry: MemoryEntry;
  onBack: () => void;
  onEdit: (entry: MemoryEntry) => void;
  onDelete: (entryId: string) => void;
  onAddFollowUp: (entryId: string, text: string) => void;
}

export function PartnerEntryView({
  entry,
  onBack,
  onEdit,
  onDelete,
  onAddFollowUp,
}: PartnerEntryViewProps) {
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoAttachment | null>(
    null
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex min-h-dvh flex-col"
    >
      <PartnerLetterShell
        headerTitle="Partner · Khat"
        onBack={onBack}
        backLabel="Back to feed"
        dateSubline={`${formatLongLetterDate(entry.entryDate)} · ${formatTimeLabel(entry.createdAt)}`}
        prompt={ROOMS.love.prompt}
        headerRight={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              aria-label="Edit entry"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#F8E1E4]/20 bg-[#491B3D]/70 px-3 text-xs font-medium text-[#F8E1E4]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Move to trash"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F8E1E4]/16 bg-[#491B3D]/70 text-[#F8E1E4]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        }
      >
        {entry.text ? (
          <RichNoteText
            text={entry.text}
            style={{ fontFamily: "var(--room-body)" }}
            className="text-[16.5px] leading-[1.8] text-[#3A1430]"
          />
        ) : (
          <p className="text-sm italic text-[#3A1430]/70">
            Sirf voice ya photo save ki gayi hai.
          </p>
        )}

        {(entry.audio.length > 0 || entry.photos.length > 0) && (
          <div className="mt-6 space-y-3 border-t border-[#3A1430]/12 pt-4">
            {entry.audio.map((clip) => (
              <VoiceNoteRibbon key={clip.id} audio={clip} />
            ))}

            {entry.photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="flex w-full items-center gap-3 text-left"
              >
                <div className="relative w-[84px] shrink-0 -rotate-2 rounded-[3px] bg-white p-1.5 pb-3 shadow-[0_4px_12px_rgba(58,20,48,0.16)]">
                  <div
                    aria-hidden="true"
                    className="absolute -top-2 right-2.5 h-4 w-2 rounded-full border border-[#3A1430]/45"
                  />
                  <div className="aspect-[4/3] overflow-hidden rounded-[2px]">
                    <CachedPhotoImg
                      photo={photo}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div className="min-w-0 text-xs leading-relaxed text-[#3A1430]/80">
                  <p className="truncate font-medium text-[#3A1430]">
                    {photo.label}
                  </p>
                  <p>Tap photo to view full size</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <FollowUpThread
          category="love"
          entryId={entry.id}
          followUps={entry.followUps}
          onAddFollowUp={onAddFollowUp}
        />
      </PartnerLetterShell>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
