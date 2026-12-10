# Development Phase 3 — Core Game Engine

**Branch:** `feature/phase-3-core-game-engine`  
**Base:** `feature/phase-2-content-system-validation`  
**สถานะ:** ปิด Phase 3 อย่างเป็นทางการแล้ว — เจ้าของผลิตภัณฑ์อนุมัติเมื่อ 10 ธันวาคม 2026 (ยังไม่ Merge เข้า `main`)

## เป้าหมาย

เพิ่ม Engine สำหรับการเล่นเกมแบบ Pass-and-Play บนอุปกรณ์เดียว โดยแยกกติกาและสถานะออกจาก React UI และนำการ์ดที่ผ่าน Content Filtering จาก Phase 2 มาใช้เท่านั้น

## ขอบเขต Phase 3

- Game State Machine และการเปลี่ยนสถานะจาก Action ที่ชัดเจน
- Shuffle Bag แบบ Fisher–Yates สุ่มโดยไม่ซ้ำภายในหนึ่งชุด
- Turn-based Flow: กติกาก่อนเริ่ม → เริ่มเกม → เปิดการ์ด → ไปต่อ → จบเกม
- Secret Card บนมือถือ: กดค้างเพื่อแสดง และซ่อนเมื่อปล่อย ยกเลิกการกด หน้าเสียโฟกัส หรือเปลี่ยนการ์ด/สถานะ
- เงื่อนไขจบเกมเมื่อการ์ดหมด และการจบเกมด้วยตนเองพร้อมการยืนยัน
- เล่นเกมเดิมอีกครั้งหรือกลับไปเลือกเกมอื่น/หน้าแรก
- รองรับการกำหนด `deckExhaustion` รายเกม: `end` (ค่าเริ่มต้น) หรือ `reshuffle`
- ป้องกัน Secret Card และ Phone Handoff ไม่ให้เข้าสู่ TV Session

## ไม่รวมใน Phase 3

- Group Vote และการนับถอยหลัง 3–2–1
- Challenge Timer และ Timeout Flow
- การเก็บคะแนน โหวต อันดับ ชื่อ หรือหมายเลขผู้เล่น
- Backend, Database, Account หรือการเล่นหลายอุปกรณ์
- การสร้างหรือเพิ่มเกม/การ์ดจริงใน Production Data โดยไม่ได้รับอนุมัติ

Vote และ Challenge คงเป็นงาน Phase 4 ตาม Development Plan v1.2

## การเปลี่ยนแปลง Data Contract

เพิ่มฟิลด์ Optional ใน Game Definition:

- `deckExhaustion: "end"` — จบเกมเมื่อการ์ดในชุดถูกใช้ครบ เป็นค่าเริ่มต้นหากไม่ระบุ
- `deckExhaustion: "reshuffle"` — สับชุดการ์ดใหม่เมื่อใช้ครบชุด โดยยังคงไม่สุ่มซ้ำภายในแต่ละรอบของชุด

ฟิลด์นี้ไม่บังคับเพิ่มให้กับ Game Definition เดิม และตรวจค่าผ่าน Content Validator/JSON Schema

## Developer Preview

เนื่องจาก `public/content/games-data.json` และ `cards-data.json` ยังว่างตามนโยบายไม่เพิ่ม Content จริงโดยยังไม่อนุมัติ จึงเพิ่ม Developer Preview ที่แสดงเฉพาะเมื่อรัน Vite Development Mode เท่านั้น

- ใช้การ์ดจำลอง 3 ใบ: การ์ดทั่วไป 2 ใบ และการ์ดลับ 1 ใบ
- ใช้ตรวจการเปลี่ยนการ์ด, การจบชุด, การเริ่มใหม่ และการกดค้างเพื่อเปิด Secret
- เมื่อเลือก TV Mode ระบบกรองการ์ดลับออกก่อนเริ่ม Session
- ข้อมูลจำลองไม่ถูกเขียนลง `public/content/` และไม่ได้เป็นเกม/การ์ดจริงที่อนุมัติ

