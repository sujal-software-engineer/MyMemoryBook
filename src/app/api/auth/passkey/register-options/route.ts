import { randomUUID } from "node:crypto";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import { isHttpsRequest, requireApiSession } from "@/lib/server/auth";
import { listPasskeys, saveWebAuthnChallenge } from "@/lib/server/auth-store";
import { resolveWebAuthnConfig } from "@/lib/server/webauthn-config";

export async function POST(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  const { rpID, rpName } = resolveWebAuthnConfig(request);
  const existing = await listPasskeys();

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: "owner",
    userDisplayName: "MyMemoryBook Owner",
    attestationType: "none",
    preferredAuthenticatorType: "localDevice",
    excludeCredentials: existing.map((cred) => ({
      id: cred._id,
      transports: cred.transports,
    })),
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      residentKey: "preferred",
      userVerification: "required",
    },
  });

  const challengeId = randomUUID();
  await saveWebAuthnChallenge({
    id: challengeId,
    kind: "register",
    challenge: options.challenge,
  });

  const response = NextResponse.json({ options });
  response.cookies.set({
    name: "mmb_webauthn_reg",
    value: challengeId,
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 300,
  });
  return response;
}
