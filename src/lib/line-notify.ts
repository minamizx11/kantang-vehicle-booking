// ระบบแจ้งเตือนผ่าน LINE Messaging API (Flex Message) — โทนสี Matte Gray + สีสถานะจาก status-config.ts
// Graceful Fallback: หากไม่ได้ตั้งค่า Token หรือ Target ID จะข้ามอย่างเงียบและไม่กระทบการทำงานหลัก

import { formatCurrency, formatDateTime, formatDateTimeRange, formatNumber } from './date';
import {
  BOOKING_STATUS_CONFIG,
  FUEL_LEVEL_CONFIG,
  getVehicleServiceStatus,
  SERVICE_ALERT_CONFIG,
  VEHICLE_STATUS_CONFIG,
} from './status-config';
import { USER_TYPE_CONFIG } from './user-config';
import type { BookingStatus, BookingView, FuelLevel, UserType, VehicleView } from './types';

const LINE_PUSH_ENDPOINT = 'https://api.line.me/v2/bot/message/push';
const REQUEST_TIMEOUT_MS = 6000;

export interface LineConfigStatus {
  configured: boolean;
  hasToken: boolean;
  hasTargetId: boolean;
  appUrl: string;
}

export interface LineSendResult {
  ok: boolean;
  skipped?: boolean;
  status?: number;
  error?: string;
}

export function getLineConfigStatus(): LineConfigStatus {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() ?? '';
  const targetId = process.env.LINE_ADMIN_TARGET_ID?.trim() ?? '';
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000').replace(
    /\/+$/,
    '',
  );
  return {
    configured: Boolean(token && targetId),
    hasToken: Boolean(token),
    hasTargetId: Boolean(targetId),
    appUrl,
  };
}

function buildInfoRow(label: string, value: string) {
  return {
    type: 'box',
    layout: 'baseline',
    spacing: 'sm',
    contents: [
      {
        type: 'text',
        text: label,
        color: '#A1A8B3',
        size: 'xs',
        flex: 3,
      },
      {
        type: 'text',
        text: value || '—',
        color: '#F3F4F6',
        size: 'xs',
        wrap: true,
        flex: 5,
      },
    ],
  };
}

function buildMatteFlexBubble(params: {
  accentColor: string;
  badgeText: string;
  title: string;
  subtitle?: string;
  rows: Array<{ label: string; value: string }>;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const bubble: Record<string, unknown> = {
    type: 'bubble',
    size: 'mega',
    styles: {
      header: { backgroundColor: '#25282C' },
      body: { backgroundColor: '#1C1E21' },
      footer: { backgroundColor: '#25282C' },
    },
    header: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '16px',
      contents: [
        {
          type: 'box',
          layout: 'horizontal',
          spacing: 'sm',
          alignItems: 'center',
          contents: [
            {
              type: 'box',
              layout: 'vertical',
              width: '8px',
              height: '8px',
              cornerRadius: '4px',
              backgroundColor: params.accentColor,
              contents: [],
            },
            {
              type: 'text',
              text: params.badgeText,
              color: params.accentColor,
              size: 'xs',
              weight: 'bold',
            },
          ],
        },
        {
          type: 'text',
          text: params.title,
          color: '#F3F4F6',
          size: 'md',
          weight: 'bold',
          wrap: true,
          margin: 'sm',
        },
        ...(params.subtitle
          ? [
              {
                type: 'text',
                text: params.subtitle,
                color: '#A1A8B3',
                size: 'xs',
                wrap: true,
                margin: 'xs',
              },
            ]
          : []),
      ],
    },
    body: {
      type: 'box',
      layout: 'vertical',
      spacing: 'sm',
      paddingAll: '16px',
      contents: params.rows.map((r) => buildInfoRow(r.label, r.value)),
    },
  };

  if (params.ctaLabel && params.ctaUrl) {
    bubble.footer = {
      type: 'box',
      layout: 'vertical',
      paddingAll: '12px',
      contents: [
        {
          type: 'button',
          style: 'secondary',
          color: '#D1D5DB',
          height: 'sm',
          action: {
            type: 'uri',
            label: params.ctaLabel,
            uri: params.ctaUrl,
          },
        },
      ],
    };
  }

  return bubble;
}

