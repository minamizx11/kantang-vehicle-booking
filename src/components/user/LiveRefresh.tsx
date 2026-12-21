'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const DEFAULT_INTERVAL_MS = 15_000;
const MIN_GAP_MS = 3_000;

/**
 * อัปเดตข้อมูลฝั่งผู้ใช้งานแบบเรียลไทม์ โดยไม่รีเฟรชทั้งหน้า:
 * - ดึงข้อมูลเซิร์ฟเวอร์ใหม่ด้วย router.refresh() ทุก ๆ 15 วินาที (เฉพาะตอนแท็บเปิดอยู่)
 * - ดึงใหม่ทันทีเมื่อผู้ใช้กลับเข้าที่แท็บหรือหน้าต่าง (focus / visibilitychange)
 * ข้อมูลฟอร์มและสถานะฝั่ง Client (Modal, ตัวกรอง) จะไม่ถูกรีเซ็ต
 */
export function LiveRefresh({ intervalMs = DEFAULT_INTERVAL_MS }: { intervalMs?: number }) {
  const router = useRouter();
  const lastRefreshRef = useRef(0);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastRefreshRef.current < MIN_GAP_MS) return;
      lastRefreshRef.current = now;
      router.refresh();
    };

    const timer = window.setInterval(refresh, intervalMs);
    const handleFocus = () => refresh();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs, router]);

  return null;
}