## โครงสร้างหลักที่เพิ่ม

- `src/domain/game-engine/shuffle-bag.ts` — สุ่มลำดับโดยไม่แก้ Array ต้นฉบับ
- `src/domain/game-engine/game-session.ts` — State Machine และกติกา Session
- `src/features/gameplay/GameplayScreen.tsx` — หน้ากติกา การเล่น และจบเกม
- `src/features/gameplay/dev-preview.ts` — ข้อมูลจำลองสำหรับ Development Preview เท่านั้น
- `tests/unit/shuffle-bag.test.ts` — ทดสอบ Shuffle Bag
- `tests/unit/game-session.test.ts` — ทดสอบ State Machine และเงื่อนไข Session

## เกณฑ์ตรวจรับ

- [x] State Machine แยกจาก UI และใช้ Action เปลี่ยนสถานะ
- [x] Shuffle Bag ไม่แก้ชุดต้นฉบับและไม่สุ่มซ้ำภายในชุด
- [x] รองรับจบเกมเมื่อหมดชุดและสับใหม่ตามค่าของเกม
- [x] รองรับจบเกมเองพร้อม Confirmation
- [x] รองรับเล่นเกมเดิมอีกครั้งและนำทางไปเกมอื่น/หน้าแรก
- [x] Secret Card ไม่แสดงเนื้อหาใน DOM ก่อนกดค้าง และซ่อนเมื่อปล่อย/ยกเลิก/เสียโฟกัส/ซ่อนแท็บ
- [x] ปรับตำแหน่งปุ่มกดค้างให้คงที่ขณะเปิดเนื้อหา และรองรับ Mouse Events บน Desktop เพิ่มจาก Pointer Events
- [x] Engine ป้องกัน TV Session จาก Secret, Phone Handoff และการ์ดที่ไม่มี tvText
- [x] เกม Vote/Challenge ไม่เริ่มใน Phase 3 และแสดงว่ารอ Phase 4
- [x] Developer Preview ใช้ข้อมูลจำลองเท่านั้น และไม่แก้ Production JSON
- [x] CI: lint, typecheck, unit tests, content validation และ production build — ผ่านครบบน Node.js 26.13.1
- [x] เจ้าของผลิตภัณฑ์รายงานผล UAT ผ่าน รวมถึงทดสอบ Secret Card กดค้างบน Desktop หลังแก้ไขแล้ว
- [x] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 3 อย่างเป็นทางการเมื่อ 10 ธันวาคม 2026

## บันทึกผล UAT และการแก้ไข Desktop Secret Card — 10 ธันวาคม 2026

เจ้าของผลิตภัณฑ์รายงานว่า UAT ผ่านโดยรวม โดยพบข้อแตกต่างหนึ่งรายการ: Secret Card กดค้างเปิดได้บนโทรศัพท์ แต่เปิดไม่ได้บน Desktop

### สาเหตุและการแก้ไข

- เนื้อหาที่เปิดเผยเดิมถูกวางก่อนปุ่มกดค้าง ทำให้การแสดงผลเพิ่มความสูงเหนือปุ่มและอาจเลื่อนปุ่มออกจากตำแหน่งเคอร์เซอร์ จนเกิด `pointerleave` ระหว่างกดบน Desktop
- ย้ายปุ่มกดค้างไว้ก่อนเนื้อหาที่เปิดเผย เพื่อคงตำแหน่งปุ่มระหว่างกด
- กำหนดความสูงปุ่มให้คงที่ และเพิ่ม Mouse Down/Up/Leave เพิ่มจาก Pointer Events
- ยังคงซ่อน Secret เมื่อปล่อยเมาส์/นิ้ว, ออกจากปุ่ม, ยกเลิกการกด, เสียโฟกัส หรือซ่อนแท็บ

