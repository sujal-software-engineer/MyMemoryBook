import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { getSessionSecretBytes } from "./env";

export const SESSION_COOKIE_NAME = "mmb_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 12;

export interface SessionClaims {
  sub: string;
  method: "pin" | "passkey";
}

function parseCookieHeader(
  header: string | null,
  targetName: string
): string | null {
  if (!header) return null;
  const parts = header.split(";");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (name === targetName) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

export function isHttpsRequest(request: Request): boolean {
  if (process.env.NODE_ENV === "production") return true;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto === "https") return true;
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export async function signSessionToken(
  method: "pin" | "passkey"
): Promise<string> {
  const secret = getSessionSecretBytes();
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }

  return new SignJWT({ method })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SEC}s`)
    .sign(secret);
}

export async function verifySessionToken(
  token: string
): Promise<SessionClaims | null> {
  const secret = getSessionSecretBytes();
  if (!secret || !token) return null;

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    if (payload.sub !== "owner") return null;
    const method = payload.method === "passkey" ? "passkey" : "pin";
    return { sub: "owner", method };
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(
  request: Request
): Promise<SessionClaims | null> {
  const token = parseCookieHeader(
    request.headers.get("cookie"),
    SESSION_COOKIE_NAME
  );
  if (!token) return null;
  return verifySessionToken(token);
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  request: Request
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export function clearSessionCookie(
  response: NextResponse,
  request: Request
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
}

/**
 * Authoritative session check called inside every protected API route (Rule #7).
 */
export async function requireApiSession(
  request: Request
): Promise<NextResponse | null> {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
