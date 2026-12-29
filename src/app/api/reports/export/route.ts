import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { jsonError, requireAdminApi, serverError } from '@/lib/api-helpers';
import { formatDateTime, getBangkokParts } from '@/lib/date';
import { BOOKING_STATUS_CONFIG } from '@/lib/status-config';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import type { BookingStatus, UserType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE5E7EB' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
};

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { name: 'IBM Plex Sans Thai', size: 11, bold: true, color: { argb: 'FF111827' } };
  row.fill = HEADER_FILL;
  row.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  row.height = 24;
  row.eachCell((cell) => {
    cell.border = THIN_BORDER;
  });
}

function autoFitColumns(sheet: ExcelJS.Worksheet, minWidth = 12, maxWidth = 42) {
  sheet.columns.forEach((column) => {
    if (!column) return;
    let longest = minWidth;
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      const value = cell.value;
      const text =
        value === null || value === undefined
          ? ''
          : typeof value === 'object' && 'richText' in value
            ? value.richText.map((r) => r.text).join('')
            : String(value);
      const len = text.length + 3;
      if (len > longest) longest = len;
    });
    column.width = Math.min(maxWidth, Math.max(minWidth, longest));
  });
}

/** GET /api/reports/export?month=MM&year=YYYY — ส่งออกรายงาน Excel 3 ชีต (Admin เท่านั้น) */
export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const nowParts = getBangkokParts(new Date());

    const yearRaw = searchParams.get('year');
    const monthRaw = searchParams.get('month');

    const year = yearRaw ? Number.parseInt(yearRaw, 10) : nowParts.year;
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return jsonError('พารามิเตอร์ปี (year) ไม่ถูกต้อง', 400);
    }

    let month: number | null = null;
    if (monthRaw && monthRaw.trim() !== '') {
      const parsedMonth = Number.parseInt(monthRaw, 10);
      if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
        return jsonError('พารามิเตอร์เดือน (month) ต้องอยู่ระหว่าง 1–12', 400);
      }
      month = parsedMonth;
    }

    const pad2 = (n: number) => String(n).padStart(2, '0');
    const rangeStart = month
      ? new Date(`${year}-${pad2(month)}-01T00:00:00.000+07:00`)
      : new Date(`${year}-01-01T00:00:00.000+07:00`);
    const rangeEnd = month
      ? month === 12
        ? new Date(`${year + 1}-01-01T00:00:00.000+07:00`)
        : new Date(`${year}-${pad2(month + 1)}-01T00:00:00.000+07:00`)
      : new Date(`${year + 1}-01-01T00:00:00.000+07:00`);

    const [bookings, maintenanceLogs] = await Promise.all([
      prisma.booking.findMany({
        where: { startTime: { gte: rangeStart, lt: rangeEnd } },
        include: { vehicle: true, driver: true },
        orderBy: { startTime: 'asc' },
      }),
      prisma.maintenanceLog.findMany({
        where: { startedAt: { gte: rangeStart, lt: rangeEnd } },
        include: { vehicle: true },
        orderBy: { startedAt: 'asc' },
      }),
    ]);

    const periodLabel = month
      ? `ประจำเดือน ${THAI_MONTHS[month - 1]} พ.ศ. ${year + 543}`
      : `ประจำปี พ.ศ. ${year + 543} (ทั้งปี)`;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'KICE Vehicle Booking System';
    workbook.created = new Date();

    // ─────────────────────────── ชีต 1: สรุปภาพรวม (Summary) ───────────────────────────
    const summarySheet = workbook.addWorksheet('สรุปภาพรวม (Summary)');
    summarySheet.addRow([`รายงานสรุปการใช้ยานพาหนะส่วนกลาง วิทยาลัยการอาชีพกันตัง`]);
    summarySheet.addRow([periodLabel]);
    summarySheet.addRow([`วันที่ออกรายงาน: ${formatDateTime(new Date())}`]);
    summarySheet.addRow([]);

    summarySheet.getRow(1).font = { name: 'IBM Plex Sans Thai', size: 14, bold: true };
    summarySheet.getRow(2).font = { name: 'IBM Plex Sans Thai', size: 11, bold: true };
    summarySheet.getRow(3).font = { name: 'IBM Plex Sans Thai', size: 10, color: { argb: 'FF4B5563' } };

    const totalTrips = bookings.length;
    const completedTrips = bookings.filter((b) => b.status === 'COMPLETED').length;
    const totalDistanceKm = bookings.reduce((sum, b) => sum + (b.distanceKm ?? 0), 0);
    const totalFuelCost = bookings.reduce((sum, b) => sum + (b.fuelCost ?? 0), 0);
    const totalMaintenanceCost = maintenanceLogs.reduce((sum, m) => sum + (m.cost ?? 0), 0);

    const kpiHeader = summarySheet.addRow(['ตัวชี้วัดหลัก (KPI)', 'จำนวน / มูลค่า', 'หน่วย']);
    styleHeaderRow(kpiHeader);

    const kpiRows: Array<[string, number, string, string]> = [
      ['จำนวนคำขอจองทั้งหมด', totalTrips, 'รายการ', '#,##0'],
      ['จำนวนเที่ยวที่คืนรถแล้ว (Completed)', completedTrips, 'เที่ยว', '#,##0'],
      ['ระยะทางใช้งานรวม', totalDistanceKm, 'กิโลเมตร', '#,##0'],
      ['ค่าน้ำมันเชื้อเพลิงรวม', totalFuelCost, 'บาท', '#,##0.00'],
      ['จำนวนรายการแจ้งซ่อมบำรุง', maintenanceLogs.length, 'รายการ', '#,##0'],
      ['ค่าใช้จ่ายซ่อมบำรุงรวม', totalMaintenanceCost, 'บาท', '#,##0.00'],
    ];

    for (const [label, value, unit, numFmt] of kpiRows) {
      const row = summarySheet.addRow([label, value, unit]);
      row.getCell(2).numFmt = numFmt;
      row.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
    }

    summarySheet.addRow([]);

    // สรุปแยกตามประเภทผู้ใช้งาน
    const byTypeMap = new Map<string, { trips: number; distance: number; fuelCost: number }>();
    for (const b of bookings) {
      const key = b.userType
        ? USER_TYPE_CONFIG[b.userType as UserType]?.label ?? b.userType
        : 'ไม่ระบุประเภท';
      const entry = byTypeMap.get(key) ?? { trips: 0, distance: 0, fuelCost: 0 };
      entry.trips += 1;
      entry.distance += b.distanceKm ?? 0;
      entry.fuelCost += b.fuelCost ?? 0;
      byTypeMap.set(key, entry);
    }

    const typeHeader = summarySheet.addRow([
      'สรุปแยกตามประเภทผู้ใช้งาน',
      'จำนวนคำขอ (รายการ)',
      'ระยะทางรวม (กม.)',
      'ค่าน้ำมันรวม (บาท)',
    ]);
    styleHeaderRow(typeHeader);

    if (byTypeMap.size === 0) {
      const emptyRow = summarySheet.addRow(['ไม่มีข้อมูลในช่วงเวลานี้', 0, 0, 0]);
      emptyRow.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
    } else {
      for (const [label, stat] of byTypeMap.entries()) {
        const row = summarySheet.addRow([label, stat.trips, stat.distance, stat.fuelCost]);
        row.getCell(2).numFmt = '#,##0';
        row.getCell(3).numFmt = '#,##0';
        row.getCell(4).numFmt = '#,##0.00';
        row.eachCell((cell) => {
          cell.border = THIN_BORDER;
        });
      }
    }

    summarySheet.addRow([]);

    // สรุปแยกตามแผนก/ฝ่าย
    const byDeptMap = new Map<string, { trips: number; distance: number; fuelCost: number }>();
    for (const b of bookings) {
      const key = b.department?.trim() || 'ไม่ระบุแผนก/ฝ่าย';
      const entry = byDeptMap.get(key) ?? { trips: 0, distance: 0, fuelCost: 0 };
      entry.trips += 1;
      entry.distance += b.distanceKm ?? 0;
      entry.fuelCost += b.fuelCost ?? 0;
      byDeptMap.set(key, entry);
    }

    const deptHeader = summarySheet.addRow([
      'สรุปแยกตามแผนกวิชา / ฝ่าย',
      'จำนวนคำขอ (รายการ)',
      'ระยะทางรวม (กม.)',
      'ค่าน้ำมันรวม (บาท)',
    ]);
    styleHeaderRow(deptHeader);

    if (byDeptMap.size === 0) {
      const emptyRow = summarySheet.addRow(['ไม่มีข้อมูลในช่วงเวลานี้', 0, 0, 0]);
      emptyRow.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
    } else {
      const sortedDepts = Array.from(byDeptMap.entries()).sort((a, b) => b[1].trips - a[1].trips);
      for (const [dept, stat] of sortedDepts) {
        const row = summarySheet.addRow([dept, stat.trips, stat.distance, stat.fuelCost]);
        row.getCell(2).numFmt = '#,##0';
        row.getCell(3).numFmt = '#,##0';
        row.getCell(4).numFmt = '#,##0.00';
        row.eachCell((cell) => {
          cell.border = THIN_BORDER;
        });
      }
    }

    autoFitColumns(summarySheet, 18, 44);

    // ─────────────────────────── ชีต 2: รายการใช้รถ (Bookings) ───────────────────────────
    const bookingsSheet = workbook.addWorksheet('รายการใช้รถ (Bookings)');
    const bHeader = bookingsSheet.addRow([
      'รหัสจอง',
      'วันที่-เวลาออก',
      'วันที่-เวลากลับ',
      'ผู้ขอใช้',
      'แผนก/ฝ่าย',
      'ประเภทผู้ใช้',
      'รถ / ทะเบียน',
      'พนักงานขับรถ',
      'จุดหมายปลายทาง',
      'วัตถุประสงค์',
      'เลขไมล์ก่อนออก',
      'เลขไมล์หลังกลับ',
      'ระยะทาง (กม.)',
      'ค่าน้ำมัน (บาท)',
      'สถานะ',
    ]);
    styleHeaderRow(bHeader);

    for (const b of bookings) {
      const userTypeLabel = b.userType
        ? USER_TYPE_CONFIG[b.userType as UserType]?.shortLabel ?? b.userType
        : '—';
      const statusLabel = BOOKING_STATUS_CONFIG[b.status as BookingStatus]?.label ?? b.status;
      const driverLabel = b.driver
        ? `${b.driver.fullName} (${b.driver.code})`
        : b.needDriver
          ? 'ขอคนขับ (ยังไม่ระบุ)'
          : 'ขับเอง';

      const row = bookingsSheet.addRow([
        b.bookingCode,
        formatDateTime(b.startTime),
        formatDateTime(b.endTime),
        b.requesterName,
        b.department || '—',
        userTypeLabel,
        `${b.vehicle.name} (${b.vehicle.plateNumber})`,
        driverLabel,
        b.destination,
        b.purpose,
        b.startMileage ?? null,
        b.endMileage ?? null,
        b.distanceKm ?? null,
        b.fuelCost ?? null,
        statusLabel,
      ]);

      row.getCell(11).numFmt = '#,##0';
      row.getCell(12).numFmt = '#,##0';
      row.getCell(13).numFmt = '#,##0';
      row.getCell(14).numFmt = '#,##0.00';
      row.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
    }

    autoFitColumns(bookingsSheet, 14, 36);

    // ─────────────────────────── ชีต 3: ประวัติซ่อมบำรุง (Maintenance) ───────────────────────────
    const maintSheet = workbook.addWorksheet('ประวัติซ่อมบำรุง (Maintenance)');
    const mHeader = maintSheet.addRow([
      'รถ / ทะเบียน',
      'หัวข้ออาการ',
      'รายละเอียด',
      'วันที่แจ้งซ่อม',
      'วันที่ซ่อมเสร็จ',
      'ค่าใช้จ่าย (บาท)',
      'สถานะ',
    ]);
    styleHeaderRow(mHeader);

    for (const log of maintenanceLogs) {
      const row = maintSheet.addRow([
        `${log.vehicle.name} (${log.vehicle.plateNumber})`,
        log.issueTitle,
        log.description,
        formatDateTime(log.startedAt),
        log.completedAt ? formatDateTime(log.completedAt) : '—',
        log.cost ?? null,
        log.isResolved ? 'ปิดงานแล้ว' : 'กำลังซ่อม',
      ]);
      row.getCell(6).numFmt = '#,##0.00';
      row.eachCell((cell) => {
        cell.border = THIN_BORDER;
      });
    }

    autoFitColumns(maintSheet, 16, 42);

    const buffer = await workbook.xlsx.writeBuffer();
    const filenameSuffix = month ? `${year}-${pad2(month)}` : `${year}-ALL`;
    const filename = `kice-vehicle-report-${filenameSuffix}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return serverError('GET /api/reports/export', error);
  }
}
