import type { ContentSelection, GameAvailability, GameCard, GameDefinition, WheelCategoryDefinition } from '../content/types';
import { createDeadline, isDeadlineReached, VOTE_COUNTDOWN_DURATION_MS, getRemainingSeconds } from './deadline-clock';
import { shuffleCards } from './shuffle-bag';
import { getWheelStopRotationDegrees } from './wheel-geometry';

export type GameSessionPhase =
  | 'rules'
  | 'playing'
  | 'vote-countdown'
  | 'vote-result-waiting'
  | 'challenge-ready'
  | 'challenge-running'
  | 'challenge-timeout-waiting'
  | 'wheel-ready'
  | 'wheel-spinning'
  | 'wheel-result-delay'
  | 'wheel-result'
  | 'ended';
export type GameEndReason = 'manual' | 'deck-exhausted';

export interface GameSession {
  game: GameDefinition;
  selection: ContentSelection;
  cards: GameCard[];
  remainingCards: GameCard[];
  currentCard: GameCard | null;
  wheelCategories: WheelCategoryDefinition[];
  wheelSelectedCategory: WheelCategoryDefinition | null;
  wheelSelectedCard: GameCard | null;
  wheelRotationDegrees: number;
  wheelSpinDurationMs: number | null;
  phase: GameSessionPhase;
  /** Absolute Unix timestamp in milliseconds. Null when no clock is active. */
  deadlineAt: number | null;
  cycleNumber: number;
  cardsPlayed: number;
  cardsPlayedInCycle: number;
  endReason: GameEndReason | null;
}

export class GameSessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameSessionError';
  }
}

function assertAvailability(availability: GameAvailability, selection: ContentSelection): void {
  if (!availability.isPlayable || availability.cards.length < availability.minPlayableCards) {
    throw new GameSessionError('เกมนี้มีจำนวนการ์ดที่เล่นได้ไม่ถึงเกณฑ์ขั้นต่ำ');
  }
  if (selection.mode === 'adult' && selection.players !== 'two') {
    throw new GameSessionError('โหมด 18+ รองรับเฉพาะผู้เล่น 2 คน');
  }
  if (selection.players === 'two' && availability.cards.some((card) =>
    card.minPlayers > 2 || (card.maxPlayers !== null && card.maxPlayers < 2)
  )) {
    throw new GameSessionError('พบการ์ดที่ไม่รองรับผู้เล่น 2 คน');
  }
  if (selection.players === 'three-plus' && availability.cards.some((card) =>
    card.minPlayers > 3 || card.maxPlayers !== null
  )) {
    throw new GameSessionError('พบการ์ดที่ไม่รองรับกลุ่ม 3 คนขึ้นไป');
  }
  if (selection.mode === 'adult' && availability.cards.some((card) =>
    card.minPlayers !== 2 || card.maxPlayers !== 2 || card.intensityLevel < 3
  )) {
    throw new GameSessionError('พบการ์ดที่ไม่ตรงกับข้อกำหนดโหมด 18+');
  }
  if (selection.mode === 'general' && availability.cards.some((card) => card.intensityLevel > 2)) {
    throw new GameSessionError('พบการ์ดที่ไม่ตรงกับระดับความแรงของโหมดทั่วไป');
  }
  if (selection.device === 'tv' && availability.cards.some((card) =>
    card.isSecret ||
    card.requiresPhoneHandoff ||
    typeof card.tvText !== 'string' ||
    card.tvText.trim().length === 0
  )) {
    throw new GameSessionError('TV Mode ไม่อนุญาตให้มีการ์ดลับ การ์ดส่งมือถือ หรือการ์ดที่ไม่มีข้อความจอใหญ่');
  }

  if (availability.game.mechanic === 'wheel') {
    const categories = availability.wheelCategories ?? [];
    if (categories.length !== 8) throw new GameSessionError('วงล้อต้องมีหมวดหมู่ครบ 8 หมวด');
    const cardIds = new Set(availability.cards.map((card) => card.cardId));
    const mappedIds = new Set<string>();
    for (const category of categories) {
      const idsInCategory = category.cardIds.filter((cardId) => cardIds.has(cardId));
      if (idsInCategory.length === 0) throw new GameSessionError('หมวด ' + category.label + ' ไม่มีการ์ดที่ผ่านตัวกรอง');
      for (const cardId of idsInCategory) {
        if (mappedIds.has(cardId)) throw new GameSessionError('พบการ์ดที่ถูกผูกกับหลายหมวดหมู่');
        mappedIds.add(cardId);
      }
    }
    if (mappedIds.size !== cardIds.size) throw new GameSessionError('พบการ์ดวงล้อที่ยังไม่ได้ผูกกับหมวดหมู่');
  }
  const ids = new Set<string>();
  for (const card of availability.cards) {
    if (card.gameId !== availability.game.gameId || card.gameType !== availability.game.gameType) {
      throw new GameSessionError('พบการ์ดที่ไม่ได้อยู่ในเกมที่เลือก');
    }
    if (ids.has(card.cardId)) throw new GameSessionError('พบรหัสการ์ดซ้ำในชุดเล่น');
    ids.add(card.cardId);

    if (card.gameType === 'ภารกิจ' && card.hasTimer &&
      (!Number.isInteger(card.timerSeconds) || card.timerSeconds === null || card.timerSeconds <= 0)
    ) {
      throw new GameSessionError('การ์ดภารกิจจับเวลาต้องกำหนด timerSeconds เป็นจำนวนเต็มมากกว่าศูนย์');
    }
    if (card.gameType === 'ภารกิจ' && !card.hasTimer && card.timerSeconds !== null) {
      throw new GameSessionError('การ์ดภารกิจที่ไม่จับเวลาต้องกำหนด timerSeconds เป็น null');
    }
  }
}

