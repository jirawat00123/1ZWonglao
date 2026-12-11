import { describe, expect, it } from 'vitest';
import {
  getPenaltyDisplayText,
  getSkipDisplayText,
} from '../../src/features/gameplay/card-display-text';

describe('Gameplay card display text', () => {
  it('removes the UI label from either supported penalty prefix', () => {
    expect(getPenaltyDisplayText('ผลเมื่อข้าม: ดื่ม 3 ช็อต')).toBe('ดื่ม 3 ช็อต');
    expect(getPenaltyDisplayText('ผลเมื่อปฏิเสธหรือทำไม่ได้: ดื่ม 2 ช็อต')).toBe('ดื่ม 2 ช็อต');
  });

  it('keeps penalty text unchanged when the source has no UI label', () => {
    expect(getPenaltyDisplayText('ดื่ม 1 ช็อต')).toBe('ดื่ม 1 ช็อต');
  });

  it('removes the repeated penalty instruction from the skip row', () => {
    expect(
      getSkipDisplayText('ไม่สบายใจ ข้ามได้ทันทีโดยไม่ต้องอธิบายเหตุผล แต่ต้องรับโทษแทนภารกิจ'),
    ).toBe('ไม่สบายใจ ข้ามได้ทันทีโดยไม่ต้องอธิบายเหตุผล');
    expect(
      getSkipDisplayText('ไม่อยากทำ ข้ามได้เลย ไม่ต้องอธิบายเหตุผล แต่ต้องรับโทษตามการ์ด'),
    ).toBe('ไม่อยากทำ ข้ามได้เลย ไม่ต้องอธิบายเหตุผล');
  });

  it('removes references to the result field from the skip row', () => {
    expect(
      getSkipDisplayText('ไม่สบายใจ ข้ามได้ทันที แล้วดูผลในช่องผล'),
    ).toBe('ไม่สบายใจ ข้ามได้ทันที');
  });

  it('preserves skip wording that contains no result reference', () => {
    expect(getSkipDisplayText('ไม่สะดวก ข้ามได้ทันทีโดยไม่ต้องอธิบาย')).toBe(
      'ไม่สะดวก ข้ามได้ทันทีโดยไม่ต้องอธิบาย',
    );
  });
});
