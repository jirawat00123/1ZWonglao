# 1ZWonglao — Development Planning

**เอกสาร:** แผนสถาปัตยกรรมและแผนพัฒนาระบบฉบับตั้งต้น  
**รุ่นเอกสาร:** 1.2  
**วันที่:** 10 ธันวาคม 2026  
**อ้างอิง:** Product Specification v1.2 (อนุมัติ Phase 1–4 และปรับปรุง Desktop/18+/Settings/Design System)  
**Repository:** https://github.com/jirawat00123/1ZWonglao  
**สถานะ:** ข้อกำหนดได้รับการยืนยันแล้ว และเริ่ม Development Phase 0 บน Branch แยก

---

## 1. วัตถุประสงค์

เอกสารนี้แปลง Product Specification ที่อนุมัติแล้วให้เป็นแผนพัฒนาทางเทคนิค โดยกำหนดสถาปัตยกรรม เทคโนโลยี โครงสร้างไฟล์ การแยกความรับผิดชอบ แผนแบ่งงาน และเกณฑ์ทดสอบ

**สถานะการดำเนินการ:** สร้าง Branch `feature/phase-0-foundation-pwa-offline-debug` จาก `main` แล้ว และเตรียม Foundation Scaffold ไว้ในชุดไฟล์สำหรับตรวจสอบ โดยยังไม่มีการแก้ไข `main` หรือ Commit โค้ดขึ้น GitHub

## 2. สถานะ Repository ที่ตรวจสอบ

- Repository: `jirawat00123/1ZWonglao`
- Visibility: Private
- Default branch: `main`
- Branch ที่พบก่อนเริ่ม Development Phase 0: `main` เพียง Branch เดียว; ปัจจุบันสร้าง Branch งานแยกแล้ว
- Commit ล่าสุดที่ตรวจพบ: Initial commit (`5b6ff9eb41a54277b02319c05666f85f18e48f21`)
- ไฟล์ระดับรากที่พบ: `README.md` เพียงไฟล์เดียว
- `README.md` มีเพียงหัวข้อ `# 1ZWonglao`
- ยังไม่พบ `package.json`, source code, test, build configuration หรือโครงสร้างแอป

**ข้อสรุป:** สามารถตั้งโครงสร้างแอปใหม่ได้โดยไม่ต้องรักษาโค้ดเดิม โดยใช้ Product Specification v1.2 เป็นฐานล่าสุด

## 2.1 ข้อกำหนดที่เจ้าของยืนยันก่อนเริ่ม Foundation

- ติดตั้งเว็บเป็น PWA เพิ่มไอคอนบนหน้าจอหลักและเปิดแบบ Standalone เมื่อแพลตฟอร์มรองรับ
- ต้องเล่น Offline ได้หลังจากเปิดออนไลน์ครั้งแรกและ Service Worker แคช App Shell, JSON เนื้อหา และ SFX ที่เป็นไฟล์สำเร็จ
- บันทึกเฉพาะค่า SFX และ Haptics ผ่าน `localStorage` ให้คงอยู่หลังปิดและเปิดใหม่
- รุ่นแรกสร้างเสียงเอฟเฟกต์ด้วย Web Audio API เช่น เสียงติ๊ก กระดิ่ง และออด ไม่ต้องรอไฟล์เสียงจริง
- การทดสอบ TV Mode รุ่นแรกใช้คอมพิวเตอร์ต่อ HDMI กับทีวี
- ระบบเสียงมีเฉพาะ SFX เท่านั้น ห้ามมี Music หรือ Voice ในโฟลเดอร์ ระบบตั้งค่า และโค้ด
- Development Mode ต้องไม่ปิดกั้นคลิกขวา Context Menu, Inspect หรือ DevTools และต้องไม่ปิดคีย์ลัดมาตรฐานของเบราว์เซอร์
- เปิด Source Maps ด้วย `build.sourcemap: true` และพิมพ์ Error Log ภาษาไทยใน Console เมื่ออยู่ใน Development Mode

## 3. ข้อเสนอด้านสถาปัตยกรรม

### 3.1 รูปแบบระบบ

แนะนำให้เริ่มจาก **เว็บแอปฝั่งผู้ใช้แบบ Static Client-Side Application**

- ตัวแอปทำงานในเบราว์เซอร์
- ไม่มี Backend ในรุ่นเริ่มต้น
- ไม่มีฐานข้อมูล
- ไม่มีระบบบัญชี ห้องออนไลน์ หรือการเชื่อมต่อหลายอุปกรณ์
- โหลดข้อมูลเกมจากไฟล์ JSON ที่แยกจาก Logic
- เก็บสถานะการเล่นระหว่างเปิดแอปไว้ในหน่วยความจำของหน้าเว็บ
- บันทึกเฉพาะการตั้งค่า SFX และ Haptics ใน `localStorage`; สถานะเกมเก็บในหน่วยความจำระหว่างการเล่น

เหตุผล: ผลิตภัณฑ์รุ่นแรกเป็นเกม Pass-and-Play บนอุปกรณ์เดียว ไม่มีข้อกำหนดที่จำเป็นต้องใช้ Backend การเพิ่ม Server หรือฐานข้อมูลตั้งแต่แรกจะเพิ่มต้นทุนและจุดที่ต้องดูแลโดยไม่เพิ่มความสามารถหลัก

### 3.2 เทคโนโลยีที่แนะนำ

