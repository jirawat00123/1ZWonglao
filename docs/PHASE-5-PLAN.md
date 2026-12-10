# Development Phase 5 — Game Feel & Device Integration

**Branch:** `feature/phase-5-game-feel-device-integration`  
**Base:** `feature/phase-4-vote-challenge-mechanics`  
**Base Commit:** `97cc0256f5e3fca8cedbeaa3271de5bae7037d11`  
**วันที่อนุมัติแผน:** 10 ธันวาคม 2026  
**สถานะ:** แผนได้รับอนุมัติแล้ว; เริ่มดำเนินการบน Branch Phase 5

> Branch นี้แตกจาก Branch Phase 4 ที่ปิดอย่างเป็นทางการแล้ว โดยไม่แก้ไข `main` และไม่มีการ Merge/PR ในขั้นตอนเริ่มงาน

---

## 1. เป้าหมาย

พัฒนาประสบการณ์การเล่นเกม (Game Feel) และการทำงานร่วมกับความสามารถของอุปกรณ์ (Device Integration) ให้ครบตาม Development Plan v1.2 โดยไม่เปลี่ยนกติกาเกม ระบบสุ่มการ์ด หรือ Content Contract จาก Phase 2–4

## 2. ข้อกำหนดที่เจ้าของผลิตภัณฑ์อนุมัติ

### 2.1 SFX

- ใช้เสียงต้นแบบเดิมที่สร้างด้วย Web Audio API: `tap`, `tick`, `reveal`, `impact`, `start`, `timeout`, `celebrate`
- ปรับจังหวะและระดับเสียงของเสียงเดิมให้เหมาะกับการเล่น
- เชื่อมเสียงให้ครบทุกเหตุการณ์:
  1. เลือกโหมดหรือเกม — Tap
  2. เปิดการ์ด — Reveal
  3. Vote Countdown 3–2–1 — Tick
  4. แสดง “ชี้เลย!” — Impact
  5. เริ่มจับเวลา — Start
  6. หมดเวลา — Timeout
  7. จบเกม — Celebrate
- มีเฉพาะเสียงเอฟเฟกต์ ไม่มี Music, Voice หรือ Audio Ducking
- ต้องจัดการ Browser Audio Activation / Suspended Context และป้องกันเสียงซ้ำโดยไม่ตั้งใจ

### 2.2 Haptics

ใช้เหตุการณ์และรูปแบบตาม Product Specification v1.2:

| เหตุการณ์ | รูปแบบที่ต้องการ |
|---|---|
| เลือกโหมด | เบา 1 ครั้ง |
| เลือกเกม | เบา 1 ครั้ง |
| เริ่มเกม | ปานกลาง 1 ครั้ง |
| เปิดการ์ด | เบาสั้น ๆ |
| Countdown | เบาตามจังหวะ |
| ชี้เลย! | แรง 2 จังหวะ |
| เริ่มจับเวลา | ปานกลาง 1 ครั้ง |
| หมดเวลา | แรง 2 จังหวะ |
| จบเกม | ปานกลาง 1 ชุด |

- แยก Haptics Adapter ไว้ใน Browser Services และตรวจ Feature Support ก่อนเรียกใช้
- หากอุปกรณ์/Browser ไม่รองรับ ให้แจ้งผู้เล่นครั้งแรกเท่านั้นระหว่าง App Runtime Session
- สถานะการแจ้งเตือนเก็บในหน่วยความจำ ไม่บันทึก Local Storage
- Haptics ต้องไม่เป็นเงื่อนไขบังคับของการเล่นเกม
- Vibration API ควบคุมรูปแบบ On/Off Pulse ไม่ได้รับประกันแรงสั่นเชิงฮาร์ดแวร์แบบเบา/ปานกลาง/แรง จึงแมปความต้องการเป็นรูปแบบ/ระยะเวลาพัลส์ที่ใกล้เคียง
- Safari บน iOS ไม่รองรับ Vibration API ตามข้อมูล Compatibility ที่ตรวจสอบ ณ วันที่จัดทำแผน จึงคาดว่าจะใช้ Fallback/แจ้ง Unsupported บน iPhone 17 Pro Max เมื่อใช้ Safari/Web App และต้องตรวจสอบบนอุปกรณ์จริง

