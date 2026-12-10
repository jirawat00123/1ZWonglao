import type { ContentSelection, GameAvailability, GameCard, GameDefinition } from '../content/types';
import { shuffleCards } from './shuffle-bag';

export type GameSessionPhase = 'rules' | 'playing' | 'ended';
export type GameEndReason = 'manual' | 'deck-exhausted';

export interface GameSession {
  game: GameDefinition;
  selection: ContentSelection;
  cards: GameCard[];
  remainingCards: GameCard[];
  currentCard: GameCard | null;
  phase: GameSessionPhase;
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
  if (availability.game.gameType !== 'ผลัดกันเล่น') {
    throw new GameSessionError('Phase 3 รองรับเฉพาะเกมแบบผลัดกันเล่น');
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

  const ids = new Set<string>();
  for (const card of availability.cards) {
    if (card.gameId !== availability.game.gameId || card.gameType !== availability.game.gameType) {
      throw new GameSessionError('พบการ์ดที่ไม่ได้อยู่ในเกมที่เลือก');
    }
    if (ids.has(card.cardId)) throw new GameSessionError('พบรหัสการ์ดซ้ำในชุดเล่น');
    ids.add(card.cardId);
  }
}

function drawNext(session: GameSession): GameSession {
  const [nextCard, ...remainingCards] = session.remainingCards;
  if (!nextCard) {
    return { ...session, phase: 'ended', currentCard: null, endReason: 'deck-exhausted' };
  }

  return {
    ...session,
    phase: 'playing',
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
    remainingCards: shuffleCards(availability.cards, random),
    currentCard: null,
    phase: 'rules',
    cycleNumber: 1,
    cardsPlayed: 0,
    cardsPlayedInCycle: 0,
    endReason: null,
  };
}

export function startGameSession(session: GameSession): GameSession {
  if (session.phase !== 'rules') {
    throw new GameSessionError('เริ่มเกมได้จากหน้ากติกาก่อนเริ่มเท่านั้น');
  }
  return drawNext(session);
}

export function advanceGameSession(
  session: GameSession,
  random: () => number = Math.random,
): GameSession {
  if (session.phase !== 'playing' || !session.currentCard) {
    throw new GameSessionError('ไปการ์ดถัดไปได้เฉพาะระหว่างเล่น');
  }
  if (session.remainingCards.length > 0) return drawNext(session);

  if (session.game.deckExhaustion !== 'reshuffle') {
    return { ...session, phase: 'ended', currentCard: null, endReason: 'deck-exhausted' };
  }

  const nextDeck = shuffleCards(session.cards, random);
  if (nextDeck.length > 1 && nextDeck[0]?.cardId === session.currentCard.cardId) {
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
  });
}

export function endGameSession(session: GameSession): GameSession {
  if (session.phase === 'ended') return session;
  return { ...session, phase: 'ended', currentCard: null, endReason: 'manual' };
}

export function restartGameSession(
  session: GameSession,
  random: () => number = Math.random,
): GameSession {
  const availability: GameAvailability = {
    game: session.game,
    cards: session.cards,
    playableCardCount: session.cards.length,
    minPlayableCards: session.game.minPlayableCards,
    isPlayable: session.cards.length >= session.game.minPlayableCards,
  };
  return startGameSession(createGameSession(availability, session.selection, random));
}
