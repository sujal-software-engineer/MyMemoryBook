import { randomUUID } from "node:crypto";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import { isHttpsRequest } from "@/lib/server/auth";
import { listPasskeys, saveWebAuthnChallenge } from "@/lib/server/auth-store";
import { resolveWebAuthnConfig } from "@/lib/server/webauthn-config";

export async function POST(request: Request) {
  let passkeys: Awaited<ReturnType<typeof listPasskeys>>;
  try {
    passkeys = await listPasskeys();
  } catch {
    return NextResponse.json(
      { error: "Database se connect nahi ho paaya." },
      { status: 503 }
    );
  }

  if (passkeys.length === 0) {
    return NextResponse.json(
      { error: "Abhi koi fingerprint / passkey registered nahi hai." },
      { status: 400 }
    );
  }

  const { rpID } = resolveWebAuthnConfig(request);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
    allowCredentials: passkeys.map((cred) => ({
      id: cred._id,
      transports: cred.transports,
    })),
  });

  const challengeId = randomUUID();
  try {
    await saveWebAuthnChallenge({
      id: challengeId,
      kind: "login",
      challenge: options.challenge,
    });
  } catch {
    return NextResponse.json(
      { error: "Database se connect nahi ho paaya." },
      { status: 503 }
    );
  }

  const response = NextResponse.json({ options });
  response.cookies.set({
    name: "mmb_webauthn_auth",
    value: challengeId,
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 300,
  });
  return response;
}
