'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Ban } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { toneStyle } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { BOOKING_STATUS_CONFIG } from '@/lib/status-config';
import type { BookingStatus, BookingView } from '@/lib/types';
import { cn } from '@/lib/utils';

export function BookingCancelControl({
  bookingCode,
  phone,
  status,
}: {
  bookingCode: string;
  phone: string;
  status: BookingStatus;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState(phone);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPhoneInput(phone);
      setError(null);
      setSubmitting(false);
    }
  }, [open, phone]);

  const canCancel = status === 'PENDING' || status === 'APPROVED';
  if (!canCancel) return null;

  const dangerTone = BOOKING_STATUS_CONFIG.REJECTED;

  async function handleCancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 9) {
      setError('กรุณากรอกเบอร์โทรศัพท์ที่ใช้จองให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingCode, phone: phoneInput.trim() }),
      });
      const data = (await response.json().catch(() => null)) as
        | { booking?: BookingView; error?: string }
        | null;
      if (!response.ok || !data?.booking) {
        setError(data?.error ?? 'ไม่สามารถยกเลิกคำขอได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      setOpen(false);
      showToast(`ยกเลิกคำขอจอง ${bookingCode} เรียบร้อยแล้ว`, 'success');
      router.refresh();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} style={toneStyle(dangerTone)}>
        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
        ยกเลิกคำขอ
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="ยืนยันการยกเลิกคำขอจอง"
        description={`คำขอ ${bookingCode} จะถูกยกเลิกและคืนช่วงเวลาให้ผู้อื่นสามารถจองได้`}
        size="sm"
        preventClose={submitting}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              ไม่ยกเลิก
            </Button>
            <Button
              type="submit"
              form="cancel-booking-form"
              loading={submitting}
              variant="outline"
              style={toneStyle(dangerTone)}
            >
              ยืนยันการยกเลิก
            </Button>
          </>
        }
      >
        <form id="cancel-booking-form" onSubmit={handleCancel} noValidate className="space-y-4">
          <div className="rounded-xl border border-matte-border bg-matte-elevated px-4 py-3 text-sm leading-relaxed text-matte-text-secondary">
            เพื่อความปลอดภัย กรุณายืนยันเบอร์โทรศัพท์ที่ใช้ตอนจอง
            <span className="mt-1 block font-medium tabular-nums text-matte-text-primary">{bookingCode}</span>
          </div>
          <div>
            <label htmlFor="cancel-phone" className="label-base">
              เบอร์โทรศัพท์ที่ใช้จอง
            </label>
            <input
              id="cancel-phone"
              type="tel"
              inputMode="tel"
              value={phoneInput}
              onChange={(event) => {
                setPhoneInput(event.target.value);
                if (error) setError(null);
              }}
              className={cn('input-base tabular-nums', error && 'border-[#EF4444]')}
              aria-invalid={Boolean(error)}
              maxLength={15}
            />
          </div>
          {error ? (
            <p role="alert" className="flex items-start gap-2 text-sm leading-relaxed text-[#F87171]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </form>
      </Modal>
    </>
  );
}
