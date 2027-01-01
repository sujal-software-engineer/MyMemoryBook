import Dexie, { type Table } from "dexie";
import { downsamplePeaks } from "@/lib/audio-recorder";
import { createClientUuid } from "@/lib/client-id";
import { getTodayIstString, TRASH_RETENTION_MS } from "@/lib/date-utils";
import { getOrCreateMediaUrl, revokeMediaUrl } from "@/lib/media-url-cache";
import type {
  AudioAttachment,
  CategoryKey,
  EntrySyncStatus,
  FollowUpItem,
  MemoryEntry,
  PhotoAttachment,
} from "@/types/memory";

export interface StoredAudioRef {
  id: string;
  key?: string;
  mime: string;
  size: number;
  durationSec: number;
  peaks: number[];
  createdAt: string;
  inlineDataUrl?: string;
}

export interface StoredPhotoRef {
  id: string;
  key?: string;
  label: string;
  size: number;
  width: number;
  height: number;
  inlineDataUrl?: string;
}

export interface StoredEntryRow {
  id: string;
  category: CategoryKey;
  entryDate: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  text: string;
  audio: StoredAudioRef[];
  photos: StoredPhotoRef[];
  followUps: FollowUpItem[];
  usDinLabel?: string;
  syncStatus?: EntrySyncStatus;
}

export interface StoredMediaBlobRow {
  id: string;
  kind: "audio" | "image";
  mime: string;
  size: number;
  blob: Blob;
  createdAt: string;
  uploadedKey?: string;
}

export interface StoredDraftRow {
  id: string;
  category: CategoryKey;
  editEntryId: string | null;
  entryDate: string;
  text: string;
  audio: StoredAudioRef[];
  photos: StoredPhotoRef[];
  updatedAt: number;
}

export interface RecordingSessionRow {
  id: string;
  draftId: string;
  category: CategoryKey;
  editEntryId: string | null;
  mime: string;
  startedAt: number;
  updatedAt: number;
  latestPeaks: number[];
  status: "recording" | "finalized";
}

export interface RecordingChunkRow {
  id: string;
  sessionId: string;
  seq: number;
  blob: Blob;
  createdAt: number;
}

export type OutboxActionKind =
  | "create-entry"
  | "update-entry"
  | "delete-entry"
  | "restore-entry"
  | "add-followup"
  | "purge-entry";

export interface OutboxJobRow {
  id: string;
  kind: OutboxActionKind;
  entryId: string;
  followupId?: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

export interface MetaRow {
  key: string;
  value: string;
}

export interface HydratedDraft {
  id: string;
  category: CategoryKey;
  editEntryId: string | null;
  entryDate: string;
  text: string;
  audio: AudioAttachment[];
  photos: PhotoAttachment[];
  updatedAt: number;
}

export interface RecoverableRecording {
  sessionId: string;
  draftId: string;
  category: CategoryKey;
  editEntryId: string | null;
  startedAt: number;
  chunkCount: number;
  estimatedSec: number;
}

class MyMemoryBookDB extends Dexie {
  entries!: Table<StoredEntryRow, string>;
  mediaBlobs!: Table<StoredMediaBlobRow, string>;
  drafts!: Table<StoredDraftRow, string>;
  recordingSessions!: Table<RecordingSessionRow, string>;
  recordingChunks!: Table<RecordingChunkRow, string>;
  outbox!: Table<OutboxJobRow, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super("mymemorybook-db");
    this.version(1).stores({
      entries: "id, category, entryDate, updatedAt, deletedAt",
      mediaBlobs: "id, kind, createdAt",
      drafts: "id, category, updatedAt",
      recordingSessions: "id, draftId, category, startedAt, status",
      recordingChunks: "id, sessionId, seq",
      meta: "key",
    });
    this.version(2).stores({
      entries: "id, category, entryDate, updatedAt, deletedAt, syncStatus",
      mediaBlobs: "id, kind, createdAt, uploadedKey",
      drafts: "id, category, updatedAt",
      recordingSessions: "id, draftId, category, startedAt, status",
      recordingChunks: "id, sessionId, seq",
      outbox: "id, kind, entryId, createdAt",
      meta: "key",
    });
  }
}

export const db = new MyMemoryBookDB();

export function getDraftId(
  category: CategoryKey,
  editEntryId: string | null
): string {
  return editEntryId ? `edit:${editEntryId}` : `new:${category}`;
}

