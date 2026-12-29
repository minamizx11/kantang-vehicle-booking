# ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE Vehicle Booking System)

เว็บแอปพลิเคชันสำหรับจองยานพาหนะส่วนกลางของวิทยาลัยการอาชีพกันตัง ประกอบด้วย **User Portal** สำหรับครู บุคลากร และผู้ขอใช้รถ และ **Admin Portal** สำหรับเจ้าหน้าที่ดูแลยานพาหนะ การอนุมัติคำขอจอง และการซ่อมบำรุง

- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 3 · Prisma 6 + PostgreSQL · Zod · jose (JWT) · bcryptjs
- **ธีม:** Matte Gray (Dark Matte) · ฟอนต์ IBM Plex Sans Thai + Inter (โหลดผ่าน `@fontsource` แบบ offline)
- **สีสถานะรถ (Single Source of Truth ที่ `src/lib/status-config.ts`):** เขียว = ว่าง · ส้ม = มีคนใช้งานอยู่ · แดง = ซ่อมแซม

---

## เริ่มต้นใช้งาน

```bash
# 1) ติดตั้ง dependencies
npm install

# 2) ตั้งค่า environment (คัดลอกจาก .env.example แล้วแก้ DATABASE_URL เป็น PostgreSQL ของคุณ)
copy .env.example .env

# 3) สร้าง Prisma Client, รัน migration บน PostgreSQL และ seed ข้อมูลตัวอย่าง
npx prisma migrate dev
npx prisma db seed
# หรือใช้ npm run setup (generate + migrate deploy + seed)

# 4) รันโหมดพัฒนา
npm run dev
```

เปิดเบราว์เซอร์ที่ <http://localhost:3000>

### บัญชีทดลองเริ่มต้น (seed)

| ชื่อผู้ใช้ | รหัสผ่าน | ประเภทผู้ใช้ | สิทธิ์ |
| --- | --- | --- | --- |
| `admin` | `kice-admin-2569` | ผู้ดูแลระบบ (ADMIN) | ADMIN |
| `teacher01` | `kice-1234` | ครู (TEACHER) | USER |
| `student01` | `kice-1234` | นักเรียน/นักศึกษา (STUDENT) | USER |
| `expert01` | `kice-1234` | ผู้เชี่ยวชาญ (EXPERT) | USER |

