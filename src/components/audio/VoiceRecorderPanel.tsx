"use client";

import { Mic, Square, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  acquireScreenWakeLock,
  isLiveMicAvailable,
  pickSupportedAudioMime,
  vibrateLight,
} from "@/lib/audio-recorder";
import { formatDuration } from "@/lib/date-utils";
import {
  appendRecordingChunk,
  discardRecordingSession,
  finalizeRecordingSession,
  saveMediaBlob,
  startRecordingSession,
} from "@/lib/db";
import { createWarmToneWavDataUrl } from "@/lib/mock-data";
import { ROOM_SURFACE_THEMES } from "@/lib/room-ui-theme";
import type { AudioAttachment, CategoryKey } from "@/types/memory";

interface VoiceRecorderPanelProps {
  category?: CategoryKey;
  draftId: string;
  editEntryId?: string | null;
  onRecorded: (attachment: AudioAttachment) => void;
  onCancel: () => void;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mimeMatch = header?.match(/data:([^;]+)/);
  const mime = mimeMatch?.[1] ?? "audio/wav";
  const binary = atob(base64 ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function VoiceRecorderPanel({
  category = "love",
  draftId,
  editEntryId = null,
  onRecorded,
  onCancel,
}: VoiceRecorderPanelProps) {
  const theme = ROOM_SURFACE_THEMES[category];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const peaksRef = useRef<number[]>([]);
  const startMsRef = useRef<number>(0);
  const sessionIdRef = useRef<string | null>(null);
  const seqRef = useRef<number>(0);
  const chunkWritesRef = useRef<Promise<void>[]>([]);
  const discardedRef = useRef<boolean>(false);
  const onRecordedRef = useRef(onRecorded);

  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  const [status, setStatus] = useState<
    "starting" | "recording" | "finalizing" | "http-fallback" | "error"
  >("starting");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cleanupHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (wakeLockRef.current) {
      void wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    discardedRef.current = false;

    async function beginRecording() {
      if (!isLiveMicAvailable()) {
        setStatus("http-fallback");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const mime = pickSupportedAudioMime();
        const recorder = mime
          ? new MediaRecorder(stream, {
              mimeType: mime,
              audioBitsPerSecond: 32000,
            })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });

        const sessionId = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        sessionIdRef.current = sessionId;
        seqRef.current = 0;
        chunkWritesRef.current = [];
        peaksRef.current = [];
        recorderRef.current = recorder;

        await startRecordingSession({
          sessionId,
          draftId,
          category,
          editEntryId,
          mime: recorder.mimeType || mime || "audio/webm",
        });

        recorder.ondataavailable = (event) => {
          if (event.data.size <= 0 || discardedRef.current) return;
          const seq = seqRef.current;
          seqRef.current += 1;
          const writePromise = appendRecordingChunk({
            sessionId,
            seq,
            blob: event.data,
            latestPeaks: peaksRef.current.slice(-120),
          });
          chunkWritesRef.current.push(writePromise);
        };

        recorder.onstop = async () => {
          cleanupHardware();
          if (discardedRef.current) {
            await discardRecordingSession(sessionId);
            return;
          }
          setStatus("finalizing");
          await Promise.allSettled(chunkWritesRef.current);
          const duration = Math.max(
            1,
            Math.round((Date.now() - startMsRef.current) / 1000)
          );
          const attachment = await finalizeRecordingSession({
            sessionId,
            durationSec: duration,
            peaks: peaksRef.current,
          });
          sessionIdRef.current = null;
          vibrateLight([15, 25]);
          if (attachment) {
            onRecordedRef.current(attachment);
          }
        };

        const ctx = new AudioContext();
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        const freqData = new Uint8Array(analyser.frequencyBinCount);

        wakeLockRef.current = await acquireScreenWakeLock();
        startMsRef.current = Date.now();
        // Store chunks every 3.5 seconds so an unexpected close loses at most ~3.5s
        recorder.start(3500);
        vibrateLight(18);
        setStatus("recording");

        const drawFrame = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(freqData);

          let sum = 0;
          for (let i = 0; i < freqData.length; i += 1) {
            sum += freqData[i] ?? 0;
          }
          const avg = freqData.length > 0 ? sum / freqData.length : 0;
          const level = Math.min(96, Math.max(14, Math.round((avg / 140) * 100)));
          peaksRef.current.push(level);
          setElapsedSec(Math.floor((Date.now() - startMsRef.current) / 1000));

          const canvas = canvasRef.current;
          if (canvas) {
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const targetW = Math.max(1, Math.floor(rect.width * dpr));
            const targetH = Math.max(1, Math.floor(rect.height * dpr));
            if (canvas.width !== targetW || canvas.height !== targetH) {
              canvas.width = targetW;
              canvas.height = targetH;
            }
            const c = canvas.getContext("2d");
            if (c) {
              c.setTransform(dpr, 0, 0, dpr, 0, 0);
              c.clearRect(0, 0, rect.width, rect.height);
              const barCount = 32;
              const gap = 3;
              const barW = Math.max(
                2,
                (rect.width - gap * (barCount - 1)) / barCount
              );
              const slice = peaksRef.current.slice(-barCount);

              for (let i = 0; i < barCount; i += 1) {
                const idx = slice.length - barCount + i;
                const val = idx >= 0 ? (slice[idx] ?? 18) : 14;
                const h = Math.max(4, (val / 100) * (rect.height - 4));
                const x = i * (barW + gap);
                const y = (rect.height - h) / 2;
                c.fillStyle = idx >= 0 ? theme.waveActive : theme.waveInactive;
                if (typeof c.roundRect === "function") {
                  c.beginPath();
                  c.roundRect(x, y, barW, h, 999);
                  c.fill();
                } else {
                  c.fillRect(x, y, barW, h);
                }
              }
            }
          }

          rafRef.current = requestAnimationFrame(drawFrame);
        };

        rafRef.current = requestAnimationFrame(drawFrame);
      } catch (err) {
        cleanupHardware();
        setStatus("error");
        const message =
          err instanceof Error ? err.message : "Mic permission denied.";
        setErrorMsg(message);
      }
    }