async function hydrateAudioRefs(
  refs: StoredAudioRef[]
): Promise<AudioAttachment[]> {
  const result: AudioAttachment[] = [];
  for (const ref of refs) {
    if (ref.inlineDataUrl) {
      result.push({
        id: ref.id,
        url: ref.inlineDataUrl,
        key: ref.key,
        mime: ref.mime,
        size: ref.size,
        durationSec: ref.durationSec,
        peaks: ref.peaks,
        createdAt: ref.createdAt,
        inlineDataUrl: ref.inlineDataUrl,
      });
      continue;
    }
    const row = await db.mediaBlobs.get(ref.id);
    if (!row && !ref.key) continue;
    result.push({
      id: ref.id,
      url: row ? getOrCreateMediaUrl(ref.id, row.blob) : "",
      key: ref.key ?? row?.uploadedKey,
      mime: ref.mime,
      size: ref.size,
      durationSec: ref.durationSec,
      peaks: ref.peaks,
      createdAt: ref.createdAt,
    });
  }
  return result;
}

async function hydratePhotoRefs(
  refs: StoredPhotoRef[]
): Promise<PhotoAttachment[]> {
  const result: PhotoAttachment[] = [];
  for (const ref of refs) {
    if (ref.inlineDataUrl) {
      result.push({
        id: ref.id,
        url: ref.inlineDataUrl,
        key: ref.key,
        label: ref.label,
        size: ref.size,
        width: ref.width,
        height: ref.height,
        inlineDataUrl: ref.inlineDataUrl,
      });
      continue;
    }
    const row = await db.mediaBlobs.get(ref.id);
    if (!row && !ref.key) continue;
    result.push({
      id: ref.id,
      url: row ? getOrCreateMediaUrl(ref.id, row.blob) : "",
      key: ref.key ?? row?.uploadedKey,
      label: ref.label,
      size: ref.size,
      width: ref.width,
      height: ref.height,
    });
  }
  return result;
}

export function toStoredAudioRefs(items: AudioAttachment[]): StoredAudioRef[] {
  return items.map((item) => ({
    id: item.id,
    ...(item.key ? { key: item.key } : {}),
    mime: item.mime,
    size: item.size ?? 0,
    durationSec: item.durationSec,
    peaks: item.peaks,
    createdAt: item.createdAt,
    ...(item.inlineDataUrl ? { inlineDataUrl: item.inlineDataUrl } : {}),
  }));
}

export function toStoredPhotoRefs(items: PhotoAttachment[]): StoredPhotoRef[] {
  return items.map((item) => ({
    id: item.id,
    ...(item.key ? { key: item.key } : {}),
    label: item.label,
    size: item.size ?? 0,
    width: item.width,
    height: item.height,
    ...(item.inlineDataUrl ? { inlineDataUrl: item.inlineDataUrl } : {}),
  }));
}

export async function hydrateEntryRow(
  row: StoredEntryRow
): Promise<MemoryEntry> {
  const [audio, photos] = await Promise.all([
    hydrateAudioRefs(row.audio),
    hydratePhotoRefs(row.photos),
  ]);
  return {
    id: row.id,
    category: row.category,
    entryDate: row.entryDate,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
    text: row.text,
    audio,
    photos,
    followUps: row.followUps,
    usDinLabel: row.usDinLabel,
    syncStatus: row.syncStatus ?? "local",
  };
}

export const SAMPLE_ENTRY_IDS = new Set([
  "tech-today-1",
  "love-today-1",
  "gym-yesterday-1",
  "love-yesterday-1",
  "circle-2days-1",
  "wander-4days-1",
  "love-1year-1",
]);

export async function purgeBuiltinSampleEntries(): Promise<void> {
  const purged = await db.meta.get("purged_samples_v1");
  if (purged) return;

  const existing = await db.entries
    .filter((row) => SAMPLE_ENTRY_IDS.has(row.id))
    .toArray();

  if (existing.length > 0) {
    const outboxToDelete = await db.outbox
      .filter((job) => SAMPLE_ENTRY_IDS.has(job.entryId))
      .toArray();
    if (outboxToDelete.length > 0) {
      await db.outbox.bulkDelete(outboxToDelete.map((j) => j.id));
    }

    for (const row of existing) {
      if (row.syncStatus === "synced") {
        await enqueueOutboxJob({ kind: "purge-entry", entryId: row.id });
      }
      await db.entries.delete(row.id);
    }
    await purgeUnreferencedMedia();
  }

  await db.meta.put({ key: "purged_samples_v1", value: "1" });
}

