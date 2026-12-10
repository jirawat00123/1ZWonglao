import { describe, expect, it } from 'vitest';
import {
  canContinueToGames,
  canSelectPlayerGroup,
  getMinimumPlayerCount,
  selectGameMode,
  selectPlayerGroup,
} from '../../src/features/home/home-selection';

describe('การเลือกโหมดและจำนวนผู้เล่นหน้าแรก', () => {
  it('ยังไปหน้าเลือกเกมไม่ได้จนกว่าจะเลือกโหมดและจำนวนผู้เล่นครบ', () => {
    expect(canContinueToGames({ mode: null, players: null })).toBe(false);
    expect(canContinueToGames({ mode: 'general', players: null })).toBe(false);
    expect(canContinueToGames({ mode: null, players: 'two' })).toBe(false);
  });

  it('ไปหน้าเลือกเกมได้เมื่อโหมดทั่วไปเลือกจำนวนผู้เล่นครบ', () => {
    expect(canContinueToGames({ mode: 'general', players: 'two' })).toBe(true);
    expect(canContinueToGames({ mode: 'general', players: 'three-plus' })).toBe(true);
  });

  it('เลือกโหมด 18+ แล้วล็อกจำนวนผู้เล่นเป็น 2 คนทันที', () => {
    expect(selectGameMode({ mode: 'general', players: 'three-plus' }, 'adult')).toEqual({
      mode: 'adult',
      players: 'two',
    });
  });

  it('โหมด 18+ ไม่อนุญาตให้เลือก 3 คนขึ้นไป', () => {
    const selection = { mode: 'adult' as const, players: 'two' as const };
    expect(canSelectPlayerGroup('adult', 'three-plus')).toBe(false);
    expect(selectPlayerGroup(selection, 'three-plus')).toEqual(selection);
    expect(canContinueToGames({ mode: 'adult', players: 'three-plus' })).toBe(false);
  });

  it('เปลี่ยนจากโหมด 18+ กลับโหมดทั่วไปโดยคงจำนวน 2 คนไว้และปลดล็อก 3+', () => {
    const general = selectGameMode({ mode: 'adult', players: 'two' }, 'general');
    expect(general).toEqual({ mode: 'general', players: 'two' });
    expect(canSelectPlayerGroup('general', 'three-plus')).toBe(true);
    expect(selectPlayerGroup(general, 'three-plus')).toEqual({ mode: 'general', players: 'three-plus' });
  });

  it('กำหนดจำนวนขั้นต่ำของกลุ่ม 2 คนและ 3 คนขึ้นไปได้ถูกต้อง', () => {
    expect(getMinimumPlayerCount('two')).toBe(2);
    expect(getMinimumPlayerCount('three-plus')).toBe(3);
  });
});
