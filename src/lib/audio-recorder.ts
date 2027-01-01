export function isLiveMicAvailable(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  return (
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

export function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return "";
}

export function downsamplePeaks(rawPeaks: number[], targetCount = 30): number[] {
  if (rawPeaks.length === 0) {
    return Array.from({ length: targetCount }, (_, i) =>
      Math.round(28 + Math.abs(Math.sin(i * 0.7)) * 42)
    );
  }

  const out: number[] = [];
  const step = rawPeaks.length / targetCount;

  for (let i = 0; i < targetCount; i += 1) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let maxVal = 0;
    for (let j = start; j < end && j < rawPeaks.length; j += 1) {
      const val = rawPeaks[j] ?? 0;
      if (val > maxVal) maxVal = val;
    }
    out.push(Math.max(16, Math.min(96, Math.round(maxVal))));
  }
  return out;
}

export function vibrateLight(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(pattern);
  }
}

export async function acquireScreenWakeLock(): Promise<WakeLockSentinel | null> {
  if (
    typeof navigator === "undefined" ||
    !("wakeLock" in navigator) ||
    !navigator.wakeLock?.request
  ) {
    return null;
  }
  try {
    return await navigator.wakeLock.request("screen");
  } catch {
    return null;
  }
}
