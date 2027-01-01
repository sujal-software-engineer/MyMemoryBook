import {
  type AuthenticationResponseJSON,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  isHttpsRequest,
  signSessionToken,
} from "@/lib/server/auth";
import {
  consumeWebAuthnChallenge,
  getPasskeyById,
  updatePasskeyCounter,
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
  const challengeId = readCookie(request, "mmb_webauthn_auth");
  if (!challengeId) {
    return NextResponse.json(
      { error: "Passkey challenge expired." },
      { status: 400 }
    );
  }

  const expectedChallenge = await consumeWebAuthnChallenge(
    challengeId,
    "login"
  );
  if (!expectedChallenge) {
    return NextResponse.json(
      { error: "Passkey challenge invalid or expired." },
      { status: 400 }
    );
  }

  let body: { response?: AuthenticationResponseJSON };
  try {
    body = (await request.json()) as { response?: AuthenticationResponseJSON };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.response?.id) {
    return NextResponse.json(
      { error: "Missing authentication response." },
      { status: 400 }
    );
  }

  const cred = await getPasskeyById(body.response.id);
  if (!cred) {
    return NextResponse.json(
      { error: "Passkey not recognized." },
      { status: 401 }
    );
  }

  const { rpID, expectedOrigin } = resolveWebAuthnConfig(request);
  const verification = await verifyAuthenticationResponse({
    response: body.response,
    expectedChallenge,
    expectedOrigin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: cred._id,
      publicKey: new Uint8Array(Buffer.from(cred.publicKeyBase64, "base64")),
      counter: cred.counter,
      transports: cred.transports,
    },
  });

  if (!verification.verified) {
    return NextResponse.json(
      { error: "Fingerprint verification failed." },
      { status: 401 }
    );
  }

  await updatePasskeyCounter(
    cred._id,
    verification.authenticationInfo.newCounter
  );

  const token = await signSessionToken("passkey");
  const response = NextResponse.json({ ok: true, method: "passkey" });
  attachSessionCookie(response, token, request);
  response.cookies.set({
    name: "mmb_webauthn_auth",
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
