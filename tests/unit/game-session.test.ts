import { describe, expect, it } from 'vitest';
import type { ContentSelection, GameAvailability, GameCard } from '../../src/domain/content/types';
import {
  advanceGameSession,
  createGameSession,
  endGameSession,
  getGameSessionRemainingSeconds,
  restartGameSession,
  startChallengeTimer,
  startGameSession,
  syncGameSessionTime,
} from '../../src/domain/game-engine/game-session';
import {
  createDeadline,
  getRemainingMilliseconds,
  getRemainingSeconds,
  isDeadlineReached,
  VOTE_COUNTDOWN_DURATION_MS,
} from '../../src/domain/game-engine/deadline-clock';

const selection: ContentSelection = { mode: 'general', players: 'two', device: 'mobile' };
const voteSelection: ContentSelection = { mode: 'general', players: 'three-plus', device: 'mobile' };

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
    gameId: 'GAME-TURN', name: 'เกมทดสอบ',
    description: 'ข้อมูลจำลองสำหรับ Unit Test', gameType: 'ผลัดกันเล่น' as const,
    minPlayableCards: 2, ...overrides,
  };
  return {
    game, cards, playableCardCount: cards.length, minPlayableCards: game.minPlayableCards,
    isPlayable: cards.length >= game.minPlayableCards,
  };
}

function createVoteAvailability(): GameAvailability {
  return createAvailability([
    createCard('VOTE-A', { gameType: 'โหวต', minPlayers: 3 }),
    createCard('VOTE-B', { gameType: 'โหวต', minPlayers: 3 }),
  ], { gameType: 'โหวต' });
}

function createChallengeAvailability(timerSeconds: number | null): GameAvailability {
  const hasTimer = timerSeconds !== null;
  return createAvailability([
    createCard('CHALLENGE-A', {
      gameType: 'ภารกิจ', minPlayers: 2, hasTimer, timerSeconds,
    }),
    createCard('CHALLENGE-B', {
      gameType: 'ภารกิจ', minPlayers: 2, hasTimer, timerSeconds,
    }),
  ], { gameType: 'ภารกิจ' });
}

describe('Deadline Clock', () => {
  it('คำนวณ Deadline และเวลาที่เหลือจากเวลาจริง ไม่ใช่จำนวน Tick', () => {
    const deadline = createDeadline(10_000, 5_000);
    expect(deadline).toBe(15_000);
    expect(getRemainingMilliseconds(deadline, 10_000)).toBe(5_000);
    expect(getRemainingSeconds(deadline, 10_000)).toBe(5);
    expect(getRemainingSeconds(deadline, 12_001)).toBe(3);
    expect(getRemainingMilliseconds(deadline, 16_000)).toBe(0);
    expect(isDeadlineReached(deadline, 14_999)).toBe(false);
    expect(isDeadlineReached(deadline, 15_000)).toBe(true);
  });

  it('ปฏิเสธเวลาและระยะเวลาที่ไม่ถูกต้อง', () => {
    expect(() => createDeadline(Number.NaN, 1000)).toThrow(RangeError);
    expect(() => createDeadline(0, 0)).toThrow(RangeError);
    expect(() => getRemainingSeconds(Number.POSITIVE_INFINITY, 0)).toThrow(RangeError);
  });
});

