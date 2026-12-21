import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'ระบบผู้ดูแล | ระบบจองรถ วิทยาลัยการอาชีพกันตัง',
    template: '%s | ผู้ดูแลระบบ KICE',
  },
  description: 'ระบบหลังบ้านสำหรับจัดการยานพาหนะ การจอง และการซ่อมบำรุง วิทยาลัยการอาชีพกันตัง',
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
