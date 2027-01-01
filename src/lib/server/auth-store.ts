import { type Collection, MongoClient } from "mongodb";
import { getMongoUri } from "./env";

export interface PinRateLimitDoc {
  _id: string;
  failures: number;
  lockedUntil: Date | null;
  updatedAt: Date;
}

export interface PasskeyCredentialDoc {
  _id: string; // base64url credential ID
  publicKeyBase64: string;
  counter: number;
  transports?: string[];
  deviceType?: string;
  backedUp?: boolean;
  label: string;
  createdAt: Date;
}

export interface WebAuthnChallengeDoc {
  _id: string;
  kind: "register" | "login";
  challenge: string;
  expiresAt: Date;
}

declare global {
  var __mmbAuthMongoPromise: Promise<MongoClient> | undefined;
  var __mmbAuthIndexesReady: boolean | undefined;
}

async function getAuthMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }
  if (!globalThis.__mmbAuthMongoPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    globalThis.__mmbAuthMongoPromise = client.connect().catch((err) => {
      globalThis.__mmbAuthMongoPromise = undefined;
      throw err;
    });
  }
  return globalThis.__mmbAuthMongoPromise;
}

async function getAuthCollections(): Promise<{
  rateLimit: Collection<PinRateLimitDoc>;
  passkeys: Collection<PasskeyCredentialDoc>;
  challenges: Collection<WebAuthnChallengeDoc>;
}> {
  const client = await getAuthMongoClient();
  const db = client.db();
  const rateLimit = db.collection<PinRateLimitDoc>("auth_rate_limit");
  const passkeys = db.collection<PasskeyCredentialDoc>("passkeys");
  const challenges = db.collection<WebAuthnChallengeDoc>(
    "webauthn_challenges"
  );

  if (!globalThis.__mmbAuthIndexesReady) {
    await challenges.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    globalThis.__mmbAuthIndexesReady = true;
  }

  return { rateLimit, passkeys, challenges };
}

const MAX_PIN_FAILURES = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export async function getPinLockStatus(): Promise<{
  locked: boolean;
  lockedUntilMs: number | null;
  failures: number;
}> {
  const { rateLimit } = await getAuthCollections();
  const doc = await rateLimit.findOne({ _id: "pin" });
  if (!doc || !doc.lockedUntil) {
    return {
      locked: false,
      lockedUntilMs: null,
      failures: doc?.failures ?? 0,
    };
  }

  const now = Date.now();
  const lockMs = doc.lockedUntil.getTime();
  if (lockMs <= now) {
    await rateLimit.updateOne(
      { _id: "pin" },
      { $set: { failures: 0, lockedUntil: null, updatedAt: new Date() } }
    );
    return { locked: false, lockedUntilMs: null, failures: 0 };
  }

  return { locked: true, lockedUntilMs: lockMs, failures: doc.failures };
}

export async function recordFailedPinAttempt(): Promise<{
  locked: boolean;
  lockedUntilMs: number | null;
  remainingTries: number;
}> {
  const { rateLimit } = await getAuthCollections();
  const now = new Date();
  const existing = await rateLimit.findOne({ _id: "pin" });
  const prevFailures =
    existing?.lockedUntil && existing.lockedUntil.getTime() <= now.getTime()
      ? 0
      : (existing?.failures ?? 0);

  const nextFailures = prevFailures + 1;
  const shouldLock = nextFailures >= MAX_PIN_FAILURES;
  const lockedUntil = shouldLock
    ? new Date(now.getTime() + LOCK_DURATION_MS)
    : null;

  await rateLimit.updateOne(
    { _id: "pin" },
    {
      $set: {
        failures: nextFailures,
        lockedUntil,
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  return {
    locked: shouldLock,
    lockedUntilMs: lockedUntil ? lockedUntil.getTime() : null,
    remainingTries: Math.max(0, MAX_PIN_FAILURES - nextFailures),
  };
}

export async function resetPinFailures(): Promise<void> {
  const { rateLimit } = await getAuthCollections();
  await rateLimit.updateOne(
    { _id: "pin" },
    { $set: { failures: 0, lockedUntil: null, updatedAt: new Date() } },
    { upsert: true }
  );
}

export async function listPasskeys(): Promise<PasskeyCredentialDoc[]> {
  const { passkeys } = await getAuthCollections();
  return passkeys.find({}).sort({ createdAt: -1 }).toArray();
}

export async function getPasskeyById(
  id: string
): Promise<PasskeyCredentialDoc | null> {
  const { passkeys } = await getAuthCollections();
  return passkeys.findOne({ _id: id });
}

export async function saveNewPasskey(doc: PasskeyCredentialDoc): Promise<void> {
  const { passkeys } = await getAuthCollections();
  await passkeys.updateOne(
    { _id: doc._id },
    { $set: doc },
    { upsert: true }
  );
}

export async function updatePasskeyCounter(
  id: string,
  newCounter: number
): Promise<void> {
  const { passkeys } = await getAuthCollections();
  await passkeys.updateOne({ _id: id }, { $set: { counter: newCounter } });
}

export async function saveWebAuthnChallenge(params: {
  id: string;
  kind: "register" | "login";
  challenge: string;
}): Promise<void> {
  const { challenges } = await getAuthCollections();
  await challenges.updateOne(
    { _id: params.id },
    {
      $set: {
        kind: params.kind,
        challenge: params.challenge,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    },
    { upsert: true }
  );
}

export async function consumeWebAuthnChallenge(
  id: string,
  kind: "register" | "login"
): Promise<string | null> {
  const { challenges } = await getAuthCollections();
  const doc = await challenges.findOneAndDelete({
    _id: id,
    kind,
    expiresAt: { $gt: new Date() },
  });
  return doc?.challenge ?? null;
}
