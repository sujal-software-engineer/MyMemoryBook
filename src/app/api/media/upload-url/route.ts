import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/server/auth";
import {
  createPresignedUploadUrl,
  validateUploadSpec,
} from "@/lib/server/b2";
import { isB2Configured } from "@/lib/server/env";
import { UploadUrlRequestSchema } from "@/lib/validation/entries";

export async function POST(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  if (!isB2Configured()) {
    return NextResponse.json(
      { error: "Backblaze B2 is not configured." },
      { status: 503 }
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = UploadUrlRequestSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const specCheck = validateUploadSpec(parsed.data);
  if (!specCheck.ok) {
    return NextResponse.json({ error: specCheck.reason }, { status: 400 });
  }

  const signed = await createPresignedUploadUrl(parsed.data);

  return NextResponse.json({
    key: signed.key,
    uploadUrl: signed.uploadUrl,
    expiresInSec: signed.expiresInSec,
    contentType: specCheck.baseMime,
  });
}
