// ตัวช่วยจัดการวันและเวลาแบบกำหนดโซนเวลาไทย (Asia/Bangkok, UTC+07:00) แบบตายตัว
// เลือกคำนวณเองแทน Intl เพื่อให้ผลลัพธ์ตรงกันทั้ง Server และ Browser (ไม่มี hydration mismatch)

const OFFSET_MS = 7 * 60 * 60 * 1000;

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

/** วันอาทิตย์ = 0 ... วันเสาร์ = 6 */
export const THAI_WEEKDAYS_FULL = [
  'อาทิตย์',
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
] as const;

export const THAI_WEEKDAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'] as const;

export interface BangkokParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  weekday: number; // 0 = Sunday
}

function toDate(input: Date | string): Date {
  return input instanceof Date ? input : new Date(input);
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** แยกส่วนประกอบวันเวลาตามเวลาไทยจาก Date */
export function getBangkokParts(input: Date | string): BangkokParts {
  const shifted = new Date(toDate(input).getTime() + OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

/** คืนค่า YYYY-MM-DD ของวันนั้นตามเวลาไทย */
export function dateKeyOf(input: Date | string): string {
  const p = getBangkokParts(input);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

/** วันที่ปัจจุบันในไทย รูปแบบ YYYY-MM-DD */
export function todayKey(now: Date = new Date()): string {
  return dateKeyOf(now);
}

/** บวก/ลบจำนวนวันจาก date key (คำนวณแบบปฏิทิน ไม่ขึ้นกับ DST) */
export function addDaysKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** วันจันทร์ของสัปดาห์ที่มี key นี้ */
export function startOfWeekKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const diff = (date.getUTCDay() + 6) % 7; // จันทร์ = 0
  return addDaysKey(key, -diff);
}

/** เวลา 00:00 น. ของวันในประเทศไทย (คืนค่า Date จริงใน UTC) */
export function bangkokDayStart(key: string): Date {
  return new Date(`${key}T00:00:00.000+07:00`);
}

/** สร้าง Date จาก date key + เวลา HH:mm ตามเวลาไทย */
export function bangkokDateTime(dayKey: string, time: string): Date {
  return new Date(`${dayKey}T${time}:00+07:00`);
}

/** แปลงวันที่ในรูปแบบ YYYY-MM-DD เป็น Date ณ เที่ยงวันไทย (ใช้กับ formatter) */
export function dateFromKey(key: string): Date {
  return new Date(`${key}T12:00:00.000+07:00`);
}

/** แปลงค่า datetime-local (YYYY-MM-DDTHH:mm) ที่ตีความว่าเป็นเวลาไทย → ISO UTC */
export function bangkokLocalInputToISO(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** แปลง Date → ค่าเริ่มต้นของ input[type=datetime-local] ตามเวลาไทย */
export function toBangkokLocalInput(input: Date | string): string {
  const p = getBangkokParts(input);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

/** เพิ่มชั่วโมงแล้วปัดเป็นต้นชั่วโมง ถ้าเลยเวลา 16:00 น. ให้เริ่มเป็นวันถัดไป 08:30 น. */
export function defaultBookingStart(now: Date = new Date()): Date {
  const p = getBangkokParts(now);
  if (p.hour >= 16) {
    return bangkokDateTime(addDaysKey(dateKeyOf(now), 1), '08:30');
  }
  const next = new Date(now.getTime() + 60 * 60 * 1000);
  next.setUTCMinutes(0, 0, 0);
  const np = getBangkokParts(next);
  if (np.hour >= 16) {
    return bangkokDateTime(addDaysKey(dateKeyOf(now), 1), '08:30');
  }
  if (np.hour < 8 || (np.hour === 8 && np.minute < 30)) {
    return bangkokDateTime(dateKeyOf(now), '08:30');
  }
  return next;
}

/** ───────────── การจัดรูปแบบข้อความวันที่/เวลาแบบไทย ───────────── */

export type DateStyle = 'short' | 'medium' | 'long' | 'full';

export function formatDate(input: Date | string, style: DateStyle = 'medium'): string {
  const p = getBangkokParts(input);
  const year = p.year + 543;
  if (style === 'long') return `${p.day} ${THAI_MONTHS_FULL[p.month - 1]} ${year}`;
  if (style === 'full') {
    return `วัน${THAI_WEEKDAYS_FULL[p.weekday]}ที่ ${p.day} ${THAI_MONTHS_FULL[p.month - 1]} ${year}`;
  }
  return `${p.day} ${THAI_MONTHS_SHORT[p.month - 1]} ${year}`;
}

export function formatDateKey(key: string, style: DateStyle = 'medium'): string {
  return formatDate(dateFromKey(key), style);
}

/** เวลาแบบ 24 ชั่วโมง เช่น 09:05 */
export function formatTime(input: Date | string): string {
  const p = getBangkokParts(input);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function formatTimeRange(start: Date | string, end: Date | string): string {
  return `${formatTime(start)}–${formatTime(end)} น.`;
}

export function formatDateTime(input: Date | string): string {
  return `${formatDate(input)} · ${formatTime(input)} น.`;
}

export function formatDateTimeRange(start: Date | string, end: Date | string): string {
  const sameDay = dateKeyOf(start) === dateKeyOf(end);
  if (sameDay) {
    return `${formatDate(start)} · ${formatTimeRange(start, end)}`;
  }
  return `${formatDate(start)} ${formatTime(start)} น. – ${formatDate(end)} ${formatTime(end)} น.`;
}

export function weekdayShortOfKey(key: string): string {
  const day = new Date(`${key}T12:00:00.000+07:00`).getUTCDay();
  return THAI_WEEKDAYS_SHORT[day];
}

export function weekdayFullOfKey(key: string): string {
  const day = new Date(`${key}T12:00:00.000+07:00`).getUTCDay();
  return THAI_WEEKDAYS_FULL[day];
}

/** ระยะเวลาแบบอ่านง่าย เช่น "2 ชั่วโมง 30 นาที" */
export function formatDuration(start: Date | string, end: Date | string): string {
  const ms = Math.max(0, toDate(end).getTime() - toDate(start).getTime());
  const totalMinutes = Math.round(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} วัน`);
  if (hours > 0) parts.push(`${hours} ชั่วโมง`);
  if (minutes > 0) parts.push(`${minutes} นาที`);
  return parts.length > 0 ? parts.join(' ') : 'ไม่ถึง 1 นาที';
}

/** จัดรูปแบบตัวเลขแบบมีคอมมา (กำหนดผลลัพธ์แน่นอน) */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)} บาท`;
}

/** ตรวจว่าช่วง [start,end) ทับกับวันของ dayKey หรือไม่ */
export function overlapsDay(start: Date | string, end: Date | string, dayKey: string): boolean {
  const dayStart = bangkokDayStart(dayKey).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  return toDate(start).getTime() < dayEnd && toDate(end).getTime() > dayStart;
}
