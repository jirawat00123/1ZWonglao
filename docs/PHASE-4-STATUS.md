# Development Phase 4 — Status

**Branch:** `feature/phase-4-vote-challenge-mechanics`  
**Base:** `feature/phase-3-core-game-engine`  
**Base Commit:** `97c107eca15c6ef8a0eb4619d8ab6cb1d67ccbc9`  
**วันที่เริ่ม:** 10 ธันวาคม 2026  
**สถานะ:** เจ้าของผลิตภัณฑ์อนุมัติแผนแล้ว — Workstream A อยู่ระหว่างตรวจ CI; Workstream B–D ยังไม่เริ่ม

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
- [x] Workstream A — Domain State Machine & Clock (implementation เสร็จ รอ CI ยืนยัน)
- [ ] Workstream B — Gameplay UI
- [ ] Workstream C — Background / Lifecycle
- [ ] Workstream D — Developer Preview & Tests
- [ ] CI ผ่านครบทุกขั้นตอน
- [ ] เจ้าของผลิตภัณฑ์ทดสอบ UAT บนอุปกรณ์จริง
- [ ] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4

## ขอบเขตการแก้ไขใน Commit เริ่มต้น

Commit เริ่มต้นเพิ่มเฉพาะเอกสารแผน/สถานะ ต่อมามีการเริ่ม Workstream A เพื่อขยาย Game Engine และเพิ่ม Deadline Clock พร้อม Unit Tests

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

**ข้อจำกัด:** Workstream A ยังไม่รวม UI Timer/Countdown หรือ Browser Lifecycle Event Handler; ส่วนดังกล่าวอยู่ใน Workstream B/C

## CI

รอผล GitHub Actions ของ Branch Phase 4 หลังเพิ่มเอกสารเริ่มต้น ไม่ถือว่า CI ผ่านจนกว่าจะตรวจผล Run จริง

## ข้อกำหนด Git

- ไม่ Merge เข้า `main` โดยไม่มีคำอนุมัติแยกต่างหาก
- ไม่สร้างเกม/การ์ดจริงโดยไม่มีเนื้อหาที่เจ้าของผลิตภัณฑ์อนุมัติ
- ต้องผ่าน CI และ UAT ก่อนปิด Phase 4
