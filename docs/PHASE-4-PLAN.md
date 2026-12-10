# Development Phase 4 — Vote & Challenge Mechanics

**Branch:** `feature/phase-4-vote-challenge-mechanics`  
**Base:** `feature/phase-3-core-game-engine`  
**สถานะ:** ปิด Development Phase 4 อย่างเป็นทางการเมื่อ 10 ธันวาคม 2026 — Implementation, CI และ UAT ผ่าน และเจ้าของผลิตภัณฑ์อนุมัติปิด Phase แล้ว  
**วันที่เริ่มวางแผน:** 10 ธันวาคม 2026  
**อ้างอิงหลัก:** Development Plan v1.2 และ Product Specification v1.2

> Branch นี้แตกจาก Branch Phase 3 ที่ปิดอย่างเป็นทางการแล้ว ไม่ได้แตกจาก `main` และยังไม่มีการ Merge เข้า `main`

---

## 1. เป้าหมายของ Phase 4

เพิ่มกลไกการเล่น 3 ประเภทให้ทำงานต่อจาก Core Game Engine ของ Phase 3 โดยใช้ข้อมูลการ์ดที่ผ่าน Content Filtering และไม่เพิ่มระบบรายชื่อผู้เล่น คะแนน หรือประวัติการเล่น

1. **Group Vote:** เปิดการ์ดคำถามแล้วเริ่มนับถอยหลัง 3–2–1 โดยอัตโนมัติ จากนั้นแสดง “ชี้เลย!” และค้างหน้าจอจนกดไปต่อ
2. **Challenge ทั่วไป:** แสดงโจทย์ภารกิจโดยไม่มีตัวจับเวลา ให้ผู้เล่นทำภารกิจและตัดสินผลกันเอง ก่อนกดไปต่อ
3. **Challenge แบบจับเวลา:** ผู้เล่นต้องกด “เริ่มจับเวลา!” เอง ระบบใช้เวลาคงที่จาก `timerSeconds` ของการ์ด เมื่อหมดเวลาแสดง “หมดเวลา!” และค้างหน้าจอจนกดไปต่อ

## 2. ข้อกำหนดที่เจ้าของผลิตภัณฑ์ยืนยัน

| หัวข้อ | ข้อกำหนด |
|---|---|
| Group Vote Countdown | เริ่มอัตโนมัติทันทีเมื่อการ์ด Vote แสดงบนหน้าจอ ไม่ต้องรอผู้เล่นกดเริ่ม |
| Vote Sequence | 3 → 2 → 1 → “ชี้เลย!” |
| Vote Result | ค้างหน้าจอหลัง “ชี้เลย!” เพื่อให้ทุกคนชี้และดูผลด้วยตนเอง |
| Vote Continue | ผู้เล่นกด “ไปต่อ!” เองเท่านั้น |
| Challenge ทั่วไป | แสดงโจทย์และรอผู้เล่นทำ/ตัดสินผล จากนั้นกด “ไปต่อ!” |
| Challenge Timer Start | เริ่มนับเมื่อผู้เล่นกด “เริ่มจับเวลา!” เท่านั้น |
| Challenge Timer Duration | อ่านค่าคงที่จาก `timerSeconds` ของการ์ด ห้ามให้ผู้เล่นเปลี่ยนระหว่างเล่น |
| Background Behavior | เวลายังคงเดินต่อเมื่อสลับแอป เปลี่ยนแท็บ หรือหน้าจอมือถือถูกพัก/ล็อก โดยไม่ Pause |
| Timer Expiry | เมื่อครบเวลาแสดง “หมดเวลา!” และรอ Manual Continue |
| Card Advance | Vote และ Challenge ห้ามเปลี่ยนการ์ดอัตโนมัติเมื่อ Countdown หรือ Timer จบ |

### 2.1 หลักการจับเวลาเมื่อแอปอยู่ Background

ใช้เวลาเป้าหมายแบบ Absolute Deadline แทนการสะสมจำนวน Tick ของ `setInterval`

