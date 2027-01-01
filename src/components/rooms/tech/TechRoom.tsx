"use client";

import {
  ArrowLeft,
  CalendarDays,
  CheckSquare,
  ImagePlus,
  MessageSquarePlus,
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

function BlueprintCrosshairs() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 font-mono text-[10px] leading-none text-[#7FD1FF]/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 font-mono text-[10px] leading-none text-[#7FD1FF]/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 font-mono text-[10px] leading-none text-[#7FD1FF]/70"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 font-mono text-[10px] leading-none text-[#7FD1FF]/70"
      >
        +
      </span>
    </>
  );
}

interface TechShellProps {
  headerRight?: ReactNode;
  onBack: () => void;
  dateSubline: string;
  prompt: string;
  children: ReactNode;
  footer?: ReactNode;
  isSnapping?: boolean;
  bottomOffsetPx?: number;
}

function TechShell({
  headerRight,
  onBack,
  dateSubline,
  prompt,
  children,
  footer,
  isSnapping = false,
  bottomOffsetPx = 0,
}: TechShellProps) {
  return (
    <div
      data-room="tech"
      className="tech-blueprint-board relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip text-[var(--room-chrome-ink)]"
    >
      <header className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to feed"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#7FD1FF]/35 bg-[#143A5E]/90 text-[#EAF2FF] transition-transform active:scale-95"
        >
          <ArrowLeft className="h-4.5 w-4.5" strokeWidth={1.75} />
        </button>

        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="truncate text-xs font-medium tracking-[0.14em] text-[#EAF2FF] uppercase"
        >
          TECH // SPEC-01
        </span>

        <div className="flex shrink-0 justify-end">{headerRight}</div>
      </header>

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col px-3 pb-3">
        <motion.article
          animate={
            isSnapping
              ? { scale: 0.94, y: -12, opacity: 0 }
              : { scale: 1, y: 0, opacity: 1 }
          }
          transition={{ duration: 0.38, ease: [0.2, 0.9, 0.3, 1] }}
          className="tech-blueprint-sheet relative flex flex-1 flex-col overflow-hidden rounded-[6px] border border-[#7FD1FF]/40 text-[var(--room-ink)] shadow-[0_14px_36px_rgba(3,12,24,0.55)]"
        >
          <BlueprintCrosshairs />

          {/* Animated drafting trace overlay on save */}
          {isSnapping ? (
            <svg
              viewBox="0 0 400 600"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            >
              <motion.rect
                x="4"
                y="4"
                width="392"
                height="592"
                fill="none"
                stroke="#7FD1FF"
                strokeWidth="2.5"
                initial={{ pathLength: 0, opacity: 0.9 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.32, ease: "easeOut" }}
              />
            </svg>
          ) : null}

          {/* Left blueprint scale ticks + header spec bar */}
          <div className="relative z-10 flex flex-1">
            <div
              aria-hidden="true"
              className="flex w-5 shrink-0 flex-col justify-between border-r border-[#7FD1FF]/25 py-6 text-center font-mono text-[8px] text-[#7FD1FF]/55 select-none"
            >
              <span>00</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>

            <div className="flex flex-1 flex-col px-4 pt-4 pb-5">
              <div className="border-b border-[#7FD1FF]/25 pb-3">
                <p
                  style={{ fontFamily: "var(--room-display)" }}
                  className="text-[11px] tracking-wider text-[#EAF2FF]/75 uppercase"
                >
                  {dateSubline}
                </p>
                <h1
                  style={{ fontFamily: "var(--room-display)" }}
                  className="mt-1 text-xl leading-snug font-semibold text-[#EAF2FF]"
                >
                  <span className="text-[#7FD1FF]">{"// "}</span>
                  {prompt}
                </h1>
              </div>

              <div className="mt-4 flex flex-1 flex-col">{children}</div>
            </div>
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

interface TechWritingRoomProps {
  initialEntry?: MemoryEntry | null;
  onClose: () => void;
  onSave: (draft: RoomSavePayload) => void;
  footerActionLabel?: string;
  secondaryAction?: { label: string; onClick: () => void };
}

export function TechWritingRoom({
  initialEntry = null,
  onClose,
  onSave,
  footerActionLabel,
  secondaryAction,
}: TechWritingRoomProps) {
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
    category: "tech",
    initialEntry,
    onSave,
    hapticPattern: [12, 22, 12],
    saveDelayMs: 400,
  });

  const timeLabel = initialEntry
    ? formatTimeLabel(initialEntry.createdAt)
    : formatTimeLabel(new Date().toISOString());

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 14 }}
      transition={{ type: "spring", stiffness: 340, damping: 32 }}
      className="flex min-h-dvh flex-col"
    >
      <TechShell
        onBack={onClose}
        dateSubline={`${formatLongLetterDate(entryDate)} · ${timeLabel}`}
        prompt={ROOMS.tech.prompt}
        isSnapping={isSaving}
        bottomOffsetPx={keyboardOffset}
        headerRight={
          <div className="flex items-center gap-2">
            {secondaryAction ? (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                className="flex h-10 items-center rounded-md border border-[#7FD1FF]/35 bg-[#143A5E]/90 px-3 text-xs font-medium text-[#EAF2FF]"
              >
                {secondaryAction.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDateSheetOpen(true)}
              aria-label="Change entry date"
              style={{ fontFamily: "var(--room-display)" }}
              className="flex h-10 items-center gap-1.5 rounded-md border border-[#7FD1FF]/40 bg-[#143A5E]/90 px-3 text-xs font-medium text-[#EAF2FF]"
            >
              <CalendarDays className="h-3.5 w-3.5 text-[#7FD1FF]" />
              <span>{formatShortStamp(entryDate)}</span>
            </button>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#7FD1FF]/30 bg-[#0A1F36]/95 px-3 py-2.5 shadow-[0_-10px_28px_rgba(3,12,24,0.5)] backdrop-blur-sm">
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
                className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors ${
                  isRecording
                    ? "border-[#7FD1FF] bg-[#7FD1FF] text-[#0E2A47]"
                    : "border-[#7FD1FF]/30 bg-[#143A5E] text-[#EAF2FF]"
                }`}
              >
                <Mic className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#7FD1FF]/30 bg-[#143A5E] text-[#EAF2FF]"
              >
                <ImagePlus className="h-4.5 w-4.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isRecording || isCompressingPhotos}
              style={{ fontFamily: "var(--room-display)" }}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--room-btn-bg)] px-4 text-sm font-semibold text-[var(--room-btn-ink)] transition-transform active:scale-[0.98] disabled:opacity-55"
            >
              <CheckSquare className="h-4 w-4" />
              <span>
                {isSaving
                  ? "Snapping..."
                  : footerActionLabel ??
                    (initialEntry ? "Update Spec" : "Commit Spec")}
              </span>
            </button>
          </div>
        }
      >
        <DraftStatusBanner
          category="tech"
          hasRestoredDraft={hasRestoredDraft}
          isCompressingPhotos={isCompressingPhotos}
          onClearDraft={() => void clearDraft()}
        />

        <RichFormatBar
          category="tech"
          textareaRef={textareaRef}
          value={text}
          onChange={setText}
        />

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => handleRichTextareaKeyDown(e, text, setText)}
          placeholder="Notes, bugs, learnings, decisions..."
          aria-label="Tech note text"
          style={{ fontFamily: "var(--room-body)" }}
          className="w-full flex-1 resize-none border-0 bg-transparent text-[15.5px] leading-[1.7] text-[#EAF2FF] placeholder:text-[#EAF2FF]/45 focus:outline-none"
        />

        {(isRecording || audio.length > 0 || photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#7FD1FF]/25 pt-4">
            {isRecording ? (
              <VoiceRecorderPanel
                category="tech"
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
                category="tech"
                audio={clip}
                onRemove={() =>
                  setAudio((prev) => prev.filter((item) => item.id !== clip.id))
                }
              />
            ))}

            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex items-center justify-between gap-3 rounded-md border border-[#7FD1FF]/30 bg-[#0E2A47]/55 p-2"
              >
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-14 w-18 shrink-0 overflow-hidden rounded border border-[#7FD1FF]/45">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 text-xs">
                    <p
                      style={{ fontFamily: "var(--room-display)" }}
                      className="truncate text-[#7FD1FF]"
                    >
                      FIG 0{idx + 1} · {photo.label}
                    </p>
                    <p className="text-[#EAF2FF]/72">Tap to inspect frame</p>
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
                  className="flex h-8 w-8 items-center justify-center rounded text-[#EAF2FF]/75 hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </TechShell>

      <DateStampSheet
        category="tech"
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

export function TechFeedCard({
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
      data-room="tech"
      onClick={() => onOpen(entry)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(entry);
        }
      }}
      className="tech-blueprint-sheet relative cursor-pointer overflow-hidden rounded-[6px] border border-[#7FD1FF]/40 px-4 py-3.5 text-[var(--room-ink)] shadow-[0_10px_26px_rgba(3,12,24,0.5)] transition-transform active:scale-[0.985]"
    >
      <BlueprintCrosshairs />

      <div className="flex items-center justify-between gap-2 border-b border-[#7FD1FF]/22 pb-2">
        <span
          style={{ fontFamily: "var(--room-display)" }}
          className="text-[11px] tracking-wider text-[#7FD1FF] uppercase"
        >
          {formatShortStamp(entry.entryDate)} · {formatTimeLabel(entry.createdAt)}
        </span>
        <div className="flex items-center gap-2">
          <SyncBadge category="tech" status={entry.syncStatus} />
          <span
            style={{ fontFamily: "var(--room-display)" }}
            className="text-[10px] tracking-[0.14em] text-[#EAF2FF]/75 uppercase"
          >
            Tech &amp; Work
          </span>
        </div>
      </div>

      {entry.text ? (
        <RichNoteText
          text={entry.text}
          compact
          style={{ fontFamily: "var(--room-body)" }}
          className="mt-2.5 text-[14.5px] leading-[1.65] text-[#EAF2FF]"
        />
      ) : null}

      {firstAudio ? (
        <div className="mt-3">
          <VoiceNoteRibbon category="tech" audio={firstAudio} compact />
        </div>
      ) : null}

      {firstPhoto ? (
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-[#7FD1FF]/45">
            <CachedPhotoImg
              photo={firstPhoto}
              className="h-full w-full object-cover"
            />
          </div>
          <span
            style={{ fontFamily: "var(--room-display)" }}
            className="truncate text-xs text-[#EAF2FF]/80"
          >
            FIG · {firstPhoto.label}
          </span>
        </div>
      ) : null}

      {entry.followUps.length > 0 ? (
        <div className="mt-3 flex items-center gap-1.5 border-t border-[#7FD1FF]/20 pt-2 text-xs text-[#EAF2FF]/80">
          <MessageSquarePlus className="h-3.5 w-3.5 text-[#7FD1FF]" />
          <span className="truncate">
            Baad mein ({entry.followUps.length}):{" "}
            {entry.followUps[entry.followUps.length - 1]?.text}
          </span>
        </div>
      ) : null}
    </article>
  );
}

export function TechEntryView({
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
      <TechShell
        onBack={onBack}
        dateSubline={`${formatLongLetterDate(entry.entryDate)} · ${formatTimeLabel(entry.createdAt)}`}
        prompt={ROOMS.tech.prompt}
        headerRight={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className="flex h-10 items-center gap-1.5 rounded-md border border-[#7FD1FF]/35 bg-[#143A5E]/90 px-3 text-xs font-medium text-[#EAF2FF]"
            >
              <Pencil className="h-3.5 w-3.5 text-[#7FD1FF]" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              aria-label="Move to trash"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-[#7FD1FF]/35 bg-[#143A5E]/90 text-[#EAF2FF]"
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
            className="text-[15.5px] leading-[1.75] text-[#EAF2FF]"
          />
        ) : (
          <p className="text-sm italic text-[#EAF2FF]/70">
            Voice ya figure attachment saved.
          </p>
        )}

        {(entry.audio.length > 0 || entry.photos.length > 0) && (
          <div className="mt-5 space-y-3 border-t border-[#7FD1FF]/25 pt-4">
            {entry.audio.map((clip) => (
              <VoiceNoteRibbon key={clip.id} category="tech" audio={clip} />
            ))}
            {entry.photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="flex w-full items-center gap-3 rounded-md border border-[#7FD1FF]/30 bg-[#0E2A47]/55 p-2 text-left"
              >
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded border border-[#7FD1FF]/45">
                  <CachedPhotoImg
                    photo={photo}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-xs">
                  <p
                    style={{ fontFamily: "var(--room-display)" }}
                    className="truncate text-[#7FD1FF]"
                  >
                    FIG 0{idx + 1} · {photo.label}
                  </p>
                  <p className="text-[#EAF2FF]/72">Tap to inspect frame</p>
                </div>
              </button>
            ))}
          </div>
        )}

        <FollowUpThread
          category="tech"
          entryId={entry.id}
          followUps={entry.followUps}
          onAddFollowUp={onAddFollowUp}
        />
      </TechShell>

      <PhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