| ส่วน | ข้อเสนอ | เหตุผล |
|---|---|---|
| UI Framework | React | แยกหน้าจอและส่วนประกอบเกมเป็นหน่วยที่ดูแลได้ |
| ภาษาโปรแกรม | TypeScript | ตรวจชนิดข้อมูลของสถานะเกมและโครงสร้างการ์ดตั้งแต่ตอนพัฒนา |
| Build Tool / Dev Server | Vite 8.4.x | เริ่มต้น React + TypeScript และสร้างไฟล์ Static สำหรับเผยแพร่ได้ |
| PWA / Offline | vite-plugin-pwa 2.0.x + Workbox | สร้าง Web App Manifest, Service Worker และ Precache ทรัพยากรสำหรับ Offline |
| Styling | CSS Modules + CSS Variables | ควบคุม Dark Mode, Thumb Zone, Mobile และ TV Layout โดยไม่ผูกกับ Utility Framework |
| State Management | React `useReducer` และ Context เฉพาะส่วนที่จำเป็น | สถานะเกมมีลำดับชัดเจน ไม่จำเป็นต้องเพิ่ม State Library ตั้งแต่เริ่ม |
| Content Format | JSON และ Markdown | เจ้าของสามารถแก้การ์ดและกติกาได้ด้วย Text Editor |
| Content Validation | JSON Schema + Ajv หรือเครื่องมือตรวจที่เทียบเท่า | ตรวจไฟล์เนื้อหาที่แก้ไขเองก่อนนำไปใช้งาน |
| Debug Logging | Dev Logger ภาษาไทย (เฉพาะ Development Mode) | ระบุไฟล์/ฟิลด์/เงื่อนไขที่ผิดให้ตรวจสอบใน Console ได้ง่าย |
| Code Formatting / Lint | Biome 2.6.x | ใช้ตรวจรูปแบบโค้ดและจัดรูปแบบ JavaScript, TypeScript, JSON และ CSS |
| Unit Test | Vitest | เหมาะกับการทดสอบ Logic ในโปรเจกต์ที่ใช้ Vite |
| End-to-End Test | Playwright | ทดสอบเส้นทางการใช้งานบน Chromium, WebKit และ Firefox รวมถึง Mobile Emulation |
| Package Manager | npm | ลดความซับซ้อนในการติดตั้งและใช้คำสั่งมาตรฐาน |
| Runtime สำหรับพัฒนา | Node.js 26.x Active LTS | เป็นสาย Active LTS ณ วันที่จัดทำแผน |

**รุ่นแพ็กเกจที่ตรวจสอบ ณ 9 ธันวาคม 2026:** React 19.3.1, Vite 8.4.2, TypeScript 7.0.2, `@vitejs/plugin-react` 6.3.1, `vite-plugin-pwa` 2.0.0, Vitest 5.1.2, Playwright 1.65.2 และ Biome 2.6.10 ให้ตรึงเวอร์ชันจริงใน `package-lock.json` หลังติดตั้งครั้งแรกและทดสอบความเข้ากันได้

**เหตุผลที่ไม่เสนอ Backend Framework หรือ Database:** ยังไม่มีบัญชีผู้ใช้ การเล่นข้ามอุปกรณ์ การจัดเก็บประวัติ หรือข้อมูลออนไลน์ที่ต้องซิงก์

**เหตุผลที่ไม่เริ่มด้วย Next.js:** รุ่นเริ่มต้นเป็นแอปเล่นเกมฝั่งเบราว์เซอร์และเผยแพร่เป็น Static App จึงยังไม่ต้องใช้ SSR หรือ Server Components หากขอบเขตในอนาคตเปลี่ยน เช่น มีบัญชีหรือระบบออนไลน์ ให้ประเมินสถาปัตยกรรมใหม่ในตอนนั้น

### 3.3 ภาพรวมสถาปัตยกรรม

```mermaid
flowchart TD
  UI[หน้าจอ React] --> APP[Application State / useReducer]
  APP --> DOMAIN[Domain Game Engine]
  DOMAIN --> CONTENT[Content Repository]
  CONTENT --> JSON[ไฟล์ JSON / Markdown]
  DOMAIN --> FILTER[ตัวกรองโหมด / จำนวนผู้เล่น / อุปกรณ์]
  FILTER --> DECK[Deck Builder และระบบสุ่มไม่ซ้ำ]
  DECK --> APP
  APP --> MEDIA[Browser Capability Adapters]
  MEDIA --> AUDIO[SFX เท่านั้น: Web Audio API]
  MEDIA --> HAPTIC[Haptics]
  MEDIA --> SCREEN[Fullscreen / Wake Lock]
  APP --> PREFS[localStorage: SFX / Haptics]
  PWA[Service Worker / Workbox] --> CACHE[App Shell / JSON / SFX Cache]
```

### 3.4 การแยกชั้นความรับผิดชอบ

1. **Presentation:** หน้าจอ Home, Game Selection, Gameplay, Party Screen และ Settings
2. **Application:** ควบคุมลำดับหน้าจอและการเปลี่ยนสถานะเกม
3. **Domain:** กฎเกม ตัวกรองการ์ด การสร้างสำรับสุ่ม ตัวจับเวลา และกติกาจบเกม
4. **Content:** โหลดและตรวจไฟล์การ์ด โหมด ระดับความแรง และข้อมูลเกม
5. **Browser Services:** จัดการ SFX เท่านั้น การสั่น เต็มจอ ป้องกันหน้าจอดับ และการลงทะเบียน Service Worker โดยตรวจความสามารถก่อนใช้งาน
6. **Developer Diagnostics:** เก็บ Error Logger สำหรับ Development Mode, Source Maps และตัวตรวจ JSON โดยไม่ปิดกั้น DevTools หรือ Context Menu

ห้ามนำ Logic การกรองการ์ดไปเขียนซ้ำใน Component ของหน้าจอหลายแห่ง ต้องมีฟังก์ชัน Domain กลางที่มี Unit Test

## 4. โครงสร้าง Repository ที่เสนอ

ข้อเสนอปรับตำแหน่งไฟล์เนื้อหาจากโครงร่างเชิงเอกสารเดิมเล็กน้อย: แยก `docs/` สำหรับเอกสารโครงการ และ `public/content/` สำหรับข้อมูลที่เว็บแอปต้องโหลดจริง เพื่อให้ข้อมูลที่เจ้าของแก้ไขสามารถถูกเรียกใช้เป็น Static Asset ได้โดยตรง

