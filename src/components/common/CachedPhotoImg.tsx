"use client";

import { useEffect, useState } from "react";
import { cacheRemoteMediaOnPhone } from "@/lib/sync";
import type { PhotoAttachment } from "@/types/memory";

interface CachedPhotoImgProps {
  photo: PhotoAttachment;
  className?: string;
}

export function CachedPhotoImg({ photo, className }: CachedPhotoImgProps) {
  const [remoteUrl, setRemoteUrl] = useState<string | null>(null);
  const resolvedUrl = photo.url || remoteUrl || "";

  useEffect(() => {
    if (photo.url || !photo.key) return;

    let cancelled = false;
    void cacheRemoteMediaOnPhone({ id: photo.id, kind: "image" }).then(
      (cachedUrl) => {
        if (!cancelled && cachedUrl) {
          setRemoteUrl(cachedUrl);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [photo.id, photo.key, photo.url]);

  if (!resolvedUrl) {
    return (
      <div
        aria-label={photo.label}
        className={`flex items-center justify-center bg-black/15 text-[10px] opacity-60 ${className ?? ""}`}
      >
        Loading...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={resolvedUrl} alt={photo.label} className={className} />
  );
}
