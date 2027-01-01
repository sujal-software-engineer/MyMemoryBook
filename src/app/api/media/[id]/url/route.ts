import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/server/auth";
import { createPresignedDownloadUrl } from "@/lib/server/b2";
import { isB2Configured, isMongoConfigured } from "@/lib/server/env";
import { getEntriesCollection } from "@/lib/server/mongodb";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured() || !isB2Configured()) {
    return NextResponse.json(
      { error: "Cloud media storage is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 128) {
    return NextResponse.json({ error: "Invalid media id." }, { status: 400 });
  }

  const col = await getEntriesCollection();
  const doc = await col.findOne(
    { "media.id": id },
    { projection: { media: 1 } }
  );

  const mediaItem = doc?.media.find((item) => item.id === id);
  if (!mediaItem) {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }

  const signed = await createPresignedDownloadUrl(mediaItem.key);
  return NextResponse.json({
    url: signed.url,
    expiresInSec: signed.expiresInSec,
    mime: mediaItem.mime,
  });
}