export async function purgeExpiredTrashEntries(): Promise<number> {
  const cutoffMs = Date.now() - TRASH_RETENTION_MS;
  const expired = await db.entries
    .filter((row) => {
      if (!row.deletedAt) return false;
      const deletedMs = Date.parse(row.deletedAt);
      return !Number.isNaN(deletedMs) && deletedMs <= cutoffMs;
    })
    .toArray();

  if (expired.length === 0) return 0;

  for (const row of expired) {
    const outboxToDelete = await db.outbox
      .filter((job) => job.entryId === row.id)
      .toArray();
    if (outboxToDelete.length > 0) {
      await db.outbox.bulkDelete(outboxToDelete.map((j) => j.id));
    }
    if (row.syncStatus === "synced") {
      await enqueueOutboxJob({ kind: "purge-entry", entryId: row.id });
    }
    await db.entries.delete(row.id);
  }
  await purgeUnreferencedMedia();
  return expired.length;
}

export async function getLastExportedAt(): Promise<string | null> {
  const row = await db.meta.get("last_exported_at");
  return row?.value ?? null;
}

export async function setLastExportedAt(iso: string): Promise<void> {
  await db.meta.put({ key: "last_exported_at", value: iso });
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.persist !== "function"
  ) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function loadAllHydratedEntries(): Promise<MemoryEntry[]> {
  await purgeBuiltinSampleEntries();
  await purgeExpiredTrashEntries();
  const rows = await db.entries.toArray();
  return Promise.all(rows.map(hydrateEntryRow));
}

export async function saveMediaBlob(params: {
  id: string;
  kind: "audio" | "image";
  mime: string;
  blob: Blob;
  uploadedKey?: string;
}): Promise<string> {
  await db.mediaBlobs.put({
    id: params.id,
    kind: params.kind,
    mime: params.mime,
    size: params.blob.size,
    blob: params.blob,
    createdAt: new Date().toISOString(),
    ...(params.uploadedKey ? { uploadedKey: params.uploadedKey } : {}),
  });
  return getOrCreateMediaUrl(params.id, params.blob);
}

export async function loadHydratedDraft(
  draftId: string
): Promise<HydratedDraft | null> {
  const row = await db.drafts.get(draftId);
  if (!row) return null;
  const [audio, photos] = await Promise.all([
    hydrateAudioRefs(row.audio),
    hydratePhotoRefs(row.photos),
  ]);
  return {
    id: row.id,
    category: row.category,
    editEntryId: row.editEntryId,
    entryDate: row.entryDate,
    text: row.text,
    audio,
    photos,
    updatedAt: row.updatedAt,
  };
}

