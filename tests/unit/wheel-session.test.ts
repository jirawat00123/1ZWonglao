import { describe, expect, it } from 'vitest';
import type {
  ContentSelection,
  GameAvailability,
  GameCard,
  WheelCategoryDefinition,
} from '../../src/domain/content/types';
import {
  createGameSession,
  spinWheelSession,
  startGameSession,
  syncGameSessionTime,
} from '../../src/domain/game-engine/game-session';

const SPIN_DURATION_MS = 10_000;
const RESULT_DELAY_MS = 1_000;
const selection: ContentSelection = { mode: 'general', players: 'two', device: 'mobile' };
const cards: GameCard[] = Array.from({ length: 8 }, (_, index) => ({
  cardId: `WHEEL-${index + 1}`,
  gameId: 'RANDOM-WHEEL',
  gameType: 'ภารกิจ',
  relationships: ['เพื่อนซี้', 'คู่รัก'],
  intensityLevel: 1,
  minPlayers: 2,
  maxPlayers: 2,
  isSecret: false,
  requiresPhoneHandoff: false,
  mobileText: `คำสั่ง ${index + 1}`,
  tvText: `คำสั่งทีวี ${index + 1}`,
  prompt: `รายละเอียด ${index + 1}`,
  hasTimer: false,
  timerSeconds: null,
  skip: 'ข้ามได้ทันที',
  penaltyText: 'อีกฝ่ายได้หมุนต่อ',
}));
const wheelCategories: WheelCategoryDefinition[] = cards.map((card, index) => ({
  gameId: 'RANDOM-WHEEL',
  categoryId: `CAT-${index + 1}`,
  label: `หมวด ${index + 1}`,
  cardIds: [card.cardId],
}));
const availability: GameAvailability = {
  game: {
    gameId: 'RANDOM-WHEEL',
    name: 'วงล้อสุ่ม',
    description: 'Wheel test',
    gameType: 'ภารกิจ',
    mechanic: 'wheel',
    minPlayableCards: 8,
  },
  cards,
  wheelCategories,
  playableCardCount: 8,
  minPlayableCards: 8,
  isPlayable: true,
};

function startedSession(now = 1_000) {
  return startGameSession(createGameSession(availability, selection), now);
}

describe('Random Wheel Session', () => {
  it('หมุนครบ 10 วินาที หน่วง 1 วินาที แล้วค่อยเปิดการ์ด', () => {
    let session = startedSession();
    expect(session.phase).toBe('wheel-ready');

    session = spinWheelSession(session, () => 0, 2_000);
    expect(session.phase).toBe('wheel-spinning');
    expect(session.wheelSpinDurationMs).toBe(SPIN_DURATION_MS);
    expect(session.deadlineAt).toBe(2_000 + SPIN_DURATION_MS);

    session = syncGameSessionTime(session, 12_000);
    expect(session.phase).toBe('wheel-result-delay');
    expect(session.deadlineAt).toBe(12_000 + RESULT_DELAY_MS);

    session = syncGameSessionTime(session, 13_000);
    expect(session.phase).toBe('wheel-result');
    expect(session.currentCard?.cardId).toBe('WHEEL-1');
    expect(session.wheelSelectedCategory?.categoryId).toBe('CAT-1');
    expect(session.cardsPlayed).toBe(1);
  });

  it('จัดแนวมุมหยุดของทั้ง 8 ช่องให้กึ่งกลางตรงเข็มด้านบน', () => {
    for (let index = 0; index < 8; index += 1) {
      let session = startedSession();
      const categoryRandom = () => (index + 0.1) / 8;
      session = spinWheelSession(session, categoryRandom, 2_000);

      const stopAngle = ((session.wheelRotationDegrees % 360) + 360) % 360;
      const expectedStopAngle = (360 - index * 45) % 360;
      const pointerSectorIndex = Math.round(((360 - stopAngle) % 360) / 45) % 8;
      expect(session.wheelSelectedCategory?.categoryId).toBe(`CAT-${index + 1}`);
      expect(stopAngle).toBe(expectedStopAngle);
      expect(pointerSectorIndex).toBe(index);
    }
  });

  it('สุ่มแบบใส่คืนและให้ผลลัพธ์เดิมซ้ำได้หลังหน่วงครบเวลา', () => {
    let session = startedSession();
    const first = () => 0;

    session = spinWheelSession(session, first, 2_000);
    session = syncGameSessionTime(session, 12_000);
    session = syncGameSessionTime(session, 13_000);
    const firstId = session.currentCard?.cardId;

    session = spinWheelSession(session, first, 14_000);
    expect(session.deadlineAt).toBe(24_000);
    session = syncGameSessionTime(session, 24_000);
    expect(session.phase).toBe('wheel-result-delay');
    expect(session.deadlineAt).toBe(25_000);
    session = syncGameSessionTime(session, 25_000);

    expect(session.currentCard?.cardId).toBe(firstId);
    expect(session.cardsPlayed).toBe(2);
  });
});
