# Development Phase 2 — Content System & Validation

**Branch:** `feature/phase-2-content-system-validation`  
**Base:** `feature/phase-1-responsive-app-shell-rev1`  
**สถานะ:** ปิด Phase 2 อย่างเป็นทางการแล้ว — UAT และ CI ผ่านครบ เจ้าของผลิตภัณฑ์อนุมัติเมื่อ 10 ธันวาคม 2026 (ยังไม่ Merge เข้า `main`)

## เป้าหมาย

ทำให้แอปอ่านคลังเกมจากไฟล์ JSON ตรวจสอบความถูกต้องของข้อมูล และคัดกรองเกม/การ์ดตามโหมด ความสัมพันธ์ ระดับความแรง จำนวนผู้เล่น และอุปกรณ์ ก่อนเข้าสู่ Core Game Engine ใน Phase 3

## ขอบเขตที่ทำใน Phase 2

- JSON Schema สำหรับการ์ด เกม โหมด และระดับความแรง
- Content Loader อ่าน JSON ทั้ง 4 ชุดจาก `public/content/`
- Content Validator ตรวจชนิดข้อมูล ฟิลด์จำเป็น รหัสซ้ำ และการอ้างอิงระหว่างเกมกับการ์ด
- Domain Filter ใช้ความสัมพันธ์และระดับความแรงเป็นคู่ตาม `game-modes.json`
- กรองกลุ่ม 2 คน และกลุ่ม 3 คนขึ้นไปตามข้อกำหนด Product Specification v1.2
- กรอง TV Mode โดยตัดการ์ดลับ การ์ดส่งมือถือ และการ์ดที่ไม่มี `tvText` ที่ไม่ว่าง
- คำนวณจำนวนการ์ดหลังกรองทุกเงื่อนไขและเปรียบเทียบกับ `minPlayableCards`
- หน้าเลือกเกมแสดงจำนวนการ์ดและสถานะพร้อม/ไม่พร้อมตามผลการกรอง
- ตรวจข้อมูลก่อน Production Build ด้วย `npm run validate:content`

## Data Contract

### การ์ด

รองรับฟิลด์ใน Product Specification v1.2 และเพิ่ม `gameId` เป็นรหัสเชื่อมการ์ดกับรายการเกม เนื่องจาก `gameType` ใช้ระบุกลไก (ผลัดกันเล่น/โหวต/ภารกิจ) ไม่ใช่รหัสเกมรายตัว

- `gameType`: `ผลัดกันเล่น`, `โหวต`, `ภารกิจ`
- `relationships`: Tag ความสัมพันธ์อย่างน้อยหนึ่งรายการ ต้องมีอยู่ในเงื่อนไขโหมด
- `intensityLevel`: จำนวนเต็ม 1–4 ที่มีอยู่ในไฟล์ระดับความแรง
- `minPlayers`: จำนวนเต็มตั้งแต่ 2 ขึ้นไป
- `maxPlayers`: จำนวนเต็มหรือ `null`; เมื่อ `null` หมายถึงไม่มีเพดาน
- `hasTimer: true` ต้องมี `timerSeconds` เป็นจำนวนเต็มอย่างน้อย 1; เมื่อ false ต้องเป็น `null`
- `mobileText` ต้องไม่ว่าง; `tvText` เป็น Optional และการ์ดที่ไม่มีข้อความ TV จะไม่ผ่านตัวกรอง TV
- การ์ดที่เข้าเงื่อนไขโหมด 18+ ต้องมี `minPlayers: 2` และ `maxPlayers: 2`

### เกม

- `gameId`: รหัสเกมไม่ซ้ำและใช้เชื่อมกับการ์ด
- `name`, `description`: ข้อมูลที่แสดงหน้าเลือกเกม
- `gameType`: กลไกหลักของเกม
- `minPlayableCards`: จำนวนการ์ดขั้นต่ำที่ต้องเหลือหลังกรองตามการเลือกและอุปกรณ์

### คลังข้อมูลว่าง

`cards-data.json` และ `games-data.json` ยังคงเป็น Array ว่างได้ระหว่างเตรียม Content Pack จึงไม่ถือว่า JSON ผิด แต่ระบบจะแสดงว่าไม่มีเกมพร้อมเล่นตามจริง ไม่สร้างเกมหรือการ์ดตัวอย่างใน Production Data

ไฟล์ตัวอย่างสำหรับทดสอบอยู่ที่ `tests/fixtures/content-valid.example.json` เท่านั้น และระบุชัดว่าไม่ใช่เนื้อหาจริงที่อนุมัติแล้ว

## เกณฑ์ตรวจรับ

