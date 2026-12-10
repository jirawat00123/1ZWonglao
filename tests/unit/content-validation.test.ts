import { describe, expect, it } from 'vitest';
import { validateContentBundle } from '../../src/data/content-validator';
import type { ContentBundle, GameCard } from '../../src/domain/content/types';

const modes: ContentBundle['modes'] = {
  โหมด: [
    {
      รหัส: 'general',
      ชื่อ: 'โหมดทั่วไป',
      จำนวนผู้เล่น: { minPlayers: 2, maxPlayers: null, กลุ่มที่เลือกได้: ['2 คน', '3 คนขึ้นไป'] },
      เงื่อนไข: [
        { ความสัมพันธ์: 'เพื่อนซี้', ระดับความแรง: [1, 2] },
        { ความสัมพันธ์: 'คู่รัก', ระดับความแรง: [1, 2] },
      ],
    },
    {
      รหัส: 'adult',
      ชื่อ: 'โหมด 18+',
      จำนวนผู้เล่น: { minPlayers: 2, maxPlayers: 2, กลุ่มที่เลือกได้: ['2 คน'] },
      เงื่อนไข: [
        { ความสัมพันธ์: 'คู่รัก', ระดับความแรง: [3, 4] },
        { ความสัมพันธ์: 'ผู้ใหญ่ 18+', ระดับความแรง: [3, 4] },
        { ความสัมพันธ์: '18+ สุดขีด', ระดับความแรง: [3, 4] },
      ],
    },
  ],
};

function makeCard(overrides: Partial<GameCard> = {}): GameCard {
  return {
    cardId: 'CARD-001',
    gameId: 'GAME-VOTE',
    gameType: 'โหวต',
    relationships: ['เพื่อนซี้'],
    intensityLevel: 1,
    minPlayers: 3,
    maxPlayers: null,
    isSecret: false,
    requiresPhoneHandoff: false,
    mobileText: 'ข้อความบนมือถือ',
    tvText: 'ข้อความบนจอใหญ่',
    prompt: 'คำถามทดสอบ',
    hasTimer: false,
    timerSeconds: null,
    skipRule: 'ตามกติกาเกม',
    penaltyText: 'ตามกติกาเกม',
    ...overrides,
  };
}

function makeBundle(overrides: Partial<ContentBundle> = {}): ContentBundle {
  return {
    cards: [makeCard()],
    games: [{
      gameId: 'GAME-VOTE',
      name: 'เกมทดสอบ',
      description: 'ข้อมูลทดสอบ ไม่ใช่เกมจริง',
      gameType: 'โหวต',
      minPlayableCards: 1,
    }],
    modes,
    intensityLevels: {
      ระดับความแรง: [1, 2, 3, 4].map((level) => ({
        ระดับ: level,
        ชื่อ: `ระดับ ${level}`,
        คำอธิบาย: `คำอธิบาย ${level}`,
      })),
    },
    ...overrides,
  };
}

describe('Content Validator', () => {
  it('ยอมรับข้อมูลที่เชื่อมโยงกันถูกต้องและยอมรับคลังว่างระหว่างจัดทำ', () => {
    expect(validateContentBundle(makeBundle())).toEqual([]);
    expect(validateContentBundle(makeBundle({ cards: [], games: [] }))).toEqual([]);
  });

  it('ตรวจรหัสการ์ดซ้ำและ gameId ที่ไม่มีอยู่', () => {
    const issues = validateContentBundle(makeBundle({
      cards: [makeCard(), makeCard({ cardId: 'CARD-002', gameId: 'MISSING' })],
    }));
    expect(issues.some((item) => item.path === 'cards[1].cardId')).toBe(false);
    expect(issues.some((item) => item.path === 'cards[1].gameId')).toBe(true);
    const duplicate = validateContentBundle(makeBundle({ cards: [makeCard(), makeCard()] }));
    expect(duplicate.some((item) => item.path === 'cards[1].cardId' && item.message.includes('ซ้ำ'))).toBe(true);
  });

  it('ตรวจ gameType และความสัมพันธ์กับเกม', () => {
    const issues = validateContentBundle(makeBundle({
      cards: [makeCard({ gameType: 'ภารกิจ' })],
    }));
    expect(issues.some((item) => item.path === 'cards[0].gameType')).toBe(true);
  });

  it('บังคับการ์ดที่เข้าเงื่อนไขโหมด 18+ ให้กำหนดผู้เล่น 2 คนเท่านั้น', () => {
    const issues = validateContentBundle(makeBundle({
      cards: [makeCard({ relationships: ['ผู้ใหญ่ 18+'], intensityLevel: 3, maxPlayers: null })],
    }));
    expect(issues.some((item) => item.message.includes('โหมด 18+'))).toBe(true);
  });

  it('ยอมรับและตรวจค่า deckExhaustion ของแต่ละเกม', () => {
    const valid = validateContentBundle(makeBundle({
      games: [{
        gameId: 'GAME-VOTE', name: 'เกมทดสอบ', description: 'ข้อมูลทดสอบ ไม่ใช่เกมจริง',
        gameType: 'โหวต', minPlayableCards: 1, deckExhaustion: 'reshuffle',
      }],
    }));
    expect(valid).toEqual([]);

    const invalid = validateContentBundle(makeBundle({
      games: [{
        gameId: 'GAME-VOTE', name: 'เกมทดสอบ', description: 'ข้อมูลทดสอบ ไม่ใช่เกมจริง',
        gameType: 'โหวต', minPlayableCards: 1, deckExhaustion: 'loop',
      } as never],
    }));
    expect(invalid.some((item) => item.path === 'games[0].deckExhaustion')).toBe(true);
  });

  it('ตรวจ timerSeconds ให้สัมพันธ์กับ hasTimer', () => {
    const issues = validateContentBundle(makeBundle({
      cards: [makeCard({ hasTimer: true, timerSeconds: null })],
    }));
    expect(issues.some((item) => item.path === 'cards[0].timerSeconds')).toBe(true);
  });

  it('ตรวจ Tag ความสัมพันธ์และระดับความแรงที่อ้างอิง', () => {
    const issues = validateContentBundle(makeBundle({
      cards: [makeCard({ relationships: ['ไม่มีในโหมด'], intensityLevel: 5 })],
    }));
    expect(issues.some((item) => item.path === 'cards[0].relationships')).toBe(true);
    expect(issues.some((item) => item.path === 'cards[0].intensityLevel')).toBe(true);
  });
});
