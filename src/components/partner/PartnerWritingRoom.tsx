"use client";

import { CalendarDays, Feather, ImagePlus, Mic, X } from "lucide-react";
import { motion } from "motion/react";
import { VoiceNoteRibbon } from "@/components/audio/VoiceNoteRibbon";
import { VoiceRecorderPanel } from "@/components/audio/VoiceRecorderPanel";
import { DraftStatusBanner } from "@/components/common/DraftStatusBanner";
import { PhotoLightbox } from "@/components/common/PhotoLightbox";
import { RichFormatBar } from "@/components/common/RichFormatBar";
import { useRoomComposer, type RoomSavePayload } from "@/hooks/useRoomComposer";
import { handleRichTextareaKeyDown } from "@/lib/rich-text";
import {
  formatLongLetterDate,
  formatShortStamp,
  formatTimeLabel,
} from "@/lib/date-utils";
import { ROOMS } from "@/lib/rooms";
import type { MemoryEntry } from "@/types/memory";
import { DateStampSheet } from "./DateStampSheet";
import { PartnerLetterShell } from "./PartnerLetterShell";

interface PartnerWritingRoomProps {
  initialEntry?: MemoryEntry | null;
  onClose: () => void;
  onSave: (draft: RoomSavePayload) => void;
  footerActionLabel?: string;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function PartnerWritingRoom({
  initialEntry = null,
  onClose,
  onSave,
  footerActionLabel,
  secondaryAction,
}: PartnerWritingRoomProps) {
  const room = ROOMS.love;
  const {
    draftId,
    textareaRef,
    fileInputRef,
    entryDate,
    setEntryDate,
    text,
    setText,
    audio,
    setAudio,
    photos,
    setPhotos,
    isRecording,
    setIsRecording,
    isCompressingPhotos,
    dateSheetOpen,
    setDateSheetOpen,
    lightboxPhoto,
    setLightboxPhoto,
    isSaving,
    hasRestoredDraft,
    keyboardOffset,
    handlePhotoPick,
    clearDraft,
    handleSave,
  } = useRoomComposer({
    category: "love",
    initialEntry,
    onSave,
    hapticPattern: [16, 32, 20],
    saveDelayMs: 430,
  });

  const timeLabel = initialEntry
    ? formatTimeLabel(initialEntry.createdAt)
    : formatTimeLabel(new Date().toISOString());

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 36 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 20 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
      className="flex min-h-dvh flex-col"
    >
      <PartnerLetterShell
        headerTitle="Partner · Khat"
        onBack={onClose}
        backLabel="Return to feed"
        dateSubline={`${formatLongLetterDate(entryDate)} · ${timeLabel}`}
        prompt={room.prompt}
        isSealing={isSaving}
        bottomOffsetPx={keyboardOffset}
        headerRight={
          <div className="flex items-center gap-2">
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex h-10 items-center rounded-full border border-[#F8E1E4]/22 bg-[#491B3D]/60 px-3.5 text-xs font-medium text-[#F8E1E4]"
              >
                {secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDateSheetOpen(true)}
              aria-label="Change entry date"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#F8E1E4]/20 bg-[#491B3D]/70 px-3 text-xs font-medium tracking-wide text-[#F8E1E4]"
            >
              <CalendarDays
                className="h-3.5 w-3.5 opacity-90"
                strokeWidth={1.75}
              />
              <span>{formatShortStamp(entryDate)}</span>
            </button>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#F8E1E4]/14 bg-[#2A0D22]/94 px-3 py-2.5 shadow-[0_-10px_28px_rgba(12,3,10,0.45)] backdrop-blur-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void handlePhotoPick(e)}
              className="sr-only"
              aria-hidden="true"
              tabIndex={-1}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRecording((prev) => !prev)}
                aria-label={
                  isRecording ? "Recording active" : "Record voice note"
                }
                aria-pressed={isRecording}
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                  isRecording
                    ? "border-[#FF7A93] bg-[#FF7A93] text-[#3A1430]"
                    : "border-[#F8E1E4]/18 bg-[#491B3D] text-[#F8E1E4]"
                }`}
              >
                <Mic className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F8E1E4]/18 bg-[#491B3D] text-[#F8E1E4]"
              >
                <ImagePlus className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isRecording || isCompressingPhotos}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--room-btn-bg)] px-5 text-sm font-semibold tracking-wide text-[var(--room-btn-ink)] transition-transform active:scale-[0.98] disabled:opacity-55"
            >
              <Feather className="h-4 w-4" strokeWidth={2} />
              <span>
                {isSaving
                  ? "Band ho raha hai..."
                  : footerActionLabel ??
                    (initialEntry ? "Update Khat" : "Seal & Save")}
              </span>
            </button>
          </div>
        }
      >
        <DraftStatusBanner
          category="love"
          hasRestoredDraft={hasRestoredDraft}
          isCompressingPhotos={isCompressingPhotos}
          onClearDraft={() => void clearDraft()}
        />

        <RichFormatBar
          category="love"
          textareaRef={textareaRef}
          value={text}
          onChange={setText}
        />

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => handleRichTextareaKeyDown(e, text, setText)}
          placeholder="Dil mein jo hai, bina soche likh do..."
          aria-label="Letter text"
          style={{ fontFamily: "var(--room-body)" }}
          className="w-full flex-1 resize-none border-0 bg-transparent text-[16.5px] leading-[1.78] text-[#3A1430] placeholder:italic placeholder:text-[#3A1430]/45 focus:outline-none"
        />

        {(isRecording || audio.length > 0 || photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#3A1430]/12 pt-4">
            {isRecording ? (
              <VoiceRecorderPanel
                category="love"
                draftId={draftId}
                editEntryId={initialEntry?.id ?? null}
                onRecorded={(clip) => {
                  setAudio((prev) => [...prev, clip]);
                  setIsRecording(false);
                }}
                onCancel={() => setIsRecording(false)}
              />
            ) : null}

            {audio.map((clip) => (
              <VoiceNoteRibbon
                key={clip.id}
                audio={clip}
                onRemove={() =>
                  setAudio((prev) => prev.filter((item) => item.id !== clip.id))
                }
              />
            ))}

            {photos.map((photo) => (
              <div
                key={photo.id}
                className="flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="relative w-[78px] shrink-0 -rotate-2 rounded-[3px] bg-white p-1.5 pb-3 shadow-[0_4px_12px_rgba(58,20,48,0.16)]">
                    <div
                      aria-hidden="true"
                      className="absolute -top-2 right-2.5 h-4 w-2 rounded-full border border-[#3A1430]/45"
                    />
                    <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-[#241320]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.label}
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

                <button
                  type="button"
                  onClick={() =>
                    setPhotos((prev) =>
                      prev.filter((item) => item.id !== photo.id)
                    )
                  }
                  aria-label={`Remove ${photo.label}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3A1430]/75 hover:bg-[#3A1430]/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </PartnerLetterShell>

      <DateStampSheet
        open={dateSheetOpen}
        onOpenChange={setDateSheetOpen}
        value={entryDate}
        onChange={setEntryDate}
      />

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
