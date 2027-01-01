export interface B2EnvConfig {
  endpoint: string;
  region: string;
  bucket: string;
  keyId: string;
  applicationKey: string;
}

export function getMongoUri(): string | null {
  const uri = process.env.MONGODB_URI?.trim();
  return uri && uri.length > 0 ? uri : null;
}

export function getB2Config(): B2EnvConfig | null {
  const endpoint = process.env.B2_ENDPOINT?.trim();
  const region = process.env.B2_REGION?.trim();
  const bucket = process.env.B2_BUCKET?.trim();
  const keyId = process.env.B2_KEY_ID?.trim();
  const applicationKey = process.env.B2_APPLICATION_KEY?.trim();

  if (!endpoint || !region || !bucket || !keyId || !applicationKey) {
    return null;
  }

  return { endpoint, region, bucket, keyId, applicationKey };
}

export function getTextEncryptionKeyBytes(): Buffer | null {
  const raw = process.env.TEXT_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) {
    throw new Error(
      "TEXT_ENCRYPTION_KEY must decode to exactly 32 bytes (base64)."
    );
  }
  return buf;
}

export function getPinHash(): string | null {
  const raw = process.env.PIN_HASH?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function getSessionSecretBytes(): Uint8Array | null {
  const raw = process.env.SESSION_SECRET?.trim();
  if (!raw || raw.length < 16) return null;
  return new TextEncoder().encode(raw);
}

export function isMongoConfigured(): boolean {
  return Boolean(getMongoUri());
}

export function isB2Configured(): boolean {
  return Boolean(getB2Config());
}

export function isEncryptionConfigured(): boolean {
  try {
    return Boolean(getTextEncryptionKeyBytes());
  } catch {
    return false;
  }
}

export function isAuthConfigured(): boolean {
  return Boolean(getPinHash() && getSessionSecretBytes());
}
