import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingConflictMessage,
  findFirstOverlappingBooking,
  hasTimeRangeOverlap,
  type TimeRangeBooking,
} from '../booking-overlap';
import { bangkokDateTime } from '../date';

describe('hasTimeRangeOverlap (boundary cases)', () => {
  const day = '2027-02-10';
  const existingStart = bangkokDateTime(day, '09:00');
  const existingEnd = bangkokDateTime(day, '11:00');

  it('returns false when new booking starts exactly when existing ends (back-to-back)', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '11:00'),
        bangkokDateTime(day, '13:00'),
        existingStart,
        existingEnd,
      ),
      false,
    );
  });

  it('returns false when new booking ends exactly when existing starts (back-to-back)', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '07:00'),
        bangkokDateTime(day, '09:00'),
        existingStart,
        existingEnd,
      ),
      false,
    );
  });

  it('returns true for 1-minute overlap at the start boundary', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '08:00'),
        bangkokDateTime(day, '09:01'),
        existingStart,
        existingEnd,
      ),
      true,
    );
  });

  it('returns true for 1-minute overlap at the end boundary', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '10:59'),
        bangkokDateTime(day, '12:00'),
        existingStart,
        existingEnd,
      ),
      true,
    );
  });

  it('returns true for exact identical time range', () => {
    assert.equal(hasTimeRangeOverlap(existingStart, existingEnd, existingStart, existingEnd), true);
  });

  it('returns true when new booking is completely inside existing range', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '09:30'),
        bangkokDateTime(day, '10:30'),
        existingStart,
        existingEnd,
      ),
      true,
    );
  });

  it('returns true when new booking completely wraps existing range', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime(day, '08:00'),
        bangkokDateTime(day, '12:00'),
        existingStart,
        existingEnd,
      ),
      true,
    );
  });

  it('returns true for multi-day overlap across midnight', () => {
    assert.equal(
      hasTimeRangeOverlap(
        bangkokDateTime('2027-02-09', '22:00'),
        bangkokDateTime('2027-02-10', '09:30'),
        existingStart,
        existingEnd,
      ),
      true,
    );
  });

  it('returns false for invalid or zero-length intervals', () => {
    assert.equal(
      hasTimeRangeOverlap(existingStart, existingStart, existingStart, existingEnd),
      false,
    );
    assert.equal(
      hasTimeRangeOverlap('invalid-date', existingEnd, existingStart, existingEnd),
      false,
    );
  });
});

describe('findFirstOverlappingBooking (status, vehicle & excludeId)', () => {
  const day = '2027-02-10';
  const bookings: TimeRangeBooking[] = [
    {
      id: 'b-rejected',
      bookingCode: 'BK-270210-0001',
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '09:00'),
      endTime: bangkokDateTime(day, '11:00'),
      status: 'REJECTED',
    },
    {
      id: 'b-cancelled',
      bookingCode: 'BK-270210-0002',
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '09:00'),
      endTime: bangkokDateTime(day, '11:00'),
      status: 'CANCELLED',
    },
    {
      id: 'b-completed',
      bookingCode: 'BK-270210-0003',
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '09:00'),
      endTime: bangkokDateTime(day, '11:00'),
      status: 'COMPLETED',
    },
    {
      id: 'b-other-vehicle',
      bookingCode: 'BK-270210-0004',
      vehicleId: 'veh-2',
      startTime: bangkokDateTime(day, '09:00'),
      endTime: bangkokDateTime(day, '11:00'),
      status: 'APPROVED',
    },
    {
      id: 'b-pending',
      bookingCode: 'BK-270210-0005',
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '13:00'),
      endTime: bangkokDateTime(day, '15:00'),
      status: 'PENDING',
    },
    {
      id: 'b-approved',
      bookingCode: 'BK-270210-0006',
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '16:00'),
      endTime: bangkokDateTime(day, '18:00'),
      status: 'APPROVED',
    },
  ];

  it('ignores REJECTED, CANCELLED, COMPLETED and other vehicles', () => {
    const conflict = findFirstOverlappingBooking(bookings, {
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '09:00'),
      endTime: bangkokDateTime(day, '11:00'),
    });
    assert.equal(conflict, null);
  });

  it('detects overlap with PENDING booking on same vehicle', () => {
    const conflict = findFirstOverlappingBooking(bookings, {
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '14:00'),
      endTime: bangkokDateTime(day, '16:00'),
    });
    assert.equal(conflict?.bookingCode, 'BK-270210-0005');
  });

  it('detects overlap with APPROVED booking on same vehicle', () => {
    const conflict = findFirstOverlappingBooking(bookings, {
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '15:00'),
      endTime: bangkokDateTime(day, '16:30'),
    });
    assert.equal(conflict?.bookingCode, 'BK-270210-0006');
  });

  it('allows exact gap between PENDING (13:00-15:00) and APPROVED (16:00-18:00)', () => {
    const conflict = findFirstOverlappingBooking(bookings, {
      vehicleId: 'veh-1',
      startTime: bangkokDateTime(day, '15:00'),
      endTime: bangkokDateTime(day, '16:00'),
    });
    assert.equal(conflict, null);
  });

  it('skips self when excludeId is provided', () => {
    const conflict = findFirstOverlappingBooking(bookings, {
      vehicleId: 'veh-1',
      excludeId: 'b-pending',
      startTime: bangkokDateTime(day, '13:00'),
      endTime: bangkokDateTime(day, '15:00'),
    });
    assert.equal(conflict, null);
  });
});

describe('buildBookingConflictMessage', () => {
  it('formats a Thai error message containing bookingCode and time range', () => {
    const message = buildBookingConflictMessage({
      bookingCode: 'BK-270210-0099',
      startTime: bangkokDateTime('2027-02-10', '09:00'),
      endTime: bangkokDateTime('2027-02-10', '11:30'),
    });
    assert.match(message, /BK-270210-0099/);
    assert.match(message, /09:00–11:30 น\./);
    assert.match(message, /ทับซ้อน/);
  });
});
