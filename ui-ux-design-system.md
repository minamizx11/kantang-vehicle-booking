# UI/UX Design System — ธีมสีเทาด้าน (Matte Gray Edition)

เอกสารกำหนดหน้าตาและประสบการณ์ผู้ใช้งาน (UI/UX) สำหรับ **ระบบจองรถ วิทยาลัยการอาชีพกันตัง**

---

## 1. แนวคิดหลัก: Matte Gray Aesthetic (สีเทาด้าน)
- **ผิวสัมผัสแบบด้าน (Matte Finish)**: ให้ความรู้สึกสุขุม ทันสมัย เป็นมืออาชีพเหมือนงานยานยนต์ (Automotive Matte Graphite / Gunmetal)
- **ลดเงาฟุ้งและแสงสะท้อน**: หลีกเลี่ยง `shadow-2xl` ฟุ้ง ๆ หรือ Gradient สีรุ้ง ใช้การไล่ระดับเฉดสีเทาด้าน (Surface Layering) คู่กับเส้นขอบบาง 1px (`1px solid`) เพื่อแยกชั้นข้อมูลให้คมชัด
- **สีสถานะโดดเด่นทันที**: เพราะพื้นหลังเป็นสีเทาด้านที่คุมโทนนิ่ง ทำให้ป้ายสีสถานะรถ (เขียว / ส้ม / แดง) โดดเด่นและกวาดสายตาเห็นได้ภายใน 1 วินาที

---

## 2. Color Tokens (ชุดสีเทาด้าน)

### 2.1 โหมดหลัก: Dark Matte Gray (ค่าเริ่มต้น — แนะนำ)
| Token | Hex | การใช้งาน |
| :--- | :--- | :--- |
| `--matte-canvas` | `#1C1E21` | พื้นหลังหน้าเว็บหลัก (Matte Charcoal Gray) |
| `--matte-surface` | `#25282C` | พื้นผิว Card, Sidebar, Table Container |
| `--matte-elevated` | `#2E3237` | พื้นผิว Hover, Modal, Dropdown, Input Field |
| `--matte-border` | `#3A3F46` | เส้นขอบ 1px คมชัด (Hairline Border) |
| `--matte-border-hover` | `#525862` | เส้นขอบเมื่อ Hover |
| `--matte-text-primary` | `#F3F4F6` | ข้อความหัวข้อและข้อมูลหลัก |
| `--matte-text-secondary` | `#A1A8B3` | ข้อความรอง, รายละเอียดรุ่นรถ, วันที่ |
| `--matte-text-muted` | `#6E7681` | Placeholder, Metadata |
| `--matte-accent` | `#D1D5DB` | ปุ่ม Primary แบบ Matte Silver (ตัวอักษร `#111315`) |

### 2.2 โหมดเสริม: Light Matte Gray (ตัวเลือกสลับโหมดสว่างแบบด้าน)
| Token | Hex | การใช้งาน |
| :--- | :--- | :--- |
| `--matte-light-canvas` | `#E4E6EA` | พื้นหลังสีเทาด้านสว่าง (ไม่ขาวจ้าแสบตา) |
| `--matte-light-surface` | `#EFEFF2` | พื้นผิว Card แบบด้าน |
| `--matte-light-elevated` | `#F7F8FA` | พื้นผิว Modal / Input |
| `--matte-light-border` | `#CFD4DC` | เส้นขอบ 1px |
| `--matte-light-text` | `#1F2328` | ข้อความหลัก |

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
     - สถานะว่าง -> ปุ่ม `จองรถคันนี้` (Matte Silver)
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