/** ส่ง Push Message แบบ Flex ไปยัง LINE Messaging API พร้อม timeout และ graceful fallback */
export async function sendLineFlexMessage(
  altText: string,
  contents: Record<string, unknown>,
): Promise<LineSendResult> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() ?? '';
  const targetId = process.env.LINE_ADMIN_TARGET_ID?.trim() ?? '';

  if (!token || !targetId) {
    console.info(
      '[LINE Notify] ข้ามการส่งแจ้งเตือน: ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN หรือ LINE_ADMIN_TARGET_ID',
    );
    return { ok: false, skipped: true, error: 'NOT_CONFIGURED' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(LINE_PUSH_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: targetId,
        messages: [
          {
            type: 'flex',
            altText: altText.slice(0, 400),
            contents,
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      console.warn(`[LINE Notify] ส่งไม่สำเร็จ (${response.status}):`, text.slice(0, 300));
      return {
        ok: false,
        status: response.status,
        error: `LINE API ตอบกลับสถานะ ${response.status}`,
      };
    }

    return { ok: true, status: response.status };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.warn('[LINE Notify] เกิดข้อผิดพลาดในการเชื่อมต่อ LINE API:', message);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}

/** 1) แจ้งเตือนเมื่อมีคำขอจองรถใหม่ */
export async function notifyBookingCreated(booking: BookingView): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const userTypeLabel = booking.userType
    ? USER_TYPE_CONFIG[booking.userType as UserType]?.shortLabel ?? booking.userType
    : 'ผู้ใช้งาน';
  const vehicleText = booking.vehicle
    ? `${booking.vehicle.name} (${booking.vehicle.plateNumber})`
    : booking.vehicleId;

  const bubble = buildMatteFlexBubble({
    accentColor: BOOKING_STATUS_CONFIG.PENDING.color,
    badgeText: 'คำขอจองรถใหม่ · รออนุมัติ',
    title: `${booking.bookingCode} · ${vehicleText}`,
    subtitle: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE)',
    rows: [
      { label: 'ผู้ขอใช้', value: `${booking.requesterName} (${userTypeLabel})` },
      { label: 'แผนก/ฝ่าย', value: booking.department || '—' },
      { label: 'วันเวลา', value: formatDateTimeRange(booking.startTime, booking.endTime) },
      { label: 'จุดหมาย', value: booking.destination },
      { label: 'คนขับรถ', value: booking.needDriver ? 'ต้องการพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง' },
    ],
    ctaLabel: 'เปิดหน้าอนุมัติคำขอ',
    ctaUrl: `${appUrl}/admin/bookings`,
  });

  return sendLineFlexMessage(
    `คำขอจองรถใหม่ ${booking.bookingCode} — ${booking.requesterName} (${vehicleText})`,
    bubble,
  );
}

/** 2) แจ้งเตือนเมื่ออนุมัติหรือปฏิเสธคำขอจอง */
export async function notifyBookingDecision(booking: BookingView): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const tone = BOOKING_STATUS_CONFIG[booking.status as BookingStatus] ?? BOOKING_STATUS_CONFIG.APPROVED;
  const vehicleText = booking.vehicle
    ? `${booking.vehicle.name} (${booking.vehicle.plateNumber})`
    : booking.vehicleId;

  const rows: Array<{ label: string; value: string }> = [
    { label: 'ผู้ขอใช้', value: `${booking.requesterName} (${booking.department || '—'})` },
    { label: 'รถ / ทะเบียน', value: vehicleText },
    { label: 'ช่วงเวลา', value: formatDateTimeRange(booking.startTime, booking.endTime) },
    { label: 'จุดหมาย', value: booking.destination },
  ];

  if (booking.driver) {
    rows.push({
      label: 'พนักงานขับรถ',
      value: `${booking.driver.fullName} (${booking.driver.phone})`,
    });
  }
  if (booking.adminNote) {
    rows.push({ label: 'หมายเหตุ', value: booking.adminNote });
  }

  const bubble = buildMatteFlexBubble({
    accentColor: tone.color,
    badgeText: `อัปเดตสถานะ · ${tone.label}`,
    title: `${booking.bookingCode} · ${tone.label}`,
    subtitle: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE)',
    rows,
    ctaLabel: 'เปิดใบขออนุญาตใช้รถ (A4)',
    ctaUrl: `${appUrl}/bookings/${booking.id}/print`,
  });

  return sendLineFlexMessage(
    `${tone.label} ${booking.bookingCode} — ${booking.requesterName}`,
    bubble,
  );
}

