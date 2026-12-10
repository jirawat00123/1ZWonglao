/**
 * Fisher–Yates shuffle. Returns a fresh array and never mutates the input.
 */
export function shuffleCards<T>(cards: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...cards];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const sample = random();
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
      throw new RangeError('ตัวสุ่มต้องคืนค่าตั้งแต่ 0 ถึงน้อยกว่า 1');
    }

    const swapIndex = Math.floor(sample * (index + 1));
    const current = shuffled[index];
    const target = shuffled[swapIndex];
    if (current === undefined || target === undefined) continue;
    shuffled[index] = target;
    shuffled[swapIndex] = current;
  }

  return shuffled;
}
