import { z } from "zod";

export const CategoryEnum = z.enum(["tech", "gym", "love", "circle", "wander"]);

export const EntryIdSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{8,128}$/, "Invalid entry id");

export const MediaItemSchema = z.object({
  id: z.string().min(4).max(128),
  kind: z.enum(["audio", "image"]),
  key: z.string().regex(/^media\/(audio|image)\/\d{4}\/\d{2}\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/),
  mime: z.string().min(3).max(128),
  size: z.number().int().positive().max(30 * 1024 * 1024),
  durationSec: z.number().nonnegative().max(14400).optional(),
  peaks: z.array(z.number().min(0).max(100)).max(120).optional(),
  width: z.number().int().positive().max(12000).optional(),
  height: z.number().int().positive().max(12000).optional(),
  label: z.string().max(160).optional(),
});

export const CreateEntrySchema = z
  .object({
    id: EntryIdSchema,
    category: CategoryEnum,
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    createdAt: z.iso.datetime({ offset: true }).optional(),
    text: z.string().max(100_000).default(""),
    media: z.array(MediaItemSchema).max(20).default([]),
  })
  .refine(
    (data) => data.text.trim().length > 0 || data.media.length > 0,
    "Entry cannot be completely empty."
  );

export const UpdateEntrySchema = z
  .object({
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    text: z.string().max(100_000).optional(),
    media: z.array(MediaItemSchema).max(20).optional(),
    deletedAt: z.iso.datetime({ offset: true }).nullable().optional(),
  });

export const AddFollowUpSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{4,128}$/),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  createdAt: z.iso.datetime({ offset: true }).optional(),
  text: z.string().trim().min(1).max(20_000),
});

export const UploadUrlRequestSchema = z.object({
  kind: z.enum(["audio", "image"]),
  mime: z.string().min(3).max(128),
  size: z.number().int().positive().max(25 * 1024 * 1024),
});