/** 3) แจ้งเตือนเมื่อปล่อยรถ (Check-out) หรือรับคืนรถ (Check-in) */
export async function notifyBookingTripUpdate(
  booking: BookingView,
  phase: 'checkout' | 'checkin',
): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const isCheckout = phase === 'checkout';
  const accentColor = isCheckout
    ? VEHICLE_STATUS_CONFIG.IN_USE.color
    : VEHICLE_STATUS_CONFIG.AVAILABLE.color;
  const badgeText = isCheckout ? 'บันทึกออกรถ (Check-out)' : 'บันทึกรับคืนรถ (Check-in)';
  const vehicleText = booking.vehicle
    ? `${booking.vehicle.name} (${booking.vehicle.plateNumber})`
    : booking.vehicleId;

  const checkoutFuel = booking.checkoutFuelLevel
    ? FUEL_LEVEL_CONFIG[booking.checkoutFuelLevel as FuelLevel]?.shortLabel
    : '—';
  const checkinFuel = booking.checkinFuelLevel
    ? FUEL_LEVEL_CONFIG[booking.checkinFuelLevel as FuelLevel]?.shortLabel
    : '—';

  const rows: Array<{ label: string; value: string }> = [
    { label: 'รถ / ทะเบียน', value: vehicleText },
    { label: 'ผู้ขอใช้', value: booking.requesterName },
  ];

  if (isCheckout) {
    rows.push({
      label: 'เลขไมล์ก่อนออก',
      value: booking.startMileage !== null ? `${formatNumber(booking.startMileage)} กม.` : '—',
    });
    rows.push({ label: 'ระดับน้ำมัน', value: checkoutFuel });
    if (booking.checkoutNote) {
      rows.push({ label: 'สภาพรถก่อนออก', value: booking.checkoutNote });
    }
  } else {
    rows.push({
      label: 'เลขไมล์ออก–กลับ',
      value: `${booking.startMileage !== null ? formatNumber(booking.startMileage) : '—'} → ${
        booking.endMileage !== null ? formatNumber(booking.endMileage) : '—'
      } กม.`,
    });
    rows.push({
      label: 'ระยะทางรวม',
      value: booking.distanceKm !== null ? `${formatNumber(booking.distanceKm)} กม.` : '—',
    });
    rows.push({ label: 'น้ำมัน (ออก/คืน)', value: `${checkoutFuel} / ${checkinFuel}` });
    rows.push({ label: 'ค่าน้ำมัน', value: formatCurrency(booking.fuelCost) });
    if (booking.checkinNote) {
      rows.push({ label: 'สภาพรถตอนคืน', value: booking.checkinNote });
    }
  }

  const bubble = buildMatteFlexBubble({
    accentColor,
    badgeText,
    title: `${booking.bookingCode} · ${isCheckout ? 'กำลังใช้งาน' : 'คืนรถเรียบร้อย'}`,
    subtitle: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE)',
    rows,
    ctaLabel: 'ดูรายละเอียดในหลังบ้าน',
    ctaUrl: `${appUrl}/admin/bookings`,
  });

  return sendLineFlexMessage(`${badgeText} ${booking.bookingCode} — ${vehicleText}`, bubble);
}

