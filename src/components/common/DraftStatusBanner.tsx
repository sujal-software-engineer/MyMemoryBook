"use client";

import { RotateCcw } from "lucide-react";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { CategoryKey } from "@/types/memory";

interface DraftStatusBannerProps {
  category: CategoryKey;
  hasRestoredDraft: boolean;
  isCompressingPhotos: boolean;
  onClearDraft: () => void;
}

export function DraftStatusBanner({
  category,
  hasRestoredDraft,
  isCompressingPhotos,
  onClearDraft,
}: DraftStatusBannerProps) {
  if (!hasRestoredDraft && !isCompressingPhotos) return null;

  const theme = ROOM_SURFACE_THEMES[category];

  return (
    <div
      style={{
        backgroundColor: theme.mediaCardBg,
        borderColor: theme.mediaCardBorder,
        color: theme.mediaMutedInk,
      }}
      className="mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11.5px]"
    >
      <span>
        {isCompressingPhotos
          ? "Photo resize aur EXIF clean ho raha hai..."
          : "Adhoora draft wapas aa gaya"}
      </span>
      {hasRestoredDraft && !isCompressingPhotos ? (
        <button
          type="button"
          onClick={onClearDraft}
          style={{ color: theme.mediaPrimaryInk }}
          className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Saaf karo</span>
        </button>
      ) : null}
    </div>
  );
}
