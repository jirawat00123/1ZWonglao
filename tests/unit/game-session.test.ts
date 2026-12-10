import { describe, expect, it } from 'vitest';
import type { ContentSelection, GameAvailability, GameCard } from '../../src/domain/content/types';
import {
  advanceGameSession, createGameSession, endGameSession, restartGameSession, startGameSession,
} from '../../src/domain/game-engine/game-session';

const selection: ContentSelection = { mode: 'general', players: 'two', device: 'mobile' };

function createCard(cardId: string, overrides: Partial<GameCard> = {}): GameCard {
  return {
    cardId, gameId: 'GAME-TURN', gameType: 'ผลัดกันเล่น', relationships: ['เพื่อนซี้'],
    intensityLevel: 1, minPlayers: 2, maxPlayers: null, isSecret: false,
    requiresPhoneHandoff: false, mobileText: 'ข้อความทดสอบ', tvText: 'ข้อความจอใหญ่ทดสอบ',
    prompt: 'โจทย์ทดสอบ', hasTimer: false, timerSeconds: null,
    skipRule: 'ข้ามได้ตามกติกาทดสอบ', penaltyText: 'ไม่มีบทลงโทษในการทดสอบ',
    ...overrides,
  };
}

function createAvailability(
  cards: GameCard[] = [createCard('A'), createCard('B'), createCard('C')],
  overrides: Partial<GameAvailability['game']> = {},
): GameAvailability {
  const game = {
    gameId: 'GAME-TURN', name: 'เกมทดสอบผลัดกันเล่น',
    description: 'ข้อมูลจำลองสำหรับ Unit Test', gameType: 'ผลัดกันเล่น' as const,
    minPlayableCards: 2, ...overrides,
  };
  return {
    game, cards, playableCardCount: cards.length, minPlayableCards: game.minPlayableCards,
    isPlayable: cards.length >= game.minPlayableCards,
  };
}

describe('Game Session State Machine', () => {
  it('เริ่มจากหน้ากติกาและเปิดการ์ดแรกเมื่อเริ่มเกม', () => {
    const setup = createGameSession(createAvailability(), selection, () => 0);
    expect(setup.phase).toBe('rules');
    expect(setup.currentCard).toBeNull();
    const started = startGameSession(setup);
    expect(started.phase).toBe('playing');
    expect(started.currentCard).not.toBeNull();
    expect(started.cardsPlayed).toBe(1);
    expect(started.cardsPlayedInCycle).toBe(1);
  });

  it('ไม่สุ่มการ์ดซ้ำภายในชุดก่อนการ์ดทุกใบถูกใช้', () => {
    let session = startGameSession(createGameSession(createAvailability(), selection, () => 0));
    const played: string[] = [];
    while (session.phase === 'playing' && session.currentCard) {
      played.push(session.currentCard.cardId);
      session = advanceGameSession(session, () => 0);
    }
    expect(session.phase).toBe('ended');
    expect(session.endReason).toBe('deck-exhausted');
    expect(played).toHaveLength(3);
    expect(new Set(played).size).toBe(3);
  });

  it('เริ่มชุดใหม่เมื่อเกมกำหนด deckExhaustion เป็น reshuffle', () => {
    let session = startGameSession(createGameSession(
      createAvailability([createCard('A'), createCard('B')], { deckExhaustion: 'reshuffle' }),
      selection, () => 0,
    ));
    session = advanceGameSession(session, () => 0);
    const previousCardId = session.currentCard?.cardId;
    session = advanceGameSession(session, () => 0);
    expect(session.phase).toBe('playing');
    expect(session.cycleNumber).toBe(2);
    expect(session.cardsPlayedInCycle).toBe(1);
    expect(session.currentCard?.cardId).not.toBe(previousCardId);
  });

  it('จบเกมด้วยตนเองและเริ่มเกมเดิมใหม่ได้', () => {
    const first = startGameSession(createGameSession(createAvailability(), selection, () => 0));
    const ended = endGameSession(first);
    expect(ended.phase).toBe('ended');
    expect(ended.endReason).toBe('manual');
    const restarted = restartGameSession(ended, () => 0);
    expect(restarted.phase).toBe('playing');
    expect(restarted.cycleNumber).toBe(1);
    expect(restarted.cardsPlayed).toBe(1);
  });

  it('ปฏิเสธเกมที่ไม่พร้อมหรือไม่ใช่กลไกผลัดกันเล่น', () => {
    const notReady = createAvailability([createCard('A')]);
    expect(() => createGameSession(notReady, selection)).toThrow(/ไม่ถึงเกณฑ์ขั้นต่ำ/);
    const unsupported = createAvailability(undefined, { gameType: 'โหวต' });
    expect(() => createGameSession(unsupported, selection)).toThrow(/Phase 3/);
  });

  it('ป้องกัน Secret และ Phone Handoff ไม่ให้เข้า TV Session', () => {
    const tvSelection: ContentSelection = { ...selection, device: 'tv' };
    const availability = createAvailability([
      createCard('PUBLIC'),
      createCard('SECRET', { isSecret: true, requiresPhoneHandoff: true, tvText: null }),
    ]);
    expect(() => createGameSession(availability, tvSelection)).toThrow(/TV Mode/);
  });

  it('บังคับข้อกำหนดจำนวนคนและความแรงในโหมด 18+', () => {
    const adultSelection: ContentSelection = { mode: 'adult', players: 'two', device: 'mobile' };
    const adultAvailability = createAvailability(
      [createCard('ADULT', { relationships: ['คู่รัก'], intensityLevel: 3, maxPlayers: 2 })],
      { minPlayableCards: 1 },
    );
    expect(createGameSession(adultAvailability, adultSelection).phase).toBe('rules');
    expect(() => createGameSession(adultAvailability, { ...adultSelection, players: 'three-plus' })).toThrow(/เฉพาะผู้เล่น 2 คน/);
  });

  it('ปฏิเสธ Action ที่ไม่ตรงกับสถานะปัจจุบัน', () => {
    const setup = createGameSession(createAvailability(), selection);
    expect(() => advanceGameSession(setup)).toThrow(/เฉพาะระหว่างเล่น/);
    expect(() => startGameSession(startGameSession(setup))).toThrow(/หน้ากติกา/);
  });
});
