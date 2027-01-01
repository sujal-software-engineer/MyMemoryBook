import {
  type RegistrationResponseJSON,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import { isHttpsRequest, requireApiSession } from "@/lib/server/auth";
import {
  consumeWebAuthnChallenge,
  saveNewPasskey,
} from "@/lib/server/auth-store";
import { resolveWebAuthnConfig } from "@/lib/server/webauthn-config";

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq !== -1 && part.slice(0, eq).trim() === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

export async function POST(request: Request) {
  const denied = await requireApiSession(request);
  if (denied) return denied;

  const challengeId = readCookie(request, "mmb_webauthn_reg");
  if (!challengeId) {
    return NextResponse.json(
      { error: "Passkey registration challenge expired." },
      { status: 400 }
    );
  }

  const expectedChallenge = await consumeWebAuthnChallenge(
    challengeId,
    "register"
  );
  if (!expectedChallenge) {
    return NextResponse.json(
      { error: "Passkey challenge invalid or expired." },
      { status: 400 }
    );
  }

  let body: { response?: RegistrationResponseJSON; label?: string };
  try {
    body = (await request.json()) as {
      response?: RegistrationResponseJSON;
      label?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.response) {
    return NextResponse.json(
      { error: "Missing attestation response." },
      { status: 400 }
    );
  }

  const { rpID, expectedOrigin } = resolveWebAuthnConfig(request);
  const verification = await verifyRegistrationResponse({
    response: body.response,
    expectedChallenge,
    expectedOrigin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json(
      { error: "Could not verify passkey registration." },
      { status: 400 }
    );
  }

  const { credential, credentialDeviceType, credentialBackedUp } =
    verification.registrationInfo;

  await saveNewPasskey({
    _id: credential.id,
    publicKeyBase64: Buffer.from(credential.publicKey).toString("base64"),
    counter: credential.counter,
    transports: credential.transports,
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    label: body.label?.slice(0, 80) || "Android Fingerprint",
    createdAt: new Date(),
  });

  const response = NextResponse.json({ ok: true, id: credential.id });
  response.cookies.set({
    name: "mmb_webauthn_reg",
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
