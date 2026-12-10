import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const files = ['cards-data.json', 'games-data.json', 'game-modes.json', 'intensity-levels.json'];
const parsedFiles = new Map();
let hasError = false;

for (const fileName of files) {
  const filePath = resolve('public/content', fileName);
  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    parsedFiles.set(fileName, parsed);
    console.info(`[1ZWonglao] [ผ่าน] อ่าน ${fileName} ได้ รูปแบบ JSON ถูกต้อง`);
  } catch (error) {
    hasError = true;
    if (error instanceof SyntaxError) {
      console.error(`[1ZWonglao] [ข้อผิดพลาด] ${fileName} มีรูปแบบ JSON ไม่ถูกต้อง`, error.message);
    } else {
      console.error(`[1ZWonglao] [ข้อผิดพลาด] อ่านไฟล์ ${fileName} ไม่สำเร็จ`, error);
    }
  }
}

const modeFile = parsedFiles.get('game-modes.json');
if (modeFile) {
  const modes = Array.isArray(modeFile['โหมด']) ? modeFile['โหมด'] : [];
  const adultMode = modes.find((mode) => mode?.['รหัส'] === 'adult');
  const adultPlayers = adultMode?.['จำนวนผู้เล่น'];

  if (!adultMode) {
    hasError = true;
    console.error('[1ZWonglao] [ข้อผิดพลาด] game-modes.json ต้องมีโหมด adult');
  } else if (adultPlayers?.minPlayers !== 2 || adultPlayers?.maxPlayers !== 2) {
    hasError = true;
    console.error('[1ZWonglao] [ข้อผิดพลาด] โหมด 18+ ต้องกำหนด minPlayers และ maxPlayers เป็น 2 เท่านั้น');
  } else if (JSON.stringify(adultPlayers?.['กลุ่มที่เลือกได้']) !== JSON.stringify(['2 คน'])) {
    hasError = true;
    console.error('[1ZWonglao] [ข้อผิดพลาด] โหมด 18+ ต้องเปิดให้เลือกได้เฉพาะ 2 คน');
  } else {
    console.info('[1ZWonglao] [ผ่าน] เงื่อนไขโหมด 18+ จำกัดผู้เล่นไว้ที่ 2 คน');
  }
}

if (hasError) {
  console.error('[1ZWonglao] [สรุป] ตรวจไฟล์เนื้อหาไม่ผ่าน กรุณาแก้ไขไฟล์ที่แจ้งก่อนเริ่มเกม');
  process.exitCode = 1;
} else {
  console.info('[1ZWonglao] [สรุป] ไฟล์เนื้อหาและเงื่อนไขโหมดผ่านการตรวจเบื้องต้น');
}
