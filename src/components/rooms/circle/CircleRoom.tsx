"use client";

import {
  ArrowLeft,
  CalendarDays,
  Check,
  ImagePlus,
  Mic,
  Pencil,
  Trash2,
  Users,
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

function AlbumTapeCorners() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -left-4 h-6 w-14 -rotate-35 bg-[#FFB347]/55 shadow-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 -right-4 h-6 w-14 rotate-35 bg-[#FFB347]/55 shadow-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 -left-4 h-6 w-14 rotate-35 bg-[#FFB347]/45 shadow-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -bottom-2 h-6 w-14 -rotate-35 bg-[#FFB347]/45 shadow-sm"
      />
    </>
  );
}

interface CircleShellProps {
  headerRight?: ReactNode;
  onBack: () => void;
  dateSubline: string;
  prompt: string;
  children: ReactNode;
  footer?: ReactNode;
  isSliding?: boolean;
  bottomOffsetPx?: number;
}

function CircleShell({
  headerRight,
  onBack,
  dateSubline,
  prompt,
  children,
  footer,
  isSliding = false,
  bottomOffsetPx = 0,
}: CircleShellProps) {
  return (
    <div
      data-room="circle"
      className="circle-album-cloth relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip text-[var(--room-chrome-ink)]"
    >
      <header className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to feed"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FBF7EC]/25 bg-[#23473D]/80 text-[#FBF7EC] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={1.75} />
        </button>

        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="truncate text-lg font-semibold text-[#FBF7EC]"
        >
          Circle · Album
        </span>

        <div className="flex shrink-0 justify-end">{headerRight}</div>
      </header>

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col px-3.5 pb-3">
        <motion.article
          animate={
            isSliding
              ? { x: 26, y: 12, rotate: -1.5, opacity: 0 }
              : { x: 0, y: 0, rotate: 0, opacity: 1 }
          }
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="circle-cream-print relative flex flex-1 flex-col overflow-hidden rounded-[8px] border-[6px] border-white px-5 pt-5 pb-5 text-[var(--room-ink)] shadow-[0_16px_36px_rgba(12,30,24,0.42)]"
        >
          <AlbumTapeCorners />

          <div className="relative z-10 border-b border-[#22312C]/12 pb-3">
            <p className="text-xs font-medium text-[#22312C]/72">
              {dateSubline}
            </p>
            <h1
              style={{ fontFamily: "var(--room-display)" }}
              className="mt-1 text-[26px] leading-[1.15] font-semibold text-[#22312C]"
            >
              {prompt}
            </h1>
          </div>

          <div className="relative z-10 mt-4 flex flex-1 flex-col">
            {children}
          </div>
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

export function CircleWritingRoom({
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
    category: "circle",
    initialEntry,
    onSave,
    hapticPattern: 20,
    saveDelayMs: 410,
  });

  const timeLabel = initialEntry
    ? formatTimeLabel(initialEntry.createdAt)
    : formatTimeLabel(new Date().toISOString());

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 14 }}
      transition={{ type: "spring", stiffness: 310, damping: 29 }}
      className="flex min-h-dvh flex-col"
    >
      <CircleShell
        onBack={onClose}
        dateSubline={`${formatLongLetterDate(entryDate)} · ${timeLabel}`}
        prompt={ROOMS.circle.prompt}
        isSliding={isSaving}
        bottomOffsetPx={keyboardOffset}
        headerRight={
          <div className="flex items-center gap-2">
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex h-10 items-center rounded-full border border-[#FBF7EC]/25 bg-[#23473D]/80 px-3 text-xs font-medium text-[#FBF7EC]"
              >
                {secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDateSheetOpen(true)}
              aria-label="Change entry date"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#FBF7EC]/25 bg-[#23473D]/80 px-3 text-xs font-medium text-[#FBF7EC]"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>{formatShortStamp(entryDate)}</span>
            </button>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#FBF7EC]/18 bg-[#1F4037]/95 px-3 py-2.5 shadow-[0_-10px_28px_rgba(12,30,24,0.45)] backdrop-blur-sm">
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
                className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                  isRecording
                    ? "border-[#FFB347] bg-[#FFB347] text-[#22312C]"
                    : "border-[#FBF7EC]/20 bg-[#2F5D50] text-[#FBF7EC]"
                }`}
              >
                <Mic className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FBF7EC]/20 bg-[#2F5D50] text-[#FBF7EC]"
              >
                <ImagePlus className="h-4.5 w-4.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isRecording || isCompressingPhotos}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--room-btn-bg)] px-5 text-sm font-semibold text-[var(--room-btn-ink)] transition-transform active:scale-[0.98] disabled:opacity-55"
            >
              <Check className="h-4 w-4" />
              <span>
                {isSaving
                  ? "Rakh rahe hain..."
                  : footerActionLabel ??
                    (initialEntry ? "Update Album" : "Album mein rakho")}
              </span>
            </button>
          </div>
        }
      >
        <DraftStatusBanner
          category="circle"
          hasRestoredDraft={hasRestoredDraft}
          isCompressingPhotos={isCompressingPhotos}
          onClearDraft={() => void clearDraft()}
        />

        <RichFormatBar
          category="circle"
          textareaRef={textareaRef}
          value={text}
          onChange={setText}
        />

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => handleRichTextareaKeyDown(e, text, setText)}
          placeholder="Ghar, dost, koi mazedar kissa ya baat..."
          aria-label="Friends and family memory text"
          style={{ fontFamily: "var(--room-body)" }}
          className="w-full flex-1 resize-none border-0 bg-transparent text-[16.5px] leading-[1.72] text-[#22312C] placeholder:text-[#22312C]/45 focus:outline-none"
        />

        {(isRecording || audio.length > 0 || photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#22312C]/12 pt-4">
            {isRecording ? (
              <VoiceRecorderPanel
                category="circle"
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
                category="circle"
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
                  <div className="relative w-20 shrink-0 rotate-1 rounded-[3px] bg-white p-1.5 pb-3 shadow-[0_4px_12px_rgba(34,49,44,0.18)]">
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 left-2 h-2.5 w-6 -rotate-6 bg-[#FFB347]/60"
                    />
                    <div className="aspect-[4/3] overflow-hidden rounded-[2px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={photo.label}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="min-w-0 text-xs text-[#22312C]/78">
                    <p className="truncate font-semibold text-[#22312C]">
                      {photo.label}
                    </p>
                    <p>Tap print to view full size</p>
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
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#22312C]/75 hover:bg-[#22312C]/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </CircleShell>

      <DateStampSheet
        category="circle"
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

export function CircleFeedCard({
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
      data-room="circle"
      onClick={() => onOpen(entry)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(entry);
        }
      }}
      className="circle-cream-print relative cursor-pointer overflow-hidden rounded-[8px] border-[5px] border-white px-4 py-3.5 text-[var(--room-ink)] shadow-[0_10px_26px_rgba(8,14,12,0.45)] transition-transform active:scale-[0.985]"
    >
      <AlbumTapeCorners />

      <div className="relative z-10 flex items-baseline justify-between gap-2 border-b border-[#22312C]/10 pb-2">
        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="text-xs font-semibold text-[#22312C]/75"
        >
          {formatLongLetterDate(entry.entryDate)} · {formatTimeLabel(entry.createdAt)}
        </span>
        <div className="flex items-center gap-2">
          <SyncBadge category="circle" status={entry.syncStatus} />
          <span className="text-[10px] font-semibold tracking-[0.14em] text-[#22312C]/70 uppercase">
            Circle
          </span>
        </div>
      </div>

      {firstPhoto ? (
        <div className="relative z-10 mt-3 overflow-hidden rounded-[4px] border-4 border-white shadow-[0_4px_12px_rgba(34,49,44,0.16)]">
          <CachedPhotoImg
            photo={firstPhoto}
            className="h-36 w-full object-cover"
          />
        </div>
      ) : null}

      {entry.text ? (
        <RichNoteText
          text={entry.text}
          compact
          style={{ fontFamily: "var(--room-body)" }}
          className="relative z-10 mt-2.5 text-[15.5px] leading-[1.64] text-[#22312C]"
        />
      ) : null}

      {firstAudio ? (
        <div className="relative z-10 mt-3">
          <VoiceNoteRibbon category="circle" audio={firstAudio} compact />
        </div>
      ) : null}

      {entry.followUps.length > 0 ? (
        <div className="relative z-10 mt-3 flex items-center gap-1.5 border-t border-[#22312C]/10 pt-2 text-xs text-[#22312C]/80">
          <Users className="h-3.5 w-3.5" />
          <span className="truncate">
            Baad mein ({entry.followUps.length}):{" "}
            {entry.followUps[entry.followUps.length - 1]?.text}
          </span>
        </div>
      ) : null}
    </article>
  );
}

export function CircleEntryView({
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
      <CircleShell
        onBack={onBack}
        dateSubline={`${formatLongLetterDate(entry.entryDate)} · ${formatTimeLabel(entry.createdAt)}`}
        prompt={ROOMS.circle.prompt}
        headerRight={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#FBF7EC]/25 bg-[#23473D]/80 px-3 text-xs font-medium text-[#FBF7EC]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Move to trash"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FBF7EC]/25 bg-[#23473D]/80 text-[#FBF7EC]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        }
      >
        {entry.photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setLightboxPhoto(photo)}
            className="mb-4 block w-full overflow-hidden rounded-[4px] border-4 border-white text-left shadow-[0_6px_16px_rgba(34,49,44,0.16)]"
          >
            <CachedPhotoImg
              photo={photo}
              className="max-h-56 w-full object-cover"
            />
          </button>
        ))}

        {entry.text ? (
          <RichNoteText
            text={entry.text}
            style={{ fontFamily: "var(--room-body)" }}
            className="text-[16.5px] leading-[1.75] text-[#22312C]"
          />
        ) : null}

        {entry.audio.length > 0 ? (
          <div className="mt-5 space-y-3 border-t border-[#22312C]/12 pt-4">
            {entry.audio.map((clip) => (
              <VoiceNoteRibbon key={clip.id} category="circle" audio={clip} />
            ))}
          </div>
        ) : null}

        <FollowUpThread
          category="circle"
          entryId={entry.id}
          followUps={entry.followUps}
          onAddFollowUp={onAddFollowUp}
        />
      </CircleShell>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
