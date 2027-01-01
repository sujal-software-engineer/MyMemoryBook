const objectUrlMap = new Map<string, string>();

export function getOrCreateMediaUrl(id: string, blob: Blob): string {
  const existing = objectUrlMap.get(id);
  if (existing) return existing;
  const created = URL.createObjectURL(blob);
  objectUrlMap.set(id, created);
  return created;
}

export function revokeMediaUrl(id: string): void {
  const existing = objectUrlMap.get(id);
  if (!existing) return;
  URL.revokeObjectURL(existing);
  objectUrlMap.delete(id);
}
