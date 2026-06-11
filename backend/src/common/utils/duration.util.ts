/**
 * Converts a human-friendly ms-style duration string (e.g. "15m", "7d", "30s")
 * to a Date in the future. Falls back to seconds if no suffix is given.
 */
export function dateFromDuration(duration: string, from: Date = new Date()): Date {
  const match = /^(\d+)\s*(ms|s|m|h|d|w)?$/i.exec(duration.trim());
  if (!match) {
    throw new Error(`Invalid duration string: ${duration}`);
  }

  const value = parseInt(match[1], 10);
  const unit = (match[2] ?? 's').toLowerCase();

  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
    w: 604_800_000,
  };

  return new Date(from.getTime() + value * multipliers[unit]);
}
