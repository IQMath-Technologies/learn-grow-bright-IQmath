export function percentageScore(correct: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 10000) / 100;
}

export function didPass(percentage: number, passPercent: number) {
  return percentage >= passPercent;
}

export function shuffleItems<T>(items: T[], randomIndex: (max: number) => number) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapWith = randomIndex(index + 1);
    const current = next[index];
    const other = next[swapWith];
    if (current === undefined || other === undefined) continue;
    next[index] = other;
    next[swapWith] = current;
  }
  return next;
}

export function endsAtIso(startedAt: string, durationMinutes: number) {
  return new Date(new Date(startedAt).getTime() + durationMinutes * 60 * 1000).toISOString();
}

export function isAttemptExpired(startedAt: string, durationMinutes: number, now = Date.now()) {
  return now >= new Date(startedAt).getTime() + durationMinutes * 60 * 1000;
}
