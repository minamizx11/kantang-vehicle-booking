# Project Context — ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE Vehicle Booking System)

> **Single Source of Truth**: AI ทุกตัวต้องอ่านไฟล์นี้ก่อนเริ่มค้นหาไฟล์หรือเขียนโค้ด เพื่อคุมขอบเขตงาน ประหยัด Token และรักษาสถาปัตยกรรมระบบให้ตรงกัน

---

## 1. ข้อมูลโครงการ (Project Overview)
- **ชื่อระบบ**: ระบบจองรถ วิทยาลัยการอาชีพกันตัง (Kantang Industrial and Community Education College — KICE Vehicle Booking)
- **วัตถุประสงค์**: บริหารจัดการและจองยานพาหนะส่วนกลางของวิทยาลัยการอาชีพกันตัง แยกส่วนหน้าเว็บไซต์สำหรับบุคลากร/ผู้ใช้งานทั่วไป และระบบหลังบ้านสำหรับเจ้าหน้าที่ดูแลยานพาหนะ
- **ภาษาหลักของ UI**: ภาษาไทย (รองรับตัวเลขและชื่อรุ่นรถภาษาอังกฤษ)

---

## 2. Tech Stack & Conventions
- **Framework**: Next.js (App Router) + React + TypeScript (Strict Mode)
- **Styling**: Tailwind CSS + CSS Variables (Matte Gray Design System ใน `ui-ux-design-system.md`)
- **Icons**: `lucide-react` (`strokeWidth={1.75}`)
- **Typography**: `IBM Plex Sans Thai` (Thai) + `Inter` (Latin/Numbers) + `tabular-nums`
- **Database / Persistence**: Prisma ORM + PostgreSQL (`DATABASE_URL` ใน `.env` — เครื่องพัฒนานี้ใช้ port `1234`, ฐานข้อมูล `kice_vehicle_booking`) พร้อม enum `UserRole` / `UserType` และ migration ใน `prisma/migrations`
- **ผู้ใช้งาน 3 กลุ่ม + ผู้ดูแลระบบ**: `UserType` = `STUDENT` (นักเรียน/นักศึกษา) · `TEACHER` (ครู) · `EXPERT` (ผู้เชี่ยวชาญ) · `ADMIN` (ผู้ดูแลระบบ) โดยเก็บฟิลด์เฉพาะกลุ่มไว้ใน model `User` และบันทึก snapshot `Booking.userType` อัตโนมัติเมื่อจอง
- **Validation**: Zod

---

## 3. สถาปัตยกรรมแยกฝั่งผู้ใช้งานและหลังบ้าน (Dual-Portal Architecture)

### A. ฝั่งผู้ใช้งาน (User Portal — Public / Staff Facing)
- `/` — หน้าหลัก: แสดงภาพรวมสถานะรถพร้อมใช้แบบเรียลไทม์ + การ์ดรถทั้งหมด + ตัวกรองประเภท/ยี่ห้อ/สีสถานะ
- `/vehicles/[id]` — หน้ารายละเอียดรถแต่ละคัน + ตารางคิวการใช้งาน + ปุ่มกดจองรถ
- `/schedule` — ตารางการใช้รถรายวัน/รายสัปดาห์ (เห็นภาพรวมว่ารถคันไหนว่างหรือถูกจองช่วงเวลาใด)
- `/bookings` — ตรวจสอบสถานะคำขอจองและประวัติการจอง (ค้นหาด้วยชื่อ/รหัสการจอง/เบอร์โทร)

### B. ฝั่งระบบหลังบ้าน (Admin Portal — Fleet Management)
- `/admin/login` — หน้าเข้าสู่ระบบผู้ดูแลยานพาหนะ
- `/admin` — แดชบอร์ดสรุปภาพรวม (KPI สถานะรถ, คำขอรออนุมัติ, รถที่ต้องคืนวันนี้)
- `/admin/vehicles/cars` — **ระบบจัดการรถยนต์โดยเฉพาะ** (รถตู้, รถเก๋ง Honda, รถกระบะ/SUV Toyota)
- `/admin/vehicles/motorcycles` — **ระบบจัดการรถมอเตอร์ไซค์โดยเฉพาะ** (Honda Wave และรถจักรยานยนต์ส่วนกลาง)
- `/admin/bookings` — จัดการคำขอจอง (อนุมัติ / ปฏิเสธ / บันทึกการออกรถ-คืนรถ) พร้อม Badge ประเภทผู้จอง
- `/admin/users` — **จัดการผู้ใช้งาน** (แท็บทั้งหมด/นักเรียน/ครู/ผู้เชี่ยวชาญ, เพิ่ม/แก้ไข/เปิด-ปิด/รีเซ็ตรหัสผ่าน)
- `/admin/maintenance` — ระบบแจ้งซ่อมและบันทึกประวัติการซ่อมบำรุง (สลับสถานะรถเป็นสีแดง/เขียวอัตโนมัติ)

---

## 4. หมวดหมู่ยานพาหนะ (Vehicle Categories)
ระบบต้องแยกหมวดหมู่หลัก 2 กลุ่มใหญ่ เพื่อรองรับระบบหลังบ้านที่แยกจัดการรถยนต์และรถมอเตอร์ไซค์:

1. **รถยนต์ (`CAR`)**
   - ประเภทย่อย: `VAN` (รถตู้), `SEDAN` (รถเก๋ง เช่น Honda), `PICKUP` (รถกระบะ เช่น Toyota), `SUV`
   - ข้อมูลเฉพาะ: จำนวนที่นั่ง, ประเภทเกียร์, เชื้อเพลิง, ต้องการพนักงานขับรถได้หรือไม่