/** 4) แจ้งเตือนเมื่อรถวิ่งถึงหรือเลยรอบเช็คระยะ (OVERDUE) */
export async function notifyVehicleServiceOverdue(vehicle: VehicleView): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const info = getVehicleServiceStatus(vehicle);
  if (info.status !== 'OVERDUE') {
    return { ok: true, skipped: true };
  }

  const overdueKm = Math.abs(info.kmRemaining);
  const bubble = buildMatteFlexBubble({
    accentColor: SERVICE_ALERT_CONFIG.OVERDUE.color,
    badgeText: 'แจ้งเตือนรถเลยรอบเช็คระยะ (OVERDUE)',
    title: `${vehicle.name} (${vehicle.plateNumber})`,
    subtitle: `รหัสรถ ${vehicle.code} · วิทยาลัยการอาชีพกันตัง`,
    rows: [
      { label: 'เลขไมล์ปัจจุบัน', value: `${formatNumber(vehicle.mileage)} กม.` },
      { label: 'กำหนดเช็คระยะ', value: `${formatNumber(info.nextServiceMileage)} กม.` },
      { label: 'เกินกำหนดแล้ว', value: `${formatNumber(overdueKm)} กม.` },
      { label: 'รอบเช็คมาตรฐาน', value: `ทุก ${formatNumber(vehicle.serviceIntervalKm)} กม.` },
    ],
    ctaLabel: 'เปิดใบแจ้งซ่อม / เช็คระยะ',
    ctaUrl: `${appUrl}/admin/maintenance?vehicleId=${vehicle.id}`,
  });

  return sendLineFlexMessage(
    `แจ้งเตือนรถเลยรอบเช็คระยะ: ${vehicle.name} (${vehicle.plateNumber}) เกิน ${formatNumber(overdueKm)} กม.`,
    bubble,
  );
}

/** ส่งข้อความ Flex ทดสอบจากหน้า Admin Dashboard */
export async function sendLineTestNotification(adminName: string): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const bubble = buildMatteFlexBubble({
    accentColor: VEHICLE_STATUS_CONFIG.AVAILABLE.color,
    badgeText: 'ทดสอบการเชื่อมต่อ LINE Messaging API',
    title: 'ระบบแจ้งเตือน KICE Vehicle Booking พร้อมใช้งาน',
    subtitle: 'วิทยาลัยการอาชีพกันตัง',
    rows: [
      { label: 'ผู้ทดสอบ', value: adminName },
      { label: 'เวลาที่ส่ง', value: formatDateTime(new Date()) },
      { label: 'สถานะระบบ', value: 'เชื่อมต่อสำเร็จ (Flex Message)' },
    ],
    ctaLabel: 'เปิดหน้าแดชบอร์ดผู้ดูแล',
    ctaUrl: `${appUrl}/admin`,
  });

  return sendLineFlexMessage('ทดสอบการแจ้งเตือนจากระบบจองรถ วิทยาลัยการอาชีพกันตัง', bubble);
}

/** 5) แจ้งเตือนรถเลยกำหนดคืน (Overdue Return) แบบกดส่ง 1 คลิกจากหลังบ้าน */
export async function notifyBookingOverdue(
  booking: BookingView,
  overdueText: string,
): Promise<LineSendResult> {
  const { appUrl } = getLineConfigStatus();
  const vehicleText = booking.vehicle
    ? `${booking.vehicle.name} (${booking.vehicle.plateNumber})`
    : booking.vehicleId;

  const rows: Array<{ label: string; value: string }> = [
    { label: 'รถ / ทะเบียน', value: vehicleText },
    { label: 'ผู้ขอใช้รถ', value: `${booking.requesterName} (${booking.phone})` },
    { label: 'แผนก / ฝ่าย', value: booking.department || '—' },
    { label: 'จุดหมาย', value: booking.destination },
    { label: 'กำหนดคืนเดิม', value: formatDateTime(booking.endTime) },
    { label: 'เกินกำหนดแล้ว', value: overdueText },
  ];

  if (booking.driver) {
    rows.push({
      label: 'พนักงานขับรถ',
      value: `${booking.driver.fullName} (${booking.driver.phone})`,
    });
  }

  const bubble = buildMatteFlexBubble({
    accentColor: SERVICE_ALERT_CONFIG.OVERDUE.color,
    badgeText: 'แจ้งเตือนรถเลยกำหนดคืน (OVERDUE)',
    title: `${booking.bookingCode} · เลยกำหนดคืนรถ`,
    subtitle: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง (KICE)',
    rows,
    ctaLabel: 'เปิดหน้ารับคืนรถ (Check-in)',
    ctaUrl: `${appUrl}/admin/bookings`,
  });

  return sendLineFlexMessage(
    `แจ้งเตือนเลยกำหนดคืนรถ ${booking.bookingCode} (${vehicleText}) เกินกำหนด ${overdueText}`,
    bubble,
  );
}
