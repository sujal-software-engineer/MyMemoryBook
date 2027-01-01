"use client";

import {
  ArrowLeft,
  CalendarDays,
  Compass,
  ImagePlus,
  Mic,
  Pencil,
  Send,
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

function PostcardStampAndPostmark({
  dateLabel,
  stamping = false,
}: {
  dateLabel: string;
  stamping?: boolean;
}) {
  return (
    <div className="relative flex items-center gap-2 select-none">
      {/* Circular ink postmark cancellation with wavy lines */}
      <motion.div
        animate={
          stamping
            ? { scale: [1.6, 0.92, 1], opacity: 1 }
            : { scale: 1, opacity: 0.85 }
        }
        transition={{ duration: 0.28 }}
        className="flex items-center"
      >
        <svg
          viewBox="0 0 88 46"
          className="h-11 w-20 text-[#12343B]"
          aria-hidden="true"
        >
          <path
            d="M4 13 Q14 8 24 13 T44 13 M4 22 Q14 17 24 22 T44 22 M4 31 Q14 26 24 31 T44 31"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.3"
          />
          <circle
            cx="63"
            cy="23"
            r="18"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <circle
            cx="63"
            cy="23"
            r="13.5"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          <text
            x="63"
            y="25"
            textAnchor="middle"
            fill="currentColor"
            fontSize="7.5"
            fontWeight="700"
            letterSpacing="0.5"
          >
            {dateLabel.toUpperCase()}
          </text>
        </svg>
      </motion.div>

      {/* Perforated #E4572E postage stamp (shape/mark only) */}
      <div
        aria-hidden="true"
        className="flex h-12 w-10 items-center justify-center rounded-[3px] border-2 border-dashed border-[#E4572E]/85 bg-[#E4572E] p-1 shadow-sm"
      >
        <Compass className="h-5 w-5 text-white" strokeWidth={1.75} />
      </div>
    </div>
  );
}

interface WanderShellProps {
  headerRight?: ReactNode;
  onBack: () => void;
  dateShort: string;
  dateSubline: string;
  prompt: string;
  children: ReactNode;
  footer?: ReactNode;
  isFlipping?: boolean;
  bottomOffsetPx?: number;
}

function WanderShell({
  headerRight,
  onBack,
  dateShort,
  dateSubline,
  prompt,
  children,
  footer,
  isFlipping = false,
  bottomOffsetPx = 0,
}: WanderShellProps) {
  return (
    <div
      data-room="wander"
      className="wander-sky-backdrop relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip text-[var(--room-chrome-ink)]"
    >
      <header className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to feed"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#12343B]/20 bg-white/75 text-[#12343B] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={1.75} />
        </button>

        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="truncate text-lg font-medium italic text-[#12343B]"
        >
          Wander · Postcard
        </span>

        <div className="flex shrink-0 justify-end">{headerRight}</div>
      </header>

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col px-3 pb-3">
        <motion.article
          animate={
            isFlipping
              ? { scaleX: [1, 0.9, 0.08], y: [0, -6, -16], opacity: [1, 0.9, 0] }
              : { scaleX: 1, y: 0, opacity: 1 }
          }
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex flex-1 flex-col overflow-hidden rounded-[12px] border border-[#12343B]/14 bg-white text-[var(--room-ink)] shadow-[0_14px_34px_rgba(18,52,59,0.16)]"
        >
          {/* Classic airmail stripe along top edge */}
          <div aria-hidden="true" className="wander-airmail-edge h-1.5 w-full" />

          <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
            <div className="flex items-start justify-between gap-2 border-b border-[#12343B]/12 pb-3.5">
              <div className="min-w-0 pt-0.5">
                <p className="text-xs font-medium text-[#12343B]/72">
                  {dateSubline}
                </p>
                <h1
                  style={{ fontFamily: "var(--room-display)" }}
                  className="mt-1 text-[25px] leading-[1.15] font-medium text-[#12343B]"
                >
                  {prompt}
                </h1>
              </div>

              <PostcardStampAndPostmark
                dateLabel={dateShort}
                stamping={isFlipping}
              />
            </div>

            <div className="mt-4 flex flex-1 flex-col">{children}</div>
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

export function WanderWritingRoom({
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
    category: "wander",
    initialEntry,
    onSave,
    hapticPattern: [15, 20, 35],
    saveDelayMs: 450,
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
      <WanderShell
        onBack={onClose}
        dateShort={formatShortStamp(entryDate)}
        dateSubline={`${formatLongLetterDate(entryDate)} · ${timeLabel}`}
        prompt={ROOMS.wander.prompt}
        isFlipping={isSaving}
        bottomOffsetPx={keyboardOffset}
        headerRight={
          <div className="flex items-center gap-2">
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex h-10 items-center rounded-full border border-[#12343B]/20 bg-white/80 px-3 text-xs font-medium text-[#12343B]"
              >
                {secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDateSheetOpen(true)}
              aria-label="Change entry date"
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#12343B]/20 bg-white/80 px-3 text-xs font-medium text-[#12343B]"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              <span>{formatShortStamp(entryDate)}</span>
            </button>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#12343B]/14 bg-white/95 px-3 py-2.5 shadow-[0_-10px_28px_rgba(18,52,59,0.16)] backdrop-blur-sm">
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
                    ? "border-[#B23F1C] bg-[#B23F1C] text-white"
                    : "border-[#12343B]/20 bg-[#CFE8EA]/60 text-[#12343B]"
                }`}
              >
                <Mic className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#12343B]/20 bg-[#CFE8EA]/60 text-[#12343B]"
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
              <Send className="h-4 w-4" />
              <span>
                {isSaving
                  ? "Stamping..."
                  : footerActionLabel ??
                    (initialEntry ? "Update Postcard" : "Stamp & Save")}
              </span>
            </button>
          </div>
        }
      >
        <DraftStatusBanner
          category="wander"
          hasRestoredDraft={hasRestoredDraft}
          isCompressingPhotos={isCompressingPhotos}
          onClearDraft={() => void clearDraft()}
        />

        <RichFormatBar
          category="wander"
          textareaRef={textareaRef}
          value={text}
          onChange={setText}
        />

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => handleRichTextareaKeyDown(e, text, setText)}
          placeholder="Raasta, naye log, thakan ya sukoon..."
          aria-label="Postcard text"
          style={{ fontFamily: "var(--room-body)" }}
          className="w-full flex-1 resize-none border-0 bg-transparent text-[16px] leading-[1.72] text-[#12343B] placeholder:text-[#12343B]/45 focus:outline-none"
        />

        {(isRecording || audio.length > 0 || photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#12343B]/12 pt-4">
            {isRecording ? (
              <VoiceRecorderPanel
                category="wander"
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
                category="wander"
                audio={clip}
                onRemove={() =>
                  setAudio((prev) => prev.filter((item) => item.id !== clip.id))
                }
              />
            ))}

            {photos.map((photo) => (
              <div
                key={photo.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#12343B]/14 bg-[#CFE8EA]/35 p-2"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-14 w-18 shrink-0 overflow-hidden rounded border-2 border-white shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 text-xs text-[#12343B]/80">
                    <p className="truncate font-semibold text-[#12343B]">
                      {photo.label}
                    </p>
                    <p>Tap postcard snap to view</p>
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
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#12343B]/75 hover:bg-[#12343B]/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </WanderShell>

      <DateStampSheet
        category="wander"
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

export function WanderFeedCard({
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
      data-room="wander"
      onClick={() => onOpen(entry)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(entry);
        }
      }}
      className="relative cursor-pointer overflow-hidden rounded-[12px] border border-[#12343B]/14 bg-white text-[var(--room-ink)] shadow-[0_10px_26px_rgba(12,24,28,0.35)] transition-transform active:scale-[0.985]"
    >
      <div aria-hidden="true" className="wander-airmail-edge h-1.5 w-full" />

      <div className="px-4 pt-3 pb-4">
        <div className="flex items-start justify-between gap-2 border-b border-[#12343B]/10 pb-2">
          <div>
            <span className="text-xs font-medium text-[#12343B]/75">
              {formatLongLetterDate(entry.entryDate)} ·{" "}
              {formatTimeLabel(entry.createdAt)}
            </span>
            <div className="flex items-center gap-2">
              <p
                style={{ fontFamily: "var(--room-display)" }}
                className="text-sm font-medium italic text-[#12343B]"
              >
                Travel &amp; Mind
              </p>
              <SyncBadge category="wander" status={entry.syncStatus} />
            </div>
          </div>
          <PostcardStampAndPostmark
            dateLabel={formatShortStamp(entry.entryDate)}
          />
        </div>

        {entry.text ? (
          <RichNoteText
            text={entry.text}
            compact
            style={{ fontFamily: "var(--room-body)" }}
            className="mt-2.5 text-[15px] leading-[1.64] text-[#12343B]"
          />
        ) : null}

        {firstAudio ? (
          <div className="mt-3">
            <VoiceNoteRibbon category="wander" audio={firstAudio} compact />
          </div>
        ) : null}

        {firstPhoto ? (
          <div className="mt-3 flex items-center gap-2.5">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-[#12343B]/15">
              <CachedPhotoImg
                photo={firstPhoto}
                className="h-full w-full object-cover"
              />
            </div>
            <span className="truncate text-xs text-[#12343B]/75">
              {firstPhoto.label}
            </span>
          </div>
        ) : null}

        {entry.followUps.length > 0 ? (
          <div className="mt-3 flex items-center gap-1.5 border-t border-[#12343B]/10 pt-2 text-xs text-[#12343B]/80">
            <Compass className="h-3.5 w-3.5" />
            <span className="truncate">
              Baad mein ({entry.followUps.length}):{" "}
              {entry.followUps[entry.followUps.length - 1]?.text}
            </span>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function WanderEntryView({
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
      <WanderShell
        onBack={onBack}
        dateShort={formatShortStamp(entry.entryDate)}
        dateSubline={`${formatLongLetterDate(entry.entryDate)} · ${formatTimeLabel(entry.createdAt)}`}
        prompt={ROOMS.wander.prompt}
        headerRight={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#12343B]/20 bg-white/80 px-3 text-xs font-medium text-[#12343B]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Move to trash"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#12343B]/20 bg-white/80 text-[#12343B]"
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
            className="text-[16px] leading-[1.75] text-[#12343B]"
          />
        ) : null}

        {(entry.audio.length > 0 || entry.photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#12343B]/12 pt-4">
            {entry.audio.map((clip) => (
              <VoiceNoteRibbon key={clip.id} category="wander" audio={clip} />
            ))}
            {entry.photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#12343B]/14 bg-[#CFE8EA]/35 p-2 text-left"
              >
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded border-2 border-white shadow-sm">
                  <CachedPhotoImg
                    photo={photo}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-xs text-[#12343B]/80">
                  <p className="truncate font-semibold text-[#12343B]">
                    {photo.label}
                  </p>
                  <p>Tap to open photo</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <FollowUpThread
          category="wander"
          entryId={entry.id}
          followUps={entry.followUps}
          onAddFollowUp={onAddFollowUp}
        />
      </WanderShell>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
