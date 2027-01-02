import Link from 'next/link';
import { BusFront, CalendarDays, ClipboardList, ShieldCheck } from 'lucide-react';

export function UserFooter() {
  const year = new Date().getFullYear() + 543;

  return (
    <footer className="mt-16 border-t border-matte-border bg-matte-surface/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kice-logo.png"
                alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="leading-normal">
              <p className="text-sm font-semibold text-matte-text-primary">ระบบจองรถ วิทยาลัยการอาชีพกันตัง</p>
              <p className="text-xs text-matte-text-muted">KICE Vehicle Booking System</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-matte-text-secondary">
            ระบบบริหารจัดการยานพาหนะส่วนกลางของวิทยาลัยการอาชีพกันตัง สำหรับรถตู้ รถยนต์ส่วนกลาง
            และรถจักรยานยนต์ พร้อมตรวจสอบสถานะการใช้งานแบบเรียลไทม์
          </p>
        </div>

        <div>
          <p className="eyebrow">เมนูลัด</p>
          <ul className="mt-3 space-y-1 text-sm">
            <li>
              <Link
                href="/"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg text-matte-text-secondary transition-colors hover:text-matte-text-primary"
              >
                <BusFront className="h-4 w-4" aria-hidden="true" />
                รายการรถทั้งหมด
              </Link>
            </li>
            <li>
              <Link
                href="/schedule"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg text-matte-text-secondary transition-colors hover:text-matte-text-primary"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                ตารางการใช้รถ
              </Link>
            </li>
            <li>
              <Link
                href="/bookings"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg text-matte-text-secondary transition-colors hover:text-matte-text-primary"
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                ตรวจสอบการจอง
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">สำหรับเจ้าหน้าที่</p>
          <p className="mt-3 text-sm leading-relaxed text-matte-text-secondary">
            จัดการข้อมูลรถ อนุมัติคำขอจอง และบันทึกงานซ่อมบำรุงผ่านระบบหลังบ้าน
          </p>
          <Link
            href="/admin/login"
            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-matte-border bg-matte-elevated px-4 text-sm font-medium text-matte-text-primary transition-colors hover:border-matte-border-hover"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            เข้าสู่ระบบผู้ดูแล
          </Link>
        </div>
      </div>

      <div className="border-t border-matte-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs leading-relaxed text-matte-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {year} วิทยาลัยการอาชีพกันตัง · ระบบจองรถส่วนกลาง</p>
          <p>กรุณาตรวจสอบวันและเวลาการใช้งานก่อนยื่นคำขอทุกครั้ง</p>
        </div>
      </div>
    </footer>
  );
}