- [x] JSON Schema ทั้งสี่ไฟล์อยู่ใน Repository และตรวจ JSON Parse ผ่านใน Content Validation
- [x] Content Loader โหลดไฟล์ทั้งสี่ชุดและจัดการ HTTP/JSON errors ผ่าน Unit Tests
- [x] Content Validator ตรวจฟิลด์ รหัสซ้ำ และความสัมพันธ์ระหว่างข้อมูลผ่าน Unit Tests
- [x] General และ Adult ใช้คู่ Relationship + Intensity ตามไฟล์โหมด
- [x] Adult จำกัด 2 คนทั้งในตัวตรวจข้อมูลและตัวกรอง
- [x] กลุ่ม 3+ ใช้ `minPlayers <= 3` และ `maxPlayers === null`
- [x] TV ตัด Secret, Phone Handoff และการ์ดที่ไม่มี `tvText`
- [x] จำนวนการ์ดนับหลังกรองครบทุกเงื่อนไขก่อนเทียบ `minPlayableCards`
- [x] เกมที่การ์ดไม่ถึงขั้นต่ำแสดงสถานะไม่พร้อม และไม่มีการเริ่ม Gameplay ใน Phase 2
- [x] Unit Tests ครอบคลุม Loader, Filter และ Validation
- [x] `npm run validate:content`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` ผ่าน CI บน Node.js 26.x
- [x] เจ้าของผลิตภัณฑ์ทดสอบ UAT หน้าเลือกโหมด จำนวนผู้เล่น คลังเกมว่าง และรูปแบบหน้าจอ Desktop/Mobile/TV ผ่านแล้ว — 10 ธันวาคม 2026
- [x] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 2 อย่างเป็นทางการ — 10 ธันวาคม 2026

## บันทึก UAT — 10 ธันวาคม 2026

เจ้าของผลิตภัณฑ์ยืนยันว่า **ผ่านหมด** หลัง Clone Branch, ติดตั้ง Dependencies และเปิด Vite Development Server บนเครื่องทดสอบ

รายการที่ยืนยันผ่าน:
- หน้าแรกและการเลือกโหมด
- General เลือกกลุ่ม 3 คนขึ้นไปและไปยังหน้าเลือกเกมได้
- Adult บังคับจำนวนผู้เล่นเป็น 2 คน
- หน้าเลือกเกมแสดงสถานะคลังเกมว่างได้ถูกต้อง ขณะยังไม่มี Game/Content Pack ที่อนุมัติ
- การสลับรูปแบบ Mobile และ TV Layout

### หมายเหตุ Console Log

พบข้อความ `กำลังโหลดคลังเกม {attempt: 1}` ปรากฏสองครั้งใน Vite Development Mode โดยตรวจสอบแล้วว่าเป็นพฤติกรรมที่คาดหมายจาก React `StrictMode` ซึ่งครอบ `App` ใน `src/main.tsx` และทำให้ Effect ถูกเรียกซ้ำเพื่อช่วยตรวจจับปัญหาระหว่างพัฒนา ไม่ใช่การ Retry, ไม่ใช่ Error และไม่ใช่หลักฐานว่าการโหลดล้มเหลว จึงไม่มีการแก้โค้ดหรือปิด `StrictMode` จากเหตุการณ์นี้

## ข้อจำกัดที่ตั้งใจคงไว้

- ไม่เพิ่มเกมจริงหรือการ์ดจริงโดยไม่มี Content Pack ที่เจ้าของตรวจและอนุมัติ
- ไม่ทำ Shuffle Bag, State Machine, Turn Flow, Secret Card Reveal หรือ Gameplay ใน Phase 2 (เป็น Phase 3)
- ไม่ทำ Vote Countdown หรือ Challenge Timer ใน Phase 2 (เป็น Phase 4)
- ไม่เพิ่ม Backend, Database, Account, Player Names หรือ Player IDs
- ไม่บันทึกผู้เล่น คะแนน หรือประวัติการเล่น

## ผลตรวจ GitHub Actions — 10 ธันวาคม 2026

**ผลรวม: ผ่านทั้งหมด** บน Node.js 26.13.1 (GitHub-hosted runner)

- `npm run lint`: ผ่าน
- `npm run typecheck`: ผ่าน
- `npm run test`: ผ่าน 25 tests จาก 5 test files
- `npm run validate:content`: ผ่าน รวม JSON Schema files และ Content Bundle
- `npm run build`: ผ่าน; Vite สร้าง 28 modules และ PWA precache 17 entries (299.72 KiB)

Run: [GitHub Actions #12](https://github.com/jirawat00123/1ZWonglao/actions/runs/48463027669)

**ผลการปิดเฟส:** Phase 2 ปิดสมบูรณ์เมื่อ 10 ธันวาคม 2026 ตามการอนุมัติของเจ้าของผลิตภัณฑ์ โดยเก็บ branch `feature/phase-2-content-system-validation` ไว้เป็นหลักฐานการพัฒนาและ UAT; ไม่มีการสร้าง PR, Merge เข้า `main` หรือเปลี่ยนแปลง `main` ในขั้นตอนนี้
