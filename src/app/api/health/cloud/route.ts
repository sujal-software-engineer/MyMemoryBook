import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/server/auth";
import {
  isB2Configured,
  isEncryptionConfigured,
  isMongoConfigured,
} from "@/lib/server/env";
import { getEntriesCollection } from "@/lib/server/mongodb";

export async function GET(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  const mongo = isMongoConfigured();
  const b2 = isB2Configured();
  const encryption = isEncryptionConfigured();

  let cloudEntryCount: number | undefined;
  let cloudTrashedCount: number | undefined;
  let cloudMediaCount: number | undefined;
  let cloudMediaBytes: number | undefined;
  let estimatedMongoBytes: number | undefined;

  if (mongo) {
    try {
      const col = await getEntriesCollection();
      const docs = await col
        .find({}, { projection: { deletedAt: 1, media: 1, text: 1, followUps: 1 } })
        .toArray();

      let active = 0;
      let trashed = 0;
      let mediaCount = 0;
      let mediaBytes = 0;
      let docBytes = 0;

      for (const doc of docs) {
        if (doc.deletedAt) {
          trashed += 1;
        } else {
          active += 1;
        }
        mediaCount += doc.media.length;
        for (const item of doc.media) {
          mediaBytes += item.size;
        }
        const textLen = doc.text?.data?.length ?? 0;
        const fuLen = doc.followUps.reduce(
          (sum, f) => sum + (f.text?.data?.length ?? 0) + 120,
          0
        );
        docBytes += 380 + textLen + fuLen + doc.media.length * 140;
      }

      cloudEntryCount = active;
      cloudTrashedCount = trashed;
      cloudMediaCount = mediaCount;
      cloudMediaBytes = mediaBytes;
      estimatedMongoBytes = docBytes;
    } catch {
      // Non-fatal fallback if cluster temporarily unreachable
    }
  }

  return NextResponse.json({
    mongoConfigured: mongo,
    b2Configured: b2,
    encryptionConfigured: encryption,
    ready: mongo && b2 && encryption,
    cloudEntryCount,
    cloudTrashedCount,
    cloudMediaCount,
    cloudMediaBytes,
    estimatedMongoBytes,
  });
}
