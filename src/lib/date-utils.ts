const IST_TIMEZONE = "Asia/Kolkata";

export function getTodayIstString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function shiftIstDate(baseYmd: string, deltaDays: number): string {
  const [y, m, d] = baseYmd.split("-").map(Number);
  const utc = Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + deltaDays);
  return new Date(utc).toISOString().slice(0, 10);
}

export function formatShortStamp(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(dt);
}

export function formatLongLetterDate(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function formatTimeLabel(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Shaam";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(dt);
}

export function formatDateGroupHeading(ymd: string, todayYmd: string): string {
  if (ymd === todayYmd) return "Aaj";
  if (ymd === shiftIstDate(todayYmd, -1)) return "Kal";
  return formatLongLetterDate(ymd);
}

export function getTimeBasedGreeting(date = new Date()): {
  title: string;
  subtitle: string;
} {
  const hourStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const hour = Number.parseInt(hourStr, 10);

  if (hour >= 5 && hour < 12) {
    return {
      title: "Subah ho gayi",
      subtitle: "Nayi subah, shant mann — kuch yaad rakhna hai?",
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      title: "Dopahar ka waqt",
      subtitle: "Chalte-chalte ek chhota sa pal likh lo.",
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      title: "Shaam dhal rahi hai",
      subtitle: "Din bhar ki baatein abhi taaza hain.",
    };
  }
  return {
    title: "Raat ke khayal",
    subtitle: "Sone se pehle aaj ka ek panna rakh lo.",
  };
}

export function isAfterNinePm(date = new Date()): boolean {
  const hourStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const hour = Number.parseInt(hourStr, 10);
  return hour >= 21 || hour < 4;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
