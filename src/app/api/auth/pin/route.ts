import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, signSessionToken } from "@/lib/server/auth";
import {
  getPinLockStatus,
  recordFailedPinAttempt,
  resetPinFailures,
} from "@/lib/server/auth-store";
import { getPinHash, isAuthConfigured, isMongoConfigured } from "@/lib/server/env";

const PinLoginSchema = z.object({
  pin: z.string().regex(/^\d{6,12}$/, "PIN must be 6 to 12 digits."),
});

export async function POST(request: Request) {
  if (!isAuthConfigured() || !isMongoConfigured()) {
    return NextResponse.json(
      { error: "PIN lock or database is not configured on server." },
      { status: 503 }
    );
  }

  let lockStatus: Awaited<ReturnType<typeof getPinLockStatus>>;
  try {
    lockStatus = await getPinLockStatus();
  } catch {
    return NextResponse.json(
      {
        error:
          "Database se connect nahi ho paaya (MongoDB Atlas Network Access mein 0.0.0.0/0 check karo).",
      },
      { status: 503 }
    );
  }
  if (lockStatus.locked) {
    return NextResponse.json(
      {
        error: "Bahut zyada galat koshish. Thodi der baad try karo.",
        lockedUntilMs: lockStatus.lockedUntilMs,
      },
      { status: 429 }
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PinLoginSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kam se kam 6 digits ka PIN daalo." },
      { status: 400 }
    );
  }

  const pinHash = getPinHash();
  if (!pinHash) {
    return NextResponse.json(
      { error: "PIN_HASH is not configured." },
      { status: 503 }
    );
  }

  let verifyFn: typeof import("@node-rs/argon2").verify;
  try {
    ({ verify: verifyFn } = await import("@node-rs/argon2"));
  } catch (err) {
    console.error(
      "[auth/pin] Password verifier load failed:",
      err instanceof Error ? err.name : "unknown"
    );
    return NextResponse.json(
      { error: "PIN verifier native module load nahi ho paaya." },
      { status: 503 }
    );
  }

  let valid = false;
  try {
    valid = await verifyFn(pinHash, parsed.data.pin);
  } catch {
    return NextResponse.json(
      { error: "Server par PIN_HASH format invalid hai (Vercel env check karo)." },
      { status: 503 }
    );
  }

  if (!valid) {
    try {
      const failResult = await recordFailedPinAttempt();
      if (failResult.locked) {
        return NextResponse.json(
          {
            error: "5 galat koshish — 15 minute ke liye lock ho gaya.",
            lockedUntilMs: failResult.lockedUntilMs,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: `Galat PIN (${failResult.remainingTries} koshish bachi hain).`,
          remainingTries: failResult.remainingTries,
        },
        { status: 401 }
      );
    } catch {
      return NextResponse.json(
        { error: "Database se connect nahi ho paaya." },
        { status: 503 }
      );
    }
  }

  try {
    await resetPinFailures();
  } catch {
    return NextResponse.json(
      { error: "Database se connect nahi ho paaya." },
      { status: 503 }
    );
  }
  const token = await signSessionToken("pin");
  const response = NextResponse.json({ ok: true, method: "pin" });
  attachSessionCookie(response, token, request);
  return response;
}
