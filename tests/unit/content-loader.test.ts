import { describe, expect, it } from 'vitest';
import { ContentLoadError, ContentValidationError, loadContentBundle } from '../../src/data/content-loader';

const modes = {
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
const intensityLevels = {
  ระดับความแรง: [1, 2, 3, 4].map((level) => ({
    ระดับ: level,
    ชื่อ: `ระดับ ${level}`,
    คำอธิบาย: `คำอธิบาย ${level}`,
  })),
};
const emptyBundle = {
  'cards-data.json': [],
  'games-data.json': [],
  'game-modes.json': modes,
  'intensity-levels.json': intensityLevels,
  'wheel-categories.json': [],
};

function makeFetcher(payload: Record<string, unknown>, status = 200): typeof fetch {
  return async (input) => {
    const fileName = String(input).split('/').at(-1) ?? '';
    const body = fileName in payload ? JSON.stringify(payload[fileName]) ?? '{}' : '{}';
    return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  };
}

describe('Content Loader', () => {
  it('โหลด JSON ทั้งห้าชุดและยอมรับคลังเกมว่างระหว่างจัดทำ Content Pack', async () => {
    const requested: string[] = [];
    const fetcher: typeof fetch = async (input) => {
      const url = String(input);
      requested.push(url);
      const fileName = url.split('/').at(-1) ?? '';
      const body = JSON.stringify(emptyBundle[fileName as keyof typeof emptyBundle]) ?? '{}';
      return new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const bundle = await loadContentBundle(fetcher);
    expect(bundle.cards).toEqual([]);
    expect(bundle.games).toEqual([]);
    expect(requested).toHaveLength(5);
    expect(requested).toEqual(expect.arrayContaining([
      expect.stringContaining('cards-data.json'),
      expect.stringContaining('games-data.json'),
      expect.stringContaining('game-modes.json'),
      expect.stringContaining('intensity-levels.json'),
      expect.stringContaining('wheel-categories.json'),
    ]));
  });

  it('แยกข้อผิดพลาด HTTP ออกจาก JSON ที่อ่านไม่ได้', async () => {
    await expect(loadContentBundle(makeFetcher({}, 503))).rejects.toBeInstanceOf(ContentLoadError);
    await expect(loadContentBundle(async () => new Response('{invalid', { status: 200 })))
      .rejects.toBeInstanceOf(ContentLoadError);
  });

  it('ปฏิเสธ Bundle ที่ผ่าน JSON Parse แต่ผิด Data Contract', async () => {
    const invalid = { ...emptyBundle, 'game-modes.json': { โหมด: [] } };
    await expect(loadContentBundle(makeFetcher(invalid))).rejects.toBeInstanceOf(ContentValidationError);
  });
});
