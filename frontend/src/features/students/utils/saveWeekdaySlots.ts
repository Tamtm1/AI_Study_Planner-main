/** Save separately so a failed day can be retried without repeating successful days. */
export async function saveWeekdaySlots(
  days: number[],
  save: (weekday: number) => Promise<unknown>,
) {
  const savedDays: number[] = [];
  const failedDays: number[] = [];
  for (const weekday of [...new Set(days)].sort((a, b) => a - b)) {
    try {
      await save(weekday);
      savedDays.push(weekday);
    } catch {
      failedDays.push(weekday);
    }
  }
  return { savedDays, failedDays };
}
