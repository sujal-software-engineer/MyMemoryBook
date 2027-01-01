"use client";

import { strToU8, zipSync } from "fflate";
import { formatLongLetterDate, formatTimeLabel, getTodayIstString } from "@/lib/date-utils";
import { db, setLastExportedAt } from "@/lib/db";
import { renderRichTextToSafeHtml } from "@/lib/rich-text";
import { ROOMS } from "@/lib/rooms";
import { cacheRemoteMediaOnPhone } from "@/lib/sync";
import type { MemoryEntry } from "@/types/memory";

export interface ExportZipResult {
  fileName: string;
  entryCount: number;
  mediaIncludedCount: number;
  mediaSkippedCount: number;
  exportedAt: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeFileSegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
}

function extFromMime(mime: string, fallback: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")) {
    return "m4a";
  }
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("webm")) return "webm";
  return fallback;
}

function decodeInlineDataUrl(dataUrl: string): Uint8Array | null {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return null;
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  if (header.includes(";base64")) {
    const bin = atob(payload);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  return strToU8(decodeURIComponent(payload));
}

async function resolveMediaBytes(params: {
  id: string;
  kind: "audio" | "image";
  inlineDataUrl?: string;
}): Promise<Uint8Array | null> {
  if (params.inlineDataUrl) {
    return decodeInlineDataUrl(params.inlineDataUrl);
  }

  let row = await db.mediaBlobs.get(params.id);
  if (!row && typeof navigator !== "undefined" && navigator.onLine) {
    await cacheRemoteMediaOnPhone({ id: params.id, kind: params.kind });
    row = await db.mediaBlobs.get(params.id);
  }

  if (!row) return null;
  const buffer = await row.blob.arrayBuffer();
  return new Uint8Array(buffer);
}

function buildArchiveHtml(params: {
  entries: Array<{
    entry: MemoryEntry;
    audioFiles: Array<{ path: string; mime: string; durationSec: number }>;
    photoFiles: Array<{ path: string; label: string }>;
  }>;
  exportedAt: string;
}): string {
  const sorted = [...params.entries].sort((a, b) =>
    a.entry.entryDate !== b.entry.entryDate
      ? b.entry.entryDate.localeCompare(a.entry.entryDate)
      : b.entry.createdAt.localeCompare(a.entry.createdAt)
  );

  const cardsHtml = sorted
    .map(({ entry, audioFiles, photoFiles }) => {
      const room = ROOMS[entry.category];
      const isTrashed = entry.deletedAt !== null;
      const bodyHtml = entry.text
        ? renderRichTextToSafeHtml(entry.text)
        : '<p class="note-muted">No written text.</p>';

      const photosHtml = photoFiles
        .map(
          (p) =>
            `<figure class="photo-box"><img src="${escapeHtml(p.path)}" alt="${escapeHtml(p.label)}" loading="lazy" /><figcaption>${escapeHtml(p.label)}</figcaption></figure>`
        )
        .join("\n");

      const audioHtml = audioFiles
        .map(
          (a) =>
            `<div class="audio-box"><span>Voice (${a.durationSec}s)</span><audio controls preload="none" src="${escapeHtml(a.path)}"></audio></div>`
        )
        .join("\n");

      const followUpsHtml =
        entry.followUps.length > 0
          ? `<div class="followups"><div class="fu-title">Baad mein (${entry.followUps.length})</div>${entry.followUps
              .map(
                (fu) =>
                  `<div class="fu-item"><div class="fu-date">${escapeHtml(formatLongLetterDate(fu.entryDate))}</div>${renderRichTextToSafeHtml(fu.text)}</div>`
              )
              .join("\n")}</div>`
          : "";

      return `
<article class="card" style="--card-bg:${room.surface};--card-ink:${room.ink};--card-accent:${room.accent};--card-bar:${room.bg};">
  <div class="card-head">
    <span class="badge" style="background:${room.bg};color:${room.chromeInk};">${escapeHtml(room.name)}</span>
    <span class="meta">${escapeHtml(formatLongLetterDate(entry.entryDate))} · ${escapeHtml(formatTimeLabel(entry.createdAt))}${isTrashed ? " · In Trash" : ""}</span>
  </div>
  <div class="card-body">${bodyHtml}</div>
  ${audioHtml}
  ${photosHtml ? `<div class="photos-grid">${photosHtml}</div>` : ""}
  ${followUpsHtml}
</article>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>MyMemoryBook Offline Archive</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #14121A; color: #EDEBF2; line-height: 1.65; }
  .wrap { max-width: 720px; margin: 0 auto; padding: 32px 16px 64px; }
  header { margin-bottom: 28px; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 16px; }
  h1 { margin: 0 0 6px; font-size: 24px; font-weight: 600; }
  .sub { margin: 0; font-size: 13px; color: #B6B1C3; }
  .card { background: var(--card-bg); color: var(--card-ink); border-radius: 18px; padding: 20px; margin-bottom: 18px; border-left: 5px solid var(--card-accent); box-shadow: 0 10px 24px rgba(0,0,0,0.22); }
  .card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px; }
  .badge { font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.04em; text-transform: uppercase; }
  .meta { font-size: 12px; opacity: 0.78; }
  .card-body { font-size: 15.5px; }
  .note-p { margin: 0; }
  .note-gap { height: 1.35em; }
  .note-row { display: flex; gap: 8px; align-items: flex-start; }
  .note-bullet, .note-num { opacity: 0.75; flex-shrink: 0; }
  .note-quote { margin: 6px 0; border-left: 3px solid var(--card-accent); padding-left: 12px; font-style: italic; opacity: 0.9; }
  .note-hr { border: 0; border-top: 1px solid rgba(128,128,128,0.28); margin: 12px 0; }
  .note-muted { font-style: italic; opacity: 0.65; }
  code { font-family: ui-monospace, monospace; background: rgba(128,128,128,0.16); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; }
  mark { background: rgba(255, 179, 71, 0.32); color: inherit; padding: 0 4px; border-radius: 4px; }
  .photos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; margin-top: 14px; }
  .photo-box { margin: 0; background: rgba(0,0,0,0.08); padding: 6px; border-radius: 10px; }
  .photo-box img { width: 100%; height: auto; border-radius: 6px; display: block; }
  .photo-box figcaption { margin-top: 5px; font-size: 11px; opacity: 0.75; word-break: break-all; }
  .audio-box { margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 12px; }
  .audio-box audio { height: 34px; max-width: 100%; }
  .followups { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(128,128,128,0.24); }
  .fu-title { font-size: 12px; font-weight: 700; margin-bottom: 8px; opacity: 0.85; }
  .fu-item { font-size: 14px; margin-bottom: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(128,128,128,0.1); }
  .fu-date { font-size: 11px; opacity: 0.72; margin-bottom: 2px; }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>MyMemoryBook</h1>
      <p class="sub">Offline readable backup · ${sorted.length} memories · Exported ${escapeHtml(params.exportedAt)}</p>
    </header>
    ${cardsHtml || "<p>No entries recorded yet.</p>"}
  </div>
</body>
</html>`;
}

export async function exportMemoryBookZip(
  entries: MemoryEntry[]
): Promise<ExportZipResult> {
  const files: Record<string, Uint8Array> = {};
  const archiveItems: Array<{
    entry: MemoryEntry;
    audioFiles: Array<{ path: string; mime: string; durationSec: number }>;
    photoFiles: Array<{ path: string; label: string }>;
  }> = [];

  let mediaIncludedCount = 0;
  let mediaSkippedCount = 0;

  const jsonEntries: Array<Record<string, unknown>> = [];

  for (const entry of entries) {
    const audioFiles: Array<{ path: string; mime: string; durationSec: number }> = [];
    const photoFiles: Array<{ path: string; label: string }> = [];

    for (let idx = 0; idx < entry.audio.length; idx += 1) {
      const clip = entry.audio[idx];
      if (!clip) continue;
      const bytes = await resolveMediaBytes({
        id: clip.id,
        kind: "audio",
        inlineDataUrl: clip.inlineDataUrl,
      });
      if (!bytes) {
        mediaSkippedCount += 1;
        continue;
      }
      const ext = extFromMime(clip.mime, "webm");
      const relPath = `media/${sanitizeFileSegment(entry.entryDate)}-${sanitizeFileSegment(clip.id)}.${ext}`;
      files[relPath] = bytes;
      audioFiles.push({
        path: relPath,
        mime: clip.mime,
        durationSec: clip.durationSec,
      });
      mediaIncludedCount += 1;
    }

    for (let idx = 0; idx < entry.photos.length; idx += 1) {
      const photo = entry.photos[idx];
      if (!photo) continue;
      const bytes = await resolveMediaBytes({
        id: photo.id,
        kind: "image",
        inlineDataUrl: photo.inlineDataUrl,
      });
      if (!bytes) {
        mediaSkippedCount += 1;
        continue;
      }
      const ext = extFromMime(photo.label.toLowerCase(), "jpg");
      const relPath = `media/${sanitizeFileSegment(entry.entryDate)}-${sanitizeFileSegment(photo.id)}.${ext}`;
      files[relPath] = bytes;
      photoFiles.push({ path: relPath, label: photo.label });
      mediaIncludedCount += 1;
    }

    archiveItems.push({ entry, audioFiles, photoFiles });
    jsonEntries.push({
      id: entry.id,
      category: entry.category,
      roomName: ROOMS[entry.category].name,
      entryDate: entry.entryDate,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      deletedAt: entry.deletedAt,
      text: entry.text,
      audio: audioFiles,
      photos: photoFiles,
      followUps: entry.followUps,
    });
  }

  const exportedAt = new Date().toISOString();
  files["entries.json"] = strToU8(
    JSON.stringify(
      {
        app: "MyMemoryBook",
        version: 1,
        exportedAt,
        entryCount: entries.length,
        entries: jsonEntries,
      },
      null,
      2
    )
  );
  files["index.html"] = strToU8(
    buildArchiveHtml({ entries: archiveItems, exportedAt })
  );

  const zipped = zipSync(files, { level: 6 });
  const blobCopy = new Uint8Array(zipped.byteLength);
  blobCopy.set(zipped);
  const zipBlob = new Blob([blobCopy.buffer], { type: "application/zip" });
  const fileName = `MyMemoryBook-backup-${getTodayIstString()}.zip`;

  const url = URL.createObjectURL(zipBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  await setLastExportedAt(exportedAt);

  return {
    fileName,
    entryCount: entries.length,
    mediaIncludedCount,
    mediaSkippedCount,
    exportedAt,
  };
}
