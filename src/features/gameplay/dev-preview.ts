import { getGameAvailability } from '../../domain/content/content-filter';
import type {
  ContentBundle,
  ContentSelection,
  GameAvailability,
  GameCard,
  GameDefinition,
  GameType,
} from '../../domain/content/types';

export type DevPreviewMechanic =
  | 'turn-based'
  | 'vote'
  | 'challenge-general'
  | 'challenge-timer';

/**
 * DEV-only preview content. These placeholders are never written to public/content
 * and must not be treated as approved production games or cards.
 */
export function buildDevPreviewAvailability(
  bundle: ContentBundle,
  selection: ContentSelection,
  mechanic: DevPreviewMechanic = 'turn-based',
): GameAvailability {
  const relationship = selection.mode === 'adult' ? 'คู่รัก' : 'เพื่อนซี้';
  const intensityLevel = selection.mode === 'adult' ? 3 : 1;
  const minPlayers = selection.mode === 'adult' ? 2 : selection.players === 'two' ? 2 : 3;
  const maxPlayers = selection.mode === 'adult' ? 2 : null;

  const gameByMechanic: Record<DevPreviewMechanic, { gameId: string; name: string; description: string; gameType: GameType; minPlayableCards: number }> = {
    'turn-based': {
      gameId: 'DEV-TURN-BASED',
      name: 'เกมตัวอย่างผลัดกันเล่น',
      description: 'ข้อมูลจำลองสำหรับตรวจ Core Game Engine และการ์ดลับเท่านั้น',
      gameType: 'ผลัดกันเล่น',
      minPlayableCards: 2,
    },
    vote: {
      gameId: 'DEV-GROUP-VOTE',
      name: 'ตัวอย่าง Group Vote',
      description: 'ข้อมูลจำลองสำหรับตรวจ Auto Countdown และการค้างหน้าผลโหวต',
      gameType: 'โหวต',
      minPlayableCards: 2,
    },
    'challenge-general': {
      gameId: 'DEV-CHALLENGE-GENERAL',
      name: 'ตัวอย่าง Challenge ทั่วไป',
      description: 'ข้อมูลจำลองสำหรับตรวจภารกิจที่ไม่มีตัวจับเวลา',
      gameType: 'ภารกิจ',
      minPlayableCards: 2,
    },
    'challenge-timer': {
      gameId: 'DEV-CHALLENGE-TIMER',
      name: 'ตัวอย่าง Challenge แบบจับเวลา',
      description: 'ข้อมูลจำลองสำหรับตรวจ Timer ที่อ่านระยะเวลาจากข้อมูลการ์ด',
      gameType: 'ภารกิจ',
      minPlayableCards: 2,
    },
  };

  const gameDetails = gameByMechanic[mechanic];
  const game: GameDefinition = {
    ...gameDetails,
    deckExhaustion: 'end',
  };

  const baseCard = {
    gameId: game.gameId,
    gameType: game.gameType,
    relationships: [relationship],
    intensityLevel,
    minPlayers,
    maxPlayers,
    isSecret: false,
    requiresPhoneHandoff: false,
    tvText: 'ข้อความจำลองสำหรับจอใหญ่',
    skipRule: 'ข้อมูลจำลอง: ข้ามได้ตามความสมัครใจ',
    penaltyText: 'ข้อมูลจำลอง: ไม่มีบทลงโทษจริง',
  };

  let cards: GameCard[];
  if (mechanic === 'turn-based') {
    cards = [
      {
        ...baseCard,
        cardId: 'DEV-TURN-001',
        mobileText: 'อ่านโจทย์ตัวอย่างให้ทุกคนฟัง',
        prompt: 'การ์ดทดสอบใบที่ 1 — ทำท่าทางที่ทำให้ทุกคนหัวเราะ',
        hasTimer: false,
        timerSeconds: null,
      },
      {
        ...baseCard,
        cardId: 'DEV-TURN-002',
        mobileText: 'ทำตามคำสั่งบนหน้าจอ',
        prompt: 'การ์ดทดสอบใบที่ 2 — เล่าเรื่องสนุก ๆ จากความทรงจำ',
        hasTimer: false,
        timerSeconds: null,
      },
      {
        ...baseCard,
        cardId: 'DEV-TURN-SECRET',
        isSecret: true,
        requiresPhoneHandoff: true,
        tvText: null,
        mobileText: 'โจทย์ลับตัวอย่าง',
        prompt: 'การ์ดลับทดสอบ — ข้อความนี้ต้องเห็นเฉพาะขณะกดค้าง',
        hasTimer: false,
        timerSeconds: null,
      },
    ];
  } else if (mechanic === 'vote') {
    cards = [
      {
        ...baseCard,
        cardId: 'DEV-VOTE-001',
        minPlayers: selection.players === 'two' ? 2 : 3,
        mobileText: 'อ่านคำถามให้ทุกคนฟัง',
        prompt: 'ตัวอย่างคำถามโหวตใบที่ 1 — ใครมีโอกาสหัวเราะก่อนเพื่อน?',
        hasTimer: false,
        timerSeconds: null,
      },
      {
        ...baseCard,
        cardId: 'DEV-VOTE-002',
        minPlayers: selection.players === 'two' ? 2 : 3,
        mobileText: 'อ่านคำถามให้ทุกคนฟัง',
        prompt: 'ตัวอย่างคำถามโหวตใบที่ 2 — ใครน่าจะหลงทางแม้เปิดแผนที่?',
        hasTimer: false,
        timerSeconds: null,
      },
    ];
  } else if (mechanic === 'challenge-general') {
    cards = [
      {
        ...baseCard,
        cardId: 'DEV-CHALLENGE-GENERAL-001',
        mobileText: 'ทำภารกิจนี้โดยไม่จับเวลา',
        prompt: 'ตัวอย่างภารกิจทั่วไปใบที่ 1 — ทำท่าทางตามที่เพื่อนเลือก',
        hasTimer: false,
        timerSeconds: null,
      },
      {
        ...baseCard,
        cardId: 'DEV-CHALLENGE-GENERAL-002',
        mobileText: 'ทำภารกิจนี้โดยไม่จับเวลา',
        prompt: 'ตัวอย่างภารกิจทั่วไปใบที่ 2 — เล่าเรื่องสั้นโดยใช้คำที่เพื่อนกำหนด',
        hasTimer: false,
        timerSeconds: null,
      },
    ];
  } else {
    cards = [
      {
        ...baseCard,
        cardId: 'DEV-CHALLENGE-TIMER-005',
        mobileText: 'กดเริ่มจับเวลาเมื่อทุกคนพร้อม',
        prompt: 'ตัวอย่างภารกิจจับเวลา 5 วินาที — ทำท่าทางที่กำหนดให้ทันเวลา',
        hasTimer: true,
        timerSeconds: 5,
      },
      {
        ...baseCard,
        cardId: 'DEV-CHALLENGE-TIMER-010',
        mobileText: 'กดเริ่มจับเวลาเมื่อทุกคนพร้อม',
        prompt: 'ตัวอย่างภารกิจจับเวลา 10 วินาที — พูดคำตามหมวดที่กำหนดให้ครบ',
        hasTimer: true,
        timerSeconds: 10,
      },
    ];
  }

  const availability = getGameAvailability({ ...bundle, games: [game], cards }, selection)[0];
  if (!availability || !availability.isPlayable) {
    throw new Error('สร้างข้อมูลจำลองสำหรับทดสอบกลไกเกมไม่สำเร็จ');
  }
  return availability;
}