```text
1ZWonglao/
├── public/
│   ├── content/
│   │   ├── rules-th.md
│   │   ├── cards-data.json
│   │   ├── game-modes.json
│   │   ├── intensity-levels.json
│   │   └── games-data.json
│   ├── audio/
│   │   └── sfx/                    # ไฟล์ SFX เพิ่มเติม (รุ่นแรกสังเคราะห์ด้วย Web Audio API)
│   ├── icons/
│   └── manifest.webmanifest       # สร้างจากการตั้งค่า vite-plugin-pwa ตอน Build
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── app-state.ts
│   │   └── navigation.ts
│   ├── features/
│   │   ├── home/
│   │   ├── game-selection/
│   │   ├── game-rules/
│   │   ├── gameplay/
│   │   │   ├── turn-based/
│   │   │   ├── group-vote/
│   │   │   ├── challenge/
│   │   │   └── secret-card/
│   │   ├── party-screen/
│   │   └── settings/
│   ├── domain/
│   │   ├── models/
│   │   ├── content-filter/
│   │   ├── deck/
│   │   ├── game-rules/
│   │   ├── timer/
│   │   └── state-machine/
│   ├── data/
│   │   ├── content-loader.ts
│   │   └── content-validator.ts
│   ├── services/
│   │   ├── audio/                  # SFX Engine เท่านั้น
│   │   ├── haptics/
│   │   ├── fullscreen/
│   │   ├── wake-lock/
│   │   ├── preferences/            # localStorage เฉพาะ SFX/Haptics
│   │   └── debug/                  # Thai Dev Logger
│   ├── styles/
│   └── main.tsx
├── schemas/
│   ├── card.schema.json
│   ├── game.schema.json
│   ├── mode.schema.json
│   └── settings.schema.json
├── scripts/
│   └── validate-content.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
│   ├── 1ZWonglao_Product_Specification_v1.1.md
│   └── 1ZWonglao_Development_Plan_v1.1.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                # build.sourcemap: true + PWA/Workbox
├── biome.json
├── .nvmrc                         # Node 26
├── .gitignore
└── README.md
```

**กฎสำคัญของโครงสร้างนี้:**

- `public/content/` มีเฉพาะข้อมูลเกมที่แก้ได้ ไม่ใส่ Logic
- `src/domain/` มี Logic และกติกาที่ใช้ร่วมกัน
- `schemas/` เป็นสัญญาโครงสร้างข้อมูล ใช้ตรวจไฟล์ก่อนส่งให้ผู้เล่น
- `public/audio/sfx/` เป็นโฟลเดอร์เดียวสำหรับไฟล์ SFX เพิ่มเติม (รุ่นแรกใช้ Web Audio API สังเคราะห์เสียง จึงไม่ต้องมีไฟล์เสียงภายนอก)
- ห้ามสร้างโฟลเดอร์หรือระบบสำหรับ Music และ Voice
- ห้ามใส่ไฟล์เสียงที่ไม่มีสิทธิ์ใช้งานลง Repository
- ห้ามปิดกั้น Context Menu, คลิกขวา, Inspect, DevTools หรือคีย์ลัดมาตรฐานของเบราว์เซอร์

## 4.1 Developer Debugging และ Error Logging

ข้อกำหนดบังคับใน Development Mode:

- ไม่เพิ่ม `contextmenu` handler ที่เรียก `preventDefault()`
- ไม่ดักหรือปิด F12, Ctrl+Shift+I, Ctrl+Shift+J หรือคีย์ลัด DevTools อื่น
- ไม่ใช้โค้ดหรือไลบรารีตรวจจับ/บล็อก DevTools
- คลิกขวาและเมนู Inspect ต้องทำงานตามปกติ
- ตั้ง `build.sourcemap: true` ใน `vite.config.ts` เพื่อให้ Stack Trace เชื่อมกลับไฟล์ต้นฉบับได้
- เพิ่ม Dev Logger ที่แสดงข้อความภาษาไทยใน Console เมื่อ `import.meta.env.DEV === true` เท่านั้น
- Error Log ต้องบอกอย่างน้อย: รหัสข้อผิดพลาด, คำอธิบายภาษาไทย, ไฟล์/แหล่งข้อมูล, และบริบทที่เกี่ยวข้อง
- ตัวอย่างข้อความ: `[1ZWonglao] [ข้อผิดพลาด] อ่านไฟล์ cards-data.json ไม่สำเร็จ: รูปแบบ JSON ไม่ถูกต้อง`
- ตัวอย่างข้อความ: `[1ZWonglao] [คำเตือน] ไม่พบการ์ดที่เล่นได้หลังกรองโหมด จำนวนผู้เล่น และอุปกรณ์`
- ห้ามกลืน Error เงียบ ๆ; หากแอปกู้คืนได้ให้แสดงข้อความผู้เล่นที่เข้าใจง่ายพร้อมเก็บรายละเอียดไว้ใน Console

## 4.2 PWA และ Offline Strategy

- ใช้ `vite-plugin-pwa` และ Workbox สร้าง Web App Manifest และ Service Worker
- Manifest กำหนดชื่อภาษาไทย/ชื่อย่อ ไอคอน สีธีม `display: standalone` และ `orientation: any` เพื่อรองรับทั้งมือถือแนวตั้งและจอใหญ่แนวนอน
- Precache App Shell, JavaScript, CSS, ไอคอน, `public/content/*.json`, กติกา Markdown และไฟล์ใน `public/audio/sfx/` (หากมี)
- รุ่นแรกสังเคราะห์ SFX ด้วย Web Audio API เสียงจึงทำงาน Offline ได้โดยไม่ต้องดาวน์โหลดไฟล์เสียง
- ต้องออนไลน์ในการเปิด/ติดตั้งครั้งแรกเพื่อดาวน์โหลดและแคชทรัพยากรให้สำเร็จ หลังจากนั้นจึงเปิดเล่น Offline ได้ ทั้งนี้การเปิดจากเบราว์เซอร์หรืออุปกรณ์ที่ล้างข้อมูลเว็บไซต์แล้วจะต้องออนไลน์เพื่อแคชใหม่
- ใช้การอัปเดต Service Worker แบบแจ้งให้ผู้เล่นเลือกอัปเดต ไม่บังคับรีโหลดระหว่างเกมเพื่อป้องกันสถานะการเล่นหาย
- เมื่อแก้ไขการ์ดหรือเนื้อหา ต้องเพิ่มเวอร์ชันของแอป/แคชและทดสอบว่าอุปกรณ์ได้รับชุดข้อมูลใหม่หลังยืนยันอัปเดต
- ถ้าติดตั้ง PWA ไม่ได้บนอุปกรณ์บางชนิด ให้ยังเปิดผ่านเบราว์เซอร์ได้

