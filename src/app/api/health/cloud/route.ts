import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/server/auth";
import {
  isB2Configured,
  isEncryptionConfigured,
  isMongoConfigured,
} from "@/lib/server/env";

export async function GET(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  const mongo = isMongoConfigured();
  const b2 = isB2Configured();
  const encryption = isEncryptionConfigured();

  return NextResponse.json({
    mongoConfigured: mongo,
    b2Configured: b2,
    encryptionConfigured: encryption,
    ready: mongo && b2 && encryption,
  });
}