    const flushBuffer = () => {
      const rec = recorderRef.current;
      if (rec && rec.state === "recording") {
        try {
          rec.requestData();
        } catch {
          // Ignore browsers that throw on requestData while stopping
        }
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        flushBuffer();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", flushBuffer);

    void beginRecording();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", flushBuffer);
      // Flush active chunk on unmount instead of discarding chunks so recovery works
      flushBuffer();
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      cleanupHardware();
    };
  }, [
    category,
    cleanupHardware,
    draftId,
    editEntryId,
    theme.waveActive,
    theme.waveInactive,
  ]);

  const stopAndSave = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
  };

  const cancelAndDiscard = async () => {
    discardedRef.current = true;
    const sid = sessionIdRef.current;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    cleanupHardware();
    if (sid) {
      await discardRecordingSession(sid);
      sessionIdRef.current = null;
    }
    onCancel();
  };

  const handleSimulatedVoice = async () => {
    vibrateLight([15, 25]);
    const dataUrl = createWarmToneWavDataUrl(293.66, 5);
    const blob = dataUrlToBlob(dataUrl);
    const id = `aud-${Date.now()}`;
    const url = await saveMediaBlob({
      id,
      kind: "audio",
      mime: blob.type,
      blob,
    });
    onRecordedRef.current({
      id,
      url,
      mime: blob.type,
      size: blob.size,
      durationSec: 5,
      peaks: [
        20, 38, 56, 72, 48, 30, 62, 86, 70, 52, 34, 68, 90, 74, 46, 32, 58, 82,
        64, 40, 28, 50, 74, 60, 42, 30, 48, 66, 44, 24,
      ],
      createdAt: new Date().toISOString(),
    });
  };

  if (status === "http-fallback" || status === "error") {
    return (
      <div
        style={{
          backgroundColor: theme.mediaCardBg,
          borderColor: theme.mediaCardBorder,
          color: theme.mediaPrimaryInk,
        }}
        className="rounded-xl border p-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 text-xs leading-relaxed">
            <p className="font-semibold">
              {status === "http-fallback"
                ? "Mic needs a secure origin on Android Chrome"
                : "Mic couldn't start"}
            </p>
            <p style={{ color: theme.mediaMutedInk }}>
              {status === "http-fallback"
                ? "Enable chrome://flags/#unsafely-treat-insecure-origin-as-secure for this URL, or open via localhost (adb reverse) — or add a 5s sample clip to test saving."
                : errorMsg}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void cancelAndDiscard()}
            aria-label="Close voice panel"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSimulatedVoice()}
            style={{
              backgroundColor: theme.playBtnBg,
              color: theme.playBtnInk,
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Add sample voice note (5s)</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: theme.mediaCardBg,
        borderColor: theme.mediaCardBorder,
        color: theme.mediaPrimaryInk,
      }}
      className="flex items-center gap-3 rounded-xl border px-3 py-2.5"
    >
      <div
        style={{
          backgroundColor: theme.playBtnBg,
          color: theme.playBtnInk,
        }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
      >
        <Mic className="h-4 w-4 animate-pulse" />
      </div>

      <div className="min-w-0 flex-1">
        <canvas
          ref={canvasRef}
          aria-label="Live audio recording waveform"
          className="h-8 w-full"
        />
      </div>

      <span className="shrink-0 text-xs font-semibold tabular-nums">
        {status === "finalizing" ? "Saving..." : formatDuration(elapsedSec)}
      </span>

      <button
        type="button"
        onClick={stopAndSave}
        disabled={status === "finalizing"}
        aria-label="Stop and keep voice note"
        style={{
          backgroundColor: theme.playBtnBg,
          color: theme.playBtnInk,
        }}
        className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-60"
      >
        <Square className="h-3 w-3 fill-current" />
        <span>Stop</span>
      </button>

      <button
        type="button"
        onClick={() => void cancelAndDiscard()}
        aria-label="Discard recording"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-75 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
