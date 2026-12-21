---
name: kice-vehicle-booking-ui-and-style-cloner
description: Context-first build, UI/UX design, and Internet Web Style Cloning skill for the Kantang College Vehicle Booking System (Matte Gray theme, dual User/Admin portals, and real-time vehicle status colors).
---

# Skill — KICE Vehicle Booking Builder & Web Style Cloner

สกิลนี้ใช้ควบคุมการทำงานของ AI ในการพัฒนา ปรับปรุง UI/UX และ **ลอก/ถอดแบบสไตล์จากเว็บไซต์บนอินเทอร์เน็ต** มาประยุกต์ใช้กับระบบจองรถ วิทยาลัยการอาชีพกันตัง โดยยังคงธีม **สีเทาด้าน (Matte Gray)** และระบบสีสถานะรถไว้อย่างสมบูรณ์

---

## ขั้นตอนที่ 1: Context-First Gate (อ่านก่อนลงมือเสมอ)

1. อ่าน `context.md` และ `ui-ux-design-system.md` ก่อนเริ่มแก้ไขหรือสร้างไฟล์ใด ๆ
2. ห้ามสแกนโฟลเดอร์ `node_modules/`, `.next/`, `dist/`, `.git/`
3. ตรวจสอบทุกครั้งว่างานที่ได้รับอยู่ในฝั่ง **User Portal (`src/app/(user)`)** หรือ **Admin Portal (`src/app/admin`)** และไม่แก้ไฟล์ข้ามขอบเขตโดยไม่จำเป็น

---

## ขั้นตอนที่ 2: Web Style Cloning Protocol (ระบบให้ AI ลอกสไตล์จากเว็บอินเทอร์เน็ต)

เมื่อผู้ใช้ส่ง **URL เว็บไซต์อ้างอิง** หรือ **ภาพหน้าจอ (Screenshot)** เพื่อขอลอกสไตล์ ให้ทำตาม 5 ขั้นตอนนี้อย่างเป็นระบบ:

### 2.1 วิเคราะห์เว็บต้นทาง (Inspect & Extract)
- หากได้ URL: ใช้เครื่องมือดึงหน้าเว็บ (Web Fetch / Browser / Playwright) เพื่ออ่านโครงสร้าง DOM, CSS variables, Layout Grid, Header/Sidebar, Card geometry, Spacing และ Typography scale
- หากได้ Screenshot: วิเคราะห์สัดส่วน Layout, ลำดับชั้นข้อมูล (Visual Hierarchy), ความหนาเส้นขอบ, ความโค้งมน (Border Radius), และการจัดวางปุ่ม/ตัวกรอง

### 2.2 สกัด "Design DNA" (สิ่งที่ต้องลอก)
แยกองค์ประกอบสไตล์ออกมาเป็น Token ชัดเจนก่อนเขียนโค้ด:
1. **Layout & Grid System**: จำนวนคอลัมน์ Desktop/Tablet/Mobile, ความกว้าง Max-width, ช่องว่าง (`gap`, `padding`)
2. **Component Geometry**: ความโค้งมุม (`rounded-lg`, `rounded-xl`, `rounded-2xl`), สัดส่วนรูปภาพการ์ด (`aspect-[16/10]`, `aspect-[4/3]`), รูปแบบปุ่ม (Pill vs Rounded-Rect)
3. **Navigation Pattern**: สไตล์ Navbar ด้านบน (ฝั่ง User), สไตล์ Sidebar + Topbar (ฝั่ง Admin), และสไตล์ Filter Bar / Tabs
4. **Typography Rhythm**: ขนาดหัวข้อ, น้ำหนักฟอนต์, ระยะห่างบรรทัด, การจัดวางป้ายกำกับ (Eyebrow / Metadata)
5. **Micro-Interactions**: Hover lift, Border highlight, Smooth transition (`duration-200 ease-out`), Modal/Drawer animation

