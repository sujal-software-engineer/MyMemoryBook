import {
  db,
  type OutboxJobRow,
  SAMPLE_ENTRY_IDS,
  saveMediaBlob,
  type StoredAudioRef,
  type StoredEntryRow,
  type StoredPhotoRef,
} from "@/lib/db";
import type { MongoMediaItem } from "@/lib/server/mongodb";
import type { CloudEntryDto } from "@/lib/server/entry-serializer";

export interface CloudHealthStatus {
  mongoConfigured: boolean;
  b2Configured: boolean;
  encryptionConfigured: boolean;
  ready: boolean;
  cloudEntryCount?: number;
  cloudTrashedCount?: number;
  cloudMediaCount?: number;
  cloudMediaBytes?: number;
  estimatedMongoBytes?: number;
}

export interface SyncRunResult {
  cloudReady: boolean;
  syncedJobs: number;
  remainingJobs: number;
  pulledEntries: number;
}

let activeSyncPromise: Promise<SyncRunResult> | null = null;

export async function fetchCloudHealth(): Promise<CloudHealthStatus | null> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return null;
  try {
    const res = await fetch("/api/health/cloud", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as CloudHealthStatus;
  } catch {
    return null;
  }
}

async function uploadMediaBlobToB2(params: {
  id: string;
  kind: "audio" | "image";
  mime: string;
  label?: string;
}): Promise<{ key: string; mime: string }> {
  const blobRow = await db.mediaBlobs.get(params.id);
  if (!blobRow) {
    throw new Error("Local media blob missing.");
  }

  const effectiveMime = blobRow.mime || params.mime;
  if (blobRow.uploadedKey) {
    return { key: blobRow.uploadedKey, mime: effectiveMime };
  }

  const signRes = await fetch("/api/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: params.kind,
      mime: effectiveMime,
      size: blobRow.size || blobRow.blob.size,
    }),
  });

  if (!signRes.ok) {
    throw new Error(`Upload URL failed (${signRes.status})`);
  }

  const signed = (await signRes.json()) as {
    key: string;
    uploadUrl: string;
    contentType: string;
  };

  const putRes = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": signed.contentType,
    },
    body: blobRow.blob,
  });

  if (!putRes.ok) {
    throw new Error(`Direct B2 upload failed (${putRes.status})`);
  }

  await db.mediaBlobs.update(params.id, { uploadedKey: signed.key });
  return { key: signed.key, mime: signed.contentType };
}

async function ensureEntryMediaUploaded(
  row: StoredEntryRow
): Promise<{
  audio: StoredAudioRef[];
  photos: StoredPhotoRef[];
  cloudMedia: MongoMediaItem[];
}> {
  const nextAudio: StoredAudioRef[] = [];
  const nextPhotos: StoredPhotoRef[] = [];
  const cloudMedia: MongoMediaItem[] = [];

  for (const a of row.audio) {
    if (a.inlineDataUrl) {
      nextAudio.push(a);
      continue;
    }
    const uploaded = a.key
      ? { key: a.key, mime: a.mime }
      : await uploadMediaBlobToB2({
          id: a.id,
          kind: "audio",
          mime: a.mime,
        });
    const updatedRef: StoredAudioRef = { ...a, key: uploaded.key };
    nextAudio.push(updatedRef);
    cloudMedia.push({
      id: a.id,
      kind: "audio",
      key: uploaded.key,
      mime: uploaded.mime,
      size: Math.max(1, a.size),
      durationSec: a.durationSec,
      peaks: a.peaks,
    });
  }

  for (const p of row.photos) {
    if (p.inlineDataUrl) {
      nextPhotos.push(p);
      continue;
    }
    const uploaded = p.key
      ? { key: p.key, mime: "image/jpeg" }
      : await uploadMediaBlobToB2({
          id: p.id,
          kind: "image",
          mime: "image/jpeg",
          label: p.label,
        });
    const updatedRef: StoredPhotoRef = { ...p, key: uploaded.key };
    nextPhotos.push(updatedRef);
    cloudMedia.push({
      id: p.id,
      kind: "image",
      key: uploaded.key,
      mime: uploaded.mime,
      size: Math.max(1, p.size),
      width: p.width,
      height: p.height,
      label: p.label,
    });
  }

  await db.entries.update(row.id, {
    audio: nextAudio,
    photos: nextPhotos,
  });

  return { audio: nextAudio, photos: nextPhotos, cloudMedia };
}