describe('Game Session State Machine', () => {
  it('เริ่มจากหน้ากติกาและเปิดการ์ดแรกเมื่อเริ่มเกม', () => {
    const setup = createGameSession(createAvailability(), selection, () => 0);
    expect(setup.phase).toBe('rules');
    expect(setup.currentCard).toBeNull();
    const started = startGameSession(setup, 1000);
    expect(started.phase).toBe('playing');
    expect(started.currentCard).not.toBeNull();
    expect(started.deadlineAt).toBeNull();
    expect(started.cardsPlayed).toBe(1);
    expect(started.cardsPlayedInCycle).toBe(1);
  });

  it('ไม่สุ่มการ์ดซ้ำภายในชุดก่อนการ์ดทุกใบถูกใช้', () => {
    let session = startGameSession(createGameSession(createAvailability(), selection, () => 0), 1000);
    const played: string[] = [];
    while (session.phase === 'playing' && session.currentCard) {
      played.push(session.currentCard.cardId);
      session = advanceGameSession(session, () => 0, 1000);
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
    ), 1000);
    session = advanceGameSession(session, () => 0, 1000);
    const previousCardId = session.currentCard?.cardId;
    session = advanceGameSession(session, () => 0, 1000);
    expect(session.phase).toBe('playing');
    expect(session.cycleNumber).toBe(2);
    expect(session.cardsPlayedInCycle).toBe(1);
    expect(session.currentCard?.cardId).not.toBe(previousCardId);
  });

  it('จบเกมด้วยตนเอง ล้าง Deadline และเริ่มเกมเดิมใหม่ได้', () => {
    const first = startGameSession(createGameSession(createAvailability(), selection, () => 0), 1000);
    const ended = endGameSession(first);
    expect(ended.phase).toBe('ended');
    expect(ended.endReason).toBe('manual');
    expect(ended.deadlineAt).toBeNull();
    const restarted = restartGameSession(ended, () => 0, 2000);
    expect(restarted.phase).toBe('playing');
    expect(restarted.cycleNumber).toBe(1);
    expect(restarted.cardsPlayed).toBe(1);
  });

  it('ปฏิเสธเกมที่ไม่พร้อม', () => {
    const notReady = createAvailability([createCard('A')]);
    expect(() => createGameSession(notReady, selection)).toThrow(/ไม่ถึงเกณฑ์ขั้นต่ำ/);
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
    expect(() => advanceGameSession(setup)).toThrow(/ไปการ์ดถัดไป/);
    expect(() => startGameSession(startGameSession(setup, 1000), 1000)).toThrow(/หน้ากติกา/);
  });

  it('Vote เริ่ม Countdown 3 วินาทีอัตโนมัติเมื่อเปิดการ์ด', () => {
    const setup = createGameSession(createVoteAvailability(), voteSelection, () => 0);
    const started = startGameSession(setup, 10_000);
    expect(started.phase).toBe('vote-countdown');
    expect(started.deadlineAt).toBe(10_000 + VOTE_COUNTDOWN_DURATION_MS);
    expect(getGameSessionRemainingSeconds(started, 10_000)).toBe(3);
    expect(getGameSessionRemainingSeconds(started, 11_001)).toBe(2);
    expect(() => advanceGameSession(started, () => 0, 11_000)).toThrow(/ไปการ์ดถัดไป/);
  });

  it('Vote แสดงผลหลัง Countdown หมดและรอ Manual Continue', () => {
    const started = startGameSession(createGameSession(createVoteAvailability(), voteSelection, () => 0), 20_000);
    const beforeDeadline = syncGameSessionTime(started, 22_999);
    expect(beforeDeadline.phase).toBe('vote-countdown');
    const result = syncGameSessionTime(started, 23_000);
    expect(result.phase).toBe('vote-result-waiting');
    expect(result.deadlineAt).toBeNull();
    const next = advanceGameSession(result, () => 0, 23_001);
    expect(next.phase).toBe('vote-countdown');
    expect(next.deadlineAt).toBe(26_001);
  });

  it('Challenge ทั่วไปไม่เริ่ม Timer และรอให้ผู้เล่นไปต่อ', () => {
    const started = startGameSession(createGameSession(createChallengeAvailability(null), selection, () => 0), 1000);
    expect(started.phase).toBe('challenge-ready');
    expect(started.deadlineAt).toBeNull();
    expect(() => startChallengeTimer(started, 1000)).toThrow(/เฉพาะการ์ดภารกิจ/);
    const next = advanceGameSession(started, () => 0, 1001);
    expect(next.phase).toBe('challenge-ready');
    expect(next.currentCard?.cardId).not.toBe(started.currentCard?.cardId);
  });

  it('Challenge Timer เริ่มเมื่อผู้เล่นสั่งและใช้ timerSeconds จากการ์ด', () => {
    const ready = startGameSession(createGameSession(createChallengeAvailability(5), selection, () => 0), 1000);
    expect(ready.phase).toBe('challenge-ready');
    expect(ready.deadlineAt).toBeNull();
    const running = startChallengeTimer(ready, 2000);
    expect(running.phase).toBe('challenge-running');
    expect(running.deadlineAt).toBe(7000);
    expect(getGameSessionRemainingSeconds(running, 2000)).toBe(5);
    expect(getGameSessionRemainingSeconds(running, 3501)).toBe(4);
    expect(() => startChallengeTimer(running, 3000)).toThrow(/เฉพาะการ์ดภารกิจ/);
    expect(() => advanceGameSession(running, () => 0, 3000)).toThrow(/ไปการ์ดถัดไป/);
  });

  it('Challenge Timer ไม่หยุดเมื่ออยู่ Background และกลับมาหลัง Deadline แล้วแสดง Timeout', () => {
    const ready = startGameSession(createGameSession(createChallengeAvailability(5), selection, () => 0), 1000);
    const running = startChallengeTimer(ready, 2000);
    // Simulate the page being suspended and returning after the absolute deadline.
    const resumed = syncGameSessionTime(running, 8000);
    expect(resumed.phase).toBe('challenge-timeout-waiting');
    expect(resumed.deadlineAt).toBeNull();
    const next = advanceGameSession(resumed, () => 0, 8001);
    expect(next.currentCard?.cardId).not.toBe(resumed.currentCard?.cardId);
  });

  it('Challenge Timer ที่ยังไม่ถึง Deadline ยังคง Running หลังกลับจาก Background', () => {
    const ready = startGameSession(createGameSession(createChallengeAvailability(10), selection, () => 0), 1000);
    const running = startChallengeTimer(ready, 2000);
    const resumed = syncGameSessionTime(running, 9000);
    expect(resumed.phase).toBe('challenge-running');
    expect(getGameSessionRemainingSeconds(resumed, 9000)).toBe(3);
  });

  it('Manual End ระหว่าง Vote/Timer ล้าง Deadline และยกเลิกสถานะจับเวลา', () => {
    const vote = startGameSession(createGameSession(createVoteAvailability(), voteSelection, () => 0), 1000);
    const endedVote = endGameSession(vote);
    expect(endedVote.phase).toBe('ended');
    expect(endedVote.deadlineAt).toBeNull();
    expect(syncGameSessionTime(endedVote, 20_000)).toBe(endedVote);

    const challenge = startGameSession(createGameSession(createChallengeAvailability(5), selection, () => 0), 1000);
    const running = startChallengeTimer(challenge, 2000);
    const endedChallenge = endGameSession(running);
    expect(endedChallenge.phase).toBe('ended');
    expect(endedChallenge.deadlineAt).toBeNull();
    expect(syncGameSessionTime(endedChallenge, 20_000)).toBe(endedChallenge);
  });
});
