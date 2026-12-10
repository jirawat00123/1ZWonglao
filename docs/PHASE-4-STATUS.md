# Development Phase 4 — Status

**Branch:** `feature/phase-4-vote-challenge-mechanics`  
**Base:** `feature/phase-3-core-game-engine`  
**Base Commit:** `97c107eca15c6ef8a0eb4619d8ab6cb1d67ccbc9`  
**วันที่เริ่ม:** 10 ธันวาคม 2026  
**สถานะ:** สร้าง Branch และจัดทำแผนแล้ว — รอเจ้าของผลิตภัณฑ์ตรวจ/อนุมัติแผนก่อนเริ่ม Implementation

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
- [ ] เจ้าของผลิตภัณฑ์ตรวจและอนุมัติแผน Phase 4
- [ ] Workstream A — Domain State Machine & Clock
- [ ] Workstream B — Gameplay UI
- [ ] Workstream C — Background / Lifecycle
- [ ] Workstream D — Developer Preview & Tests
- [ ] CI ผ่านครบทุกขั้นตอน
- [ ] เจ้าของผลิตภัณฑ์ทดสอบ UAT บนอุปกรณ์จริง
- [ ] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4

## ขอบเขตการแก้ไขใน Commit เริ่มต้น

Commit เริ่มต้นของ Phase 4 เพิ่มเอกสารแผน/สถานะเท่านั้น ยังไม่มีการเปลี่ยนแปลง Source Code, Game Engine, UI, Schema หรือ Production Content

## CI

รอผล GitHub Actions ของ Branch Phase 4 หลังเพิ่มเอกสารเริ่มต้น ไม่ถือว่า CI ผ่านจนกว่าจะตรวจผล Run จริง

## ข้อกำหนด Git

- ไม่ Merge เข้า `main` โดยไม่มีคำอนุมัติแยกต่างหาก
- ไม่สร้างเกม/การ์ดจริงโดยไม่มีเนื้อหาที่เจ้าของผลิตภัณฑ์อนุมัติ
- ต้องผ่าน CI และ UAT ก่อนปิด Phase 4
