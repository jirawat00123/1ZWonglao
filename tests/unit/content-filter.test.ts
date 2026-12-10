import { describe, expect, it } from 'vitest';
import { filterCardsForGame, getGameAvailability } from '../../src/domain/content/content-filter';
import type { ContentBundle, ContentSelection, GameCard, GameDefinition } from '../../src/domain/content/types';

const testGame: GameDefinition = {
  gameId: 'GAME-VOTE',
  name: 'เกมทดสอบ',
  description: 'ข้อมูลจำลองสำหรับทดสอบ',
  gameType: 'โหวต',
  minPlayableCards: 2,
};

const baseBundle: ContentBundle = {
  games: [testGame],
  modes: {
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
  },
  intensityLevels: {
    ระดับความแรง: [1, 2, 3, 4].map((level) => ({ ระดับ: level, ชื่อ: `ระดับ ${level}`, คำอธิบาย: `คำอธิบาย ${level}` })),
  },
  cards: [],
};

function makeCard(overrides: Partial<GameCard> = {}): GameCard {
  return {
    cardId: 'CARD-BASE',
    gameId: 'GAME-VOTE',
    gameType: 'โหวต',
    relationships: ['เพื่อนซี้'],
    intensityLevel: 1,
    minPlayers: 3,
    maxPlayers: null,
    isSecret: false,
    requiresPhoneHandoff: false,
    mobileText: 'ข้อความมือถือ',
    tvText: 'ข้อความทีวี',
    prompt: 'คำถาม',
    hasTimer: false,
    timerSeconds: null,
    skipRule: 'ตามกติกา',
    penaltyText: 'ตามกติกา',
    ...overrides,
  };
}

const generalThreePlus: ContentSelection = { mode: 'general', players: 'three-plus', device: 'mobile' };

describe('Content Filtering', () => {
  it('กรองความสัมพันธ์และระดับความแรงเป็นคู่ตามโหมด', () => {
    const bundle = {
      ...baseBundle,
      cards: [
        makeCard({ cardId: 'GENERAL' }),
        makeCard({ cardId: 'ADULT', relationships: ['ผู้ใหญ่ 18+'], intensityLevel: 3 }),
      ],
    };
    expect(filterCardsForGame(bundle, testGame, generalThreePlus).map((card) => card.cardId)).toEqual(['GENERAL']);
  });

  it('กรองจำนวนผู้เล่น 2 คนตาม minPlayers และ maxPlayers', () => {
    const bundle = {
      ...baseBundle,
      cards: [
        makeCard({ cardId: 'TWO', minPlayers: 2, maxPlayers: 2 }),
        makeCard({ cardId: 'THREE', minPlayers: 3, maxPlayers: null }),
      ],
    };
    const selection: ContentSelection = { mode: 'general', players: 'two', device: 'mobile' };
    expect(filterCardsForGame(bundle, testGame, selection).map((card) => card.cardId)).toEqual(['TWO']);
  });

  it('กลุ่ม 3+ ต้องมี minPlayers ไม่เกิน 3 และ maxPlayers เป็น null', () => {
    const bundle = {
      ...baseBundle,
      cards: [
        makeCard({ cardId: 'VALID', minPlayers: 3, maxPlayers: null }),
        makeCard({ cardId: 'MIN-4', minPlayers: 4, maxPlayers: null }),
        makeCard({ cardId: 'MAX-5', minPlayers: 2, maxPlayers: 5 }),
      ],
    };
    expect(filterCardsForGame(bundle, testGame, generalThreePlus).map((card) => card.cardId)).toEqual(['VALID']);
  });

  it('TV ไม่แสดงการ์ดลับ การ์ดส่งมือถือ หรือการ์ดที่ไม่มี tvText', () => {
    const bundle = {
      ...baseBundle,
      cards: [
        makeCard({ cardId: 'VISIBLE' }),
        makeCard({ cardId: 'SECRET', isSecret: true }),
        makeCard({ cardId: 'HANDOFF', requiresPhoneHandoff: true }),
        makeCard({ cardId: 'NO-TV', tvText: '   ' }),
      ],
    };
    const selection: ContentSelection = { mode: 'general', players: 'three-plus', device: 'tv' };
    expect(filterCardsForGame(bundle, testGame, selection).map((card) => card.cardId)).toEqual(['VISIBLE']);
  });

  it('โหมด 18+ เลือกเฉพาะความสัมพันธ์และระดับ 3–4', () => {
    const bundle = {
      ...baseBundle,
      cards: [
        makeCard({ cardId: 'ADULT', relationships: ['ผู้ใหญ่ 18+'], intensityLevel: 3, minPlayers: 2, maxPlayers: 2 }),
        makeCard({ cardId: 'GENERAL', relationships: ['เพื่อนซี้'], intensityLevel: 1, minPlayers: 2, maxPlayers: 2 }),
      ],
    };
    const selection: ContentSelection = { mode: 'adult', players: 'two', device: 'mobile' };
    expect(filterCardsForGame(bundle, testGame, selection).map((card) => card.cardId)).toEqual(['ADULT']);
  });

  it('นับการ์ดหลังกรองครบและเปรียบเทียบกับ minPlayableCards', () => {
    const bundle = {
      ...baseBundle,
      cards: [makeCard({ cardId: 'VISIBLE' }), makeCard({ cardId: 'SECRET', isSecret: true })],
    };
    const availability = getGameAvailability(bundle, { ...generalThreePlus, device: 'tv' });
    expect(availability[0]).toMatchObject({ playableCardCount: 1, minPlayableCards: 2, isPlayable: false });
  });
});
