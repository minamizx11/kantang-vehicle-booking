/** รวมคลาสแบบง่าย ๆ โดยไม่ต้องเพิ่ม Dependency */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** ซ่อนเบอร์โทรบางส่วนสำหรับการแสดงผล */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${digits.slice(0, 3)}-•••-${digits.slice(-4)}`;
}

/** ตรวจสอบ URL รูปภาพที่ยอมรับได้ (relative path หรือ http/https) */
export function isAllowedImageUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  return /^https?:\/\/[^\s]+$/i.test(v);
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'K';
  return trimmed.slice(0, 2).toUpperCase();
}

/** หน่วงเวลาเล็กน้อยสำหรับ debounce */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, delay: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