async function processSingleOutboxJob(job: OutboxJobRow): Promise<void> {
  if (job.kind === "purge-entry") {
    const res = await fetch(
      `/api/entries/${encodeURIComponent(job.entryId)}?permanent=true`,
      { method: "DELETE" }
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`Purge failed (${res.status})`);
    }
    return;
  }

  const row = await db.entries.get(job.entryId);
  if (!row) {
    return;
  }

  if (job.kind === "create-entry" || job.kind === "update-entry") {
    const { cloudMedia } = await ensureEntryMediaUploaded(row);

    if (job.kind === "create-entry") {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          category: row.category,
          entryDate: row.entryDate,
          createdAt: row.createdAt,
          text: row.text,
          media: cloudMedia,
        }),
      });
      if (!res.ok) {
        throw new Error(`Create entry failed (${res.status})`);
      }
    } else {
      const res = await fetch(
        `/api/entries/${encodeURIComponent(row.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entryDate: row.entryDate,
            text: row.text,
            media: cloudMedia,
            deletedAt: row.deletedAt,
          }),
        }
      );
      if (res.status === 404) {
        const createRes = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: row.id,
            category: row.category,
            entryDate: row.entryDate,
            createdAt: row.createdAt,
            text: row.text,
            media: cloudMedia,
          }),
        });
        if (!createRes.ok) {
          throw new Error(`Upsert entry failed (${createRes.status})`);
        }
      } else if (!res.ok) {
        throw new Error(`Update entry failed (${res.status})`);
      }
    }

    await db.entries.update(row.id, { syncStatus: "synced" });
    return;
  }

  if (job.kind === "add-followup") {
    const fu = row.followUps.find((item) => item.id === job.followupId);
    if (!fu) return;

    let res = await fetch(
      `/api/entries/${encodeURIComponent(row.id)}/followups`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: fu.id,
          entryDate: fu.entryDate,
          createdAt: fu.createdAt,
          text: fu.text,
        }),
      }
    );

    if (res.status === 404) {
      const { cloudMedia } = await ensureEntryMediaUploaded(row);
      const createRes = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          category: row.category,
          entryDate: row.entryDate,
          createdAt: row.createdAt,
          text: row.text,
          media: cloudMedia,
        }),
      });
      if (createRes.ok) {
        res = await fetch(
          `/api/entries/${encodeURIComponent(row.id)}/followups`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: fu.id,
              entryDate: fu.entryDate,
              createdAt: fu.createdAt,
              text: fu.text,
            }),
          }
        );
      }
    }

    if (!res.ok) {
      throw new Error(`Follow-up sync failed (${res.status})`);
    }
    await db.entries.update(row.id, { syncStatus: "synced" });
    return;
  }

  if (job.kind === "delete-entry") {
    const res = await fetch(`/api/entries/${encodeURIComponent(row.id)}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Delete sync failed (${res.status})`);
    }
    await db.entries.update(row.id, { syncStatus: "synced" });
    return;
  }

  if (job.kind === "restore-entry") {
    const res = await fetch(`/api/entries/${encodeURIComponent(row.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deletedAt: null }),
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Restore sync failed (${res.status})`);
    }
    await db.entries.update(row.id, { syncStatus: "synced" });
  }
}

async function pullEntriesFromCloud(): Promise<number> {
  const pendingJobs = await db.outbox.toArray();
  const pendingEntryIds = new Set(pendingJobs.map((j) => j.entryId));

  let cursor: string | null = null;
  let pulledCount = 0;

  for (let page = 0; page < 10; page += 1) {
    const params = new URLSearchParams({
      includeDeleted: "true",
      limit: "50",
    });
    if (cursor) params.set("cursor", cursor);

    const res = await fetch(`/api/entries?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) break;

    const payload = (await res.json()) as {
      entries: CloudEntryDto[];
      nextCursor: string | null;
    };

    for (const remote of payload.entries) {
      if (SAMPLE_ENTRY_IDS.has(remote.id)) {
        void fetch(
          `/api/entries/${encodeURIComponent(remote.id)}?permanent=true`,
          { method: "DELETE" }
        ).catch(() => {});
        continue;
      }

      if (pendingEntryIds.has(remote.id)) {
        continue;
      }

      const audio: StoredAudioRef[] = remote.media
        .filter((m) => m.kind === "audio")
        .map((m) => ({
          id: m.id,
          key: m.key,
          mime: m.mime,
          size: m.size,
          durationSec: m.durationSec ?? 1,
          peaks: m.peaks ?? [],
          createdAt: remote.createdAt,
        }));

      const photos: StoredPhotoRef[] = remote.media
        .filter((m) => m.kind === "image")
        .map((m) => ({
          id: m.id,
          key: m.key,
          label: m.label ?? "memory.jpg",
          size: m.size,
          width: m.width ?? 800,
          height: m.height ?? 600,
        }));

      await db.entries.put({
        id: remote.id,
        category: remote.category,
        entryDate: remote.entryDate,
        createdAt: remote.createdAt,
        updatedAt: remote.updatedAt,
        deletedAt: remote.deletedAt,
        text: remote.text,
        audio,
        photos,
        followUps: remote.followUps,
        usDinLabel: remote.usDinLabel,
        syncStatus: "synced",
      });

      pulledCount += 1;
    }

    if (!payload.nextCursor) break;
    cursor = payload.nextCursor;
  }

  return pulledCount;
}

