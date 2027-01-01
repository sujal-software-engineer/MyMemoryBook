"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { CachedPhotoImg } from "@/components/common/CachedPhotoImg";
import type { PhotoAttachment } from "@/types/memory";

interface PhotoLightboxProps {
  photo: PhotoAttachment | null;
  onClose: () => void;
}

export function PhotoLightbox({ photo, onClose }: PhotoLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.label}
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#17161C]/94 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo view"
        className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/18 bg-white/10 text-[#EDEBF2]"
      >
        <X className="h-5 w-5" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[390px] rounded-md bg-white p-2.5 pb-4 shadow-2xl"
      >
        <div className="overflow-hidden rounded-[2px] bg-[#1F1D26]">
          <CachedPhotoImg
            photo={photo}
            className="max-h-[70dvh] w-full object-contain"
          />
        </div>
        <p className="mt-2.5 text-center text-xs font-medium text-[#17161C]">
          {photo.label}
        </p>
      </div>
    </div>
  );
}
