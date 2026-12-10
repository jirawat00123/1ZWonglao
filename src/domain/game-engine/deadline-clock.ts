export const VOTE_COUNTDOWN_SECONDS = 3;
export const VOTE_COUNTDOWN_DURATION_MS = VOTE_COUNTDOWN_SECONDS * 1000;

export function createDeadline(now: number, durationMs: number): number {
  if (!Number.isFinite(now)) {
    throw new RangeError('เวลาเริ่มต้นต้องเป็นตัวเลขที่ถูกต้อง');
  }
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError('ระยะเวลาต้องมากกว่าศูนย์');
  }
  return now + durationMs;
}

export function getRemainingMilliseconds(deadlineAt: number, now: number): number {
  if (!Number.isFinite(deadlineAt) || !Number.isFinite(now)) {
    throw new RangeError('Deadline และเวลาปัจจุบันต้องเป็นตัวเลขที่ถูกต้อง');
  }
  return Math.max(0, deadlineAt - now);
}

export function getRemainingSeconds(deadlineAt: number, now: number): number {
  return Math.ceil(getRemainingMilliseconds(deadlineAt, now) / 1000);
}

export function isDeadlineReached(deadlineAt: number, now: number): boolean {
  if (!Number.isFinite(deadlineAt) || !Number.isFinite(now)) {
    throw new RangeError('Deadline และเวลาปัจจุบันต้องเป็นตัวเลขที่ถูกต้อง');
  }
  return now >= deadlineAt;
}