/**
 * Downloads and caches remote media in Dexie after first play/view
 * so repeated plays use local phone storage instead of Backblaze B2 egress.
 */
export async function cacheRemoteMediaOnPhone(params: {
  id: string;
  kind: "audio" | "image";
}): Promise<string | null> {
  const existing = await db.mediaBlobs.get(params.id);
  if (existing) {
    return saveMediaBlob({
      id: existing.id,
      kind: existing.kind,
      mime: existing.mime,
      blob: existing.blob,
      uploadedKey: existing.uploadedKey,
    });
  }

  const signRes = await fetch(
    `/api/media/${encodeURIComponent(params.id)}/url`,
    { cache: "no-store" }
  );
  if (!signRes.ok) return null;

  const { url, mime } = (await signRes.json()) as {
    url: string;
    mime: string;
  };

  const mediaRes = await fetch(url);
  if (!mediaRes.ok) return null;
  const blob = await mediaRes.blob();

  return saveMediaBlob({
    id: params.id,
    kind: params.kind,
    mime: blob.type || mime,
    blob,
  });
}

export async function runCloudSync(): Promise<SyncRunResult> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const remaining = await db.outbox.count();
        return {
          cloudReady: false,
          syncedJobs: 0,
          remainingJobs: remaining,
          pulledEntries: 0,
        };
      }

      const health = await fetchCloudHealth();
      if (!health?.ready) {
        const remaining = await db.outbox.count();
        return {
          cloudReady: false,
          syncedJobs: 0,
          remainingJobs: remaining,
          pulledEntries: 0,
        };
      }

      const jobs = await db.outbox.orderBy("createdAt").toArray();
      let syncedJobs = 0;

      for (const job of jobs) {
        try {
          await processSingleOutboxJob(job);
          await db.outbox.delete(job.id);
          syncedJobs += 1;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Sync failed";
          await db.outbox.update(job.id, {
            attempts: job.attempts + 1,
            lastError: msg,
          });
          await db.entries.update(job.entryId, { syncStatus: "pending" });
        }
      }

      const pulledEntries = await pullEntriesFromCloud();
      const remainingJobs = await db.outbox.count();

      return {
        cloudReady: true,
        syncedJobs,
        remainingJobs,
        pulledEntries,
      };
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}
