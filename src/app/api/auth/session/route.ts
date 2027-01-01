import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/server/auth";
import { getPinLockStatus, listPasskeys } from "@/lib/server/auth-store";
import { isAuthConfigured, isMongoConfigured } from "@/lib/server/env";

export async function GET(request: Request) {
  const session = await getSessionFromRequest(request);
  const pinConfigured = isAuthConfigured();

  let passkeyRegistered = false;
  let lockedUntilMs: number | null = null;

  if (isMongoConfigured()) {
    try {
      const [passkeys, lock] = await Promise.all([
        listPasskeys(),
        getPinLockStatus(),
      ]);
      passkeyRegistered = passkeys.length > 0;
      lockedUntilMs = lock.locked ? lock.lockedUntilMs : null;
    } catch {
      // Keep non-fatal fallback if DB unreachable
    }
  }

  return NextResponse.json({
    authenticated: Boolean(session),
    method: session?.method ?? null,
    pinConfigured,
    passkeyRegistered,
    lockedUntilMs,
  });
}
