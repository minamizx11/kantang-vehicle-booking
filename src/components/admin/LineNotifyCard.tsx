'use client';

import { useState } from 'react';
import { BellRing, CheckCircle2, Send, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { toneStyle } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { BOOKING_STATUS_CONFIG, VEHICLE_STATUS_CONFIG } from '@/lib/status-config';
import { cn } from '@/lib/utils';

export function LineNotifyCard({
  configured,
  className,
}: {
  configured: boolean;
  className?: string;
}) {
  const { showToast } = useToast();
  const [testing, setTesting] = useState(false);

  async function handleTest() {
    if (testing) return;
    setTesting(true);
    try {
      const response = await fetch('/api/notifications/line/test', { method: 'POST' });
      const data = (await response.json().catch(() => null)) as
        | { sent?: boolean; message?: string; error?: string }
        | null;

      if (!response.ok || !data?.sent) {
        showToast(data?.error ?? 'ไม่สามารถส่งแจ้งเตือนทดสอบไปยัง LINE ได้', 'error');
        return;
      }
      showToast(data.message ?? 'ส่งข้อความ Flex ทดสอบไปยัง LINE เรียบร้อยแล้ว', 'success');
    } catch {
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setTesting(false);
    }
  }

  return (
    <div
      className={cn(
        'matte-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
          style={
            configured
              ? toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)
              : toneStyle(BOOKING_STATUS_CONFIG.CANCELLED)
          }
        >
          <BellRing className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold leading-normal text-matte-text-primary">
              การแจ้งเตือน LINE Messaging API (Flex Message)
            </p>
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
              style={
                configured
                  ? toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)
                  : toneStyle(BOOKING_STATUS_CONFIG.CANCELLED)
              }
            >
              {configured ? (
                <>
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ตั้งค่าพร้อมใช้งาน
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                  ยังไม่ได้ตั้งค่า Token
                </>
              )}
            </span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
            {configured
              ? 'แจ้งเตือนอัตโนมัติเมื่อมีคำขอจองใหม่, อนุมัติ/ปฏิเสธ, ออกรถ/คืนรถ และเมื่อรถเลยรอบเช็คระยะ'
              : 'กรุณาตั้งค่า LINE_CHANNEL_ACCESS_TOKEN และ LINE_ADMIN_TARGET_ID ในไฟล์ .env (ระบบทำงานปกติแม้ยังไม่ตั้งค่า)'}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <Button
          variant="outline"
          size="sm"
          loading={testing}
          disabled={!configured || testing}
          onClick={handleTest}
          className="h-10 px-4"
        >
          {!testing ? <Send className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          ทดสอบส่งแจ้งเตือน LINE
        </Button>
      </div>
    </div>
  );
}
