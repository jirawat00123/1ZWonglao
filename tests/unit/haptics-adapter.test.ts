import { describe, expect, it } from 'vitest';
import {
  HAPTICS_PATTERNS,
  HapticsAdapter,
  type VibrationPattern,
} from '../../src/services/haptics/haptics-adapter';

describe('Haptics Adapter', () => {
  it('ส่งรูปแบบการสั่นตามเหตุการณ์ที่กำหนด', () => {
    const received: VibrationPattern[] = [];
    const adapter = new HapticsAdapter(() => (pattern) => {
      received.push(pattern);
      return true;
    });

    expect(adapter.play('select-mode')).toBe('played');
    expect(adapter.play('select-game')).toBe('played');
    expect(adapter.play('start-game')).toBe('played');
    expect(adapter.play('reveal')).toBe('played');
    expect(adapter.play('countdown')).toBe('played');
    expect(adapter.play('vote-result')).toBe('played');
    expect(adapter.play('start-timer')).toBe('played');
    expect(adapter.play('timeout')).toBe('played');
    expect(adapter.play('game-end')).toBe('played');

    expect(received).toEqual(Object.values(HAPTICS_PATTERNS));
  });

  it('ไม่เรียก Vibration API เมื่อปิด Haptics', () => {
    let calls = 0;
    const adapter = new HapticsAdapter(() => () => {
      calls += 1;
      return true;
    });

    expect(adapter.play('select-mode', false)).toBe('disabled');
    expect(calls).toBe(0);
  });

  it('รายงาน Unsupported เมื่อไม่มี Vibration API', () => {
    const adapter = new HapticsAdapter(() => undefined);
    expect(adapter.play('countdown')).toBe('unsupported');
  });

  it('รายงาน Unsupported เมื่อ Browser ปฏิเสธหรือ API โยน Error', () => {
    const rejected = new HapticsAdapter(() => () => false);
    const throwing = new HapticsAdapter(() => () => { throw new Error('blocked'); });

    expect(rejected.play('timeout')).toBe('unsupported');
    expect(throwing.play('timeout')).toBe('unsupported');
  });
});