function resolveCardPhase(card: GameCard): GameSessionPhase {
  if (card.gameType === 'โหวต') return 'vote-countdown';
  if (card.gameType === 'ภารกิจ') return 'challenge-ready';
  return 'playing';
}

function drawNext(session: GameSession, now: number): GameSession {
  const [nextCard, ...remainingCards] = session.remainingCards;
  if (!nextCard) {
    return {
      ...session,
      phase: 'ended',
      currentCard: null,
      deadlineAt: null,
      endReason: 'deck-exhausted',
    };
  }

  const phase = resolveCardPhase(nextCard);
  return {
    ...session,
    phase,
    deadlineAt: phase === 'vote-countdown'
      ? createDeadline(now, VOTE_COUNTDOWN_DURATION_MS)
      : null,
    remainingCards,
    currentCard: nextCard,
    cardsPlayed: session.cardsPlayed + 1,
    cardsPlayedInCycle: session.cardsPlayedInCycle + 1,
    endReason: null,
  };
}

export function createGameSession(
  availability: GameAvailability,
  selection: ContentSelection,
  random: () => number = Math.random,
): GameSession {
  assertAvailability(availability, selection);
  return {
    game: availability.game,
    selection,
    cards: [...availability.cards],
    remainingCards: availability.game.mechanic === 'wheel' ? [] : shuffleCards(availability.cards, random),
    currentCard: null,
    wheelCategories: [...(availability.wheelCategories ?? [])],
    wheelSelectedCategory: null,
    wheelSelectedCard: null,
    wheelRotationDegrees: 0,
    wheelSpinDurationMs: null,
    phase: 'rules',
    deadlineAt: null,
    cycleNumber: 1,
    cardsPlayed: 0,
    cardsPlayedInCycle: 0,
    endReason: null,
  };
}

export function startGameSession(session: GameSession, now: number = Date.now()): GameSession {
  if (session.phase !== 'rules') throw new GameSessionError('เริ่มเกมได้จากหน้ากติกาก่อนเริ่มเท่านั้น');
  if (session.game.mechanic === 'wheel') return { ...session, phase: 'wheel-ready', currentCard: null, deadlineAt: null, endReason: null };
  return drawNext(session, now);
}
function sampleIndex(length: number, random: () => number): number {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('ตัวสุ่มต้องคืนค่าตั้งแต่ 0 ถึงน้อยกว่า 1');
  return Math.floor(value * length);
}
export function spinWheelSession(session: GameSession, random: () => number = Math.random, now: number = Date.now(), spinDurationMs = 10_000): GameSession {
  if (session.game.mechanic !== 'wheel' || (session.phase !== 'wheel-ready' && session.phase !== 'wheel-result')) throw new GameSessionError('หมุนวงล้อได้เมื่อเกมพร้อมหรือแสดงผลลัพธ์แล้วเท่านั้น');
  if (!Number.isInteger(spinDurationMs) || spinDurationMs < 1) throw new RangeError('ระยะเวลาหมุนวงล้อต้องเป็นจำนวนเต็มมากกว่าศูนย์');
  const categories = session.wheelCategories;
  if (categories.length !== 8) throw new GameSessionError('วงล้อต้องมีหมวดหมู่ครบ 8 หมวด');
  const category = categories[sampleIndex(categories.length, random)];
  if (!category) throw new GameSessionError('สุ่มหมวดหมู่วงล้อไม่สำเร็จ');
  const choices = session.cards.filter((card) => category.cardIds.includes(card.cardId));
  const card = choices[sampleIndex(choices.length, random)];
  if (!card) throw new GameSessionError('หมวดหมู่นี้ไม่มีการ์ดที่พร้อมเล่น');
  const categoryIndex = categories.indexOf(category);
  const target = getWheelStopRotationDegrees(categoryIndex, session.wheelRotationDegrees);
  return { ...session, phase: 'wheel-spinning', currentCard: null, deadlineAt: createDeadline(now, spinDurationMs),
    wheelSelectedCategory: category, wheelSelectedCard: card,
    wheelRotationDegrees: session.wheelRotationDegrees + 1_800 + target,
    wheelSpinDurationMs: spinDurationMs, endReason: null };
}

function canManuallyAdvance(session: GameSession): boolean {
  if (!session.currentCard) return false;
  if (session.phase === 'playing' || session.phase === 'vote-result-waiting' ||
    session.phase === 'challenge-timeout-waiting') return true;
  return session.phase === 'challenge-ready' &&
    session.currentCard.gameType === 'ภารกิจ' &&
    !session.currentCard.hasTimer;
}

