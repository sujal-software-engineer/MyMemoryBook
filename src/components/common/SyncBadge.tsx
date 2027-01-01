"use client";

import { CloudUpload } from "lucide-react";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { CategoryKey, EntrySyncStatus } from "@/types/memory";

interface SyncBadgeProps {
  category: CategoryKey;
  status?: EntrySyncStatus;
}

export function SyncBadge({ category, status }: SyncBadgeProps) {
  if (status !== "pending") return null;
  const theme = ROOM_SURFACE_THEMES[category];

  return (
    <span
      style={{ color: theme.mediaMutedInk }}
      className="inline-flex items-center gap-1 text-[10.5px] font-medium"
    >
      <CloudUpload className="h-3 w-3" />
      <span>sync ho raha hai</span>
    </span>
  );
}
