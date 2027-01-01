import { NextResponse } from "next/server";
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
import { EntryIdSchema, UpdateEntrySchema } from "@/lib/validation/entries";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured() || !isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud database or encryption key is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const idParse = EntryIdSchema.safeParse(id);
  if (!idParse.success) {
    return NextResponse.json({ error: "Invalid entry id." }, { status: 400 });
  }

  const col = await getEntriesCollection();
  const doc = await col.findOne({ _id: idParse.data });
  if (!doc) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({ entry: serializeMongoEntry(doc) });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured() || !isEncryptionConfigured()) {
    return NextResponse.json(
      { error: "Cloud database or encryption key is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const idParse = EntryIdSchema.safeParse(id);
  if (!idParse.success) {
    return NextResponse.json({ error: "Invalid entry id." }, { status: 400 });
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UpdateEntrySchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const patch: Partial<MongoEntryDoc> = { updatedAt: new Date() };
  if (parsed.data.entryDate !== undefined) {
    patch.entryDate = parsed.data.entryDate;
  }
  if (parsed.data.text !== undefined) {
    patch.text = encryptNullableText(parsed.data.text);
  }
  if (parsed.data.media !== undefined) {
    patch.media = parsed.data.media;
  }
  if (parsed.data.deletedAt !== undefined) {
    patch.deletedAt = parsed.data.deletedAt
      ? new Date(parsed.data.deletedAt)
      : null;
  }

  const col = await getEntriesCollection();
  const updated = await col.findOneAndUpdate(
    { _id: idParse.data },
    { $set: patch },
    { returnDocument: "after" }
  );

  if (!updated) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({ entry: serializeMongoEntry(updated) });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "Cloud database is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const idParse = EntryIdSchema.safeParse(id);
  if (!idParse.success) {
    return NextResponse.json({ error: "Invalid entry id." }, { status: 400 });
  }

  const url = new URL(request.url);
  const permanent = url.searchParams.get("permanent") === "true";
  const col = await getEntriesCollection();

  if (permanent) {
    const existing = await col.findOne({ _id: idParse.data });
    if (existing && isB2Configured()) {
      await Promise.allSettled(
        existing.media.map((m) => deleteB2Object(m.key))
      );
    }
    await col.deleteOne({ _id: idParse.data });
    return NextResponse.json({ deleted: true, permanent: true });
  }

  const now = new Date();
  await col.updateOne(
    { _id: idParse.data },
    { $set: { deletedAt: now, updatedAt: now } }
  );
  return NextResponse.json({
    deleted: true,
    permanent: false,
    deletedAt: now.toISOString(),
  });
}