export function advanceGameSession(
  session: GameSession,
  random: () => number = Math.random,
  now: number = Date.now(),
): GameSession {
  if (session.game.mechanic === 'wheel') {
    if (session.phase !== 'wheel-result') throw new GameSessionError('หมุนครั้งถัดไปได้หลังจากเปิดเผยผลลัพธ์แล้วเท่านั้น');
    return { ...session, phase: 'wheel-ready', currentCard: null, deadlineAt: null, wheelSelectedCategory: null, wheelSelectedCard: null, wheelSpinDurationMs: null, endReason: null };
  }
  if (!canManuallyAdvance(session)) {
    throw new GameSessionError('ไปการ์ดถัดไปได้เฉพาะเมื่อกลไกปัจจุบันอนุญาตให้กดไปต่อ');
  }
  if (session.remainingCards.length > 0) return drawNext(session, now);

  if (session.game.deckExhaustion !== 'reshuffle') {
    return {
      ...session,
      phase: 'ended',
      currentCard: null,
      deadlineAt: null,
      endReason: 'deck-exhausted',
    };
  }

  const nextDeck = shuffleCards(session.cards, random);
  if (nextDeck.length > 1 && nextDeck[0]?.cardId === session.currentCard?.cardId) {
    const first = nextDeck[0];
    const second = nextDeck[1];
    if (first && second) {
      nextDeck[0] = second;
      nextDeck[1] = first;
    }
  }

  return drawNext({
    ...session,
    remainingCards: nextDeck,
    cycleNumber: session.cycleNumber + 1,
    cardsPlayedInCycle: 0,
  }, now);
}

export function startChallengeTimer(session: GameSession, now: number = Date.now()): GameSession {
  if (session.phase !== 'challenge-ready' || !session.currentCard ||
    session.currentCard.gameType !== 'ภารกิจ' || !session.currentCard.hasTimer
  ) {
    throw new GameSessionError('เริ่มจับเวลาได้เฉพาะการ์ดภารกิจที่กำหนดให้จับเวลา');
  }
  const durationSeconds = session.currentCard.timerSeconds;
  if (!Number.isInteger(durationSeconds) || durationSeconds === null || durationSeconds <= 0) {
    throw new GameSessionError('การ์ดภารกิจจับเวลาไม่มีค่า timerSeconds ที่ถูกต้อง');
  }
  return {
    ...session,
    phase: 'challenge-running',
    deadlineAt: createDeadline(now, durationSeconds * 1000),
  };
}

/**
 * Reconcile time-based phases against an absolute deadline.
 * Call this on each UI tick and on browser lifecycle events after returning
 * from a background tab/app. It never pauses or extends an active timer.
 */
export function syncGameSessionTime(session: GameSession, now: number = Date.now()): GameSession {
  if (session.deadlineAt === null || !isDeadlineReached(session.deadlineAt, now)) {
    return session;
  }
  if (session.phase === 'wheel-spinning') {
    return { ...session, phase: 'wheel-result-delay', deadlineAt: createDeadline(session.deadlineAt ?? now, 1_000) };
  }
  if (session.phase === 'wheel-result-delay') {
    if (!session.wheelSelectedCard) return { ...session, phase: 'ended', deadlineAt: null, endReason: 'manual' };
    return { ...session, phase: 'wheel-result', deadlineAt: null, currentCard: session.wheelSelectedCard, wheelSelectedCard: null, wheelSpinDurationMs: null, cardsPlayed: session.cardsPlayed + 1, cardsPlayedInCycle: session.cardsPlayedInCycle + 1 };
  }
  if (session.phase === 'vote-countdown') {
    return { ...session, phase: 'vote-result-waiting', deadlineAt: null };
  }
  if (session.phase === 'challenge-running') {
    return { ...session, phase: 'challenge-timeout-waiting', deadlineAt: null };
  }
  return session;
}

export function getGameSessionRemainingSeconds(
  session: GameSession,
  now: number = Date.now(),
): number | null {
  if (session.deadlineAt === null) return null;
  return getRemainingSeconds(session.deadlineAt, now);
}

export function endGameSession(session: GameSession): GameSession {
  if (session.phase === 'ended') return session;
  return {
    ...session,
    phase: 'ended',
    currentCard: null,
    deadlineAt: null,
    wheelSelectedCategory: null,
    wheelSelectedCard: null,
    wheelSpinDurationMs: null,
    endReason: 'manual',
  };
}

export function restartGameSession(
  session: GameSession,
  random: () => number = Math.random,
  now: number = Date.now(),
): GameSession {
  const availability: GameAvailability = {
    game: session.game,
    cards: session.cards,
    wheelCategories: session.wheelCategories,
    playableCardCount: session.cards.length,
    minPlayableCards: session.game.minPlayableCards,
    isPlayable: session.cards.length >= session.game.minPlayableCards,
  };
  return startGameSession(createGameSession(availability, session.selection, random), now);
}
