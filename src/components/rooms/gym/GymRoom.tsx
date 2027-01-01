"use client";

import {
  ArrowLeft,
  CalendarDays,
  Dumbbell,
  Flame,
  ImagePlus,
  Mic,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { VoiceNoteRibbon } from "@/components/audio/VoiceNoteRibbon";
import { VoiceRecorderPanel } from "@/components/audio/VoiceRecorderPanel";
import { CachedPhotoImg } from "@/components/common/CachedPhotoImg";
import { DraftStatusBanner } from "@/components/common/DraftStatusBanner";
import { FollowUpThread } from "@/components/common/FollowUpThread";
import { PhotoLightbox } from "@/components/common/PhotoLightbox";
import { RichFormatBar } from "@/components/common/RichFormatBar";
import { RichNoteText } from "@/components/common/RichNoteText";
import { SyncBadge } from "@/components/common/SyncBadge";
import { DateStampSheet } from "@/components/partner/DateStampSheet";
import { useRoomComposer, type RoomSavePayload } from "@/hooks/useRoomComposer";
import { handleRichTextareaKeyDown } from "@/lib/rich-text";
import {
  formatLongLetterDate,
  formatShortStamp,
  formatTimeLabel,
} from "@/lib/date-utils";
import { ROOMS } from "@/lib/rooms";
import type { MemoryEntry, PhotoAttachment } from "@/types/memory";

interface GymShellProps {
  headerRight?: ReactNode;
  onBack: () => void;
  dateSubline: string;
  prompt: string;
  children: ReactNode;
  footer?: ReactNode;
  isDropping?: boolean;
  bottomOffsetPx?: number;
}

function GymShell({
  headerRight,
  onBack,
  dateSubline,
  prompt,
  children,
  footer,
  isDropping = false,
  bottomOffsetPx = 0,
}: GymShellProps) {
  return (
    <div
      data-room="gym"
      className="gym-rubber-floor relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip text-[var(--room-chrome-ink)]"
    >
      <header className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to feed"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#F2F0EA]/20 bg-[#2A2826] text-[#F2F0EA] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2} />
        </button>

        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="truncate text-lg tracking-[0.08em] text-[#F2F0EA] uppercase"
        >
          BODY · FLOOR LOG
        </span>

        <div className="flex shrink-0 justify-end">{headerRight}</div>
      </header>

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col px-3 pb-3">
        <motion.article
          animate={
            isDropping
              ? {
                  y: [0, -10, 14, 10, 14, 24],
                  x: [0, 0, -5, 5, -2, 0],
                  opacity: [1, 1, 1, 1, 0.9, 0],
                }
              : { y: 0, x: 0, opacity: 1 }
          }
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="gym-chalk-slab relative flex flex-1 flex-col overflow-hidden rounded-lg border border-[#F2F0EA]/14 border-l-[5px] border-l-[#F2C200] px-4 pt-4 pb-5 text-[var(--room-ink)] shadow-[0_16px_38px_rgba(0,0,0,0.6)]"
        >
          <div className="border-b border-[#F2F0EA]/14 pb-3">
            <p className="text-xs font-semibold tracking-[0.12em] text-[#F2C200] uppercase">
              {dateSubline}
            </p>
            <h1
              style={{ fontFamily: "var(--room-display)" }}
              className="mt-1 text-[28px] leading-[1.06] tracking-wide text-[#F2F0EA] uppercase"
            >
              {prompt}
            </h1>
          </div>

          <div className="mt-4 flex flex-1 flex-col">{children}</div>
        </motion.article>
      </main>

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

export function GymWritingRoom({
  initialEntry = null,
  onClose,
  onSave,
  footerActionLabel,
  secondaryAction,
}: {
  initialEntry?: MemoryEntry | null;
  onClose: () => void;
  onSave: (draft: RoomSavePayload) => void;
  footerActionLabel?: string;
  secondaryAction?: { label: string; onClick: () => void };
}) {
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
    category: "gym",
    initialEntry,
    onSave,
    hapticPattern: [40, 25, 25],
    saveDelayMs: 460,
  });

  const timeLabel = initialEntry
    ? formatTimeLabel(initialEntry.createdAt)
    : formatTimeLabel(new Date().toISOString());

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 14 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="flex min-h-dvh flex-col"
    >
      <GymShell
        onBack={onClose}
        dateSubline={`${formatLongLetterDate(entryDate)} · ${timeLabel}`}
        prompt={ROOMS.gym.prompt}
        isDropping={isSaving}
        bottomOffsetPx={keyboardOffset}
        headerRight={
          <div className="flex items-center gap-2">
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex h-10 items-center rounded-lg border-2 border-[#F2F0EA]/20 bg-[#2A2826] px-3 text-xs font-semibold text-[#F2F0EA]"
              >
                {secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDateSheetOpen(true)}
              aria-label="Change entry date"
              className="flex h-10 items-center gap-1.5 rounded-lg border-2 border-[#F2C200]/50 bg-[#2A2826] px-3 text-xs font-semibold text-[#F2F0EA]"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#F2C200]" />
              <span>{formatShortStamp(entryDate)}</span>
            </button>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2.5 rounded-xl border-2 border-[#F2F0EA]/14 bg-[#141312]/95 px-3 py-2.5 shadow-[0_-10px_28px_rgba(0,0,0,0.6)] backdrop-blur-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoPick}
              className="sr-only"
              aria-hidden="true"
              tabIndex={-1}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRecording((prev) => !prev)}
                aria-label="Record voice note"
                className={`flex h-11 w-11 items-center justify-center rounded-lg border-2 transition-colors ${
                  isRecording
                    ? "border-[#F2C200] bg-[#F2C200] text-[#1C1B1A]"
                    : "border-[#F2F0EA]/18 bg-[#2A2826] text-[#F2F0EA]"
                }`}
              >
                <Mic className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-[#F2F0EA]/18 bg-[#2A2826] text-[#F2F0EA]"
              >
                <ImagePlus className="h-4.5 w-4.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isRecording || isCompressingPhotos}
              style={{ fontFamily: "var(--room-display)" }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--room-btn-bg)] px-5 text-base tracking-wider text-[var(--room-btn-ink)] uppercase transition-transform active:scale-[0.98] disabled:opacity-55"
            >
              <Dumbbell className="h-4 w-4" />
              <span>
                {isSaving
                  ? "LOCKING..."
                  : footerActionLabel ??
                    (initialEntry ? "UPDATE LOG" : "DROP & SAVE")}
              </span>
            </button>
          </div>
        }
      >
        <DraftStatusBanner
          category="gym"
          hasRestoredDraft={hasRestoredDraft}
          isCompressingPhotos={isCompressingPhotos}
          onClearDraft={() => void clearDraft()}
        />

        <RichFormatBar
          category="gym"
          textareaRef={textareaRef}
          value={text}
          onChange={setText}
        />

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => handleRichTextareaKeyDown(e, text, setText)}
          placeholder="Sets, khana, neend, pain, energy..."
          aria-label="Body log text"
          style={{ fontFamily: "var(--room-body)" }}
          className="w-full flex-1 resize-none border-0 bg-transparent text-[16.5px] leading-[1.68] text-[#F2F0EA] placeholder:text-[#F2F0EA]/45 focus:outline-none"
        />

        {(isRecording || audio.length > 0 || photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#F2F0EA]/14 pt-4">
            {isRecording ? (
              <VoiceRecorderPanel
                category="gym"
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
                category="gym"
                audio={clip}
                onRemove={() =>
                  setAudio((prev) => prev.filter((item) => item.id !== clip.id))
                }
              />
            ))}

            {photos.map((photo) => (
              <div
                key={photo.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#F2F0EA]/16 bg-[#1C1B1A]/70 p-2"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded border-2 border-[#F2C200]/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 text-xs">
                    <p className="truncate font-semibold text-[#F2F0EA]">
                      {photo.label}
                    </p>
                    <p className="text-[#F2F0EA]/70">Tap to open photo</p>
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
                  className="flex h-8 w-8 items-center justify-center rounded text-[#F2F0EA]/75 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </GymShell>

      <DateStampSheet
        category="gym"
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

export function GymFeedCard({
  entry,
  onOpen,
}: {
  entry: MemoryEntry;
  onOpen: (entry: MemoryEntry) => void;
}) {
  const firstAudio = entry.audio[0];
  const firstPhoto = entry.photos[0];

  return (
    <article
      data-room="gym"
      onClick={() => onOpen(entry)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(entry);
        }
      }}
      className="gym-chalk-slab relative cursor-pointer overflow-hidden rounded-lg border border-[#F2F0EA]/14 border-l-[5px] border-l-[#F2C200] px-4 py-3.5 text-[var(--room-ink)] shadow-[0_12px_28px_rgba(0,0,0,0.5)] transition-transform active:scale-[0.985]"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="text-base tracking-wide text-[#F2C200] uppercase"
        >
          {formatShortStamp(entry.entryDate)} · {formatTimeLabel(entry.createdAt)}
        </span>
        <div className="flex items-center gap-2">
          <SyncBadge category="gym" status={entry.syncStatus} />
          <span className="text-[10px] font-bold tracking-[0.16em] text-[#F2F0EA]/70 uppercase">
            Body
          </span>
        </div>
      </div>

      {entry.text ? (
        <RichNoteText
          text={entry.text}
          compact
          style={{ fontFamily: "var(--room-body)" }}
          className="mt-2 text-[15.5px] leading-[1.6] text-[#F2F0EA]"
        />
      ) : null}

      {firstAudio ? (
        <div className="mt-3">
          <VoiceNoteRibbon category="gym" audio={firstAudio} compact />
        </div>
      ) : null}

      {firstPhoto ? (
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-12 w-14 shrink-0 overflow-hidden rounded border-2 border-[#F2C200]/65">
            <CachedPhotoImg
              photo={firstPhoto}
              className="h-full w-full object-cover"
            />
          </div>
          <span className="truncate text-xs text-[#F2F0EA]/78">
            {firstPhoto.label}
          </span>
        </div>
      ) : null}

      {entry.followUps.length > 0 ? (
        <div className="mt-3 flex items-center gap-1.5 border-t border-[#F2F0EA]/12 pt-2 text-xs text-[#F2F0EA]/80">
          <Flame className="h-3.5 w-3.5 text-[#F2C200]" />
          <span className="truncate">
            Baad mein ({entry.followUps.length}):{" "}
            {entry.followUps[entry.followUps.length - 1]?.text}
          </span>
        </div>
      ) : null}
    </article>
  );
}

export function GymEntryView({
  entry,
  onBack,
  onEdit,
  onDelete,
  onAddFollowUp,
}: {
  entry: MemoryEntry;
  onBack: () => void;
  onEdit: (entry: MemoryEntry) => void;
  onDelete: (entryId: string) => void;
  onAddFollowUp: (entryId: string, text: string) => void;
}) {
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoAttachment | null>(
    null
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.25 }}
      className="min-h-dvh"
    >
      <GymShell
        onBack={onBack}
        dateSubline={`${formatLongLetterDate(entry.entryDate)} · ${formatTimeLabel(entry.createdAt)}`}
        prompt={ROOMS.gym.prompt}
        headerRight={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="flex h-10 items-center gap-1.5 rounded-lg border-2 border-[#F2F0EA]/20 bg-[#2A2826] px-3 text-xs font-semibold text-[#F2F0EA]"
            >
              <Pencil className="h-3.5 w-3.5 text-[#F2C200]" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Move to trash"
              className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#F2F0EA]/20 bg-[#2A2826] text-[#F2F0EA]"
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
            className="text-[16.5px] leading-[1.7] text-[#F2F0EA]"
          />
        ) : (
          <p className="text-sm italic text-[#F2F0EA]/70">
            Voice ya photo log saved.
          </p>
        )}

        {(entry.audio.length > 0 || entry.photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#F2F0EA]/14 pt-4">
            {entry.audio.map((clip) => (
              <VoiceNoteRibbon key={clip.id} category="gym" audio={clip} />
            ))}
            {entry.photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="flex w-full items-center gap-3 rounded-lg border border-[#F2F0EA]/16 bg-[#1C1B1A]/70 p-2 text-left"
              >
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded border-2 border-[#F2C200]/70">
                  <CachedPhotoImg
                    photo={photo}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-xs">
                  <p className="truncate font-semibold text-[#F2F0EA]">
                    {photo.label}
                  </p>
                  <p className="text-[#F2F0EA]/70">Tap to open photo</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <FollowUpThread
          category="gym"
          entryId={entry.id}
          followUps={entry.followUps}
          onAddFollowUp={onAddFollowUp}
        />
      </GymShell>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
