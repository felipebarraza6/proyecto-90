export function trackingDays(start: Date, today: string, length: number) {
  const elapsed = 1 + Math.floor((Date.parse(`${today}T12:00:00Z`) - start.getTime()) / 86400000);
  return length === 90 && elapsed > length ? elapsed : length;
}

export function controlDays(days: readonly number[], elapsed: number, length = 90) {
  const result = new Set(days);
  if (length === 90 && Number.isFinite(elapsed)) {
    for (let day = 120; day - 30 < elapsed; day += 30) result.add(day);
  }
  return [...result].sort((a, b) => a - b);
}