### 2.3 Fullscreen

- เมื่อผู้เล่นกดเข้า TV Mode ให้ร้องขอ Fullscreen อัตโนมัติใน User Gesture เดียวกัน
- หากไม่รองรับหรือถูกปฏิเสธ ให้คง TV Layout ในหน้าต่างปกติ
- ผู้เล่นออกจาก Fullscreen เองได้ โดย TV Layout ต้องยังทำงานต่อ
- ไม่บังคับร้องขอ Fullscreen ซ้ำโดยไม่จำเป็น
- iPhone Safari อาจมีข้อจำกัดสำหรับ Fullscreen ของ Element ทั่วไป ต้องใช้ Fallback และไม่รับประกัน Native Fullscreen

### 2.4 Screen Wake Lock

- ขอ Screen Wake Lock อัตโนมัติเมื่อ Session เข้า Playing
- คงการขอไว้ระหว่างการเล่น
- เมื่อกลับจาก Background และ Session ยังเล่นอยู่ ให้ตรวจและขอใหม่
- ปล่อยเมื่อจบเกม กลับหน้าแรก หรือออกจากช่วง Playing
- หาก API ไม่รองรับ/ถูกปฏิเสธ ต้องไม่หยุด Gameplay
- ต้องทำงานใน Secure Context และเมื่อ Document Active/Visible ตามเงื่อนไขของ Browser

### 2.5 TV Controls

- Arrow Up/Down/Left/Right: ย้าย Focus ตามตำแหน่งปุ่มบนหน้าจอ
- Enter / Space / OK (เมื่อ Browser ส่ง Key Event ที่รองรับ): ยืนยันหรือ Activate
- Esc / Back: ย้อนกลับหรือปิด Dialog ที่เหมาะสม
- Mouse: คลิกและเลือกได้ตามปกติ
- แสดง Focus Indicator ชัดเจน
- จัดการ Focus เมื่อเปิด/ปิด Dialog
- ไม่ดักคีย์เมื่อผู้ใช้กำลังพิมพ์/ปรับ Input
- ไม่ขัดขวาง Browser Shortcuts, Context Menu, DevTools หรือระบบยืนยันจบเกม

### 2.6 Reduced Motion และ Settings

- เพิ่มสวิตช์ Reduced Motion ใน Settings ปัจจุบัน โดยไม่ Redesign ทั้งหน้า
- ควบคุมจาก Settings เท่านั้น ไม่อ่าน `prefers-reduced-motion` ของระบบปฏิบัติการโดยอัตโนมัติ
- ค่าเริ่มต้นเมื่อไม่มีค่าบันทึก: `false` (ปิด Reduced Motion; Animation ทำงานตามปกติ)
- เมื่อเปิด ให้ลด/ตัด Animation และ Transition ที่ไม่จำเป็น แต่ไม่ทำให้ Feedback สำคัญหรือสถานะเกมคลุมเครือ
- บันทึกค่าหลังเปลี่ยน และจำค่าหลัง Reload/เปิดใหม่
- ขยาย Preferences Schema จาก 3 ค่าเป็น 4 ค่า โดยเพิ่ม `reducedMotion`
- ใช้ Storage Key Version ใหม่พร้อม Migration จาก `1zwonglao:preferences:v1` เพื่อรักษาค่า SFX/Haptics เดิม
- Local Storage เก็บเฉพาะ `sfxEnabled`, `sfxVolume`, `hapticsEnabled`, `reducedMotion`; ไม่เก็บรายชื่อผู้เล่น คะแนน หรือประวัติ

### 2.7 UAT Devices