## 4.3 Settings และการจำค่าตั้งค่าผ่าน Local Storage

- Settings เข้าถึงได้จากทุกหน้า โดยเป็น Bottom Sheet บนมือถือและ Dialog กลางจอบน Desktop
- มี SFX On/Off, Volume 0–100%, Haptics On/Off, ปุ่มทดสอบ SFX/Haptics และคืนค่าเริ่มต้น
- ต้องไม่รีเซ็ตหน้าจอ การ์ด หรือตัวจับเวลาปัจจุบันเมื่อเปิด Settings
- บันทึกเฉพาะ `sfxEnabled`, `sfxVolume` และ `hapticsEnabled`
- ใช้ key ที่มี namespace และ version เช่น `1zwonglao:preferences:v1`
- ตรวจสอบชนิดข้อมูลเมื่ออ่าน; หาก JSON เสียหรือค่าไม่ถูกต้อง ให้ใช้ค่าเริ่มต้นและพ่น Error Log ภาษาไทยใน Development Mode
- ไม่บันทึกรายชื่อผู้เล่น คะแนน หรือประวัติการเล่น

## 5. Domain Rules ที่ต้องทำเป็น Logic กลาง

### 5.1 การกรองโหมด

ไม่ควรใช้การเช็ก Tag แบบแยกอิสระที่ทำให้ความสัมพันธ์และระดับความแรงจับคู่ผิดกัน แนะนำให้ `game-modes.json` กำหนดคู่ความสัมพันธ์และระดับความแรงที่ยอมรับได้อย่างชัดเจน

- โหมดทั่วไป: เพื่อนซี้ระดับ 1–2 และคู่รักระดับ 1–2
- โหมด 18+: คู่รักระดับ 3–4, ผู้ใหญ่ 18+ ระดับ 3–4 และ 18+ สุดขีดระดับ 3–4; รองรับเฉพาะ 2 คน โดยทุกการ์ดกำหนด `minPlayers: 2`, `maxPlayers: 2`

ค่าที่ใช้จริงต้องอยู่ในไฟล์โหมด ไม่ฝังไว้ใน Component

### 5.2 การกรองจำนวนผู้เล่น

- โหมดทั่วไป กลุ่ม 2 คน: การ์ดต้องเล่นได้เมื่อมี 2 คนจริง
- โหมด 18+: การ์ดทุกใบต้องมี `minPlayers: 2` และ `maxPlayers: 2` เท่านั้น ห้ามเป็น `null`
- กลุ่ม 3 คนขึ้นไป: การ์ดต้องมี `minPlayers <= 3` และ `maxPlayers` ต้องเป็น `null` เพราะระบบไม่ทราบจำนวนคนจริงและห้ามมีข้อจำกัดจำนวนสูงสุดที่อาจทำให้ผู้เล่นเกินจำนวนแล้วเล่นไม่ได้
- ห้ามใช้หมายเลขผู้เล่นหรือให้ผู้เล่นกรอกจำนวนคนจริง

### 5.3 การกรองตามอุปกรณ์

สำหรับ TV Mode ให้ตัดการ์ดออกเมื่อข้อใดข้อหนึ่งเป็นจริง:

- `isSecret === true`
- `requiresPhoneHandoff === true`
- ไม่มี `tvText` ที่พร้อมแสดง

กรองก่อนนับจำนวนการ์ดและก่อนสุ่มเสมอ

### 5.4 จำนวนการ์ดขั้นต่ำ

นับจำนวนการ์ดหลังผ่านทุกตัวกรองแล้ว เทียบกับ `minPlayableCards` ที่กำหนดแยกใน `games-data.json` ถ้าไม่ถึงเกณฑ์ให้เกมนั้นไม่พร้อมเล่น

### 5.5 การสุ่มโดยไม่ซ้ำ

ใช้แนวทาง Shuffle Bag:

- สร้างชุดจากการ์ดที่ผ่านเงื่อนไข
- สุ่มลำดับหนึ่งครั้งต่อชุด
- ดึงการ์ดทีละใบโดยไม่ซ้ำจนชุดหมด
- เมื่อชุดหมด ให้ใช้การทำงานที่เกมกำหนด เช่น เริ่มชุดใหม่หรือจบเกม
- ห้ามสุ่มการ์ดที่ถูกกรองออกมาใช้แทน

### 5.6 สถานะการเล่น

แนะนำให้ใช้สถานะชัดเจน เช่น:

```text
HOME
GAME_SELECTION
RULES
PLAYING_TURN
VOTE_COUNTDOWN
VOTE_RESULT_WAITING
CHALLENGE_READY
CHALLENGE_RUNNING
CHALLENGE_TIMEOUT_WAITING
SECRET_HIDDEN
SECRET_REVEALED
GAME_ENDED
```

การเปลี่ยนสถานะต้องเกิดจาก Action ที่ชัดเจน เช่น เลือกเกม เริ่มจับเวลา หมดเวลา กดไปต่อ และจบเกม

## 6. Browser API และข้อจำกัดที่ต้องออกแบบเผื่อ

