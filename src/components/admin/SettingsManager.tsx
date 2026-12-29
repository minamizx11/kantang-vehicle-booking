'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Save, Settings, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/date';
import type { BookingPolicyView } from '@/lib/types';
import { LineNotifyCard } from './LineNotifyCard';

export function SettingsManager({
  initialPolicy,
  lineConfigured,
}: {
  initialPolicy: BookingPolicyView;
  lineConfigured: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [policy, setPolicy] = useState<BookingPolicyView>(initialPolicy);
  const [studentCanBookCar, setStudentCanBookCar] = useState(initialPolicy.studentCanBookCar);
  const [studentRequireAdvisor, setStudentRequireAdvisor] = useState(
    initialPolicy.studentRequireAdvisor,
  );
  const [maxAdvanceBookingDays, setMaxAdvanceBookingDays] = useState(
    String(initialPolicy.maxAdvanceBookingDays),
  );
  const [maxBookingDurationHours, setMaxBookingDurationHours] = useState(
    String(initialPolicy.maxBookingDurationHours),
  );
  const [expiryAlertDays, setExpiryAlertDays] = useState(String(initialPolicy.expiryAlertDays));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const adv = Number(maxAdvanceBookingDays);
    const dur = Number(maxBookingDurationHours);
    const exp = Number(expiryAlertDays);

    if (!Number.isInteger(adv) || adv < 1 || adv > 365) {
      setError('จำนวนวันจองล่วงหน้าต้องเป็นจำนวนเต็มระหว่าง 1–365 วัน');
      return;
    }
    if (!Number.isInteger(dur) || dur < 1 || dur > 720) {
      setError('ระยะเวลาจองต่อเนื่องต้องเป็นจำนวนเต็มระหว่าง 1–720 ชั่วโมง');
      return;
    }
    if (!Number.isInteger(exp) || exp < 1 || exp > 180) {
      setError('แจ้งเตือนเอกสารหมดอายุล่วงหน้าต้องเป็นจำนวนเต็มระหว่าง 1–180 วัน');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch('/api/settings/policy', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCanBookCar,
          studentRequireAdvisor,
          maxAdvanceBookingDays: adv,
          maxBookingDurationHours: dur,
          expiryAlertDays: exp,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { policy?: BookingPolicyView; error?: string }
        | null;

      if (!response.ok || !data?.policy) {
        setError(data?.error ?? 'ไม่สามารถบันทึกการตั้งค่าได้');
        return;
      }

      setPolicy(data.policy);
      showToast('บันทึกกฎสิทธิ์การจองและการตั้งค่าระบบเรียบร้อยแล้ว', 'success');
      router.refresh();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Settings"
        icon={Settings}
        title="ตั้งค่าระบบและกฎสิทธิ์การจอง"
        description="กำหนดนโยบายการจองรถตามกลุ่มผู้ใช้งาน ระยะเวลาจองสูงสุด การแจ้งเตือนเอกสารรถหมดอายุ และการเชื่อมต่อ LINE Messaging API"
      />

      {/* การ์ดตั้งค่ากฎการจอง */}
      <form onSubmit={handleSubmit} className="matte-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-matte-border px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-matte-text-primary">
                นโยบายสิทธิ์การจอง (Booking Policy)
              </h2>
              <p className="mt-0.5 text-xs text-matte-text-secondary">
                มีผลบังคับใช้ทันทีทั้งหน้าฟอร์มจองฝั่งผู้ใช้และ API ฝั่งเซิร์ฟเวอร์
              </p>
            </div>
          </div>
          <span className="text-[11px] tabular-nums text-matte-text-muted">
            อัปเดตล่าสุด: {formatDateTime(policy.updatedAt)}
          </span>
        </div>

        <div className="space-y-5 p-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm text-[#F87171]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          ) : null}

          <div className="space-y-3">
            <label
              htmlFor="policy-student-car"
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-4 transition-colors hover:border-matte-border-hover"
            >
              <input
                id="policy-student-car"
                type="checkbox"
                checked={studentCanBookCar}
                onChange={(event) => setStudentCanBookCar(event.target.checked)}
                disabled={saving}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
              />
              <span>
                <span className="block text-sm font-medium text-matte-text-primary">
                  อนุญาตให้นักเรียน/นักศึกษาจองรถยนต์ส่วนกลางได้ (`CAR`)
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-matte-text-secondary">
                  หากปิดไว้ นักเรียน/นักศึกษาจะจองได้เฉพาะรถมอเตอร์ไซค์ (รถตู้ รถเก๋ง รถกระบะ ต้องให้ครูหรือเจ้าหน้าที่เป็นผู้จอง)
                </span>
              </span>
            </label>

            <label
              htmlFor="policy-student-advisor"
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-4 transition-colors hover:border-matte-border-hover"
            >
              <input
                id="policy-student-advisor"
                type="checkbox"
                checked={studentRequireAdvisor}
                onChange={(event) => setStudentRequireAdvisor(event.target.checked)}
                disabled={saving}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
              />
              <span>
                <span className="block text-sm font-medium text-matte-text-primary">
                  บังคับให้นักเรียน/นักศึกษาระบุชื่อครูที่ปรึกษา / ครูผู้รับรอง
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-matte-text-secondary">
                  เมื่อเปิดไว้ ฟอร์มจองของนักเรียน/นักศึกษาจะบังคับกรอกชื่อครูผู้รับรอง และแสดงชื่อบนใบขออนุญาตใช้รถ A4
                </span>
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="policy-max-advance" className="label-base">
                จองล่วงหน้าได้สูงสุด (วัน)
              </label>
              <input
                id="policy-max-advance"
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={maxAdvanceBookingDays}
                onChange={(event) => setMaxAdvanceBookingDays(event.target.value)}
                disabled={saving}
                className="input-base tabular-nums"
              />
              <p className="mt-1 text-[11px] text-matte-text-muted">ค่าระหว่าง 1–365 วัน</p>
            </div>

            <div>
              <label htmlFor="policy-max-duration" className="label-base">
                จองต่อเนื่องได้สูงสุด (ชั่วโมง)
              </label>
              <input
                id="policy-max-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={720}
                value={maxBookingDurationHours}
                onChange={(event) => setMaxBookingDurationHours(event.target.value)}
                disabled={saving}
                className="input-base tabular-nums"
              />
              <p className="mt-1 text-[11px] text-matte-text-muted">
                เช่น 72 ชม. = 3 วัน (สูงสุด 720 ชม.)
              </p>
            </div>

            <div>
              <label htmlFor="policy-expiry-alert" className="label-base">
                แจ้งเตือนเอกสารหมดอายุล่วงหน้า (วัน)
              </label>
              <input
                id="policy-expiry-alert"
                type="number"
                inputMode="numeric"
                min={1}
                max={180}
                value={expiryAlertDays}
                onChange={(event) => setExpiryAlertDays(event.target.value)}
                disabled={saving}
                className="input-base tabular-nums"
              />
              <p className="mt-1 text-[11px] text-matte-text-muted">
                ใช้คำนวณสถานะ “ใกล้หมดอายุ” ของ พ.ร.บ./ภาษี/ประกัน
              </p>
            </div>
          </div>

          <div className="flex justify-end border-t border-matte-border pt-4">
            <Button type="submit" loading={saving}>
              {!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
              บันทึกการตั้งค่า
            </Button>
          </div>
        </div>
      </form>

      {/* การ์ดสถานะและทดสอบ LINE Notification */}
      <LineNotifyCard configured={lineConfigured} />
    </div>
  );
}
