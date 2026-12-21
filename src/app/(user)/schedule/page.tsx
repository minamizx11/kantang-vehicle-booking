import type { Metadata } from 'next';
import { CalendarDays } from 'lucide-react';
import { ScheduleBoard } from '@/components/user/ScheduleBoard';
import { PageHeader } from '@/components/ui/PageHeader';
import { todayKey } from '@/lib/date';

export const metadata: Metadata = {
  title: 'ตารางการใช้รถ',
  description: 'ตรวจสอบตารางการใช้รถรายวันและรายสัปดาห์ของวิทยาลัยการอาชีพกันตัง',
};

export const dynamic = 'force-dynamic';

export default function SchedulePage() {
  const today = todayKey();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeader
        eyebrow="Booking Schedule"
        icon={CalendarDays}
        title="ตารางการใช้รถ"
        description="ตรวจสอบภาพรวมว่ารถแต่ละคันว่างหรือถูกจองในช่วงเวลาใด เลือกดูแบบรายสัปดาห์หรือรายวัน และกรองเฉพาะรถยนต์หรือรถมอเตอร์ไซค์ได้"
      />
      <ScheduleBoard initialStart={today} today={today} />
    </div>
  );
}