**ผลตรวจอัตโนมัติหลังแก้ไข:** GitHub Actions #20 ผ่านครบทุกขั้นตอนบน Node.js 26.13.1  
Run: [GitHub Actions #20](https://github.com/jirawat00123/1ZWonglao/actions/runs/48466979364)  
Commit แก้ไข: `807e0e8`

**ผล UAT ล่าสุด:** 10 ธันวาคม 2026 เจ้าของผลิตภัณฑ์ยืนยันว่า Desktop Secret Card ผ่านแล้ว หลังติดตั้ง commit แก้ไข ถือว่าประเด็นค้างจาก UAT รอบก่อนปิดได้ และ UAT ของ Phase 3 ผ่านตามรายงานเจ้าของผลิตภัณฑ์

## แผนทดสอบ UAT

1. เปิดหน้าแรก เลือก General → 2 คน → เลือกเกม
2. ในหน้าเลือกเกมกดปุ่ม Developer Preview และตรวจว่าป้ายเตือนระบุว่าเป็นข้อมูลจำลอง
3. ตรวจหน้ากติกาก่อนเริ่ม และกดเริ่มเกม
4. กดไปต่อจนเปิดการ์ดครบชุด ต้องไม่ซ้ำก่อนครบ และจบเกมเมื่อหมดชุด
5. เลือกเล่นเกมนี้อีกครั้ง ต้องเริ่มชุดใหม่
6. ระหว่างเล่นกดจบเกม ต้องมีหน้าต่างยืนยัน; ยกเลิกแล้วเล่นต่อได้ และยืนยันแล้วไปหน้าจบเกม
7. ตรวจการ์ดลับใน Mobile: ข้อความต้องไม่ปรากฏก่อนกดค้าง; กดค้างต้องเปิด; ปล่อยนิ้วแล้วต้องซ่อนทันที
8. ทดสอบยกเลิกการกด/ลากนิ้วออกจากปุ่ม/สลับแท็บ/หน้าต่างเสียโฟกัส แล้วตรวจว่า Secret ถูกซ่อน
9. กลับหน้าเกม เลือก TV Mode แล้วเริ่ม Developer Preview: การ์ดลับต้องไม่อยู่ใน Session
10. ตรวจกลับหน้าเลือกเกมและหน้าแรก
11. ตรวจว่า Production Data ยังเป็น Array ว่างและไม่มีข้อมูลจำลองหลุดเข้า `public/content/`

## ผลตรวจ CI — 10 ธันวาคม 2026

**ผลรวม: ผ่านทั้งหมด** บน Node.js 26.13.1 (GitHub-hosted runner)

- `npm run lint`: ผ่าน
- `npm run typecheck`: ผ่าน
- `npm run test`: ผ่าน
- `npm run validate:content`: ผ่าน
- `npm run build`: ผ่าน

Run: [GitHub Actions #18](https://github.com/jirawat00123/1ZWonglao/actions/runs/48465738046)


**ผลตรวจ CI ล่าสุดก่อนบันทึกผล UAT:** GitHub Actions #21 ผ่านครบทุกขั้นตอนบน Node.js 26.13.1  
Run: [GitHub Actions #21](https://github.com/jirawat00123/1ZWonglao/actions/runs/48467057448)  
Commit: `502937d`

**สถานะถัดไป:** Phase 3 ปิดแล้ว งานถัดไปเป็น Phase 4 ตาม Development Plan v1.2 โดยต้องเริ่มบน Branch ใหม่จากฐานที่ตกลงกัน และยังไม่ Merge เข้า `main` จนกว่าจะได้รับอนุมัติแยกต่างหาก

## ข้อจำกัดที่ทราบ

- Production Content ยังไม่มีเกม/การ์ดที่อนุมัติ จึงให้เจ้าของทดสอบ Engine ผ่าน Developer Preview ก่อน
- Vote/Challenge/Timer ยังไม่เปิดให้เล่นจนถึง Phase 4
- Haptics จริงยังคงเป็น Known Issue ที่บันทึกไว้จาก Phase 1 และไม่ใช่เกณฑ์ปิด Phase 3