| ความสามารถ | วิธีใช้ | ข้อจำกัดและทางสำรอง |
|---|---|---|
| SFX | Web Audio API | สังเคราะห์เอฟเฟกต์ภายในเครื่องและปลดล็อกหลังการแตะครั้งแรก หากไม่รองรับให้เล่นต่อโดยไม่มีเสียง |
| Haptics | ตรวจ `navigator.vibrate` ก่อนใช้ | ไม่รองรับทุกเบราว์เซอร์ โดยเฉพาะ Safari บน iOS ตามข้อมูลความเข้ากันได้ปัจจุบัน ต้องไม่ถือเป็นฟังก์ชันบังคับ |
| Fullscreen | ขอ Fullscreen จากปุ่มที่ผู้ใช้กด | API ไม่รองรับทุกเบราว์เซอร์ ให้มี Layout เต็มพื้นที่และให้ใช้โหมดเต็มจอของเบราว์เซอร์เป็นทางสำรอง |
| Screen Wake Lock | ขอ Wake Lock ระหว่างเล่น | ต้องเป็น HTTPS ในสภาพแวดล้อมที่รองรับ อาจถูกปล่อยเมื่อหน้าเว็บไม่ Active ต้องตรวจและขอใหม่เมื่อกลับมา |
| Reduced Motion | อ่านค่าการตั้งค่าลดการเคลื่อนไหวของระบบ | ลด Animation แต่ไม่ลดความชัดเจนของข้อความหรือเสียงแจ้งเตือน |

### แนวทางปฏิบัติ

- ปลดล็อก Audio Context ในการแตะครั้งแรกที่เหมาะสม เช่น การเลือกโหมด โดยไม่เพิ่มหน้าตั้งค่าอีกขั้น
- แยก SFX Engine ออกจากหน้าจอ เพื่อควบคุมระดับเสียงและป้องกันเสียงเอฟเฟกต์ซ้อนกันมากเกินไป
- ขอ Wake Lock เมื่อเข้าสู่ช่วงเล่น และปล่อยเมื่อจบเกมหรือออกจากช่วงเล่น
- ฟังเหตุการณ์กลับมาที่แท็บเดิมเพื่อขอ Wake Lock ใหม่เมื่อยังอยู่ในเกม
- หาก Fullscreen API ใช้ไม่ได้ ให้แสดง UI ที่ใช้เต็มพื้นที่หน้าต่างและไม่ทำให้เกมหยุด
- หาก Vibration API ใช้ไม่ได้ ให้ข้าม Haptics โดยไม่มี Error รบกวนผู้เล่น

## 7. แผนพัฒนาเป็นเฟส

ทุกเฟสต้องมีสิ่งส่งมอบ วิธีทดสอบ และการอนุมัติของเจ้าของก่อนเริ่มเฟสถัดไป

### Development Phase 0 — Foundation & Repository Setup

**งาน**
- สร้าง Branch งาน `feature/phase-0-foundation-pwa-offline-debug` จาก `main`
- สร้าง React + TypeScript + Vite บน Branch งานแยกจาก `main`
- ตั้งค่า TypeScript, CSS Variables, Biome lint/format และ test scripts
- ตั้ง `build.sourcemap: true` ใน Vite
- เพิ่ม PWA Manifest, Workbox Service Worker และ precache สำหรับ App Shell, JSON, ไอคอน และ SFX assets
- เพิ่มไอคอน PWA และการลงทะเบียน Service Worker แบบแจ้งก่อนอัปเดต
- สร้าง Dev Logger ภาษาไทยและยืนยันว่า Context Menu / Inspect / DevTools ไม่ถูกบล็อก
- สร้าง Preference Store ที่บันทึกเฉพาะ SFX/Haptics ลง `localStorage`
- เพิ่ม SFX Engine ต้นแบบด้วย Web Audio API (ไม่มี Music/Voice)
- สร้างโครงสร้างโฟลเดอร์และไฟล์เนื้อหาตั้งต้นภาษาไทย
- สร้าง README สำหรับติดตั้งและรันโปรเจกต์บน Windows
- ตั้ง CI ให้ตรวจ build, type-check, lint และ unit tests

**สิ่งส่งมอบ**
- แอปพื้นฐานที่เปิดได้และติดตั้งเป็น PWA ได้เมื่อโฮสต์ผ่าน HTTPS และแพลตฟอร์มรองรับ
- Service Worker ที่แคช App Shell, JSON เนื้อหา และ SFX assets เพื่อเล่น Offline หลังแคชสำเร็จ
- SFX Engine ต้นแบบด้วย Web Audio API และการจำค่า SFX/Haptics ผ่าน localStorage
- Dev Logger ภาษาไทย, Source Maps และ DevTools ที่ไม่ถูกปิดกั้น
- โครงสร้างโปรเจกต์พร้อมพัฒนา
- คำสั่งติดตั้ง รัน ทดสอบ และตรวจไฟล์เนื้อหา

**เกณฑ์ผ่าน**
- ติดตั้ง Dependencies ได้สะอาด
- Dev Server เปิดได้ และคลิกขวา Inspect/เปิด DevTools ได้ตามปกติ
- Production Build ผ่านและมี Source Maps
- Type Check, Biome Check และ Unit Tests ผ่าน
- Manifest และ Service Worker ถูกสร้างใน Production Build
- ตรวจยืนยัน Cache ของ App Shell และ JSON ได้หลังโหลดออนไลน์ครั้งแรก
- ค่า SFX/Haptics อ่านและเขียนผ่าน localStorage ได้
- Console Development แสดง Error Log ภาษาไทยเมื่อป้อนข้อมูลทดสอบที่ผิด
- CI ผ่านบน Branch งาน

### Development Phase 1 — Responsive App Shell

