# UI/UX Design System — ธีมเลือดหมู–ทอง วิทยาลัยการอาชีพกันตัง (KICE Maroon & Gold Matte Edition)

เอกสารกำหนดหน้าตาและประสบการณ์ผู้ใช้งาน (UI/UX) สำหรับ **ระบบจองรถ วิทยาลัยการอาชีพกันตัง** โดยอ้างอิงโทนสีจากตราสัญลักษณ์วิทยาลัย (`public/kice-logo.png`)

---

## 1. แนวคิดหลัก: Formal Maroon & Gold Matte Aesthetic
- **ผิวสัมผัสแบบด้านโทนอุ่น (Warm Charcoal-Maroon Matte)**: ให้ความรู้สึกทางการ สุขุม น่าเชื่อถือ ทันสมัย และเข้ากับตราสัญลักษณ์วิทยาลัยการอาชีพกันตัง (เลือดหมู–ทองลายไทย)
- **ลดเงาฟุ้งและแสงสะท้อน**: หลีกเลี่ยง `shadow-2xl` ฟุ้ง ๆ หรือ Gradient ฉูดฉาด ใช้การไล่ระดับพื้นผิวเข้มอุ่น (`#161214` -> `#201A1D` -> `#2B2125`) คู่กับเส้นขอบบาง 1px (`#3F3136`) และเส้นไฮไลต์สีทองบาง (`#E5B82A/30`) รอบโลโก้และจุดนำทางสำคัญ
- **สีสถานะรถโดดเด่นแยกขาดจากธีม**: ป้ายสีสถานะรถใน `src/lib/status-config.ts` (เขียว `#22C55E` / ส้ม `#F59E0B` / แดง `#EF4444`) ยังคงเดิมทั้งหมดเพื่อให้กวาดสายตาแยกสถานะออกจากสีเลือดหมูของธีมได้ทันทีภายใน 1 วินาที

---

## 2. Color Tokens (ชุดสีเลือดหมู–ทอง วิทยาลัยการอาชีพกันตัง)

### 2.1 โหมดหลัก: Dark Maroon-Charcoal Matte (ค่าเริ่มต้น)
| Token | Value | การใช้งาน |
| :--- | :--- | :--- |
| `--matte-canvas` | `#161214` | พื้นหลังหน้าเว็บหลัก (โทนเข้มอุ่นอมเลือดหมู/ถ่านเข้ม) |
| `--matte-surface` | `#201A1D` | พื้นผิว Card, Sidebar, Table Container |
| `--matte-elevated` | `#2B2125` | พื้นผิว Hover, Modal, Dropdown, Input Field |
| `--matte-border` | `#3F3136` | เส้นขอบ 1px คมชัด (Hairline Border) |
| `--matte-border-hover` | `#5C464E` | เส้นขอบเมื่อ Hover |
| `--matte-brand` | `#7A1216` | สีหลักประจำสถาบัน (เลือดหมูวิทยาลัย) สำหรับปุ่ม Primary |
| `--matte-brand-hover` | `#94191E` | สีปุ่ม Primary เมื่อ Hover |
| `--matte-brand-soft` | `rgba(122, 18, 22, 0.18)` | พื้นหลังอ่อนสำหรับ Active Nav / Role Tab |
| `--matte-gold` / `--matte-accent` | `#E5B82A` | สีเน้นหรูหรา (ทองลายไทย) สำหรับ Focus Ring, Active Tab, ไฮไลต์กรอบโลโก้, แถบเน้นสำคัญ |
| `--matte-gold-hover` / `--matte-accent-hover` | `#F3CF5A` | สีทองเมื่อ Hover |
| `--matte-gold-soft` | `rgba(229, 184, 42, 0.14)` | พื้นหลังทองอ่อนสำหรับ Focus Glow / Highlight |
| `--matte-text-primary` | `#F7F4F2` | ข้อความหัวข้อและข้อมูลหลัก (Contrast > 13:1 WCAG AAA) |
| `--matte-text-secondary` | `#C2B5BA` | ข้อความรอง, รายละเอียดรุ่นรถ, วันที่ (Contrast > 8:1 WCAG AAA) |
| `--matte-text-muted` | `#8A7B81` | Placeholder, Metadata (ผ่านเกณฑ์ WCAG AA) |