- เมื่อเริ่ม Timer บันทึกเวลาเป้าหมาย เช่น `deadlineAt = Date.now() + timerSeconds * 1000`
- การแสดงเวลาที่เหลือคำนวณจาก `deadlineAt - Date.now()` ทุกครั้ง ไม่ลดตัวเลขลงจากจำนวนครั้งของ Interval
- เมื่อถึงเวลา เปลี่ยนสถานะเป็น `challenge-timeout-waiting` และแสดง “หมดเวลา!”
- เมื่อ Browser กลับมา Active ให้ตรวจ Deadline อีกครั้งทันทีผ่านเหตุการณ์ เช่น `visibilitychange`, `focus` หรือ `pageshow`
- หาก Deadline ผ่านไปแล้วขณะอยู่ Background ให้แสดงหน้าหมดเวลาทันทีที่แอปกลับมาทำงาน
- Browser อาจพักการวาดภาพ/Callback ขณะอยู่ Background ได้ แต่เวลาตาม Deadline ต้องไม่ถูกหยุดหรือเริ่มใหม่
- ขอบเขตนี้ครอบคลุมการพักหรือสลับแอปขณะที่ Session ยังอยู่ ไม่ได้เพิ่มระบบกู้คืน Session หลังปิดแท็บ/Reload หรือ Browser ถูกปิดและทำลายหน่วยความจำ

หลักการเดียวกันใช้กับ Vote Countdown แบบ 3 วินาที เพื่อให้เมื่อกลับจาก Background ระบบแสดงสถานะที่ถูกต้องตามเวลาเป้าหมาย

---

## 3. ขอบเขตงาน (Scope)

### 3.1 Domain / Game Engine

- ขยาย `GameSession` และ State Machine จาก Phase 3 ให้รองรับ Vote และ Challenge
- ออกแบบ Action สำหรับเริ่ม Countdown, ตรวจ/สิ้นสุด Countdown, เริ่ม Challenge Timer, ตรวจ/สิ้นสุด Timer และ Manual Continue
- เลือก Flow จาก `gameType` และ `hasTimer` ของการ์ดปัจจุบัน
- ใช้เวลาเป้าหมายเป็นข้อมูลของ Session เพื่อให้ UI, Background Resume และ Unit Test ใช้กติกาชุดเดียวกัน
- อนุญาตให้ไปการ์ดถัดไปได้เฉพาะจากสถานะที่รอ Manual Continue
- ยังคงรองรับ Manual End, Deck Exhaustion และ `deckExhaustion` จาก Phase 3

### 3.2 Group Vote

ลำดับสถานะที่ต้องรองรับ:

```text
CARD_REVEALED
    ↓
VOTE_COUNTDOWN (3 → 2 → 1)
    ↓
VOTE_RESULT_WAITING (“ชี้เลย!”)
    ↓  ผู้เล่นกด “ไปต่อ!”
NEXT_CARD / GAME_ENDED
```

- เริ่ม Countdown อัตโนมัติเมื่อการ์ด Vote ถูกแสดง
- Countdown ใช้ระยะเวลา 3 วินาทีตามลำดับ 3, 2, 1
- แสดง “ชี้เลย!” หลัง Countdown สิ้นสุด
- ค้างสถานะ Vote Result จนกด “ไปต่อ!”
- ไม่เก็บคะแนน จำนวนเสียง หรือจำนวนครั้งที่ผู้เล่นถูกชี้

### 3.3 Challenge ทั่วไป

- แสดงข้อความคำสั่งและโจทย์ตามการ์ด
- ไม่แสดงปุ่ม/ตัวจับเวลาที่ไม่จำเป็น
- รอให้ผู้เล่นทำภารกิจและพูดคุยตัดสินผลกันเอง
- กด “ไปต่อ!” เพื่อเปิดการ์ดถัดไปด้วยตนเอง

### 3.4 Challenge แบบจับเวลา

ลำดับสถานะที่ต้องรองรับ:

```text
CHALLENGE_READY
    ↓  ผู้เล่นกด “เริ่มจับเวลา!”
CHALLENGE_RUNNING
    ↓  Deadline ถึง
CHALLENGE_TIMEOUT_WAITING (“หมดเวลา!”)
    ↓  ผู้เล่นกด “ไปต่อ!”
NEXT_CARD / GAME_ENDED
```

- แสดงปุ่ม “เริ่มจับเวลา!” ก่อนเริ่ม
- อ่านระยะเวลาจาก `timerSeconds` ของการ์ดเท่านั้น
- ระหว่างทำงานแสดงเวลาที่เหลือโดยคำนวณจาก Deadline
- รองรับ Background/Foreground โดยเวลาไม่หยุด
- เมื่อครบเวลาแสดง “หมดเวลา!” และค้างหน้าจอ
- ห้ามเปลี่ยนการ์ดเองเมื่อหมดเวลา

### 3.5 Presentation / Responsive UI