- Mobile: iPhone 17 Pro Max
- Desktop: Keyboard/Mouse และจำลอง TV Layout
- ยังไม่มี Smart TV หรือ Remote จริง: การทดสอบ Smart TV/Remote จริงจะไม่ถูกนับเป็น UAT ที่ผ่าน และต้องบันทึกเป็นข้อจำกัดการทดสอบ

## 3. ขอบเขตที่ไม่รวม

- ไม่สร้าง/แก้ไขเกมจริงหรือการ์ด Production (เป็น Phase 6)
- ไม่เพิ่ม Music หรือ Voice
- ไม่เพิ่มบัญชีผู้ใช้ ห้องออนไลน์ Backend หรือ Database
- ไม่เปลี่ยนกติกา ระบบสุ่ม หรือ State Machine ของ Phase 2–4 เว้นแต่ต้องเชื่อม Browser Services โดยไม่เปลี่ยนพฤติกรรมเดิม
- ไม่เพิ่ม Feature นอกแผนใน Phase นี้
- ไม่ Merge เข้า `main` หรือสร้าง PR โดยไม่มีการอนุมัติแยกต่างหาก

## 4. Workstreams

### Workstream A — SFX Engine & Event Integration
1. ตรวจเสียงต้นแบบและปรับจังหวะ/ระดับเสียงเดิม
2. เชื่อม Tap, Reveal, Tick, Impact, Start, Timeout และ Celebrate กับเหตุการณ์จริง
3. ป้องกันการเล่นเสียงซ้ำจาก Re-render, Timer Tick หรือ Callback ซ้ำ
4. จัดการ AudioContext Unlock/Resume/Failure
5. รักษาการตั้งค่าเปิด/ปิดและระดับเสียงเดิม

### Workstream B — Haptics Adapter & Event Integration
1. สร้าง Haptics Adapter พร้อม Feature Detection
2. แมปรูปแบบเหตุการณ์ตาม Product Specification
3. เชื่อมเหตุการณ์จาก Home, Game Session และ Gameplay
4. แจ้ง Unsupported เพียงครั้งเดียวต่อ App Runtime Session
5. ทดสอบ Adapter แบบ Mock และตรวจบน iPhone 17 Pro Max

### Workstream C — Fullscreen & Wake Lock
1. ปรับ Fullscreen Request จาก TV Mode พร้อม Fallback
2. จัดการ `fullscreenchange` และกรณีออกจาก Fullscreen เอง
3. สร้าง Screen Wake Lock Controller/Adapter
4. ขอเมื่อเริ่มเล่น ขอใหม่เมื่อกลับมา และปล่อยเมื่อออกจาก Playing
5. ทดสอบกรณี API Unsupported, Denied, Release และ Visibility Resume

### Workstream D — TV Controls
1. สร้าง Directional Focus Navigation ด้วย Geometry ของ Element
2. รองรับ Arrow Keys, Enter, Space, OK/Select และ Back/Escape ที่ Browser ส่งให้
3. ป้องกันไม่ให้ Keyboard Navigation รบกวน Input/Browser Shortcuts
4. จัด Focus Management สำหรับ Dialog และหน้าจอ Gameplay
5. เพิ่ม Unit/Integration Tests และ UAT บน Desktop

### Workstream E — Reduced Motion & Settings Persistence
1. เพิ่ม `reducedMotion` ใน Preferences
2. ทำ Migration จาก Storage v1 ไป v2 โดยรักษาค่าที่มีอยู่
3. เพิ่ม Switch ใน Settings เดิม
4. เพิ่ม CSS Mode ที่ควบคุมจากแอปและค่า Default เป็นปิด
5. เพิ่ม Unit Tests สำหรับ Default, Validation, Migration, Save/Load และ Reset

### Workstream F — Integration, Regression, CI & UAT
1. รวม Browser Services และตรวจวงจรการใช้งาน
2. ทดสอบ Phase 2–4 Regression
3. ทดสอบ iPhone 17 Pro Max และ Desktop TV Simulation
4. บันทึกข้อจำกัด Smart TV/Remote จริงที่ยังไม่ได้ทดสอบ
5. รัน CI: lint, typecheck, test, validate:content และ build
6. ส่งมอบให้เจ้าของผลิตภัณฑ์ทำ UAT และรออนุมัติปิด Phase แยกต่างหาก