> ค่าเริ่มต้นอยู่ใน `.env` (`DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `AUTH_SECRET`) — **ควรเปลี่ยนก่อนใช้งานจริง** หากยังใช้รหัสผ่านเริ่มต้น หน้า `/login` จะแสดงคำแนะนำบัญชีทดลองให้

### Scripts ที่มีให้

| คำสั่ง | รายละเอียด |
| --- | --- |
| `npm run dev` | รันเซิร์ฟเวอร์พัฒนา |
| `npm run build` | `prisma generate` + `next build` |
| `npm run start` | รัน production build |
| `npm run typecheck` | ตรวจสอบ TypeScript (`tsc --noEmit`) |
| `npm run setup` | `prisma generate` + `prisma migrate deploy` + `prisma db seed` |
| `npm run db:migrate` | สร้าง/รัน migration ใหม่ (`prisma migrate dev`) |
| `npm run db:deploy` | รัน migration บน production (`prisma migrate deploy`) |
| `npm run db:seed` | seed ข้อมูลตัวอย่างใหม่ (**ล้างข้อมูลเดิมทั้งหมดก่อน**) |
| `npm run db:reset` | รีเซ็ตฐานข้อมูลแล้ว seed ใหม่ (`prisma migrate reset --force`) |

---

## ฟีเจอร์หลัก

### User Portal

| หน้า | รายละเอียด |
| --- | --- |
| `/` | หน้าแรก แสดง Hero, สรุปสถานะรถแบบ Live (คลิกการ์ดสถานะเพื่อกรองได้), แถบค้นหา/ตัวกรอง (ประเภท · ยี่ห้อ · สถานะ · คำค้นหา) และการ์ดรถแยกหมวดรถยนต์ / รถมอเตอร์ไซค์ พร้อมแถบสีสถานะและปุ่มจองด่วน |
| `/vehicles/[id]` | รายละเอียดรถและสเปก, สถานะล่าสุด (แจ้งเตือนหากอยู่ระหว่างซ่อม), ตารางคิวจองล่วงหน้า, กล่องจองรถ (เปิด Modal จองได้ทันที) |
| `/schedule` | ตารางการใช้รถแบบ **รายสัปดาห์** (ตารางรถ × 7 วัน เลื่อนแนวนอนได้) และ **รายวัน** เลือกวัน/เลื่อนสัปดาห์/กรองหมวดรถได้ |
| `/bookings` | ตรวจสอบสถานะคำขอจองและประวัติ ด้วยชื่อผู้ขอใช้ รหัสการจอง เบอร์โทร หรือแผนก พร้อมปุ่ม **ยกเลิกคำขอด้วยตนเอง** (ต้องกรอกรหัสการจอง + เบอร์โทรให้ตรง) |

### Admin Portal

| หน้า | รายละเอียด |
| --- | --- |
| `/admin/login` | เข้าสู่ระบบผู้ดูแล (JWT HS256 ในคุกกี้ `kice_admin_session` แบบ httpOnly อายุ 8 ชั่วโมง) |
| `/admin` | แดชบอร์ดภาพรวม: KPI สถานะรถและคำขอรออนุมัติ, รายการคำขอรออนุมัติ, รถที่กำลังใช้งาน/กำหนดคืน, สถานะรถทุกคัน, งานซ่อมที่เปิดอยู่ |
| `/admin/vehicles/cars` | จัดการ **รถยนต์** (ตารางบนเดสก์ท็อป / การ์ดบนมือถือ): เพิ่ม · แก้ไข · ลบ · ค้นหา/กรอง · **สลับสถานะสี 1 คลิก** (ปุ่มสูง 44px) · รูปภาพรถ |
| `/admin/vehicles/motorcycles` | จัดการ **รถมอเตอร์ไซค์** ด้วยรูปแบบเดียวกับรถยนต์ |
| `/admin/bookings` | อนุมัติ/ปฏิเสธคำขอ, บันทึกรับรถ, บันทึกคืนรถ, ยกเลิก, เพิ่ม/แก้ไขหมายเหตุเจ้าหน้าที่ พร้อมแท็บกรองตามสถานะ ช่องค้นหา และ Badge ประเภทผู้จอง |
| `/admin/users` | จัดการผู้ใช้งาน 3 กลุ่ม (นักเรียน/นักศึกษา, ครู, ผู้เชี่ยวชาญ) + ผู้ดูแลระบบ: แท็บกรองตามประเภท, เพิ่ม/แก้ไข, เปิด-ปิดการใช้งาน, รีเซ็ตรหัสผ่าน |
| `/admin/maintenance` | แจ้งซ่อม (รถเปลี่ยนเป็นสีแดงอัตโนมัติ) และปิดงานซ่อม (รถกลับเป็นสีเขียวอัตโนมัติ) พร้อมสรุปค่าใช้จ่ายและประวัติ |

### กติกาการทำงานสำคัญ

- **กันเวลาจองทับ (Conflict Check):** รายการสถานะ `PENDING`, `APPROVED`, `IN_PROGRESS` ถือว่าครองช่วงเวลา — จองทับจะได้ `409 BOOKING_CONFLICT` และตอนอนุมัติจะตรวจซ้ำกับรายการที่อนุมัติแล้วอีกครั้ง
- **สถานะรถอัปเดตอัตโนมัติ:**
  - บันทึกรับรถ → รถเป็น `IN_USE` (ส้ม) และการจองเป็น `IN_PROGRESS`
  - บันทึกคืนรถ → การจองเป็น `COMPLETED` และรถกลับเป็น `AVAILABLE` (เขียว) เว้นแต่ยังมีงานซ่อมเปิดค้างจะคงเป็น `MAINTENANCE`
  - แจ้งซ่อม → รถเป็น `MAINTENANCE` (แดง) และจอง/อนุมัติ/รับรถไม่ได้
  - ปิดงานซ่อม → รถกลับเป็น `AVAILABLE` (เขียว) เว้นแต่ยังมีการจอง `IN_PROGRESS` ค้างอยู่จะคงเป็น `IN_USE`
- **การจอง:** วันเวลาส่งเป็น ISO (UTC) จาก input `datetime-local` ที่ตีความเป็นเวลาไทย (UTC+7) · จองย้อนหลังไม่ได้ · ล่วงหน้าไม่เกิน 180 วัน · ครั้งละไม่เกิน 7 วัน · ต้องดำเนินการตามลำดับสถานะ (รออนุมัติ → อนุมัติ → รับรถ → คืนรถ)
- **การลบรถ:** ลบได้เฉพาะคันที่ไม่มีประวัติการจองหรือการซ่อม (มีประวัติจะได้ `409`) เพื่อรักษาข้อมูลย้อนหลัง
- **สีสถานะการจองแยกจากสีสถานะรถ:** `PENDING` ฟ้า · `APPROVED` อินดิโก · `IN_PROGRESS` อำพัน · `COMPLETED` เทา · `REJECTED` แดง · `CANCELLED` เทามืด

---

## โครงสร้างโปรเจกต์

```
prisma/
  schema.prisma            # Vehicle · Booking · MaintenanceLog (SQLite)
  seed.ts                  # ข้อมูลตัวอย่าง: รถ 6 คัน, การจอง 8 รายการ, งานซ่อม 3 รายการ
public/
  vehicles/*.svg           # รูปภาพรถแบบ SVG (local, ไม่พึ่งพาเครือข่าย)
  favicon.svg
src/
  app/
    layout.tsx             # ฟอนต์, metadata, ToastProvider
    globals.css            # โทเคนสี Matte Gray + component classes
    not-found.tsx, error.tsx
    (user)/                # User Portal: layout (Header/Footer), หน้าแรก, รถ, ตารางการใช้รถ, ตรวจสอบการจอง
    admin/
      login/               # หน้าเข้าสู่ระบบ (นอก protected group)
      (protected)/         # ตรวจ session ใน layout + หน้าจัดการทั้งหมด
    api/                   # REST API (vehicles, bookings, schedule, maintenance, auth)
  components/
    ui/                    # Button, Modal, StatusBadge, Toast, EmptyState, Skeleton, PageHeader
    user/                  # UserHeader, FilterBar, VehicleCard, BookingModal, BookingLauncher, ScheduleBoard, ...
    admin/                 # AdminShell, VehicleManager, VehicleFormModal, QuickStatusSwitcher, BookingManager, MaintenanceManager, ...
  lib/
    status-config.ts       # ศูนย์รวมสี/ข้อความสถานะทั้งหมด (ห้าม hardcode สีสถานะที่อื่น)
    types.ts               # ค่าคงที่และ DTO ที่ใช้ร่วมกัน
    date.ts                # คำนวณวันเวลาไทย (UTC+7) และ format แบบ deterministic
    validations.ts         # Zod schemas
    auth.ts                # JWT session ผู้ดูแลระบบ
    booking-utils.ts       # Conflict check + สร้างรหัสการจอง
    serializers.ts, prisma.ts, api-helpers.ts, utils.ts, vehicle-image-presets.ts
```

### API Summary

| Method & Path | สิทธิ์ | การทำงาน |
| --- | --- | --- |
| `GET /api/vehicles` · `POST /api/vehicles` | สาธารณะ · Admin | รายการรถ (กรองได้) · เพิ่มรถ |
| `GET/PATCH/DELETE /api/vehicles/[id]` | สาธารณะ · Admin · Admin | รายละเอียด · แก้ไข/สลับสถานะ · ลบ (ถ้าไม่มีประวัติ) |
| `GET /api/bookings` | Admin | รายการจองทั้งหมด (`status`, `vehicleId`) |
| `POST /api/bookings` | สาธารณะ | สร้างคำขอจอง (Conflict Check + รหัสรูปแบบ `BK-YYMMDD-XXXX`) |
| `PATCH /api/bookings/[id]` | Admin | `approve` · `reject` · `pickup` · `return` · `cancel` · `note` |
| `POST /api/bookings/cancel` | สาธารณะ | ผู้ใช้ยกเลิกคำขอด้วย `bookingCode` + `phone` |
| `GET /api/schedule` | สาธารณะ | ตารางการใช้รถ (`start`, `days` 1–14, `group`) |
| `GET/POST /api/maintenance` | Admin | ประวัติงานซ่อม · แจ้งซ่อม |
| `PATCH /api/maintenance/[id]` | Admin | ปิดงานซ่อม (`cost`) |
| `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` | — | เข้า/ออกจากระบบ · ตรวจสอบเซสชัน |

---

## หมายเหตุทางเทคนิค

- ฐานข้อมูล SQLite ไม่มี native enum สถานะจึงเก็บเป็น `String` และตรวจสอบด้วย Zod ทุกครั้งก่อนบันทึก
- การคำนวณวันเวลาไทยทำเองใน `src/lib/date.ts` (เลื่อน +7 ชั่วโมงแล้วอ่านแบบ UTC) เพื่อให้ผลลัพธ์ตรงกันทั้งฝั่ง Server และ Browser ไม่เกิด hydration mismatch
- รูปภาพรถใช้ไฟล์ SVG ใน `public/vehicles/` และมี `/vehicles/placeholder.svg` เป็น fallback — ในฟอร์มเพิ่ม/แก้ไขรถสามารถเลือกภาพตัวอย่างหรือระบุ URL รูปภาพเองได้
- ปุ่มและแถบสลับสถานะบนมือถือสูงอย่างน้อย 44px และหลีกเลี่ยง `leading-none` ร่วมกับ `overflow-hidden` กับข้อความไทย
- รัน `npm run typecheck` และ `npm run build` ก่อน deploy ทุกครั้ง

---

## การติดตั้งขึ้นใช้งานจริงด้วย Docker (Production Deployment)

โปรเจกต์รองรับการรันแบบ Production ด้วย `Dockerfile` (Next.js standalone) และ `docker-compose.yml` (Next.js + PostgreSQL 16 + Volume เก็บรูปรถที่อัปโหลด):

```bash
# 1) สร้างไฟล์ .env และกำหนดค่า AUTH_SECRET, POSTGRES_PASSWORD, NEXT_PUBLIC_APP_URL (และ LINE Token หากใช้งาน)
copy .env.example .env

# 2) Build และรันคอนเทนเนอร์ทั้งหมด
docker compose up -d --build

# 3) รัน Migration และ Seed ข้อมูลเริ่มต้น (ครั้งแรก)
docker compose exec app npx prisma migrate deploy
docker compose exec app npx prisma db seed

# 4) ตรวจสอบสถานะระบบและฐานข้อมูล
curl http://localhost:3000/api/health
```