### 2.3 Matte Gray Re-Skinning (แปลงสไตล์เข้าธีมสีเทาด้าน)
**กฎเหล็ก**: ห้ามนำชุดสีฉูดฉาดของเว็บต้นทางมาทับธีมของโปรเจกต์ เว้นแต่ผู้ใช้สั่งเปลี่ยนธีมโดยตรง
- Map สีพื้นหลังของเว็บต้นทาง -> `bg-matte-canvas` (`#1E2022` หรือ Light Matte `#E5E7EB` ตามโหมดที่เลือก)
- Map สีพื้นผิว Card -> `bg-matte-surface` (`#26292C`) และ `bg-matte-elevated` (`#2F3337`)
- Map เส้นขอบ -> `border-matte-border` (`#3A3F45`) แบบบางคม 1px (ลดเงาฟุ้งแบบ Glossy ให้เป็น Matte Elevation)
- คง **Status Badge Colors** (เขียว = ว่าง, ส้ม = มีคนใช้งานอยู่, แดง = ซ่อมแซม) จาก `src/lib/status-config.ts` เสมอ

### 2.4 Domain & Legal Hygiene (ความปลอดภัยและลิขสิทธิ์)
- **ห้ามคัดลอก** โลโก้, ชื่อแบรนด์, ข้อความโฆษณา, หรือรูปภาพมีลิขสิทธิ์จากเว็บต้นทาง
- แทนที่ด้วยข้อมูลของ **วิทยาลัยการอาชีพกันตัง** (รถตู้, Honda Wave, Honda, Toyota) และใช้ไอคอนจาก `lucide-react` เท่านั้น

### 2.5 แสดงตารางเปรียบเทียบสั้น ๆ ก่อนลงมือ (เมื่อ Clone จากเว็บ)
สรุปสั้น ๆ 3–5 บรรทัดว่า:
- ถอดแบบ Layout / Card / Navigation อะไรมาจากเว็บอ้างอิง
- ปรับเข้าธีมสีเทาด้าน (Matte Gray) อย่างไร
- จะแก้ไขไฟล์ใดบ้าง

---

## ขั้นตอนที่ 3: มาตรฐาน UI/UX ภาษาไทยและการแสดงผล

- **Typography**: ใช้ `IBM Plex Sans Thai` คู่กับ `Inter`
- **ห้ามสระ/วรรณยุกต์ขาด**: ห้ามใช้ `leading-none` คู่กับ `overflow-hidden` กับข้อความภาษาไทย ให้ใช้ `leading-relaxed` หรือ `leading-normal` เสมอ
- **ตัวเลขนิ่งไม่ขยับ**: ใส่คลาส `tabular-nums` ให้ทะเบียนรถ, เวลาจอง, เลขไมล์, และตัวเลข KPI ทุกจุด
- **Touch Target**: ปุ่มและแถบสลับสถานะบนมือถือต้องมีขนาดไม่ต่ำกว่า `44x44px`
- **Empty & Loading States**: ทุกตารางและรายการรถต้องมี Skeleton Loading และ Empty State ภาษาไทยที่ชัดเจน

---

## ขั้นตอนที่ 4: Verification Checklist (ตรวจงานก่อนส่งทุกครั้ง)

- [ ] อ่านและยึดตาม `context.md` และ `ui-ux-design-system.md` ครบถ้วน
- [ ] หน้าผู้ใช้งาน (`/`) และระบบหลังบ้าน (`/admin`) แยก Layout และสิทธิ์การใช้งานชัดเจน
- [ ] ระบบหลังบ้านแยกเมนูจัดการ **รถยนต์** (`/admin/vehicles/cars`) และ **รถมอเตอร์ไซค์** (`/admin/vehicles/motorcycles`) ชัดเจน
- [ ] สีสถานะรถทั้ง 3 สถานะ (เขียว / ส้ม / แดง) อ่านง่าย มีคอนทราสต์ชัดเจนบนพื้นสีเทาด้าน และดึงจาก `src/lib/status-config.ts`
- [ ] ตัวอักษรภาษาไทยไม่มีวรรณยุกต์ถูกตัด และตัวเลขใช้ `tabular-nums`
- [ ] ตรวจสอบการ Build / TypeScript ไม่มี Error