### 2.2 โหมดเสริม: Light Maroon & Gold (`[data-theme="light"]` — สลับได้ผ่านปุ่ม ThemeToggle)
| Token | Value | การใช้งาน |
| :--- | :--- | :--- |
| `--matte-canvas` | `#F7F3F0` | พื้นหลังโทนงาช้างอุ่น (ไม่ขาวจ้าแสบตา) |
| `--matte-surface` | `#FFFFFF` | พื้นผิว Card, Sidebar, Table Container |
| `--matte-elevated` | `#F1EAE6` | พื้นผิว Hover, Modal, Dropdown, Input Field |
| `--matte-border` | `#DDD2CD` | เส้นขอบ 1px |
| `--matte-border-hover` | `#BCA9A2` | เส้นขอบเมื่อ Hover |
| `--matte-brand` | `#7A1216` | ปุ่ม Primary เลือดหมู (Hover `#94191E`, ตัวอักษรขาว) |
| `--matte-gold` / `--matte-accent` | `#B5820D` | สีทองเข้มสำหรับโหมดสว่าง (Hover `#966806`) ผ่านเกณฑ์ Contrast บนพื้นสว่าง |
| `--matte-text-primary` | `#22191C` | ข้อความหลัก |
| `--matte-text-secondary` | `#5A494F` | ข้อความรอง |
| `--matte-text-muted` | `#746168` | Placeholder, Metadata |

### 2.3 กฎการใช้สีกับคอมโพเนนต์สำคัญ
- **ปุ่ม Primary (`Button`)**: พื้นหลังเลือดหมู `#7A1216` (`bg-matte-brand`), ตัวอักษรขาว `#FFFFFF`, ขอบทองจาง (`border-matte-gold/35`), Hover เป็น `#94191E` (`bg-matte-brand-hover`) + ขอบทองชัดขึ้น (`border-matte-gold/60`)
- **กรอบโลโก้ `/kice-logo.png` และ Header / Sidebar**: เพิ่มเส้นขอบหรือไฮไลต์สีทองบาง (`border-matte-gold/30` – `border-matte-gold/35`) เพื่อขับตราสัญลักษณ์วิทยาลัยให้โดดเด่น
- **Active Nav / Role Tab**: ใช้พื้นหลังเลือดหมูอ่อน (`rgba(122, 18, 22, 0.18)`–`0.28`) คู่กับเส้นขอบสีทองบาง (`border-matte-gold/40`) และไอคอนหรือแถบนำสายตาสีทอง (`text-matte-gold` / `bg-matte-gold`)
- **หน้าพิมพ์ A4 (`/bookings/[id]/print`)**: คงพื้นหลังสีขาว (`#FFFFFF`) ตัวอักษรสีดำ (`#111827`) และเส้นขอบตารางสีเทา-ดำทางการเพื่อประหยัดหมึกเมื่อพิมพ์เอกสารราชการ

---

## 3. ระบบสีสถานะรถ (Status Indicator Tokens)

ออกแบบให้กลมกลืนกับพื้นผิวสีเทาด้าน แต่ยังมี Contrast ผ่านเกณฑ์ WCAG AA:

| สถานะ | ป้ายข้อความ | Dot Color | Badge Background | Badge Border | Text Color |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ว่าง (`AVAILABLE`)** | `ว่าง • พร้อมจอง` | `#22C55E` | `rgba(34, 197, 94, 0.14)` | `rgba(34, 197, 94, 0.35)` | `#4ADE80` |
| **มีคนใช้งานอยู่ (`IN_USE`)** | `มีคนใช้งานอยู่` | `#F59E0B` (Pulse) | `rgba(245, 158, 11, 0.14)` | `rgba(245, 158, 11, 0.35)` | `#FBBF24` |
| **ซ่อมแซม (`MAINTENANCE`)** | `ซ่อมแซม • งดใช้` | `#EF4444` | `rgba(239, 68, 68, 0.14)` | `rgba(239, 68, 68, 0.35)` | `#F87171` |

> **หมายเหตุ**: การ์ดรถที่อยู่ในสถานะ `MAINTENANCE` ให้ลดความสว่างรูปภาพลงเล็กน้อย (`opacity-75 grayscale-[30%]`) และปิดปุ่มจองเป็น `งดให้บริการ (ซ่อมแซม)` เพื่อกันการกดจองผิดพลาด

---

## 4. Typography (ระบบตัวอักษรไทย-อังกฤษ)
- **Font Family**: `'IBM Plex Sans Thai', 'Inter', sans-serif`
- **Scale**:
  - Page Title: `text-2xl md:text-3xl font-semibold tracking-tight leading-snug`
  - Section Heading: `text-lg font-semibold leading-normal`
  - Card Title (ชื่อรุ่นรถ): `text-base font-semibold leading-normal`
  - Body / Label: `text-sm leading-relaxed`
  - Plate Number / Time / KPI: `font-medium tabular-nums`

---

## 5. โครงสร้างหน้าจอ (Layout Blueprints)

