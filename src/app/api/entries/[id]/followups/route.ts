import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/server/auth";
import { encryptText } from "@/lib/server/crypto";
import { isEncryptionConfigured, isMongoConfigured } from "@/lib/server/env";
import { serializeMongoEntry } from "@/lib/server/entry-serializer";
import { getEntriesCollection } from "@/lib/server/mongodb";
import { AddFollowUpSchema, EntryIdSchema } from "@/lib/validation/entries";

export async function POST(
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

  const parsed = AddFollowUpSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const data = parsed.data;
  const col = await getEntriesCollection();
  const existing = await col.findOne({ _id: idParse.data });
  if (!existing) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  // Idempotent by follow-up id so offline retries never duplicate
  const alreadyPresent = existing.followUps.some((fu) => fu.id === data.id);
  if (!alreadyPresent) {
    const now = new Date();
    const createdAt = data.createdAt ? new Date(data.createdAt) : now;
    await col.updateOne(
      { _id: idParse.data },
      {
        $set: { updatedAt: now },
        $push: {
          followUps: {
            id: data.id,
            createdAt,
            entryDate: data.entryDate,
            text: encryptText(data.text),
          },
        },
      }
    );
  }

  const refreshed = await col.findOne({ _id: idParse.data });
  if (!refreshed) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json(
    { entry: serializeMongoEntry(refreshed) },
    { status: 201 }
  );
}