- สร้างหน้าจอ Vote Countdown, Vote Result Waiting, Challenge Ready/Running และ Challenge Timeout
- รักษาภาษาและแนวทางภาพของ Product Specification v1.2
- ปุ่มหลักต้องชัดเจนและเหมาะกับมือถือมือเดียว
- TV Layout ต้องอ่าน Countdown, “ชี้เลย!”, เวลา และ “หมดเวลา!” ได้จากระยะไกล
- รองรับ Desktop และการควบคุมด้วย Mouse/Keyboard ตามองค์ประกอบที่มีอยู่
- ไม่ใช้ UI Countdown หรือ Timer แทน Logic ฝั่ง Domain

### 3.6 Developer Preview

เพิ่มข้อมูลจำลองสำหรับทดสอบเฉพาะ Development Mode โดยต้องระบุชัดว่าเป็นข้อมูลจำลอง ไม่ใช่เกม/การ์ด Production ที่เจ้าของอนุมัติ

ชุดทดสอบขั้นต่ำ:
- การ์ด Vote 1 ใบ
- การ์ด Challenge ทั่วไป 1 ใบ
- การ์ด Challenge จับเวลาอย่างน้อย 2 ใบ โดยใช้เวลาต่างกันเพื่อทดสอบค่าจาก Content

ข้อมูลจำลองต้องไม่ถูกเขียนลง `public/content/games-data.json` หรือ `public/content/cards-data.json` และต้องไม่รวมอยู่ใน Production Build

---

## 4. สถานะการเล่นที่เสนอสำหรับ State Machine

สถานะเชิงแนวคิดที่ต้องมีใน Phase 4 (ชื่อ Enum จริงปรับให้เข้ากับรูปแบบโค้ดได้):

| สถานะ | ความหมาย | Action ที่ออกจากสถานะ |
|---|---|---|
| `rules` | หน้ากติกาก่อนเริ่ม | Start Game |
| `playing` | การ์ดผลัดกันเล่น | Manual Continue |
| `vote-countdown` | Vote กำลังนับ 3–2–1 อัตโนมัติ | Deadline Reached |
| `vote-result-waiting` | แสดง “ชี้เลย!” | Manual Continue |
| `challenge-ready` | แสดงภารกิจ / รอเริ่ม Timer หรือรอทำภารกิจ | Start Timer หรือ Manual Continue |
| `challenge-running` | Challenge Timer กำลังทำงาน | Deadline Reached |
| `challenge-timeout-waiting` | แสดง “หมดเวลา!” | Manual Continue |
| `ended` | จบเกม | Restart / Other Game / Home |

ทุกสถานะยังต้องรองรับการจบเกมด้วยตนเองตามกลไก Confirmation ที่ Phase 3 ทำไว้ โดยต้องไม่ให้ Timer หรือ Countdown ที่ค้างอยู่ทำงานต่อหลัง Session สิ้นสุด

---

## 5. งานพัฒนาแยกตามลำดับ

### Workstream A — Domain State Machine & Clock

1. ตรวจและออกแบบ Transition จาก GameSession เดิม
2. เพิ่มชนิดสถานะและ Action สำหรับ Vote/Challenge
3. เพิ่ม Deadline Model และฟังก์ชันคำนวณเวลาที่เหลือ
4. รองรับการตรวจ Deadline เมื่อกลับจาก Background
5. ป้องกัน Timer/Countdown ซ้อนหรือถูกเริ่มซ้ำ
6. ป้องกัน Action ที่ไม่ถูกต้อง เช่น Continue ก่อน Countdown จบ หรือ Start Timer ซ้ำ

### Workstream B — Gameplay UI

1. สร้าง Vote Countdown UI
2. สร้าง Vote Result Waiting UI (“ชี้เลย!”)
3. สร้าง Challenge ทั่วไป UI
4. สร้าง Challenge Ready/Running UI
5. สร้าง Challenge Timeout UI (“หมดเวลา!”)
6. เชื่อม Manual Continue กับ State Machine
7. ปรับ Layout มือถือ Desktop และ TV

### Workstream C — Background / Lifecycle

1. ตรวจ Deadline ด้วยเวลาปัจจุบัน ไม่ใช้จำนวน Tick
2. ตรวจสถานะเมื่อเกิด `visibilitychange`, `focus` และ `pageshow`
3. เมื่อกลับมาให้แสดง Countdown/Timer/Timeout ตามเวลาที่ผ่านไปจริง
4. ล้าง Scheduled Callback และ Event Listener เมื่อ Session หรือ Component สิ้นสุด
5. จัดการกรณีผู้ใช้จบเกมเองระหว่าง Timer ทำงาน

