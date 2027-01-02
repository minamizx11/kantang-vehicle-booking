'use client';

import { CalendarPlus, Download } from 'lucide-react';
import {
  buildGoogleCalendarUrl,
  downloadBookingIcs,
  type CalendarBookingInput,
} from '@/lib/calendar-export';
import { cn } from '@/lib/utils';

interface BookingCalendarButtonsProps {
  booking: CalendarBookingInput;
  compact?: boolean;
  className?: string;
}

export function BookingCalendarButtons({
  booking,
  compact = false,
  className,
}: BookingCalendarButtonsProps) {
  const googleUrl = buildGoogleCalendarUrl(booking);

  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1.5', className)}>
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-xl border border-matte-border bg-matte-elevated font-medium text-matte-text-secondary transition-colors hover:border-matte-border-strong hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
          compact ? 'min-h-[34px] px-2.5 text-[11px]' : 'min-h-[40px] px-3 text-xs',
        )}
        title="เพิ่มรายการจองนี้ลงใน Google Calendar"
      >
        <CalendarPlus className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
        <span>Google Calendar</span>
      </a>
      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 rounded-xl border border-matte-border bg-matte-canvas/70 font-medium text-matte-text-secondary transition-colors hover:border-matte-border-strong hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
          compact ? 'min-h-[34px] px-2.5 text-[11px]' : 'min-h-[40px] px-3 text-xs',
        )}
        title="ดาวน์โหลดไฟล์ปฏิทิน .ics (Apple Calendar / Outlook)"
      >
        <Download className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
        <span>.ics</span>
      </button>
    </div>
  );
}
