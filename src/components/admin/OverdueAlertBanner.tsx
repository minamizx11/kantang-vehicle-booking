'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, BellRing, Clock3, ExternalLink, Phone, Send } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { toneStyle } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/date';
import { SERVICE_ALERT_CONFIG } from '@/lib/status-config';
import type { BookingView } from '@/lib/types';

function formatOverdueLabel(endTimeIso: string): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(endTimeIso).getTime()) / 60_000));
  const days = Math.floor(diffMin / (60 * 24));
  const hours = Math.floor((diffMin % (60 * 24)) / 60);
  const mins = diffMin % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} วัน`);
  if (hours > 0) parts.push(`${hours} ชม.`);
  if (days === 0 && mins > 0) parts.push(`${mins} นาที`);
  return parts.length > 0 ? parts.join(' ') : '1 นาที';
}

export function OverdueAlertBanner({
  overdueBookings,
  showManageLink = false,
}: {
  overdueBookings: BookingView[];
  showManageLink?: boolean;
}) {
  const { showToast } = useToast();
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  if (overdueBookings.length === 0) return null;

  const tone = SERVICE_ALERT_CONFIG.OVERDUE;

  async function handleSendLine(booking: BookingView) {
    if (sendingId) return;
    setSendingId(booking.id);
    try {
      const response = await fetch('/api/notifications/line/overdue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; skipped?: boolean; message?: string; error?: string }
        | null;

      if (!response.ok || !data?.ok) {
        showToast(
          data?.error ?? 'ไม่สามารถส่ง LINE แจ้งเตือนได้ กรุณาตรวจสอบการตั้งค่า LINE',
          data?.skipped ? 'info' : 'error',
        );
        return;
      }

      setSentIds((prev) => ({ ...prev, [booking.id]: true }));
      showToast(data.message ?? `ส่ง LINE แจ้งเตือน ${booking.bookingCode} เรียบร้อยแล้ว`, 'success');
    } catch {
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setSendingId(null);
    }
  }

  return (
    <section
      aria-label="แจ้งเตือนรถเลยกำหนดคืน"
      className="mb-5 overflow-hidden rounded-2xl border p-4 sm:p-5"
      style={toneStyle(tone)}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-current/25 bg-black/15"
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold leading-normal sm:text-base">
              พบรถเลยกำหนดคืน {overdueBookings.length} รายการ
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed opacity-90">
              รายการที่อยู่ในสถานะกำลังใช้งาน (IN_PROGRESS) และเลยเวลาสิ้นสุดที่กำหนดแล้ว สามารถกดส่ง LINE เตือนได้ทันที
            </p>
          </div>
        </div>
        {showManageLink ? (
          <Link
            href="/admin/bookings"
            className={buttonStyles({
              variant: 'outline',
              size: 'sm',
              className: 'shrink-0 border-current/30 bg-black/15 text-current hover:bg-black/25',
            })}
          >
            จัดการรับคืนรถ
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <ul className="mt-3.5 grid gap-2.5 lg:grid-cols-2">
        {overdueBookings.map((booking) => {
          const isSending = sendingId === booking.id;
          const isSent = Boolean(sentIds[booking.id]);
          return (
            <li
              key={booking.id}
              className="flex flex-col gap-3 rounded-xl border border-current/20 bg-black/20 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-inter text-xs font-semibold tabular-nums">
                    {booking.bookingCode}
                  </span>
                  <span className="rounded-full border border-current/30 bg-black/20 px-2 py-0.5 text-[11px] font-medium tabular-nums">
                    เลยกำหนด {formatOverdueLabel(booking.endTime)}
                  </span>
                </div>
                <p className="truncate text-sm font-semibold">
                  {booking.vehicle?.name ?? 'รถส่วนกลาง'}
                  {booking.vehicle?.plateNumber ? (
                    <span className="ml-1.5 text-xs font-normal opacity-90">
                      ({booking.vehicle.plateNumber})
                    </span>
                  ) : null}
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-90">
                  <span>{booking.requesterName}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {booking.phone}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock3 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    กำหนดคืน {formatDateTime(booking.endTime)}
                  </span>
                </p>
              </div>
              <div className="shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={isSending}
                  disabled={Boolean(sendingId)}
                  onClick={() => handleSendLine(booking)}
                  className="w-full border-current/35 bg-black/25 text-current hover:bg-black/40 sm:w-auto"
                >
                  {isSent ? (
                    <>
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      ส่งเตือนอีกครั้ง
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      ส่ง LINE เตือน
                    </>
                  )}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