**งาน**
- สร้างโครงหน้า Home และ Game Selection พร้อม Global App Shell
- เพิ่ม Settings Shell ที่เข้าถึงได้จากทุกหน้าที่มีในเฟสนี้
- วาง Dark Theme และ Design Tokens ตาม Neo-Brutalist / Tactile UI: พื้นดำ สีทึบคอนทราสต์สูง ลด Glow/Gradient/Glassmorphism
- Desktop Fit-to-Screen ที่ 1366 × 768 และ 1920 × 1080, Grid 50:50, ซ่อน Scrollbar แต่ยังเลื่อนได้
- บังคับโหมด 18+ ให้เป็นผู้เล่น 2 คนเท่านั้น พร้อม Settings แบบ Responsive
- รองรับมือถือแนวตั้ง แท็บเล็ต Desktop และ TV Layout
- จัดปุ่มและพื้นที่สัมผัสตาม Thumb Zone
- รองรับคีย์บอร์ดและรีโมตขั้นพื้นฐานใน TV Mode

**สิ่งส่งมอบ**
- หน้า Home และ Game Selection ที่เปลี่ยนหน้าได้
- Settings แบบ Bottom Sheet บนมือถือและ Dialog บน Desktop
- TV Display Layout และโครงสร้าง Responsive App Shell

**เกณฑ์ผ่าน**
- หน้าแรกไม่ล้นแนวนอนและ Fit-to-Screen ที่ 1366 × 768
- Grid 50:50 และการ์ดตัวเลือกสูงเท่ากัน
- ปุ่มหลักกดง่ายบนมือถือ
- Logic โหมด 18+ เลือกได้เฉพาะ 2 คน
- Settings ปรับและจำ SFX/Haptics ได้โดยไม่รีเซ็ตสถานะหน้าจอ
- TV Layout อ่านได้จากระยะไกลและควบคุมได้ด้วยอุปกรณ์ที่ทดสอบ

**หมายเหตุขอบเขต:** หน้ากติกา Gameplay และ Party Screen แบบเล่นจริงจะสร้างในเฟส Gameplay/Vote/Challenge ถัดไป ไม่ถือเป็นสิ่งส่งมอบของ App Shell เฟสนี้

### Development Phase 2 — Content System & Validation

**งาน**
- สร้างไฟล์ข้อมูลตัวอย่างและ JSON Schema
- สร้าง Content Loader และ Content Validator
- สร้างตัวกรองโหมด ความสัมพันธ์ ระดับความแรง จำนวนผู้เล่น และอุปกรณ์
- คำนวณ `minPlayableCards` หลังกรองครบทุกเงื่อนไข
- สร้างคำเตือนภาษาไทยเมื่อ JSON ผิดรูปแบบหรือเกมมีการ์ดไม่พอ

**สิ่งส่งมอบ**
- เจ้าของแก้ไฟล์ JSON แล้วแอปโหลดข้อมูลได้
- Script ตรวจไฟล์เนื้อหาได้ก่อน Build/Release

**เกณฑ์ผ่าน**
- ทุกกรณีตัวกรองใน Section 5 มี Unit Test
- การ์ด 2 คนไม่ปรากฏในเงื่อนไขที่เล่นไม่ได้
- กลุ่ม 3+ ไม่ได้รับการ์ดที่ต้องมีผู้เล่นมากกว่า 3 คนหรือมีจำนวนสูงสุดแบบจำกัด
- TV ไม่ได้รับการ์ดลับหรือการ์ดส่งมือถือ
- เกมที่จำนวนการ์ดไม่ถึงเกณฑ์ไม่พร้อมเล่น

### Development Phase 3 — Core Game Engine

**งาน**
- สร้าง Game State Machine
- สร้าง Shuffle Bag ป้องกันการสุ่มซ้ำภายในชุด
- สร้าง Turn-based Flow
- สร้าง Secret Card แบบกดค้างเพื่อเปิดและปล่อยเพื่อซ่อน
- สร้างเงื่อนไขจบเกมและการออกจากเกม

**สิ่งส่งมอบ**
- เล่นเกมพื้นฐานแบบผลัดกันเล่นได้ตั้งแต่ต้นจนจบ
- ระบบการ์ดลับทำงานบนมือถือ

**เกณฑ์ผ่าน**
- State Transition ถูกต้อง
- การ์ดไม่ซ้ำก่อนชุดหมด
- Secret Card ถูกซ่อนเมื่อปล่อยนิ้ว, ยกเลิกการกด, หน้าเว็บเสียโฟกัส หรือเปลี่ยนสถานะ
- ไม่มีระบบชื่อหรือหมายเลขผู้เล่น

### Development Phase 4 — Vote & Challenge Mechanics

**งาน**
- Group Vote: คำถาม → 3–2–1 → “ชี้เลย!” → รอ Manual Continue
- Challenge ทั่วไป
- Challenge จับเวลาแบบ Fixed Duration
- เมื่อหมดเวลาแสดง “หมดเวลา!” และรอ Manual Continue

**สิ่งส่งมอบ**
- เกมทั้งสามกลไกทำงานได้ด้วยข้อมูลการ์ด

**เกณฑ์ผ่าน**
- โหวตไม่เปลี่ยนหน้าจอเอง
- Timer เริ่มเมื่อผู้เล่นกดเท่านั้น
- เวลาไม่ขึ้นกับจำนวนครั้งของ `setInterval` แต่คำนวณจากเวลาเป้าหมาย เพื่อไม่ให้เกิด Drift สะสม
- หมดเวลาแล้วไม่เปลี่ยนการ์ดอัตโนมัติ

### Development Phase 5 — Game Feel & Device Integration

**งาน**
- SFX Engine ด้วย Web Audio API สำหรับเสียงแตะ ติ๊ก กระดิ่ง ออด และเหตุการณ์สำคัญ
- Settings เข้าถึงได้ทุกหน้าที่มี: เปิด/ปิด SFX, ปรับระดับ 0–100%, เปิด/ปิด Haptics, ปุ่มทดสอบ SFX/Haptics และคืนค่าเริ่มต้น; มือถือเป็น Bottom Sheet และ Desktop เป็น Dialog กลางจอ
- ไม่มีระบบเพลงพื้นหลัง ไม่มีเสียงพูด และไม่มี Audio Ducking
- Haptics Adapter พร้อม Feature Detection
- Fullscreen และ Wake Lock พร้อม Fallback
- TV Controls ผ่านรีโมต/คีย์บอร์ด/เมาส์
- รองรับ Reduced Motion