export async function loadResumableNewDrafts(): Promise<StoredDraftRow[]> {
  const all = await db.drafts.toArray();
  return all
    .filter(
      (d) =>
        d.editEntryId === null &&
        (d.text.trim().length > 0 || d.audio.length > 0 || d.photos.length > 0)
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveDraftRow(draft: StoredDraftRow): Promise<void> {
  const today = getTodayIstString();
  const isEmpty =
    draft.text.trim().length === 0 &&
    draft.audio.length === 0 &&
    draft.photos.length === 0 &&
    draft.entryDate === today;

  if (isEmpty && !draft.editEntryId) {
    await db.drafts.delete(draft.id);
    return;
  }
  await db.drafts.put(draft);
}

export async function deleteDraftRow(draftId: string): Promise<void> {
  await db.drafts.delete(draftId);
}

export async function enqueueOutboxJob(params: {
  kind: OutboxActionKind;
  entryId: string;
  followupId?: string;
}): Promise<void> {
  await db.outbox.put({
    id: createClientUuid(),
    kind: params.kind,
    entryId: params.entryId,
    ...(params.followupId ? { followupId: params.followupId } : {}),
    createdAt: Date.now(),
    attempts: 0,
  });
}

export async function saveEntryToDb(
  entry: MemoryEntry,
  draftIdToClear?: string,
  outboxKind?: OutboxActionKind
): Promise<void> {
  const row: StoredEntryRow = {
    id: entry.id,
    category: entry.category,
    entryDate: entry.entryDate,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    deletedAt: entry.deletedAt,
    text: entry.text,
    audio: toStoredAudioRefs(entry.audio),
    photos: toStoredPhotoRefs(entry.photos),
    followUps: entry.followUps,
    usDinLabel: entry.usDinLabel,
    syncStatus: entry.syncStatus ?? (outboxKind ? "pending" : "local"),
  };

  await db.transaction("rw", db.entries, db.drafts, db.outbox, async () => {
    await db.entries.put(row);
    if (draftIdToClear) {
      await db.drafts.delete(draftIdToClear);
    }
    if (outboxKind) {
      await db.outbox.put({
        id: createClientUuid(),
        kind: outboxKind,
        entryId: entry.id,
        createdAt: Date.now(),
        attempts: 0,
      });
    }
  });
}

export async function updateEntryPatchInDb(
  entryId: string,
  patch: Partial<StoredEntryRow>
): Promise<void> {
  await db.entries.update(entryId, patch);
}

export async function purgeUnreferencedMedia(): Promise<void> {
  const [allEntries, allDrafts, allBlobs] = await Promise.all([
    db.entries.toArray(),
    db.drafts.toArray(),
    db.mediaBlobs.toArray(),
  ]);

  const referenced = new Set<string>();
  for (const e of allEntries) {
    for (const a of e.audio) referenced.add(a.id);
    for (const p of e.photos) referenced.add(p.id);
  }
  for (const d of allDrafts) {
    for (const a of d.audio) referenced.add(a.id);
    for (const p of d.photos) referenced.add(p.id);
  }

  for (const blobRow of allBlobs) {
    if (!referenced.has(blobRow.id)) {
      await db.mediaBlobs.delete(blobRow.id);
      revokeMediaUrl(blobRow.id);
    }
  }
}

export async function startRecordingSession(params: {
  sessionId: string;
  draftId: string;
  category: CategoryKey;
  editEntryId: string | null;
  mime: string;
}): Promise<void> {
  const now = Date.now();
  await db.recordingSessions.put({
    id: params.sessionId,
    draftId: params.draftId,
    category: params.category,
    editEntryId: params.editEntryId,
    mime: params.mime,
    startedAt: now,
    updatedAt: now,
    latestPeaks: [],
    status: "recording",
  });
}

export async function appendRecordingChunk(params: {
  sessionId: string;
  seq: number;
  blob: Blob;
  latestPeaks: number[];
}): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.recordingChunks, db.recordingSessions, async () => {
    await db.recordingChunks.put({
      id: `${params.sessionId}:${params.seq}`,
      sessionId: params.sessionId,
      seq: params.seq,
      blob: params.blob,
      createdAt: now,
    });
    await db.recordingSessions.update(params.sessionId, {
      updatedAt: now,
      latestPeaks: params.latestPeaks,
    });
  });
}

function measureAudioBlobDuration(
  blob: Blob,
  fallbackSeconds: number
): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const el = new Audio(url);
    const finish = (sec: number) => {
      URL.revokeObjectURL(url);
      resolve(Math.max(1, Math.round(sec)));
    };
    el.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        finish(el.duration);
      } else {
        finish(fallbackSeconds);
      }
    });
    el.addEventListener("error", () => finish(fallbackSeconds));
    window.setTimeout(() => finish(fallbackSeconds), 1200);
  });
}

export async function finalizeRecordingSession(params: {
  sessionId: string;
  durationSec: number;
  peaks: number[];
}): Promise<AudioAttachment | null> {
  const session = await db.recordingSessions.get(params.sessionId);
  if (!session) return null;

  const chunks = await db.recordingChunks
    .where("sessionId")
    .equals(params.sessionId)
    .sortBy("seq");

  const mime = session.mime || chunks[0]?.blob.type || "audio/webm";
  const combined = new Blob(
    chunks.map((c) => c.blob),
    { type: mime }
  );

  const mediaId = `aud-${createClientUuid()}`;
  const url = await saveMediaBlob({
    id: mediaId,
    kind: "audio",
    mime,
    blob: combined,
  });

  await discardRecordingSession(params.sessionId);

  return {
    id: mediaId,
    url,
    mime,
    size: combined.size,
    durationSec: Math.max(1, Math.round(params.durationSec)),
    peaks: downsamplePeaks(params.peaks, 30),
    createdAt: new Date().toISOString(),
  };
}

export async function discardRecordingSession(sessionId: string): Promise<void> {
  await db.transaction("rw", db.recordingChunks, db.recordingSessions, async () => {
    await db.recordingChunks.where("sessionId").equals(sessionId).delete();
    await db.recordingSessions.delete(sessionId);
  });
}

