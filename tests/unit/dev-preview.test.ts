import { describe, expect, it } from 'vitest';
import type { ContentBundle, ContentSelection } from '../../src/domain/content/types';
import { buildDevPreviewAvailability } from '../../src/features/gameplay/dev-preview';

const bundle: ContentBundle = {
  cards: [],
  games: [],
  modes: {
    โหมด: [
      {
        รหัส: 'general',
        ชื่อ: 'โหมดทั่วไป',
        'จำนวนผู้เล่น': { minPlayers: 2, maxPlayers: null, 'กลุ่มที่เลือกได้': ['2 คน', '3 คนขึ้นไป'] },
        เงื่อนไข: [{ ความสัมพันธ์: 'เพื่อนซี้', 'ระดับความแรง': [1, 2] }],
      },
      {
        รหัส: 'adult',
        ชื่อ: 'โหมด 18+',
        'จำนวนผู้เล่น': { minPlayers: 2, maxPlayers: 2, 'กลุ่มที่เลือกได้': ['2 คน'] },
        เงื่อนไข: [{ ความสัมพันธ์: 'คู่รัก', 'ระดับความแรง': [3, 4] }],
      },
    ],
  },
  intensityLevels: {
    ระดับความแรง: [{ ระดับ: 1, ชื่อ: 'เบา', คำอธิบาย: 'ระดับทดสอบ' }],
  },
};

const selection: ContentSelection = { mode: 'general', players: 'three-plus', device: 'mobile' };

describe('Phase 4 Developer Preview data', () => {
  it('สร้าง Group Vote Preview โดยไม่เพิ่ม Production Content', () => {
    const availability = buildDevPreviewAvailability(bundle, selection, 'vote');
    expect(availability.isPlayable).toBe(true);
    expect(availability.game.gameType).toBe('โหวต');
    expect(availability.cards).toHaveLength(2);
    expect(availability.cards.every((card) => card.gameType === 'โหวต')).toBe(true);
    expect(availability.cards.every((card) => card.minPlayers === 3)).toBe(true);
    expect(availability.cards.every((card) => !card.hasTimer && card.timerSeconds === null)).toBe(true);
    expect(bundle.games).toHaveLength(0);
    expect(bundle.cards).toHaveLength(0);
  });

  it('สร้าง Challenge ทั่วไปที่ไม่มีตัวจับเวลา', () => {
    const availability = buildDevPreviewAvailability(bundle, selection, 'challenge-general');
    expect(availability.game.gameType).toBe('ภารกิจ');
    expect(availability.cards).toHaveLength(2);
    expect(availability.cards.every((card) => !card.hasTimer && card.timerSeconds === null)).toBe(true);
  });

  it('สร้าง Challenge Timer ที่มีเวลาคงที่มาจากการ์ดแต่ละใบ', () => {
    const availability = buildDevPreviewAvailability(bundle, selection, 'challenge-timer');
    expect(availability.game.gameType).toBe('ภารกิจ');
    expect(availability.cards.map((card) => card.timerSeconds).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([5, 10]);
    expect(availability.cards.every((card) => card.hasTimer)).toBe(true);
  });

  it('ยังคงมี Secret Card เฉพาะใน Turn-based Preview', () => {
    const availability = buildDevPreviewAvailability(bundle, selection, 'turn-based');
    expect(availability.game.gameType).toBe('ผลัดกันเล่น');
    expect(availability.cards.some((card) => card.isSecret)).toBe(true);
    expect(availability.cards.every((card) => card.gameType === 'ผลัดกันเล่น')).toBe(true);
  });
});
