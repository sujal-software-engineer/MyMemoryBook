import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getB2Config } from "./env";

const AUDIO_MIME_EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/mpeg": "mp3",
  "audio/aac": "aac",
};

const IMAGE_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

let cachedClient: S3Client | null = null;
let cachedEndpoint = "";

function requireB2Client(): { client: S3Client; bucket: string } {
  const cfg = getB2Config();
  if (!cfg) {
    throw new Error("Backblaze B2 environment variables are not configured.");
  }

  if (!cachedClient || cachedEndpoint !== cfg.endpoint) {
    cachedClient = new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      credentials: {
        accessKeyId: cfg.keyId,
        secretAccessKey: cfg.applicationKey,
      },
      // Required for recent AWS SDK v3 with Backblaze B2
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    cachedEndpoint = cfg.endpoint;
  }

  return { client: cachedClient, bucket: cfg.bucket };
}

export function normalizeBaseMime(mime: string): string {
  return mime.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function validateUploadSpec(params: {
  kind: "audio" | "image";
  mime: string;
  size: number;
}): { ok: true; baseMime: string; ext: string } | { ok: false; reason: string } {
  const baseMime = normalizeBaseMime(params.mime);
  if (params.size <= 0) {
    return { ok: false, reason: "File cannot be empty." };
  }

  if (params.kind === "audio") {
    const ext = AUDIO_MIME_EXT[baseMime];
    if (!ext) {
      return { ok: false, reason: "Unsupported audio format." };
    }
    if (params.size > MAX_AUDIO_BYTES) {
      return { ok: false, reason: "Audio file exceeds 25 MB limit." };
    }
    return { ok: true, baseMime, ext };
  }

  const ext = IMAGE_MIME_EXT[baseMime];
  if (!ext) {
    return { ok: false, reason: "Unsupported image format." };
  }
  if (params.size > MAX_IMAGE_BYTES) {
    return { ok: false, reason: "Image file exceeds 5 MB limit." };
  }
  return { ok: true, baseMime, ext };
}

export async function createPresignedUploadUrl(params: {
  kind: "audio" | "image";
  mime: string;
  size: number;
}): Promise<{ key: string; uploadUrl: string; expiresInSec: number }> {
  const validated = validateUploadSpec(params);
  if (!validated.ok) {
    throw new Error(validated.reason);
  }

  const { client, bucket } = requireB2Client();
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const key = `media/${params.kind}/${yyyy}/${mm}/${randomUUID()}.${validated.ext}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: validated.baseMime,
    ContentLength: params.size,
  });

  const expiresInSec = 300;
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: expiresInSec,
  });

  return { key, uploadUrl, expiresInSec };
}

export async function createPresignedDownloadUrl(
  key: string
): Promise<{ url: string; expiresInSec: number }> {
  const { client, bucket } = requireB2Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  const expiresInSec = 480;
  const url = await getSignedUrl(client, command, {
    expiresIn: expiresInSec,
  });

  return { url, expiresInSec };
}

export async function deleteB2Object(key: string): Promise<void> {
  const { client, bucket } = requireB2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}