2. **รถมอเตอร์ไซค์ (`MOTORCYCLE`)**
   - ประเภทย่อย: `UNDERBONE` (รถครอบครัว เช่น Honda Wave), `SCOOTER` (ออโตเมติก)
   - ข้อมูลเฉพาะ: ขนาดเครื่องยนต์ (CC), หมวกกันน็อกที่แถม/พร้อมใช้, เลขไมล์

---

## 5. ระบบสีสถานะการใช้งาน (Vehicle Status Color System)

| Status Code | ภาษาไทย | สีหลัก (Matte Palette) | ความหมาย & พฤติกรรมระบบ |
| :--- | :--- | :--- | :--- |
| `AVAILABLE` | **ว่าง** | 🟢 **สีเขียว** (`#22C55E` / Matte Emerald) | พร้อมให้ผู้ใช้งานกดจองได้ทันที |
| `IN_USE` | **มีคนใช้งานอยู่** | 🟠 **สีเหลืองอำพัน/ส้ม** (`#F59E0B` / Matte Amber) | มีผู้ใช้งานกำลังขับออกนอกสถานที่หรืออยู่ในช่วงเวลาจองที่อนุมัติแล้ว *(แยกสีจากซ่อมแซมเพื่อให้สังเกตได้ทันที — หากผู้ใช้ต้องการใช้สีแดงแทน สามารถปรับโทเคนใน `ui-ux-design-system.md` ได้)* |
| `MAINTENANCE` | **ซ่อมแซม** | 🔴 **สีแดง** (`#EF4444` / Matte Crimson) | รถเสีย / อยู่ระหว่างซ่อมบำรุง / งดให้บริการชั่วคราว (ล็อกปุ่มจอง) |

---

## 6. โครงสร้างข้อมูลหลัก (Core Data Models)

```prisma
enum VehicleGroup {
  CAR
  MOTORCYCLE
}

enum VehicleStatus {
  AVAILABLE     // สีเขียว = ว่าง
  IN_USE        // สีส้ม = มีคนใช้งานอยู่
  MAINTENANCE   // สีแดง = ซ่อมแซม
}

enum BookingStatus {
  PENDING       // รออนุมัติ
  APPROVED      // อนุมัติแล้ว
  IN_PROGRESS   // กำลังใช้งาน
  COMPLETED     // คืนรถแล้ว
  REJECTED      // ไม่อนุมัติ
  CANCELLED     // ยกเลิก
}
```

- **Vehicle**: `id`, `code`, `name`, `brand` (Toyota, Honda, etc.), `model` (Commuter, Wave 125i, City, Revo), `plateNumber`, `group` (`CAR` | `MOTORCYCLE`), `subType` (`VAN` | `SEDAN` | `PICKUP` | `UNDERBONE`), `seats`, `mileage`, `status` (`VehicleStatus`), `imageUrl`, `note`, `createdAt`, `updatedAt`
- **Booking**: `id`, `bookingCode`, `vehicleId`, `requesterName`, `department`, `phone`, `destination`, `purpose`, `needDriver`, `startTime`, `endTime`, `status` (`BookingStatus`), `adminNote`, `createdAt`
- **MaintenanceLog**: `id`, `vehicleId`, `issueTitle`, `description`, `cost`, `startedAt`, `completedAt`, `isResolved`

---

## 7. โครงสร้างโฟลเดอร์เป้าหมาย (Target Directory Structure)

```text
src/
├── app/
│   ├── (user)/                 # Layout ฝั่งผู้ใช้งาน (Top Navbar)
│   │   ├── page.tsx            # หน้าแรกรายการรถ + ฟิลเตอร์สีสถานะ
│   │   ├── vehicles/[id]/page.tsx
│   │   ├── schedule/page.tsx
│   │   └── bookings/page.tsx
│   ├── admin/                  # Layout ฝั่งหลังบ้าน (Sidebar Navigation)
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── page.tsx            # Dashboard
│   │   ├── vehicles/
│   │   │   ├── cars/page.tsx         # จัดการรถยนต์ (ตู้, Honda, Toyota)
│   │   │   └── motorcycles/page.tsx  # จัดการรถมอเตอร์ไซค์ (Honda Wave)
│   │   ├── bookings/page.tsx
│   │   └── maintenance/page.tsx
│   └── api/                    # REST Route Handlers
│       ├── vehicles/
│       ├── bookings/
│       ├── maintenance/
│       └── auth/
├── components/
│   ├── ui/                     # Matte Gray Primitives (Button, Card, Badge, Modal)
│   ├── user/                   # User Portal Components
│   └── admin/                  # Admin Portal Components
└── lib/
    ├── prisma.ts
    └── status-config.ts        # ศูนย์รวมสีและข้อความสถานะรถ
```

---

## 8. กฎการควบคุมขอบเขตและประหยัด Token (Scope & Token Rules)
- **ห้ามสแกนโฟลเดอร์หนัก**: ห้ามอ่านหรือค้นหาใน `node_modules/`, `.next/`, `dist/`, `build/`, `.git/`
- **แยกขอบเขต User / Admin ชัดเจน**: ห้ามนำ Component ของ Admin Sidebar มาปนใน Route `(user)` และห้ามเปิดสิทธิ์แก้ไขข้อมูลรถจากฝั่ง User โดยไม่ผ่าน API Auth
- **ศูนย์รวมสีสถานะ**: การแสดงสีสถานะรถทุกจุดต้องดึงจาก `src/lib/status-config.ts` เพียงไฟล์เดียว เพื่อให้เปลี่ยนสีทั้งระบบได้ในที่เดียว
- **ดีไซน์ต้องยึด Matte Gray**: อ้างอิงค่าสีและกฎ UI จาก `ui-ux-design-system.md` เสมอ
