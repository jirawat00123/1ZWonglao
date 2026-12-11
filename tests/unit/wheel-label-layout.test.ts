import { describe, expect, it } from 'vitest';
import { getWheelLabelLayout } from '../../src/features/gameplay/wheel-label-layout';

describe('Random Wheel label layout', () => {
  it('preserves the original reading order for all eight wheel sectors', () => {
    const labels = [
      'ชนแก้ว / ยกซด',
      'ชี้เป้าสั่งยก',
      'ลงเรือลำเดียวกัน',
      'อับอายขายขำ',
      'ดวลเดือด',
      'เมาแล้วเบลอ',
      'เปิดอก / ล้วงลับ',
      'พลิกนรก / ดวงซวย',
    ];

    for (const label of labels) {
      expect(getWheelLabelLayout(label).text).toBe(label);
    }
  });

  it('counts Thai grapheme clusters without separating vowel marks or tone marks', () => {
    const layout = getWheelLabelLayout('พลิกนรก / ดวงซวย');

    expect(layout.graphemeCount).toBe(15);
  });

  it('keeps a minimum count for an empty label to avoid division by zero', () => {
    expect(getWheelLabelLayout('').graphemeCount).toBe(1);
  });
});