### Workstream D — Developer Preview & Tests

1. เพิ่มการ์ดจำลองสำหรับทั้งสามกลไก
2. เพิ่ม Unit Tests ของ State Transition และ Deadline
3. เพิ่ม Integration Tests ของ UI และ Lifecycle
4. เพิ่ม E2E/Manual Test Cases สำหรับ Mobile, Desktop และ TV
5. ตรวจว่า Production JSON ยังคงไม่มีข้อมูลจำลอง

---

## 6. สิ่งที่ไม่รวมใน Phase 4

- SFX Engine, เสียง Countdown, เสียง “ชี้เลย!” และเสียงหมดเวลา — เป็นงาน Phase 5
- Haptics, Fullscreen, Wake Lock และ TV Controls เต็มรูปแบบ — เป็นงาน Phase 5
- การสร้างเกม/การ์ดจริงหรือ Content Pack — เป็นงาน Phase 6 และต้องได้รับอนุมัติก่อน
- การบันทึกหรือคำนวณคะแนนโหวต
- การเก็บรายชื่อผู้เล่น หมายเลขผู้เล่น ประวัติการเล่น หรือสถิติผู้ชนะ
- Backend, Database, Account, Online Room หรือ Multiplayer หลายอุปกรณ์
- Session Recovery หลังปิดแท็บ, Reload หรือ Browser ถูกปิดจน Session ในหน่วยความจำหายไป

---

## 7. แผนทดสอบ

### 7.1 Unit Tests

**Group Vote**
- เมื่อเปิดการ์ด Vote ต้องเข้าสู่ Vote Countdown โดยอัตโนมัติ
- Countdown ใช้ Deadline 3 วินาที ไม่ขึ้นกับจำนวนรอบของ Interval
- ก่อนครบเวลาไม่แสดง “ชี้เลย!”
- เมื่อ Deadline ผ่าน ต้องเปลี่ยนเป็น Vote Result Waiting
- Vote Result ต้องค้างจน Manual Continue
- การไปต่อก่อน Countdown จบต้องถูกปฏิเสธ
- จบเกมระหว่าง Countdown ต้องยกเลิกสถานะ/Callback ที่เกี่ยวข้อง

**Challenge ทั่วไป**
- การ์ด `hasTimer: false` ต้องไม่เริ่ม Timer
- แสดงโจทย์และรอ Manual Continue
- Continue แล้วจึงเปลี่ยนการ์ด

**Challenge Timer**
- ก่อนกดเริ่ม Timer ต้องไม่เดิน
- กดเริ่มแล้วใช้ `timerSeconds` จากการ์ด
- Deadline ไม่เพิ่ม/ลดตามจำนวนครั้งของ `setInterval`
- เมื่อเวลาผ่านไปบางส่วน เวลาที่เหลือต้องคำนวณจาก Deadline
- เมื่อ Deadline ผ่าน ต้องเข้าสู่ Timeout Waiting
- Timeout Waiting ต้องค้างจน Manual Continue
- Timer ต้องยังถือว่าเดินต่อเมื่อจำลองการพักหน้าเว็บและกลับมาหลัง Deadline
- Start Timer ซ้ำหรือ Continue ก่อนหมดเวลาต้องถูกปฏิเสธตาม State Machine
- Manual End ต้องหยุดผลของ Timer/Callback เก่าที่อาจกลับมาทำงาน

**Integration / Data**
- `gameType` ถูกใช้กำหนด Flow อย่างถูกต้อง
- `hasTimer` และ `timerSeconds` ทำงานตรงตาม Content Contract
- Card Filtering เดิมของ Phase 2/3 ยังทำงาน
- Deck Exhaustion และ Restart เดิมไม่เสียหาย

### 7.2 Integration Tests

- เริ่มเกมที่มีการ์ด Vote แล้วตรวจ Auto Countdown
- Countdown จบแล้วหน้าจอค้างที่ “ชี้เลย!” จนกดไปต่อ
- เริ่ม Challenge ทั่วไปแล้วไม่มี Timer
- Challenge แบบจับเวลารอการกดเริ่ม และใช้ค่าจากการ์ด
- ซ่อน Tab/จำลอง Background แล้วกลับมาก่อนหมดเวลาและหลังหมดเวลา
- ทดสอบ Manual End ระหว่าง Vote Countdown และ Challenge Timer
- เปลี่ยนขนาดหน้าจอระหว่างเล่นโดยสถานะและ Deadline ไม่ถูก Reset

