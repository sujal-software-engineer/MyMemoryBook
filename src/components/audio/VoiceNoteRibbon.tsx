"use client";

import { Loader2, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDuration } from "@/lib/date-utils";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import { cacheRemoteMediaOnPhone } from "@/lib/sync";
import type { AudioAttachment, CategoryKey } from "@/types/memory";

interface VoiceNoteRibbonProps {
  audio: AudioAttachment;
  category?: CategoryKey;
  onRemove?: () => void;
  compact?: boolean;
}

const SPEEDS = [1, 1.5, 2] as const;

export function VoiceNoteRibbon({
  audio,
  category = "love",
  onRemove,
  compact = false,
}: VoiceNoteRibbonProps) {
  const theme = ROOM_SURFACE_THEMES[category];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoPlayAfterLoadRef = useRef(false);

  const [remoteUrl, setRemoteUrl] = useState<string | null>(null);
  const [isLoadingRemote, setIsLoadingRemote] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(audio.durationSec);
  const [speedIndex, setSpeedIndex] = useState(0);

  const speed = SPEEDS[speedIndex] ?? 1;
  const effectiveUrl = audio.url || remoteUrl || "";

  useEffect(() => {
    if (!effectiveUrl) return;
    const el = new Audio(effectiveUrl);
    el.preload = "metadata";
    audioRef.current = el;

    const handleLoaded = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDurationSec(el.duration);
      }
    };
    const handleTime = () => setCurrentSec(el.currentTime);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentSec(0);
    };

    el.addEventListener("loadedmetadata", handleLoaded);
    el.addEventListener("timeupdate", handleTime);
    el.addEventListener("ended", handleEnded);

    if (autoPlayAfterLoadRef.current) {
      autoPlayAfterLoadRef.current = false;
      void el
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }

    return () => {
      el.pause();
      el.removeEventListener("loadedmetadata", handleLoaded);
      el.removeEventListener("timeupdate", handleTime);
      el.removeEventListener("ended", handleEnded);
      audioRef.current = null;
    };
  }, [effectiveUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.playbackRate = speed;
    }
  }, [speed]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (isPlaying && el) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (!effectiveUrl && audio.key) {
      setIsLoadingRemote(true);
      autoPlayAfterLoadRef.current = true;
      try {
        const cached = await cacheRemoteMediaOnPhone({
          id: audio.id,
          kind: "audio",
        });
        if (cached) {
          setRemoteUrl(cached);
        } else {
          autoPlayAfterLoadRef.current = false;
        }
      } finally {
        setIsLoadingRemote(false);
      }
      return;
    }

    if (!el) return;
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const cycleSpeed = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
  };

  const handleScrub = (barIndex: number) => {
    const el = audioRef.current;
    if (!el || durationSec <= 0) return;
    const ratio = (barIndex + 0.5) / audio.peaks.length;
    const targetTime = Math.max(0, Math.min(durationSec, ratio * durationSec));
    el.currentTime = targetTime;
    setCurrentSec(targetTime);
  };

  const progressRatio =
    durationSec > 0 ? Math.min(1, Math.max(0, currentSec / durationSec)) : 0;
  const activeBars = Math.round(progressRatio * audio.peaks.length);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        backgroundColor: theme.mediaCardBg,
        borderColor: theme.mediaCardBorder,
        color: theme.mediaPrimaryInk,
      }}
      className={`flex items-center gap-2.5 border ${
        category === "tech" ? "rounded-md" : "rounded-xl"
      } ${compact ? "px-2.5 py-2" : "px-3 py-2.5"}`}
    >
      <button
        type="button"
        onClick={() => void togglePlay()}
        disabled={isLoadingRemote}
        aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
        style={{
          backgroundColor: theme.playBtnBg,
          color: theme.playBtnInk,
        }}
        className={`flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
          compact ? "h-8 w-8" : "h-9 w-9"
        }`}
      >
        {isLoadingRemote ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        )}
      </button>

      <div
        role="slider"
        tabIndex={0}
        aria-label="Scrub voice note"
        aria-valuemin={0}
        aria-valuemax={Math.round(durationSec)}
        aria-valuenow={Math.round(currentSec)}
        className="flex h-8 flex-1 cursor-pointer items-center gap-[2.5px]"
      >
        {audio.peaks.map((peak, index) => (
          <button
            key={index}
            type="button"
            tabIndex={-1}
            aria-label={`Jump to ${Math.round((index / audio.peaks.length) * 100)}%`}
            onClick={() => handleScrub(index)}
            style={{
              height: `${Math.max(18, peak)}%`,
              backgroundColor:
                index < activeBars || (index === 0 && isPlaying)
                  ? theme.waveActive
                  : theme.waveInactive,
            }}
            className="min-w-[2px] flex-1 rounded-full transition-colors"
          />
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium">
        <span className="tabular-nums">
          {isPlaying || currentSec > 0
            ? formatDuration(currentSec)
            : formatDuration(durationSec)}
        </span>
        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${speed}x`}
          style={{ borderColor: theme.mediaCardBorder }}
          className="rounded border px-1.5 py-0.5 text-[11px] tabular-nums"
        >
          {speed}x
        </button>
        {onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove voice note"
            className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
