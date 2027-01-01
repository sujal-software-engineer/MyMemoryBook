"use client";

import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useVisualViewportOffset } from "@/hooks/useVisualViewportOffset";
import { vibrateLight } from "@/lib/audio-recorder";
import { getTodayIstString } from "@/lib/date-utils";
import {
  deleteDraftRow,
  getDraftId,
  loadHydratedDraft,
  saveDraftRow,
  saveMediaBlob,
  toStoredAudioRefs,
  toStoredPhotoRefs,
} from "@/lib/db";
import { compressAndStripExif } from "@/lib/image-compression";
import type {
  AudioAttachment,
  CategoryKey,
  MemoryEntry,
  PhotoAttachment,
} from "@/types/memory";

export interface RoomSavePayload {
  id?: string;
  draftId: string;
  entryDate: string;
  text: string;
  audio: AudioAttachment[];
  photos: PhotoAttachment[];
}

interface UseRoomComposerOptions {
  category: CategoryKey;
  initialEntry?: MemoryEntry | null;
  onSave: (draft: RoomSavePayload) => void;
  hapticPattern?: number | number[];
  saveDelayMs?: number;
}

export function useRoomComposer({
  category,
  initialEntry = null,
  onSave,
  hapticPattern = [16, 30, 20],
  saveDelayMs = 440,
}: UseRoomComposerOptions) {
  const draftId = getDraftId(category, initialEntry?.id ?? null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hydratedRef = useRef(false);
  const textDebounceRef = useRef<number | null>(null);

  const [entryDate, setEntryDate] = useState(
    initialEntry?.entryDate ?? getTodayIstString()
  );
  const [text, setText] = useState(initialEntry?.text ?? "");
  const [audio, setAudio] = useState<AudioAttachment[]>(
    initialEntry?.audio ?? []
  );
  const [photos, setPhotos] = useState<PhotoAttachment[]>(
    initialEntry?.photos ?? []
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isCompressingPhotos, setIsCompressingPhotos] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoAttachment | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const keyboardOffset = useVisualViewportOffset();

  const latestSnapshotRef = useRef({
    entryDate,
    text,
    audio,
    photos,
  });

  useEffect(() => {
    latestSnapshotRef.current = { entryDate, text, audio, photos };
  }, [entryDate, text, audio, photos]);

  // Load any saved Dexie draft for this room/entry on mount
  useEffect(() => {
    let cancelled = false;
    hydratedRef.current = false;

    async function loadDraft() {
      try {
        const draft = await loadHydratedDraft(draftId);
        if (cancelled) return;
        if (draft) {
          setEntryDate(draft.entryDate);
          setText(draft.text);
          setAudio(draft.audio);
          setPhotos(draft.photos);
          if (
            draft.text.trim().length > 0 ||
            draft.audio.length > 0 ||
            draft.photos.length > 0
          ) {
            setHasRestoredDraft(true);
          }
        }
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
        }
      }
    }

    void loadDraft();
    return () => {
      cancelled = true;
    };
  }, [draftId]);

  const persistSnapshotNow = useCallback(
    async (snap = latestSnapshotRef.current) => {
      if (!hydratedRef.current) return;
      await saveDraftRow({
        id: draftId,
        category,
        editEntryId: initialEntry?.id ?? null,
        entryDate: snap.entryDate,
        text: snap.text,
        audio: toStoredAudioRefs(snap.audio),
        photos: toStoredPhotoRefs(snap.photos),
        updatedAt: Date.now(),
      });
    },
    [category, draftId, initialEntry?.id]
  );

  // Debounced text auto-save (~500 ms after typing stops)
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (textDebounceRef.current !== null) {
      window.clearTimeout(textDebounceRef.current);
    }
    textDebounceRef.current = window.setTimeout(() => {
      textDebounceRef.current = null;
      void persistSnapshotNow();
    }, 500);

    return () => {
      if (textDebounceRef.current !== null) {
        window.clearTimeout(textDebounceRef.current);
      }
    };
  }, [text, persistSnapshotNow]);

  // Immediate draft save when date, audio, or photos change
  useEffect(() => {
    if (!hydratedRef.current) return;
    void persistSnapshotNow();
  }, [entryDate, audio, photos, persistSnapshotNow]);

  // Flush any pending text draft if app goes to background or closes
  useEffect(() => {
    const flushOnHide = () => {
      if (textDebounceRef.current !== null) {
        window.clearTimeout(textDebounceRef.current);
        textDebounceRef.current = null;
      }
      void persistSnapshotNow();
    };
    const handleVis = () => {
      if (document.visibilityState === "hidden") flushOnHide();
    };
    document.addEventListener("visibilitychange", handleVis);
    window.addEventListener("pagehide", flushOnHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVis);
      window.removeEventListener("pagehide", flushOnHide);
    };
  }, [persistSnapshotNow]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(145, el.scrollHeight)}px`;
  }, [text]);

  const handlePhotoPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const picked = Array.from(files);
    e.target.value = "";
    setIsCompressingPhotos(true);

    try {
      const processed: PhotoAttachment[] = [];
      for (const file of picked) {
        const result = await compressAndStripExif(file);
        const id = `pho-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const url = await saveMediaBlob({
          id,
          kind: "image",
          mime: result.mime,
          blob: result.blob,
        });
        processed.push({
          id,
          url,
          label: result.label,
          size: result.size,
          width: result.width,
          height: result.height,
        });
      }
      setPhotos((prev) => [...prev, ...processed]);
    } catch {
      toast("Photo process nahi ho payi — dobara try karo.");
    } finally {
      setIsCompressingPhotos(false);
    }
  };

  const clearDraft = async () => {
    if (textDebounceRef.current !== null) {
      window.clearTimeout(textDebounceRef.current);
      textDebounceRef.current = null;
    }
    await deleteDraftRow(draftId);
    setEntryDate(initialEntry?.entryDate ?? getTodayIstString());
    setText(initialEntry?.text ?? "");
    setAudio(initialEntry?.audio ?? []);
    setPhotos(initialEntry?.photos ?? []);
    setHasRestoredDraft(false);
    toast("Draft saaf kar diya.");
  };

  const handleSave = () => {
    if (isSaving || isRecording || isCompressingPhotos) return;
    const trimmed = text.trim();
    if (!trimmed && audio.length === 0 && photos.length === 0) {
      toast("Kuch likho, bolo ya photo jodo pehle.");
      return;
    }

    if (textDebounceRef.current !== null) {
      window.clearTimeout(textDebounceRef.current);
      textDebounceRef.current = null;
    }

    setIsSaving(true);
    vibrateLight(hapticPattern);

    window.setTimeout(() => {
      onSave({
        id: initialEntry?.id,
        draftId,
        entryDate,
        text: trimmed,
        audio,
        photos,
      });
    }, saveDelayMs);
  };

  return {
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
  };
}
