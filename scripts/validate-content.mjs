import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateContentBundle } from '../src/domain/content/validation-core.mjs';

let failed = false;
const schemaFiles = ['card.schema.json', 'game.schema.json', 'mode.schema.json', 'intensity-level.schema.json', 'wheel-categories.schema.json'];

for (const fileName of schemaFiles) {
  try {
    JSON.parse(await readFile(resolve('schemas', fileName), 'utf8'));
    console.info(`[1ZWonglao] [ผ่าน] Schema JSON ${fileName} ถูกต้อง`);
  } catch (error) {
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[1ZWonglao] [ข้อผิดพลาด] Schema ${fileName} ไม่ถูกต้อง: ${message}`);
  }
}

const files = {
  cards: 'cards-data.json',
  games: 'games-data.json',
  modes: 'game-modes.json',
  intensityLevels: 'intensity-levels.json',
  wheelCategories: 'wheel-categories.json',
};
const bundle = {};

for (const [key, fileName] of Object.entries(files)) {
  try {
    const raw = await readFile(resolve('public/content', fileName), 'utf8');
    bundle[key] = JSON.parse(raw);
    console.info(`[1ZWonglao] [ผ่าน] อ่าน ${fileName} ได้ รูปแบบ JSON ถูกต้อง`);
  } catch (error) {
    failed = true;
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[1ZWonglao] [ข้อผิดพลาด] อ่าน ${fileName} ไม่สำเร็จ: ${message}`);
  }
}

if (!failed) {
  const issues = validateContentBundle(bundle);
  for (const item of issues) {
    console.error(`[1ZWonglao] [ข้อผิดพลาด] ${item.path}: ${item.message}`);
  }
  failed = issues.length > 0;
}

if (!failed && bundle.games.length === 0) {
  console.info('[1ZWonglao] [ข้อมูล] ยังไม่มีเกมใน games-data.json — คลังเกมว่างตามสถานะการจัดทำ Content Pack');
}
if (!failed && bundle.cards.length === 0) {
  console.info('[1ZWonglao] [ข้อมูล] ยังไม่มีการ์ดใน cards-data.json — ยังไม่มีการ์ดพร้อมเล่น');
}

if (failed) {
  console.error('[1ZWonglao] [สรุป] ตรวจไฟล์เนื้อหาไม่ผ่าน กรุณาแก้ไขรายการที่แจ้งก่อน Build/Release');
  process.exitCode = 1;
} else {
  console.info('[1ZWonglao] [สรุป] โครงสร้างและความสัมพันธ์ของไฟล์เนื้อหาผ่านการตรวจ');
}
