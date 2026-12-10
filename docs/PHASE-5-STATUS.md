# Development Phase 5 — Status

**Branch:** `feature/phase-5-game-feel-device-integration`  
**Base:** `feature/phase-4-vote-challenge-mechanics`  
**Base Commit:** `97cc0256f5e3fca8cedbeaa3271de5bae7037d11`  
**วันที่อนุมัติแผน:** 10 ธันวาคม 2026  
**สถานะ:** แผนได้รับอนุมัติแล้ว; กำลังดำเนินการ Implementation บน Branch Phase 5

## เอกสารหลัก

- [PHASE-5-PLAN.md](./PHASE-5-PLAN.md) — Approved Scope, Technical Decisions, Workstreams, Test Plan และ Acceptance Criteria

## ข้อกำหนดที่ยืนยันแล้ว

- SFX ใช้ชุดเดิมและปรับจังหวะ/ระดับเสียง พร้อมเชื่อมครบ 7 เหตุการณ์
- ไม่มี Music, Voice หรือ Audio Ducking
- Haptics ใช้รูปแบบตาม Product Specification v1.2 และแจ้ง Unsupported เพียงครั้งเดียวต่อ App Runtime Session
- Wake Lock ขออัตโนมัติเมื่อเริ่มเล่น ปล่อยเมื่อจบเกม/กลับหน้าแรก และขอใหม่เมื่อกลับจาก Background หากยังเล่นอยู่
- Fullscreen ขออัตโนมัติเมื่อเข้า TV Mode พร้อม Fallback
- TV Controls รองรับ Arrow Keys, Enter, Space, OK/Select, Esc/Back และ Mouse
- Reduced Motion ควบคุมจาก Settings เท่านั้น; Default = `false`; บันทึกหลังปิด/เปิดเว็บ
- Preferences Migration v1 → v2 ต้องรักษาค่า SFX/Haptics เดิม
- UAT Mobile ใช้ iPhone 17 Pro Max; TV Simulation ใช้ Desktop/Keyboard/Mouse
- ไม่มี Smart TV/Remote จริงสำหรับทดสอบ; บันทึกเป็นข้อจำกัด UAT
- ไม่สร้างเกม/การ์ดจริง ไม่เพิ่ม Music/Voice/Backend/Online Rooms และไม่เปลี่ยนกติกา Phase 2–4
- ไม่ Merge เข้า `main` โดยไม่มีการอนุมัติแยกต่างหาก

## สถานะ Workstreams

- [x] แผน Phase 5 ได้รับอนุมัติจากเจ้าของผลิตภัณฑ์
- [x] สร้าง Branch จาก Branch Phase 4 ที่ปิดแล้ว
- [x] บันทึก Approved Implementation Plan
- [ ] Workstream A — SFX Engine & Event Integration
- [ ] Workstream B — Haptics Adapter & Event Integration
- [ ] Workstream C — Fullscreen & Wake Lock
- [ ] Workstream D — TV Controls
- [ ] Workstream E — Reduced Motion & Settings Persistence
- [ ] Workstream F — Integration, Regression, CI & UAT
- [ ] CI ผ่านครบทุกขั้นตอน
- [ ] เจ้าของผลิตภัณฑ์รายงาน UAT ผ่าน
- [ ] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 5

## ข้อจำกัดแพลตฟอร์มที่ต้องทดสอบ

- Safari/iOS ไม่รองรับ Vibration API ในข้อมูล Compatibility ที่ตรวจ ณ 10 ธันวาคม 2026; Haptics จึงต้องใช้ Unsupported Fallback หากไม่มี API
- Fullscreen บน iPhone มีข้อจำกัดสำหรับ Element ทั่วไป; TV Layout ต้องทำงานต่อในหน้าต่างปกติเมื่อ Fullscreen ไม่สำเร็จ
- Screen Wake Lock ใช้ได้เฉพาะ Browser/Context ที่รองรับและเป็น Secure Context รวมถึงมีข้อจำกัดตาม Visibility/Policy ของ Browser
- การทดสอบ Smart TV และ Remote จริงยังไม่อยู่ใน UAT เนื่องจากไม่มีอุปกรณ์

## CI และ UAT

ยังไม่เริ่ม CI สำหรับ Implementation ใน Commit เอกสารแผนนี้; จะบันทึกผล CI ตาม Commit ที่เปลี่ยนโค้ดและเอกสารแต่ละช่วง

**UAT:** ยังไม่เริ่ม — รอ Implementation และ CI เสร็จ

## Git

- Branch งาน: `feature/phase-5-game-feel-device-integration`
- Base Commit: `97cc0256f5e3fca8cedbeaa3271de5bae7037d11`
- `main` ต้องไม่ถูกแก้ไข
- ไม่มี PR หรือ Merge เข้า `main` เว้นแต่เจ้าของผลิตภัณฑ์สั่งแยกต่างหาก
