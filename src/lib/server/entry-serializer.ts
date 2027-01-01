import type { CategoryKey } from "@/types/memory";
import { decryptNullableText, decryptText } from "./crypto";
import type { MongoEntryDoc, MongoMediaItem } from "./mongodb";

export interface CloudFollowUpDto {
  id: string;
  createdAt: string;
  entryDate: string;
  text: string;
}

export interface CloudEntryDto {
  id: string;
  category: CategoryKey;
  entryDate: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  text: string;
  media: MongoMediaItem[];
  followUps: CloudFollowUpDto[];
  usDinLabel?: string;
}

export function serializeMongoEntry(doc: MongoEntryDoc): CloudEntryDto {
  return {
    id: doc._id,
    category: doc.category,
    entryDate: doc.entryDate,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
    deletedAt: doc.deletedAt ? doc.deletedAt.toISOString() : null,
    text: decryptNullableText(doc.text),
    media: doc.media,
    followUps: doc.followUps.map((fu) => ({
      id: fu.id,
      createdAt: fu.createdAt.toISOString(),
      entryDate: fu.entryDate,
      text: decryptText(fu.text),
    })),
    ...(doc.usDinLabel ? { usDinLabel: doc.usDinLabel } : {}),
  };
}
