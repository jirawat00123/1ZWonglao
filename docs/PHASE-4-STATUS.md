# Development Phase 4 — Status

**Branch:** `feature/phase-4-vote-challenge-mechanics`  
**Base:** `feature/phase-3-core-game-engine`  
**Base Commit:** `97c107eca15c6ef8a0eb4619d8ab6cb1d67ccbc9`  
**วันที่เริ่ม:** 10 ธันวาคม 2026  
**สถานะ:** ปิด Development Phase 4 อย่างเป็นทางการเมื่อ 10 ธันวาคม 2026 หลัง CI ผ่าน, UAT ผ่าน และได้รับอนุมัติจากเจ้าของผลิตภัณฑ์

## ข้อกำหนดที่ยืนยันแล้ว

- Group Vote Countdown: เริ่มอัตโนมัติเมื่อการ์ด Vote แสดง และทำลำดับ 3–2–1 → “ชี้เลย!”
- Vote Result: ค้างหน้าจอจนผู้เล่นกด “ไปต่อ!”
- Challenge ทั่วไป: แสดงโจทย์และรอ Manual Continue โดยไม่มี Timer
- Challenge Timer: เริ่มเมื่อผู้เล่นกดเท่านั้น และใช้ `timerSeconds` จากการ์ด
- Background Timer: เวลายังคงเดินต่อเมื่อสลับแอป/แท็บหรือหน้าจอมือถือพัก/ล็อก
- Timer Expiry: แสดง “หมดเวลา!” และรอ Manual Continue ไม่มี Auto Advance

## เอกสารแผน

- [PHASE-4-PLAN.md](./PHASE-4-PLAN.md) — Scope, Workstreams, State Machine, Clock/Background Behavior, Tests และ UAT Criteria

## สถานะงาน

