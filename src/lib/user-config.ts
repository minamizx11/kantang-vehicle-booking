// ศูนย์รวมชื่อ/สีของกลุ่มผู้ใช้งานทั้ง 4 กลุ่ม (Matte Gray compatible)

import type { RegisterableUserType, UserType } from './types';

export interface UserTypeTone {
  /** ชื่อเต็มของกลุ่มผู้ใช้ */
  label: string;
  /** ชื่อสั้นสำหรับแท็บ/ป้าย */
  shortLabel: string;
  /** คำอธิบายกลุ่มผู้ใช้ */
  description: string;
  /** ชื่อฟิลด์ข้อมูลเฉพาะกลุ่ม (ใช้ในฟอร์ม/ตาราง) */
  profileLabel: string;
  color: string;
  text: string;
  bg: string;
  border: string;
}

export const USER_TYPE_CONFIG: Record<UserType, UserTypeTone> = {
  STUDENT: {
    label: 'นักเรียน / นักศึกษา',
    shortLabel: 'นักเรียน/นักศึกษา',
    description: 'ผู้เรียนระดับ ปวช. หรือ ปวส. ของวิทยาลัยฯ',
    profileLabel: 'รหัสนักศึกษา · ระดับการศึกษา · แผนกวิชา',
    color: '#60A5FA',
    text: '#93C5FD',
    bg: 'rgba(96, 165, 250, 0.14)',
    border: 'rgba(96, 165, 250, 0.35)',
  },
  TEACHER: {
    label: 'ครู',
    shortLabel: 'ครู',
    description: 'ข้าราชการครูและบุคลากรทางการศึกษาของวิทยาลัยฯ',
    profileLabel: 'รหัสบุคลากร · ตำแหน่ง · แผนกวิชา/ฝ่าย',
    color: '#34D399',
    text: '#6EE7B7',
    bg: 'rgba(52, 211, 153, 0.14)',
    border: 'rgba(52, 211, 153, 0.35)',
  },
  EXPERT: {
    label: 'ผู้เชี่ยวชาญ',
    shortLabel: 'ผู้เชี่ยวชาญ',
    description: 'ผู้ทรงคุณวุฒิหรือผู้เชี่ยวชาญจากหน่วยงานภายนอก',
    profileLabel: 'หน่วยงาน/สังกัด · ด้านความเชี่ยวชาญ',
    color: '#A78BFA',
    text: '#C4B5FD',
    bg: 'rgba(167, 139, 250, 0.14)',
    border: 'rgba(167, 139, 250, 0.35)',
  },
  ADMIN: {
    label: 'ผู้ดูแลระบบ',
    shortLabel: 'ผู้ดูแลระบบ',
    description: 'เจ้าหน้าที่ผู้จัดการยานพาหนะและอนุมัติการจอง',
    profileLabel: 'ฝ่าย/งานที่รับผิดชอบ',
    color: '#D1D5DB',
    text: '#E5E7EB',
    bg: 'rgba(209, 213, 219, 0.14)',
    border: 'rgba(209, 213, 219, 0.35)',
  },
};

/** ลำดับแท็บในหน้าจัดการผู้ใช้งาน (ตามกลุ่มที่ผู้ใช้ร้องขอ) */
export const USER_TYPE_FILTER_ORDER = ['ALL', 'STUDENT', 'TEACHER', 'EXPERT'] as const;
export type UserTypeFilter = (typeof USER_TYPE_FILTER_ORDER)[number];

export const REGISTERABLE_USER_TYPE_ORDER: RegisterableUserType[] = [
  'STUDENT',
  'TEACHER',
  'EXPERT',
];

/** แปลงข้อมูลบัญชีเป็นข้อความแผนก/สังกัดที่ใช้แสดงผล */
export function affiliationOf(user: {
  userType: string;
  department: string;
  organization?: string | null;
}): string {
  if (user.userType === 'EXPERT') return user.organization || user.department;
  return user.department;
}

/** คำอธิบายข้อมูลเฉพาะกลุ่มแบบสั้น ใช้ในการ์ด/ตาราง */
export function profileSummary(user: {
  userType: string;
  studentCode?: string | null;
  educationLevel?: string | null;
  employeeCode?: string | null;
  position?: string | null;
  organization?: string | null;
  expertise?: string | null;
}): string {
  switch (user.userType) {
    case 'STUDENT':
      return [user.studentCode, user.educationLevel].filter(Boolean).join(' · ') || 'ยังไม่ระบุรหัสนักศึกษา';
    case 'TEACHER':
      return [user.employeeCode, user.position].filter(Boolean).join(' · ') || 'ยังไม่ระบุรหัสบุคลากร';
    case 'EXPERT':
      return [user.organization, user.expertise].filter(Boolean).join(' · ') || 'ยังไม่ระบุหน่วยงาน';
    default:
      return 'ผู้ดูแลระบบ';
  }
}
