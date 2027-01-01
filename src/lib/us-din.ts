import type { MemoryEntry } from "@/types/memory";

export interface UsDinThrowback {
  entry: MemoryEntry;
  label: string;
}

function daysBetweenYmd(laterYmd: string, earlierYmd: string): number {
  const [y1, m1, d1] = laterYmd.split("-").map(Number);
  const [y2, m2, d2] = earlierYmd.split("-").map(Number);
  const t1 = Date.UTC(y1 ?? 2026, (m1 ?? 1) - 1, d1 ?? 1);
  const t2 = Date.UTC(y2 ?? 2026, (m2 ?? 1) - 1, d2 ?? 1);
  return Math.round((t1 - t2) / (24 * 60 * 60 * 1000));
}

/**
 * Finds the best real throwback memory for "Us din":
 * 1. Exact calendar anniversary (same MM-DD in a prior year)
 * 2. Exact day-of-month match in a prior month
 * 3. Weekly / monthly / 100-day milestone (7d, 14d, 30d, 100d)
 */
export function findUsDinThrowback(
  entries: MemoryEntry[],
  todayYmd: string
): UsDinThrowback | null {
  const [ty, tm, td] = todayYmd.split("-").map(Number);
  const todayYear = ty ?? 2026;
  const todayMonth = tm ?? 1;
  const todayDay = td ?? 1;

  const candidates: Array<{
    score: number;
    entry: MemoryEntry;
    label: string;
  }> = [];

  for (const entry of entries) {
    if (entry.deletedAt !== null || entry.entryDate >= todayYmd) continue;

    const [ey, em, ed] = entry.entryDate.split("-").map(Number);
    const eYear = ey ?? todayYear;
    const eMonth = em ?? todayMonth;
    const eDay = ed ?? todayDay;
    const diffDays = daysBetweenYmd(todayYmd, entry.entryDate);
    if (diffDays <= 0) continue;

    // 1. Year anniversary
    if (eMonth === todayMonth && eDay === todayDay && todayYear > eYear) {
      const years = todayYear - eYear;
      candidates.push({
        score: 1000 + years,
        entry,
        label: `${years} saal pehle`,
      });
      continue;
    }

    // 2. Same day of a previous month
    const totalMonths = (todayYear - eYear) * 12 + (todayMonth - eMonth);
    if (eDay === todayDay && totalMonths >= 1) {
      candidates.push({
        score: 500 + totalMonths,
        entry,
        label: `${totalMonths} mahine pehle`,
      });
      continue;
    }

    // 3. Classic milestones
    if (diffDays === 100) {
      candidates.push({ score: 300, entry, label: "100 din pehle" });
    } else if (diffDays === 30) {
      candidates.push({ score: 250, entry, label: "1 mahine pehle" });
    } else if (diffDays === 14) {
      candidates.push({ score: 200, entry, label: "2 hafte pehle" });
    } else if (diffDays === 7) {
      candidates.push({ score: 150, entry, label: "1 hafte pehle" });
    } else if (entry.usDinLabel) {
      candidates.push({ score: 100, entry, label: entry.usDinLabel });
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0];
  return top ? { entry: top.entry, label: top.label } : null;
}
