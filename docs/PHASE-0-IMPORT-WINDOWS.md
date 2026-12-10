# วิธีนำ Foundation เข้า Branch บน Windows

> ชุด ZIP นี้เป็น Scaffold สำหรับ Development Phase 0 ส่วน Branch บน GitHub ถูกสร้างไว้แล้ว แต่ยังไม่มีการ Commit ซอร์สโค้ดจากชุดนี้ขึ้นไป

## 1. ดาวน์โหลดและแตกไฟล์

1. ดาวน์โหลด `1ZWonglao_Phase0_Foundation.zip`
2. แตกไฟล์ จะได้โฟลเดอร์ `1ZWonglao` ที่มีไฟล์โปรเจกต์อยู่ภายใน

## 2. Clone Branch งาน

เปิด Windows Terminal หรือ PowerShell แล้วรัน:

```powershell
git clone https://github.com/jirawat00123/1ZWonglao.git
cd 1ZWonglao
git fetch origin
git switch --track origin/feature/phase-0-foundation-pwa-offline-debug
```

## 3. นำไฟล์ Scaffold เข้า Repository

ใช้ File Explorer คัดลอก **เนื้อหาทั้งหมดภายในโฟลเดอร์ `1ZWonglao` ที่แตกจาก ZIP** ไปวางในโฟลเดอร์ Repository ที่ Clone มา โดยยอมให้แทนที่ `README.md` เดิม และต้องคงโฟลเดอร์ `.github` กับไฟล์ซ่อน เช่น `.gitignore` และ `.nvmrc` ไว้

อย่านำโฟลเดอร์ `.git` จาก ZIP มาทับหรือคัดลอก เพราะ Repository ที่ Clone มามี `.git` ของตัวเองอยู่แล้ว

## 4. ติดตั้งและทดสอบ

ตรวจสอบก่อนว่าใช้ Node.js 26.x แล้ว จากนั้นรัน:

```powershell
node -v
npm install
npm run lint
npm run typecheck
npm run test
npm run validate:content
npm run build
npm run dev
```

หลัง `npm install` ให้เก็บ `package-lock.json` ที่สร้างขึ้นไว้ใน Git ด้วย เพื่อให้การติดตั้งครั้งต่อไปมีเวอร์ชัน Dependencies ตรงกัน

## 5. Commit ขึ้น Branch งาน

หลังตรวจสอบแล้ว ให้รัน:

```powershell
git status
git add .
git commit -m "chore: add phase 0 foundation"
git push -u origin feature/phase-0-foundation-pwa-offline-debug
```

อย่า Merge เข้า `main` จนกว่าจะทดสอบและอนุมัติ Development Phase 0
