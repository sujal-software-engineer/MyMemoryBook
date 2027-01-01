import type { Filter } from "mongodb";
import { NextResponse } from "next/server";
import { TRASH_RETENTION_MS } from "@/lib/date-utils";
import { requireApiSession } from "@/lib/server/auth";
import { deleteB2Object } from "@/lib/server/b2";
import { encryptNullableText } from "@/lib/server/crypto";
import {
  isB2Configured,
  isEncryptionConfigured,
  isMongoConfigured,
} from "@/lib/server/env";
import { serializeMongoEntry } from "@/lib/server/entry-serializer";
import { getEntriesCollection, type MongoEntryDoc } from "@/lib/server/mongodb";
import { CategoryEnum, CreateEntrySchema } from "@/lib/validation/entries";

export async function GET(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured() || !isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud database or encryption key is not configured." },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const categoryParam = url.searchParams.get("category");
  const includeDeleted = url.searchParams.get("includeDeleted") === "true";
  const cursorParam = url.searchParams.get("cursor");
  const limitRaw = Number.parseInt(url.searchParams.get("limit") ?? "30", 10);
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(100, limitRaw))
    : 30;

  const filter: Filter<MongoEntryDoc> = includeDeleted
    ? {}
    : { deletedAt: null };

  if (categoryParam && categoryParam !== "all") {
    const parsedCat = CategoryEnum.safeParse(categoryParam);
    if (!parsedCat.success) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }
    filter.category = parsedCat.data;
  }

  if (cursorParam) {
    const [cursorDate, cursorCreatedIso, cursorId] = cursorParam.split("|");
    const cursorCreated = cursorCreatedIso ? new Date(cursorCreatedIso) : null;
    if (
      !cursorDate ||
      !cursorCreated ||
      Number.isNaN(cursorCreated.getTime()) ||
      !cursorId
    ) {
      return NextResponse.json({ error: "Invalid cursor." }, { status: 400 });
    }
    filter.$or = [
      { entryDate: { $lt: cursorDate } },
      { entryDate: cursorDate, createdAt: { $lt: cursorCreated } },
      {
        entryDate: cursorDate,
        createdAt: cursorCreated,
        _id: { $lt: cursorId },
      },
    ];
  }

  const col = await getEntriesCollection();

  // Enforce 30-day trash auto-purge on server when entries are listed
  const purgeCutoff = new Date(Date.now() - TRASH_RETENTION_MS);
  try {
    const expiredDocs = await col
      .find({ deletedAt: { $ne: null, $lte: purgeCutoff } })
      .limit(25)
      .toArray();
    if (expiredDocs.length > 0) {
      if (isB2Configured()) {
        await Promise.allSettled(
          expiredDocs.flatMap((d) => d.media.map((m) => deleteB2Object(m.key)))
        );
      }
      await col.deleteMany({
        _id: { $in: expiredDocs.map((d) => d._id) },
      });
    }
  } catch {
    // Non-fatal cleanup
  }

  const docs = await col
    .find(filter)
    .sort({ entryDate: -1, createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .toArray();

  const hasMore = docs.length > limit;
  const pageDocs = hasMore ? docs.slice(0, limit) : docs;
  const last = pageDocs[pageDocs.length - 1];
  const nextCursor =
    hasMore && last
      ? `${last.entryDate}|${last.createdAt.toISOString()}|${last._id}`
      : null;

  return NextResponse.json({
    entries: pageDocs.map(serializeMongoEntry),
    nextCursor,
  });
}

export async function POST(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured() || !isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud database or encryption key is not configured." },
      { status: 503 }
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateEntrySchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();
  const createdAt = data.createdAt ? new Date(data.createdAt) : now;
  const encryptedText = encryptNullableText(data.text);

  const col = await getEntriesCollection();

  // Idempotent insert by phone-generated UUID `_id` so retries never duplicate
  await col.updateOne(
    { _id: data.id },
    {
      $setOnInsert: {
        _id: data.id,
        category: data.category,
        entryDate: data.entryDate,
        createdAt,
        updatedAt: now,
        deletedAt: null,
        text: encryptedText,
        media: data.media,
        followUps: [],
      },
    },
    { upsert: true }
  );

  const saved = await col.findOne({ _id: data.id });
  if (!saved) {
    return NextResponse.json(
      { error: "Failed to persist entry." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { entry: serializeMongoEntry(saved) },
    { status: 201 }
  );
}
