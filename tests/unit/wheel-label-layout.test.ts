import { describe, expect, it } from 'vitest';
import { getWheelLabelLayout } from '../../src/features/gameplay/wheel-label-layout';

describe('Random Wheel label layout', () => {
  it('keeps all radial labels upright and points their reading direction outward', () => {
    const rotations = Array.from({ length: 8 }, (_, index) =>
      getWheelLabelLayout('หมวดทดสอบ', index).counterRotationDegrees
    );

    expect(rotations).toEqual([-90, -90, -90, -90, -90, 90, 90, 90]);
  });

  it('reverses whole Thai grapheme clusters when a label is flipped for readability', () => {
    const label = 'เปิดอก / ล้วงลับ';
    const layout = getWheelLabelLayout(label, 6);
    const segmenter = new Intl.Segmenter('th', { granularity: 'grapheme' });
    const expected = Array.from(segmenter.segment(label), ({ segment }) => segment)
      .reverse()
      .join('');

    expect(layout.text).toBe(expected);
    expect(layout.graphemeCount).toBe(13);
  });

  it('preserves the original text order on the top and right side of the wheel', () => {
    const label = 'ชนแก้ว / ยกซด';

    expect(getWheelLabelLayout(label, 0).text).toBe(label);
    expect(getWheelLabelLayout(label, 2).text).toBe(label);
  });
});
