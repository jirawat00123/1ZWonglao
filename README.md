# 1ZWonglao

เว็บแอปเกมปาร์ตี้แบบ Pass-and-Play สำหรับมือถือเครื่องเดียว และรองรับจอใหญ่กลางวง

## เทคโนโลยี

- React + TypeScript + Vite
- PWA / Offline ด้วย `vite-plugin-pwa` และ Workbox
- เสียงเอฟเฟกต์เท่านั้น (SFX) สังเคราะห์ด้วย Web Audio API
- Vitest, Playwright และ Biome

## ความต้องการก่อนเริ่ม

- Node.js 26.x ตาม `.nvmrc`
- npm ที่มากับ Node.js
- Git

## ติดตั้งบน Windows

```powershell
git clone --branch feature/phase-2-content-system-validation https://github.com/jirawat00123/1ZWonglao.git
cd 1ZWonglao
npm install
npm run dev
```

หากเคย Checkout Branch นี้ไว้แล้ว ให้ใช้ `git switch feature/phase-2-content-system-validation` แทนคำสั่งสลับ Branch ด้านบน

เปิด URL ที่ Vite แสดงใน Terminal (ปกติคือ `http://localhost:5173`)

หากมีโฟลเดอร์ Repository อยู่แล้ว ให้ใช้ `git fetch origin`, `git switch feature/phase-2-content-system-validation` และ `git pull --ff-only origin feature/phase-2-content-system-validation` แทนการ Clone ใหม่

## คำสั่งที่ใช้บ่อย

```powershell
npm run dev
npm run lint
npm run typecheck
npm run test
npm run validate:content
npm run build
npm run preview
```

## กติกาการเลือกโหมด

- โหมดทั่วไป: เล่นได้ 2 คน หรือ 3 คนขึ้นไป ใช้ระดับความแรง 1–2
- โหมด 18+: เล่นได้เฉพาะ 2 คน ใช้ระดับความแรง 3–4
- เมื่อเลือกโหมด 18+ ระบบเลือก 2 คนให้อัตโนมัติ และปิดตัวเลือก 3 คนขึ้นไป
- เมื่อกลับโหมดทั่วไป จำนวนผู้เล่นคงเป็น 2 คน และสามารถเลือก 3 คนขึ้นไปได้

## Developer Debugging

- คลิกขวาและเลือก Inspect ได้ตามปกติ
- เปิด DevTools ด้วย F12 หรือคีย์ลัดมาตรฐานได้
- ไม่ปิดกั้น Context Menu หรือ DevTools
- เปิด Source Maps ใน Vite ด้วย `build.sourcemap: true`
- Error Log ของระบบจะแสดงเป็นภาษาไทยใน Console เมื่อเป็น Development Mode

## PWA และ Offline

ต้องเปิดเว็บออนไลน์อย่างน้อยหนึ่งครั้งเพื่อให้ Service Worker ดาวน์โหลดและแคช App Shell กับไฟล์เนื้อหา หลังแคชสำเร็จแล้วจึงเปิดใช้งาน Offline ได้ การทดสอบ Service Worker ใช้ `npm run build` และ `npm run preview` หรือโฮสต์ผ่าน HTTPS

## ไฟล์เนื้อหา

แก้ไขไฟล์ใน `public/content/` ได้โดยตรง:

- `cards-data.json` — คลังการ์ด
- `games-data.json` — รายละเอียดเกม
- `game-modes.json` — โหมดทั่วไปและโหมด 18+ พร้อมเงื่อนไขจำนวนผู้เล่น
- `intensity-levels.json` — ระดับความแรง
- `rules-th.md` — กติกาภาษาไทย

การ์ดโหมด 18+ ทุกใบต้องกำหนด `minPlayers: 2` และ `maxPlayers: 2`

## การตั้งค่าและขอบเขตเสียง

- มีเฉพาะเสียงเอฟเฟกต์ (SFX) ไม่มีเพลงพื้นหลังและไม่มีเสียงพูด
- Settings เปิดได้จากทุกหน้าที่มีในรุ่นนี้
- ปรับเปิด/ปิด SFX, ระดับเสียง 0–100%, เปิด/ปิด Haptics, ทดสอบ SFX/Haptics และคืนค่าเริ่มต้นได้
- การตั้งค่าถูกบันทึกลง `localStorage` ทันที
- โฟลเดอร์ `public/audio/sfx/` ใช้เก็บไฟล์ SFX ที่มีสิทธิ์ใช้งานเท่านั้น รุ่นนี้สังเคราะห์เสียงด้วย Web Audio API

## หมายเหตุ

สถานะปัจจุบัน: Development Phase 1 ผ่าน UAT และบันทึก Source Code แล้ว ส่วน Development Phase 2 — Content System & Validation อยู่ระหว่างพัฒนาใน Branch นี้ รายละเอียดขอบเขตและเกณฑ์ตรวจรับอยู่ใน `docs/PHASE-2-STATUS.md`

`cards-data.json` และ `games-data.json` ยังคงว่างจนกว่า Content Pack จริงจะได้รับการตรวจและอนุมัติ ไม่ใช้ข้อมูลทดสอบใน Production Data
