# ระบบผู้ดูแลสินทรัพย์ (Asset Manager) — สาขา 010 : Udon Thani

เว็บแอปสำหรับผู้ดูแลสินทรัพย์ CP Axtra สาขา 010 : Udon Thani เพื่อตรวจสอบว่าแต่ละสินทรัพย์ **หน้าตาเป็นอย่างไร (ถ่าย/แนบรูปภาพ)** **อยู่ที่ไหน (ตำแหน่งติดตั้งย่อย)** และ **สถานะเป็นอย่างไร** พร้อมรองรับการ **อัปเดตไฟล์ Excel ใหม่ทับข้อมูลเดิม** และ **ส่งออกรายงานสรุปการตรวจนับ (.xlsx)**

สร้างด้วย **React + Vite + TypeScript + Tailwind CSS + Supabase + SheetJS** พร้อมข้อมูลตั้งต้นจริงครบ **4,021 รายการ** จากไฟล์ `Asset_Master-20261217.xls`

---

## ฟีเจอร์หลัก
- **ล็อกอินด้วยรหัสผ่านกลางทีม (Team PIN)** — ตั้งค่าได้ผ่านตัวแปร `VITE_TEAM_PIN` (ค่าเริ่มต้น `1234`)
- **มุมมองการ์ดรูป (Grid) & ตาราง (Table)** — ค้นหาไวด้วย `Asset No.`, `Tag Number`, ชื่อรายละเอียด, หรือจุดติดตั้งย่อย พร้อมตัวกรองแผนก (`Div`), หมวดหมู่ (`Cat.`), สถานะ, มี/ไม่มีรูป, และมี/ไม่มี Tag Number
- **ถ่ายรูป / แนบรูปภาพหลายมุม** — เปิดกล้องมือถือถ่ายได้ทันที ระบบ **บีบอัดรูปอัตโนมัติ** เหลือ ~150–350 KB ก่อนอัปโหลดขึ้น Supabase Storage ประหยัดพื้นที่และโหลดไว
- **จัดการสถานะและตำแหน่ง** — ปกติ, ชำรุด, รอซ่อม, สูญหาย, รอจำหน่าย, ยังไม่ตรวจ + ช่องระบุจุดติดตั้งย่อย หมายเหตุ และชื่อผู้ตรวจ
- **นำเข้า/อัปเดต Excel (.xls / .xlsx)** — อ่านแถวหัวตารางของ CP Axtra ให้อัตโนมัติ แสดงจำนวนรายการใหม่/อัปเดตก่อนยืนยัน และ **เก็บรูปภาพ สถานะ และหมายเหตุเดิมไว้ครบ** สำหรับ `Asset No.` ที่มีอยู่แล้ว
- **ส่งออกรายงานสรุป (.xlsx)** — 3 แผ่นงาน (`Summary_Status`, `Summary_Division`, `Asset_Audit` พร้อมลิงก์รูปถ่าย)
- **Dual Mode** — หากยังไม่ได้เชื่อม Supabase แอปจะทำงานในโหมดทดลอง (Local Preview) แสดงข้อมูล 4,021 รายการให้ดูก่อนได้ทันที

---

## ขั้นตอนติดตั้งและ Deploy ขึ้น GitHub + Vercel + Supabase

### ขั้นที่ 1: ตั้งค่า Supabase (ฟรี)
1. สมัครและสร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com)
2. ไปที่เมนู **SQL Editor** → กด **New query**
3. คัดลอกโค้ดทั้งหมดจากไฟล์ `supabase/schema.sql` ไปวางแล้วกด **Run** (ระบบจะสร้างตาราง `assets`, `import_logs` และ Storage Bucket `asset-photos` ให้อัตโนมัติ)
4. ไปที่ **Project Settings → API** แล้วคัดลอกค่า 2 อย่างเก็บไว้:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)

### ขั้นที่ 2: อัปโหลดโค้ดขึ้น GitHub
1. แตกไฟล์ ZIP นี้ลงเครื่อง
2. สร้าง Repository ใหม่บน GitHub (แนะนำให้ตั้งเป็น **Private**)
3. เปิด Terminal ในโฟลเดอร์โปรเจกต์แล้วรัน:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Asset Manager Udon Thani"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPO_NAME.git
   git push -u origin main
   ```

### ขั้นที่ 3: Deploy บน Vercel
1. เข้า [vercel.com](https://vercel.com) → กด **Add New Project** → เลือก Repository บน GitHub
2. ในหน้า **Configure Project → Environment Variables** ให้เพิ่ม 3 ค่า:
   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL จาก Supabase |
   | `VITE_SUPABASE_ANON_KEY` | anon public key จาก Supabase |
   | `VITE_TEAM_PIN` | รหัสผ่านกลางของทีม เช่น `8899` |
3. กด **Deploy** แล้วรอประมาณ 1 นาที

### ขั้นที่ 4: นำเข้าข้อมูลตั้งต้น 4,021 รายการครั้งแรก
1. เปิดลิงก์เว็บ Vercel ของคุณ → กรอกรหัส PIN
2. กดปุ่ม **นำเข้า / ส่งออก Excel** มุมขวาบน
3. กด **นำเข้าข้อมูลตั้งต้น (4,021 รายการ)** → กด **ยืนยันการนำเข้า**
4. รอแถบความคืบหน้าครบ 100% ก็พร้อมให้ทีมใช้งานร่วมกันทุกเครื่องทันที!

---

## ทดสอบรันในเครื่อง (Local Development)
```bash
npm install
cp .env.example .env
# แก้ไขค่าในไฟล์ .env
npm run dev
```

---

## โครงสร้างไฟล์
```text
├── public/data/seed-assets.json   # ข้อมูลจริง 4,021 รายการจาก Asset_Master-20261217.xls
├── supabase/schema.sql            # SQL สร้างตาราง + Storage Bucket + Policy
├── src/
│   ├── components/                # PinGate, Header, StatsBar, FilterBar, Card, Table, Modals
│   ├── lib/                       # supabase.ts, excel.ts, image.ts
│   ├── types.ts
│   └── App.tsx
├── .env.example
├── vercel.json
└── package.json
```
