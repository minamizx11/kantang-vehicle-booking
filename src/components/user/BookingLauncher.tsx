'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarClock, CalendarPlus, ShieldAlert, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { toneStyle } from '@/components/ui/StatusBadge';
import { BOOKING_STATUS_CONFIG, VEHICLE_STATUS_CONFIG } from '@/lib/status-config';
import type { BookingContact, BookingPolicyView, BookingView, VehicleView } from '@/lib/types';
import { BookingModal } from './BookingModal';

export function BookingLauncher({
  vehicle,
  contact,
  policy,
  existingBookings = [],
  autoOpen = false,
  className,
}: {
  vehicle: VehicleView;
  contact?: BookingContact | null;
  policy?: BookingPolicyView | null;
  existingBookings?: BookingView[];
  autoOpen?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const isStudentBlockedCar = Boolean(
    contact?.userType === 'STUDENT' &&
      policy &&
      !policy.studentCanBookCar &&
      vehicle.group === 'CAR',
  );
  const [open, setOpen] = useState(autoOpen && !isStudentBlockedCar);
  const isMaintenance = vehicle.status === 'MAINTENANCE';
  const isAvailable = vehicle.status === 'AVAILABLE';
  const tone = VEHICLE_STATUS_CONFIG[vehicle.status];

  function handleClose() {
    setOpen(false);
    if (typeof window !== 'undefined' && window.location.search.includes('book=1')) {
      router.replace(`/vehicles/${vehicle.id}`, { scroll: false });
    }
  }

  if (isMaintenance) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border px-5 text-sm font-medium leading-normal opacity-90"
        style={toneStyle(tone)}
      >
        <Wrench className="h-4 w-4" aria-hidden="true" />
        งดให้บริการ (ซ่อมแซม)
      </button>
    );
  }

  if (isStudentBlockedCar) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed"
        style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          นโยบายปัจจุบันยังไม่อนุญาตให้นักเรียน/นักศึกษาจองรถยนต์ส่วนกลางได้
          กรุณาจองรถมอเตอร์ไซค์หรือให้ครูผู้รับผิดชอบเป็นผู้ดำเนินการจอง
        </p>
      </div>
    );
  }

  return (
    <>
      <Button
        variant={isAvailable ? 'primary' : 'outline'}
        size="lg"
        onClick={() => setOpen(true)}
        className={className ?? 'w-full'}
        aria-haspopup="dialog"
      >
        {isAvailable ? (
          <>
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            จองรถคันนี้
          </>
        ) : (
          <>
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            ดูเวลาว่าง / จองล่วงหน้า
          </>
        )}
      </Button>
      <BookingModal
        open={open}
        onClose={handleClose}
        vehicle={vehicle}
        contact={contact}
        policy={policy}
        existingBookings={existingBookings}
      />
    </>
  );
}