export async function findRecoverableRecordings(): Promise<
  RecoverableRecording[]
> {
  const sessions = await db.recordingSessions
    .where("status")
    .equals("recording")
    .toArray();

  const recoverable: RecoverableRecording[] = [];
  for (const s of sessions) {
    const chunkCount = await db.recordingChunks
      .where("sessionId")
      .equals(s.id)
      .count();

    if (chunkCount === 0) {
      await db.recordingSessions.delete(s.id);
      continue;
    }

    const estimatedSec = Math.max(
      3,
      Math.round((s.updatedAt - s.startedAt) / 1000) || chunkCount * 3
    );

    recoverable.push({
      sessionId: s.id,
      draftId: s.draftId,
      category: s.category,
      editEntryId: s.editEntryId,
      startedAt: s.startedAt,
      chunkCount,
      estimatedSec,
    });
  }

  return recoverable.sort((a, b) => b.startedAt - a.startedAt);
}

export async function recoverRecordingSessionToDraft(
  sessionId: string
): Promise<RecoverableRecording | null> {
  const session = await db.recordingSessions.get(sessionId);
  if (!session) return null;

  const chunks = await db.recordingChunks
    .where("sessionId")
    .equals(sessionId)
    .sortBy("seq");

  if (chunks.length === 0) {
    await discardRecordingSession(sessionId);
    return null;
  }

  const mime = session.mime || chunks[0]?.blob.type || "audio/webm";
  const combined = new Blob(
    chunks.map((c) => c.blob),
    { type: mime }
  );

  const fallbackSec = Math.max(
    3,
    Math.round((session.updatedAt - session.startedAt) / 1000) ||
      chunks.length * 3
  );
  const actualDuration = await measureAudioBlobDuration(combined, fallbackSec);
  const mediaId = `aud-${createClientUuid()}`;

  await saveMediaBlob({
    id: mediaId,
    kind: "audio",
    mime,
    blob: combined,
  });

  const existingDraft = await db.drafts.get(session.draftId);
  const existingEntry = session.editEntryId
    ? await db.entries.get(session.editEntryId)
    : undefined;

  const recoveredAudio: StoredAudioRef = {
    id: mediaId,
    mime,
    size: combined.size,
    durationSec: actualDuration,
    peaks: downsamplePeaks(session.latestPeaks, 30),
    createdAt: new Date().toISOString(),
  };

  await db.drafts.put({
    id: session.draftId,
    category: session.category,
    editEntryId: session.editEntryId,
    entryDate:
      existingDraft?.entryDate ??
      existingEntry?.entryDate ??
      getTodayIstString(),
    text: existingDraft?.text ?? existingEntry?.text ?? "",
    audio: [
      ...(existingDraft?.audio ?? existingEntry?.audio ?? []),
      recoveredAudio,
    ],
    photos: existingDraft?.photos ?? existingEntry?.photos ?? [],
    updatedAt: Date.now(),
  });

  await discardRecordingSession(sessionId);

  return {
    sessionId,
    draftId: session.draftId,
    category: session.category,
    editEntryId: session.editEntryId,
    startedAt: session.startedAt,
    chunkCount: chunks.length,
    estimatedSec: actualDuration,
  };
}

export async function getLocalStorageStats(): Promise<{
  mediaBytes: number;
  mediaCount: number;
  quotaBytes: number | null;
  usageBytes: number | null;
  persisted: boolean;
  pendingSyncCount: number;
}> {
  const [blobs, pendingSyncCount] = await Promise.all([
    db.mediaBlobs.toArray(),
    db.outbox.count(),
  ]);
  const mediaBytes = blobs.reduce((sum, b) => sum + b.size, 0);

  let quotaBytes: number | null = null;
  let usageBytes: number | null = null;
  let persisted = false;

  if (typeof navigator !== "undefined" && navigator.storage) {
    try {
      if (typeof navigator.storage.estimate === "function") {
        const est = await navigator.storage.estimate();
        quotaBytes = est.quota ?? null;
        usageBytes = est.usage ?? null;
      }
      if (typeof navigator.storage.persisted === "function") {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      // Ignore storage estimate errors on restricted webviews
    }
  }

  return {
    mediaBytes,
    mediaCount: blobs.length,
    quotaBytes,
    usageBytes,
    persisted,
    pendingSyncCount,
  };
}