- [x] สร้าง Branch Phase 4 จาก Branch Phase 3 ที่ปิดแล้ว
- [x] ทบทวน Development Plan v1.2 และ Product Specification v1.2
- [x] บันทึกข้อกำหนด Group Vote Auto Countdown
- [x] บันทึกข้อกำหนด Challenge Timer เดินต่อเมื่อ Background
- [x] จัดทำ Implementation Plan และ Acceptance Criteria
- [x] เจ้าของผลิตภัณฑ์ตรวจและอนุมัติแผน Phase 4 เมื่อ 10 ธันวาคม 2026
- [x] Workstream A — Domain State Machine & Clock
- [x] Workstream B — Gameplay UI สำหรับ Vote และ Challenge
- [x] Workstream C — Background / Lifecycle และ Deadline Reconciliation
- [x] Workstream D — Developer Preview และ Unit Tests
- [x] CI ผ่านครบทุกขั้นตอน (GitHub Actions #40)
- [x] เจ้าของผลิตภัณฑ์รายงานผล UAT ผ่านเมื่อ 10 ธันวาคม 2026
- [x] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4 เมื่อ 10 ธันวาคม 2026

## ขอบเขตการแก้ไขใน Commit เริ่มต้น

Commit เริ่มต้นเพิ่มเฉพาะเอกสารแผน/สถานะ ต่อมาจึงพัฒนา Workstreams A–D ตามลำดับ

### Workstream A — Domain State Machine & Clock

- เพิ่มสถานะ `vote-countdown`, `vote-result-waiting`, `challenge-ready`, `challenge-running` และ `challenge-timeout-waiting`
- Vote เริ่ม Countdown อัตโนมัติ 3 วินาทีเมื่อเปิดการ์ด
- Challenge แบบจับเวลารอ Action เริ่มจากผู้เล่นและอ่าน `timerSeconds` จากการ์ด
- เพิ่ม Absolute Deadline Clock และฟังก์ชันคำนวณเวลาที่เหลือจาก Deadline
- เพิ่มฟังก์ชัน Reconcile เวลาเพื่อให้ UI เรียกเมื่อกลับจาก Background; Deadline ไม่ถูก Pause
- Manual Continue ถูกจำกัดตามสถานะ และ Manual End จะล้าง Deadline
- เพิ่ม Unit Tests สำหรับ Deadline, Vote, Challenge, Background Resume และ Manual End

**ไฟล์ Source ที่เปลี่ยน:**
- `src/domain/game-engine/game-session.ts`
- `src/domain/game-engine/deadline-clock.ts` (เพิ่มใหม่)
- `tests/unit/game-session.test.ts` (เพิ่มกรณีทดสอบ Phase 4)

### Workstream B — Gameplay UI

- เพิ่ม UI สำหรับ Vote Countdown 3–2–1 และผล “ชี้เลย!”
- เพิ่ม UI Challenge ทั่วไป, Challenge Timer Ready/Running และ “หมดเวลา!”
- แสดงปุ่ม “ไปต่อ!” เฉพาะเมื่อ State Machine อนุญาต
- เพิ่มการแสดงเวลาที่เหลือและข้อความตามสถานะกลไก
- เพิ่ม Style Panel สำหรับ Vote/Challenge บน Layout เดิม

### Workstream C — Background / Lifecycle

- UI ใช้ Absolute Deadline ที่เก็บอยู่ใน GameSession
- ตรวจเวลาทุก 100 ms เพื่ออัปเดตตัวเลขบนหน้าจอ โดยไม่สะสม Tick
- ตรวจเวลาอีกครั้งเมื่อ `visibilitychange`, `focus` และ `pageshow`
- เมื่อกลับจาก Background หลัง Deadline ผ่านแล้ว ให้เปลี่ยนเป็น Waiting State ทันที
- เมื่อจบเกม Deadline ถูกล้างและ Effect/Interval/Event Listener ถูก Cleanup

### Workstream D — Developer Preview & Tests

- เพิ่ม Developer Preview แยก 4 กลไก: Turn-based, Group Vote, Challenge ทั่วไป และ Challenge Timer
- Challenge Timer Preview ใช้เวลาจากการ์ด 5 และ 10 วินาที
- ข้อมูล Preview เป็น Source Code Mock สำหรับ Development Mode เท่านั้น ไม่ถูกเขียนลง Production JSON
- เพิ่ม Unit Tests ตรวจ Preview Data และยืนยันว่า Production Bundle ไม่ถูกแก้

**ไฟล์ Source และ Tests ที่เปลี่ยน**

- `src/domain/game-engine/game-session.ts`
- `src/domain/game-engine/deadline-clock.ts` (เพิ่มใหม่)
- `src/features/gameplay/GameplayScreen.tsx`
- `src/features/gameplay/gameplay.css`
- `src/features/gameplay/dev-preview.ts`
- `src/app/App.tsx`
- `tests/unit/game-session.test.ts`
- `tests/unit/dev-preview.test.ts` (เพิ่มใหม่)

**ผล UAT:** เจ้าของผลิตภัณฑ์ยืนยันว่า Phase 4 ผ่านการทดสอบแล้วเมื่อ 10 ธันวาคม 2026 ครอบคลุมการตรวจรับตามรายการ UAT ในแผน ทั้งนี้ยังรออนุมัติปิด Phase 4 แยกต่างหาก

## CI — 10 ธันวาคม 2026

**ผลล่าสุด: ผ่านครบทุกขั้นตอน** บน Node.js 26.13.1 โดย CI #44 (Commit `da4d4b4`) ยืนยัน `lint`, `typecheck`, unit tests, content validation และ production build ผ่านทั้งหมด

- `npm run lint`: ผ่าน
- `npm run typecheck`: ผ่าน
- `npm run test`: ผ่าน 50 Tests / 8 Test Files
- `npm run validate:content`: ผ่าน
- `npm run build`: ผ่าน

Run: [GitHub Actions #40](https://github.com/jirawat00123/1ZWonglao/actions/runs/48469964678)  
Run หลังบันทึกสถานะ Implementation: [GitHub Actions #42](https://github.com/jirawat00123/1ZWonglao/actions/runs/48470144044)  
Run ล่าสุดก่อนอนุมัติปิด Phase: [GitHub Actions #44](https://github.com/jirawat00123/1ZWonglao/actions/runs/48470774883) — ผ่านครบทุกขั้นตอน

ก่อนหน้านี้ CI #39 พบ Test assertion ที่เรียงค่าระยะเวลาแบบ String; แก้เป็น Numeric Sort แล้วตรวจซ้ำผ่านทั้งหมดใน #40

## สถานะ UAT

**ผ่าน:** เจ้าของผลิตภัณฑ์รายงานผล UAT ผ่านเมื่อ 10 ธันวาคม 2026

## สถานะการอนุมัติปิด Phase

<escape>**ปิด Phase 4 อย่างเป็นทางการแล้ว — 10 ธันวาคม 2026**</escape>

เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4 หลังยืนยัน UAT ผ่าน และตรวจสอบว่า CI ล่าสุด (#44) ผ่านครบทุกขั้นตอนแล้ว

- Implementation: ผ่านครบ Workstreams A–D
- CI: ผ่านครบทุกขั้นตอนใน GitHub Actions #44
- UAT: เจ้าของผลิตภัณฑ์รายงานผ่านเมื่อ 10 ธันวาคม 2026
- Approval: ได้รับอนุมัติปิด Phase 4 เมื่อ 10 ธันวาคม 2026
- Git: คงการพัฒนาบน Branch Phase 4 โดยไม่มีการ Merge เข้า `main` และไม่มีการสร้าง PR

## ข้อกำหนด Git

- ไม่ Merge เข้า `main` โดยไม่มีคำอนุมัติแยกต่างหาก
- ไม่สร้างเกม/การ์ดจริงโดยไม่มีเนื้อหาที่เจ้าของผลิตภัณฑ์อนุมัติ
- ต้องผ่าน CI และ UAT ก่อนปิด Phase 4
