import { getGameAvailability } from '../../domain/content/content-filter';
import type { ContentBundle, ContentSelection, GameAvailability, GameCard } from '../../domain/content/types';

/**
 * DEV-only preview content. These placeholders are never written to public/content
 * and must not be treated as approved production games or cards.
 */
export function buildDevPreviewAvailability(
  bundle: ContentBundle,
  selection: ContentSelection,
): GameAvailability {
  const relationship = selection.mode === 'adult' ? 'คู่รัก' : 'เพื่อนซี้';
  const intensityLevel = selection.mode === 'adult' ? 3 : 1;
  const minPlayers = selection.mode === 'adult' ? 2 : selection.players === 'two' ? 2 : 3;
  const maxPlayers = selection.mode === 'adult' ? 2 : null;

  const baseCard = {
    gameId: 'DEV-TURN-BASED',
    gameType: 'ผลัดกันเล่น' as const,
    relationships: [relationship],
    intensityLevel,
    minPlayers,
    maxPlayers,
    isSecret: false,
    requiresPhoneHandoff: false,
    tvText: 'ข้อความจำลองสำหรับจอใหญ่',
    hasTimer: false,
    timerSeconds: null,
    skipRule: 'ข้อมูลจำลอง: ข้ามได้ตามความสมัครใจ',
    penaltyText: 'ข้อมูลจำลอง: ไม่มีบทลงโทษจริง',
  };

  const cards: GameCard[] = [
    {
      ...baseCard,
      cardId: 'DEV-CARD-001',
      mobileText: 'อ่านโจทย์ตัวอย่างให้ทุกคนฟัง',
      prompt: 'การ์ดทดสอบใบที่ 1 — ทำท่าทางที่ทำให้ทุกคนหัวเราะ',
    },
    {
      ...baseCard,
      cardId: 'DEV-CARD-002',
      mobileText: 'ทำตามคำสั่งบนหน้าจอ',
      prompt: 'การ์ดทดสอบใบที่ 2 — เล่าเรื่องสนุก ๆ จากความทรงจำ',
    },
    {
      ...baseCard,
      cardId: 'DEV-CARD-SECRET',
      isSecret: true,
      requiresPhoneHandoff: true,
      tvText: null,
      mobileText: 'โจทย์ลับตัวอย่าง',
      prompt: 'การ์ดลับทดสอบ — ข้อความนี้ต้องเห็นเฉพาะขณะกดค้าง',
    },
  ];

  const game = {
    gameId: 'DEV-TURN-BASED',
    name: 'เกมตัวอย่างทดสอบ Engine',
    description: 'ข้อมูลจำลองสำหรับตรวจการเปิดการ์ด การสุ่ม และการ์ดลับเท่านั้น',
    gameType: 'ผลัดกันเล่น' as const,
    minPlayableCards: 2,
    deckExhaustion: 'end' as const,
  };

  const availability = getGameAvailability({ ...bundle, games: [game], cards }, selection)[0];
  if (!availability) throw new Error('สร้างชุดตัวอย่างสำหรับทดสอบ Engine ไม่สำเร็จ');
  return availability;
}