### A. หน้าเว็บไซต์ฝั่งผู้ใช้งาน (User Portal)
1. **Top Navigation Bar** (Sticky, Matte Surface + 1px bottom border):
   - โลโก้/ชื่อ: `ระบบจองรถ วิทยาลัยการอาชีพกันตัง`
   - เมนู: `รายการรถทั้งหมด`, `ตารางการใช้รถ`, `ตรวจสอบการจอง`
   - ปุ่มมุมขวา (แบบเรียบ): `สำหรับเจ้าหน้าที่ (Admin)` -> ลิงก์ไป `/admin/login`
2. **Live Status Summary Strip**:
   - แสดงการ์ดสรุปสั้น ๆ 3 ช่อง (คลิกเพื่อกรองได้ทันที):
     - 🟢 ว่างพร้อมจอง (`X คัน`)
     - 🟠 มีคนใช้งานอยู่ (`Y คัน`)
     - 🔴 ซ่อมแซม (`Z คัน`)
3. **Filter Bar**:
   - แท็บเลือกหมวด: `ทั้งหมด` | `รถตู้` | `รถยนต์ (Honda / Toyota)` | `รถมอเตอร์ไซค์ (Honda Wave)`
   - ช่องค้นหาทะเบียนหรือรุ่นรถ
4. **Vehicle Card Anatomy** (Grid: 1 คอลัมน์มือถือ / 2 แท็บเล็ต / 3 เดสก์ท็อป):
   - รูปภาพรถ (`aspect-[16/10]`, `rounded-xl`) พร้อม **Status Pill Badge** มุมขวาบน
   - แถบเส้นสีสถานะบาง `3px` ด้านบนหรือด้านซ้ายของการ์ด (Visual Cue เสริม)
   - ชื่อรุ่น + ยี่ห้อ (เช่น `Toyota Commuter`, `Honda Wave 125i`)
   - ป้ายทะเบียนรถสไตล์ Badge ด้าน (`นข 1011 ตรัง`) + สเปกย่อ (จำนวนที่นั่ง / ประเภท)
   - ปุ่ม Action ด้านล่าง:
     - สถานะว่าง -> ปุ่ม `จองรถคันนี้` (Primary เลือดหมู `#7A1216` ขอบทองจาง ตัวอักษรขาว)
     - สถานะมีคนใช้งานอยู่ -> ปุ่ม `ดูเวลาว่าง / จองล่วงหน้า` (Outline)
     - สถานะซ่อมแซม -> ปุ่ม `อยู่ระหว่างซ่อมแซม` (Disabled)

### B. ระบบหลังบ้านฝั่งผู้ดูแล (Admin Portal)
1. **Left Sidebar Layout** (ความกว้าง `260px` บน Desktop, Drawer บน Mobile):
   - `แดชบอร์ดภาพรวม` (`/admin`)
   - **หมวดจัดการยานพาหนะ (แยกเมนูชัดเจน)**:
     - `จัดการรถยนต์` (`/admin/vehicles/cars`) — รถตู้, Honda, Toyota
     - `จัดการรถมอเตอร์ไซค์` (`/admin/vehicles/motorcycles`) — Honda Wave และรถจักรยานยนต์
   - **หมวดการจองและซ่อมบำรุง**:
     - `อนุมัติการจอง` (`/admin/bookings`) + Badge แจ้งเตือนจำนวนรออนุมัติ
     - `บันทึกการซ่อมแซม` (`/admin/maintenance`)
   - ลิงก์กลับหน้าเว็บผู้ใช้งาน (`ดูหน้าเว็บผู้ใช้งาน ↗`)
2. **Quick Status Switcher ในตารางหลังบ้าน**:
   - เจ้าหน้าที่สามารถกดสลับสถานะสีรถได้ทันที (`เขียว: ว่าง` / `ส้ม: ใช้งานอยู่` / `แดง: ซ่อมแซม`) ผ่าน Segmented Control หรือ Dropdown ในแต่ละแถว โดยอัปเดตไปที่หน้าผู้ใช้งานทันที

---

## 6. กฎการเชื่อมต่อกับ Web Style Cloning
เมื่อผู้ใช้สั่งให้ลอกสไตล์จากเว็บอินเทอร์เน็ตผ่าน `skill.md`:
- ปรับเปลี่ยน **Layout / Spacing / Card Shape / Navigation Style** ตามเว็บอ้างอิงได้อย่างอิสระ
- **ห้ามทิ้ง**: โทเคนสีเทาด้าน (`--matte-*`), ระบบสีสถานะรถ 3 สี, และการแยกเมนูจัดการรถยนต์/รถมอเตอร์ไซค์ในระบบหลังบ้าน
