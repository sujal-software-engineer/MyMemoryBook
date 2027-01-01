import { type Collection, MongoClient } from "mongodb";
import type { CategoryKey } from "@/types/memory";
import type { EncryptedTextPayload } from "./crypto";
import { getMongoUri } from "./env";

export interface MongoMediaItem {
  id: string;
  kind: "audio" | "image";
  key: string;
  mime: string;
  size: number;
  durationSec?: number;
  peaks?: number[];
  width?: number;
  height?: number;
  label?: string;
}

export interface MongoFollowUpDoc {
  id: string;
  createdAt: Date;
  entryDate: string;
  text: EncryptedTextPayload;
}

export interface MongoEntryDoc {
  _id: string;
  category: CategoryKey;
  entryDate: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  text: EncryptedTextPayload | null;
  media: MongoMediaItem[];
  followUps: MongoFollowUpDoc[];
  usDinLabel?: string;
}

declare global {
  var __mmbMongoClientPromise: Promise<MongoClient> | undefined;
  var __mmbIndexesReady: boolean | undefined;
}

async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  if (!globalThis.__mmbMongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    globalThis.__mmbMongoClientPromise = client.connect().catch((err) => {
      globalThis.__mmbMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis.__mmbMongoClientPromise;
}

export async function getEntriesCollection(): Promise<
  Collection<MongoEntryDoc>
> {
  const client = await getMongoClient();
  const db = client.db();
  const col = db.collection<MongoEntryDoc>("entries");

  if (!globalThis.__mmbIndexesReady) {
    await Promise.all([
      col.createIndex({ deletedAt: 1, entryDate: -1, createdAt: -1 }),
      col.createIndex({
        category: 1,
        deletedAt: 1,
        entryDate: -1,
        createdAt: -1,
      }),
    ]);
    globalThis.__mmbIndexesReady = true;
  }

  return col;
}
