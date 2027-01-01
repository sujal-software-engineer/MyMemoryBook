import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { getTextEncryptionKeyBytes } from "./env";

export interface EncryptedTextPayload {
  iv: string;
  tag: string;
  data: string;
}

function requireKey(): Buffer {
  const key = getTextEncryptionKeyBytes();
  if (!key) {
    throw new Error("TEXT_ENCRYPTION_KEY is not configured.");
  }
  return key;
}

export function encryptText(plaintext: string): EncryptedTextPayload {
  const key = requireKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

export function decryptText(payload: EncryptedTextPayload): string {
  const key = requireKey();
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const ciphertext = Buffer.from(payload.data, "base64");

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function encryptNullableText(
  plaintext: string
): EncryptedTextPayload | null {
  if (!plaintext) return null;
  return encryptText(plaintext);
}

export function decryptNullableText(
  payload: EncryptedTextPayload | null
): string {
  if (!payload) return "";
  return decryptText(payload);
}