**สิ่งส่งมอบ**
- ประสบการณ์เสียงและการแสดงผลตามสเปก
- เล่นได้แม้อุปกรณ์ไม่รองรับ API บางตัว

**เกณฑ์ผ่าน**
- เสียง SFX ซ้อนกันอย่างเหมาะสม ไม่รบกวนจังหวะการเล่น
- ปิด/ปรับระดับเสียง SFX ได้
- Haptics ไม่ทำให้เกิด Error บนอุปกรณ์ที่ไม่รองรับ
- หาก Wake Lock/Fullscreen ใช้ไม่ได้ เกมยังทำงานต่อ

### Development Phase 6 — Content Authoring & Game Pack Readiness

**งาน**
- ตกลงรายชื่อเกมจริงและกติกาเฉพาะเกม
- กำหนด `minPlayableCards`, รอบ และเงื่อนไขจบรายเกม
- เติมการ์ดจริงตามโหมดและจำนวนผู้เล่น
- ตรวจภาษา ความชัดเจน และความเหมาะสมของคำสั่ง
- ตรวจสิทธิ์ของไฟล์ SFX เพิ่มเติม (ถ้ามี); เสียงสังเคราะห์ด้วย Web Audio API ไม่ต้องนำไฟล์เพลงหรือเสียงพูดเข้าระบบ

**สิ่งส่งมอบ**
- Game Pack ที่เจ้าของตรวจและอนุมัติ
- ข้อมูลจริงผ่าน Content Validator

**เกณฑ์ผ่าน**
- ไม่มีการ์ดที่เล่นไม่ได้ตามจำนวนผู้เล่น
- จำนวนการ์ดถึงเกณฑ์ขั้นต่ำทุกเกมที่แสดง
- ข้อความมือถือ/TV ถูกต้องตามประเภทการ์ด
- เนื้อหาภาษาไทยครบตามข้อกำหนด

### Development Phase 7 — QA, Release & Deployment

**งาน**
- ทดสอบ Unit, Integration และ End-to-End
- ทดสอบอุปกรณ์จริง: Android, iPhone, Desktop และ Smart TV ที่เลือก
- ทดสอบเสียง, การสั่น, การหมุนจอ, การกลับเข้าแท็บ และการโหลดเนื้อหา
- เตรียม Static Hosting ผ่าน HTTPS
- จัดทำคู่มือการใช้งานและคู่มือแก้ไขไฟล์เนื้อหา
- สร้าง Release Tag หลังเจ้าของอนุมัติ

**สิ่งส่งมอบ**
- Release Candidate
- รายงานผลทดสอบ
- คู่มือและลิงก์ใช้งาน

**เกณฑ์ผ่าน**
- Acceptance Criteria ใน Product Specification ผ่าน
- ไม่มีบั๊กระดับ Blocker หรือ Critical
- เจ้าของทดสอบบนอุปกรณ์จริงและอนุมัติก่อนเผยแพร่

## 8. แผนการทดสอบ

### 8.1 Unit Tests

ทดสอบอย่างน้อย:

- ตัวกรอง Mode และชุด Tag ความสัมพันธ์/ระดับความแรง
- ตัวกรองกลุ่ม 2 คน และ 3+ ตามเงื่อนไข `minPlayers`/`maxPlayers`
- ตัวกรอง TV: `isSecret`, `requiresPhoneHandoff`, และ `tvText`
- การนับ `minPlayableCards` หลังกรองทุกชั้น
- Shuffle Bag และการเริ่มชุดใหม่เมื่อการ์ดหมด
- กติกาการข้ามและเงื่อนไขจบเกม
- การเปลี่ยนสถานะ Vote และ Challenge
- การหมดเวลาและการรอ Manual Continue

### 8.2 Integration Tests

- เปิดแอป → เลือกโหมด → เลือกกลุ่มผู้เล่น → เลือกเกม → เริ่มเกม
- โหลด JSON ที่ถูกต้องและจัดการ JSON ที่ผิดรูปแบบ
- แสดงข้อผิดพลาดเมื่อไม่มีการ์ดที่เล่นได้
- Secret Card บนมือถือและการกรองบน TV
- เสียง/การสั่นที่เปิดหรือปิด
- เปลี่ยนขนาดหน้าจอระหว่างเล่นโดยไม่รีเซ็ตสถานะ

### 8.3 End-to-End Tests

ใช้ Playwright ทดสอบ Chromium, WebKit และ Firefox ในขนาดหน้าจอมือถือ/แท็บเล็ต/เดสก์ท็อปเท่าที่เครื่องมือจำลองรองรับ จากนั้นทดสอบบนอุปกรณ์จริงเพิ่มเติม

### 8.4 Manual Device Tests

| กลุ่มอุปกรณ์ | สิ่งที่ต้องตรวจ |
|---|---|
| Android + Chrome/Samsung Internet | PWA Install, Offline, SFX, Haptics, Wake Lock และการหมุนจอ |
| iPhone + Safari | PWA Add to Home Screen, Offline, SFX Unlock, Layout, การกดค้าง, Fullscreen/Fallback และ Haptics Fallback |
| Desktop + Chrome/Edge/Firefox | คีย์บอร์ด เมาส์ SFX Fullscreen Source Maps และการปรับขนาด |
| Smart TV Browser | การอ่านระยะไกล การควบคุมด้วยรีโมต การเล่น SFX และการแสดงผลจริง |

Playwright หรือ Mobile Emulation ไม่สามารถแทนการทดสอบ Smart TV จริงได้ทั้งหมด

## 9. Branch และ Git Workflow ที่เสนอ

- ห้ามพัฒนาโดย Commit ตรงบน `main`
- สร้าง Branch แยกตามเฟส เช่น `feature/foundation-setup`, `feature/content-system`, `feature/core-game-engine`
- แต่ละเฟสต้องมีรายการงานและเกณฑ์ผ่าน
- เมื่อพัฒนาเสร็จ เปิด Pull Request กลับ `main`
- เจ้าของทดสอบและอนุมัติก่อน Merge
- หลัง Merge และผ่านเกณฑ์ Release จึงสร้าง Tag
- ไม่ทำงานในเฟสถัดไปจนกว่าเจ้าของอนุมัติผลของเฟสปัจจุบัน

