/** สร้างลิงก์ Google Calendar และไฟล์ .ics สำหรับนัดหมายการใช้รถ */

export interface CalendarBookingInput {
  bookingCode: string;
  destination: string;
  purpose?: string | null;
  requesterName?: string | null;
  department?: string | null;
  vehicleName?: string | null;
  plateNumber?: string | null;
  driverName?: string | null;
  startTime: string | Date;
  endTime: string | Date;
}

function toIcsUtc(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function buildTitleAndDescription(booking: CalendarBookingInput): {
  title: string;
  description: string;
} {
  const vehicleLabel = booking.vehicleName
    ? `${booking.vehicleName}${booking.plateNumber ? ` (${booking.plateNumber})` : ''}`
    : 'รถส่วนกลาง';
  const title = `ใช้รถ ${vehicleLabel} · ${booking.destination}`;
  const lines = [
    `เลขที่ใบจอง: ${booking.bookingCode}`,
    `ยานพาหนะ: ${vehicleLabel}`,
    `จุดหมาย: ${booking.destination}`,
    booking.purpose ? `ภารกิจ: ${booking.purpose}` : null,
    booking.requesterName
      ? `ผู้ขอใช้: ${booking.requesterName}${booking.department ? ` (${booking.department})` : ''}`
      : null,
    booking.driverName ? `พนักงานขับรถ: ${booking.driverName}` : null,
    'ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE)',
  ].filter(Boolean);
  return { title, description: lines.join('\n') };
}

export function buildGoogleCalendarUrl(booking: CalendarBookingInput): string {
  const { title, description } = buildTitleAndDescription(booking);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toIcsUtc(booking.startTime)}/${toIcsUtc(booking.endTime)}`,
    location: booking.destination,
    details: description,
    ctz: 'Asia/Bangkok',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildBookingIcsContent(booking: CalendarBookingInput): string {
  const { title, description } = buildTitleAndDescription(booking);
  const nowStamp = toIcsUtc(new Date());
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KICE Vehicle Booking//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.bookingCode}@kice-vehicle-booking`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toIcsUtc(booking.startTime)}`,
    `DTEND:${toIcsUtc(booking.endTime)}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `LOCATION:${escapeIcsText(booking.destination)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadBookingIcs(booking: CalendarBookingInput): void {
  const content = buildBookingIcsContent(booking);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${booking.bookingCode}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