### 7.3 Manual UAT

| อุปกรณ์ | สิ่งที่เจ้าของผลิตภัณฑ์ต้องตรวจ |
|---|---|
| มือถือ | Vote Auto Countdown, Challenge ปกติ, เริ่ม Timer, ล็อกจอ/สลับแอปและกลับมา |
| Desktop | Countdown, ปุ่มเริ่ม Timer, การอัปเดตเวลา, สลับแท็บ/หน้าต่าง |
| TV Layout | อ่าน Countdown, “ชี้เลย!”, Timer และ “หมดเวลา!” ได้ชัดเจน |
| ทุกอุปกรณ์ | ไม่มี Auto Advance หลัง Vote หรือ Timeout, กดไปต่อแล้วจึงเปลี่ยนการ์ด |

---

## 8. CI และเกณฑ์ตรวจรับ Phase 4

CI ต้องผ่านทุกขั้นตอนบน Branch งาน:

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run validate:content`
- `npm run build`

เกณฑ์ตรวจรับโดยเจ้าของผลิตภัณฑ์:

- [x] Group Vote เริ่ม Countdown อัตโนมัติเมื่อการ์ดแสดง
- [x] Countdown แสดง 3–2–1 และตามด้วย “ชี้เลย!”
- [x] Vote Result ค้างจนผู้เล่นกดไปต่อ
- [x] Challenge ทั่วไปเล่นได้โดยไม่มี Timer
- [x] Challenge Timer เริ่มเมื่อผู้เล่นกดเท่านั้น
- [x] Timer ใช้ระยะเวลาจาก Content โดยผู้เล่นแก้ระหว่างเล่นไม่ได้
- [x] Timer เดินต่อเมื่อแอป/แท็บอยู่ Background หรือหน้าจอพัก
- [x] เมื่อกลับมาหลังครบเวลาแสดง “หมดเวลา!” ถูกต้อง
- [x] Timeout ค้างจนผู้เล่นกดไปต่อ
- [x] Manual End, Restart และ Deck Exhaustion ทำงานร่วมกับกลไกใหม่ได้
- [x] Mobile, Desktop และ TV Layout ผ่านการทดสอบ
- [x] Production JSON ไม่มี Developer Preview Data
- [x] CI ผ่านครบทุกขั้นตอน
- [x] เจ้าของผลิตภัณฑ์ทดสอบ UAT ผ่านเมื่อ 10 ธันวาคม 2026
- [x] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4 เมื่อ 10 ธันวาคม 2026

---

## 9. ขั้นตอน Git และการส่งมอบ

- Branch เริ่มต้น: `feature/phase-4-vote-challenge-mechanics`
- Base: `feature/phase-3-core-game-engine` ณ Commit `97c107eca15c6ef8a0eb4619d8ab6cb1d67ccbc9`
- พัฒนาและทดสอบบน Branch Phase 4 เท่านั้น
- หลังแต่ละชุดงานให้รัน CI และอัปเดต `docs/PHASE-4-STATUS.md`
- ส่งคำสั่ง PowerShell สำหรับผู้ใช้ Pull Branch และรัน UAT ในเครื่องของตนเอง
- [x] ปิด Phase 4 เมื่อ CI ผ่าน, UAT ผ่าน และเจ้าของผลิตภัณฑ์อนุมัติแล้ว เมื่อ 10 ธันวาคม 2026
- ไม่มีการสร้าง PR หรือ Merge เข้า `main`; การ Merge ยังคงต้องได้รับอนุมัติแยกต่างหาก

## 10. การปิด Development Phase 4

**สถานะ: ปิดอย่างเป็นทางการ — 10 ธันวาคม 2026**

- Workstreams A–D ดำเนินการครบตามขอบเขตที่อนุมัติ
- CI ล่าสุด GitHub Actions #44 ผ่านครบทุกขั้นตอน รวมถึง production build
- เจ้าของผลิตภัณฑ์รายงาน UAT ผ่านเมื่อ 10 ธันวาคม 2026
- เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 4 เมื่อ 10 ธันวาคม 2026
- Branch ส่งมอบ: `feature/phase-4-vote-challenge-mechanics`
- ไม่มีการ Merge เข้า `main` หรือสร้าง PR ในขั้นตอนปิด Phase นี้

Phase 4 เสร็จสมบูรณ์ตาม Scope และ Acceptance Criteria ในเอกสารนี้ การเริ่ม Phase ถัดไปให้จัดทำแผนและขออนุมัติแยกต่างหาก