ชื่อ Branch เป็นข้อเสนอ สามารถปรับตามแผนจริงได้

## 10. ข้อกำหนด Foundation ที่ได้รับการยืนยันแล้ว

| หัวข้อ | ข้อสรุป |
|---|---|
| PWA | ต้องติดตั้งได้และเปิดแบบ Standalone เมื่อแพลตฟอร์มรองรับ |
| Offline | ต้องเล่นได้ Offline หลังแคช App Shell, JSON และ SFX สำเร็จ |
| การจำค่า | บันทึกเฉพาะ SFX และ Haptics ผ่าน `localStorage` |
| เสียงต้นแบบ | ใช้ Web Audio API สังเคราะห์ SFX; ไม่มี Music/Voice |
| TV UAT | เริ่มทดสอบคอมพิวเตอร์ต่อ HDMI กับทีวี |
| Debugging | คลิกขวา Inspect/DevTools ได้, Source Maps เปิด, Error Log ภาษาไทยใน Development Mode |

**ข้อจำกัด Offline ที่ต้องสื่อสารให้ชัด:** การเปิดแอปและแคชครั้งแรกต้องใช้อินเทอร์เน็ต หลังจาก Service Worker ติดตั้งและแคชทรัพยากรครบแล้วจึงใช้งาน Offline ได้ หากผู้ใช้ล้างข้อมูลเว็บไซต์หรือแคช จะต้องกลับมาออนไลน์เพื่อดาวน์โหลดทรัพยากรใหม่

**แนวทางอัปเดต PWA:** ใช้การแจ้งเตือนให้ผู้เล่นยืนยันการอัปเดต (prompt) แทนการรีโหลดอัตโนมัติ เพื่อไม่ทำให้สถานะเกมหายกลางรอบ

**การติดตั้งและทดสอบ:** ทดสอบ PWA/Service Worker บน HTTPS หรือ localhost; เริ่ม TV UAT ด้วยคอมพิวเตอร์ต่อ HDMI โดยไม่ทำระบบ Cast

## 11. สรุปและสถานะการเริ่มงาน

แนวทางที่ยืนยันแล้วคือ **React + TypeScript + Vite + PWA/Workbox Offline + Static Content JSON + ไม่มี Backend/Database ในรุ่นแรก** โดยแบ่งงานเป็น 8 เฟส ตั้งแต่ Foundation จนถึง QA/Release

ข้อกำหนดใน Section 10 ได้รับการยืนยันแล้ว จึงเริ่ม Development Phase 0 บน Branch แยกจาก `main` โดยยังไม่แก้ไข `main` และต้องให้เจ้าของทดสอบ/อนุมัติก่อน Merge

---

## 12. เอกสารอ้างอิงทางเทคนิค

ตรวจสอบเมื่อวันที่ 9 ธันวาคม 2026:

- React — Creating a React App: https://react.dev/learn/creating-a-react-app
- React — Build a React App from Scratch: https://react.dev/learn/build-a-react-app-from-scratch
- Vite — Getting Started: https://vite.dev/guide/
- Node.js — Release Schedule: https://github.com/nodejs/Release
- Vitest — Getting Started: https://vitest.dev/guide/
- Playwright — Installation and Browser Support: https://playwright.dev/docs/intro
- MDN — Autoplay Guide: https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay
- MDN — Vibration API: https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API
- MDN — Fullscreen API: https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API
- MDN — Screen Wake Lock API: https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API
- MDN — Making PWAs Installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable


## 13. ประวัติการปรับปรุง

### รุ่น 1.1 — 9 ธันวาคม 2026
- ยืนยัน PWA Installability และ Offline ด้วย Service Worker/Workbox
- กำหนดให้จำค่า SFX และ Haptics ด้วย `localStorage`
- ตัด Music และ Voice ออกจากทุกส่วน เหลือ SFX ที่สังเคราะห์ด้วย Web Audio API
- เพิ่ม Source Maps, Thai Development Error Logs และเปิด Inspect/DevTools โดยไม่บล็อก Context Menu
- ยืนยัน TV UAT ผ่านคอมพิวเตอร์ต่อ HDMI
- เริ่ม Foundation บน Branch แยกจาก `main`

## 14. แหล่งอ้างอิงสำหรับรุ่นแพ็กเกจและ PWA

ตรวจสอบ ณ 9 ธันวาคม 2026:

- Node.js Release Schedule: https://github.com/nodejs/Release
- React Versions: https://react.dev/versions
- Vite npm: https://www.npmjs.com/package/vite
- TypeScript npm: https://www.npmjs.com/package/typescript
- `@vitejs/plugin-react`: https://www.npmjs.com/package/@vitejs/plugin-react
- `vite-plugin-pwa`: https://www.npmjs.com/package/vite-plugin-pwa
- `vite-plugin-pwa` React/PWA guide: https://github.com/vite-pwa/docs/blob/main/guide/index.md
- Vitest npm: https://www.npmjs.com/package/vitest
- Playwright npm: https://www.npmjs.com/package/@playwright/test
- Biome npm: https://www.npmjs.com/package/@biomejs/biome

### รุ่น 1.2 — 10 ธันวาคม 2026
- จำกัดโหมด 18+ เฉพาะ 2 คนและเพิ่มการตรวจสอบข้อกำหนดใน UI/Content Policy
- เพิ่ม Settings ครบตามที่อนุมัติ พร้อมการจำค่าใน localStorage
- ปรับ Desktop Fit-to-Screen, Grid 50:50, Hide Scrollbar และ Neo-Brutalist / Tactile UI
- ยืนยัน SFX-only และเปิด Inspect/DevTools/Source Maps ไว้ตามเดิม
