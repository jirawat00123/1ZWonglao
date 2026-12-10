import { describe, expect, it } from 'vitest';
import { shuffleCards } from '../../src/domain/game-engine/shuffle-bag';

describe('Shuffle Bag', () => {
  it('คืนค่ารายการทุกใบหนึ่งครั้งโดยไม่แก้ Array ต้นฉบับ', () => {
    const cards = ['A', 'B', 'C', 'D'];
    const original = [...cards];
    const shuffled = shuffleCards(cards, () => 0.42);
    expect(shuffled).toHaveLength(cards.length);
    expect([...shuffled].sort()).toEqual([...cards].sort());
    expect(new Set(shuffled).size).toBe(cards.length);
    expect(cards).toEqual(original);
    expect(shuffled).not.toBe(cards);
  });

  it('รองรับชุดที่มีการ์ดเดียวและชุดว่าง', () => {
    expect(shuffleCards(['A'])).toEqual(['A']);
    expect(shuffleCards([])).toEqual([]);
  });

  it('ปฏิเสธค่าจาก random ที่อยู่นอกช่วง 0 ถึงน้อยกว่า 1', () => {
    expect(() => shuffleCards(['A', 'B'], () => 1)).toThrow(RangeError);
    expect(() => shuffleCards(['A', 'B'], () => -0.1)).toThrow(RangeError);
  });
});