## 5. Test Plan

### Unit Tests
- SFX: event mapping, volume bounds, disabled state, AudioContext unavailable/failure
- Haptics: supported/unsupported, disabled state, patterns, once-only unsupported notice
- Wake Lock: request, already-active, unsupported, denied, release, visibility re-acquire
- TV Navigation: directional candidate selection, no candidate, disabled/hidden element filtering, input exemption
- Preferences: v1 migration, invalid data, v2 save/load, default reducedMotion=false, reset

### Integration / Manual Tests
- ทุก SFX/Haptics Event ทำงานตรงเหตุการณ์หนึ่งครั้ง
- Settings เปลี่ยนค่าได้โดยไม่ Reset Session/Card/Timer
- Reduced Motion เปลี่ยนผล Animation โดยไม่เปลี่ยน Domain/Game State
- TV Mode ขอ Fullscreen อัตโนมัติและยังทำงานเมื่อปฏิเสธ
- Wake Lock lifecycle ตรงกับ Playing Session
- Browser Background/Foreground ไม่มี Timer Drift หรือ Session Reset
- iPhone 17 Pro Max: SFX, Haptics Support Message, Wake Lock, Fullscreen fallback, Settings และ Reduced Motion
- Desktop: Keyboard/Mouse, TV Layout, Fullscreen, Focus/Dialogs
- Smart TV/Remote จริง: Not tested (ไม่มีอุปกรณ์)

### CI
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run validate:content`
- `npm run build`

## 6. Acceptance Criteria

- [ ] SFX ครบทุก 7 เหตุการณ์และไม่มีเสียงซ้ำโดยไม่ตั้งใจ
- [ ] SFX เปิด/ปิดและปรับระดับเสียงได้
- [ ] ไม่มี Music, Voice หรือ Audio Ducking
- [ ] Haptics Adapter มี Feature Detection และเชื่อมครบเหตุการณ์ตามที่รองรับ
- [ ] Unsupported Haptics แจ้งครั้งเดียวต่อ Runtime Session และไม่ขัดจังหวะเกม
- [ ] Fullscreen ขออัตโนมัติเมื่อเข้า TV Mode และมี Fallback
- [ ] Wake Lock ขอเมื่อเริ่ม Playing, ขอใหม่หลัง Resume และปล่อยเมื่อจบ/กลับหน้าแรก
- [ ] TV Controls ผ่าน Keyboard/Mouse Desktop UAT
- [ ] Reduced Motion อยู่ใน Settings, Default=false และจำค่าหลัง Reload
- [ ] Preferences v1 Migration รักษาค่าเดิม
- [ ] Settings ไม่ Reset Gameplay/Timer
- [ ] Phase 2–4 Regression ผ่าน
- [ ] CI ผ่านครบทุกขั้นตอน
- [ ] เจ้าของผลิตภัณฑ์รายงาน UAT ผ่าน
- [ ] เจ้าของผลิตภัณฑ์อนุมัติปิด Phase 5 แยกต่างหาก

## 7. Git & Delivery

- Branch: `feature/phase-5-game-feel-device-integration`
- Base: `feature/phase-4-vote-challenge-mechanics` @ `97cc0256f5e3fca8cedbeaa3271de5bae7037d11`
- ทำงานบน Branch Phase 5 เท่านั้น
- ไม่มี PR หรือ Merge เข้า `main` โดยไม่มีคำสั่งแยกต่างหาก
- เจ้าของผลิตภัณฑ์เป็นผู้ทำ UAT บนอุปกรณ์จริง
- Phase ปิดได้เมื่อ CI ผ่าน, UAT ผ่าน และได้รับอนุมัติปิด Phase เท่านั้น
