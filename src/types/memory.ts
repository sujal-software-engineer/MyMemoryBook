export type CategoryKey = "tech" | "gym" | "love" | "circle" | "wander";

export type EntrySyncStatus = "local" | "pending" | "synced" | "error";

export interface AudioAttachment {
  id: string;
  url: string;
  key?: string;
  mime: string;
  size?: number;
  durationSec: number;
  peaks: number[];
  createdAt: string;
  inlineDataUrl?: string;
}

export interface PhotoAttachment {
  id: string;
  url: string;
  key?: string;
  label: string;
  size?: number;
  width: number;
  height: number;
  inlineDataUrl?: string;
}

export interface FollowUpItem {
  id: string;
  createdAt: string;
  entryDate: string;
  text: string;
}

export interface MemoryEntry {
  id: string;
  category: CategoryKey;
  entryDate: string; // YYYY-MM-DD in Asia/Kolkata
  createdAt: string; // ISO string
  updatedAt: string;
  deletedAt: string | null;
  text: string;
  audio: AudioAttachment[];
  photos: PhotoAttachment[];
  followUps: FollowUpItem[];
  usDinLabel?: string;
  syncStatus?: EntrySyncStatus;
}

export type DateRangeFilter = "all" | "today" | "week" | "month";

export interface FeedFilterState {
  category: CategoryKey | "all";
  dateRange: DateRangeFilter;
}
