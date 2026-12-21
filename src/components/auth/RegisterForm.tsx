'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Award,
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  LockKeyhole,
  Mail,
  Phone,
  UserPlus,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  EDUCATION_LEVELS,
  REGISTERABLE_USER_TYPES,
  type RegisterableUserType,
} from '@/lib/types';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import { cn } from '@/lib/utils';

interface FormState {
  userType: RegisterableUserType;
  fullName: string;
  phone: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  // นักเรียน/นักศึกษา
  studentCode: string;
  educationLevel: string;
  // ครู
  employeeCode: string;
  position: string;
  // ใช้ร่วมกัน: แผนกวิชา/ฝ่าย
  department: string;
  // ผู้เชี่ยวชาญ
  organization: string;
  expertise: string;
}

const EMPTY_FORM: FormState = {
  userType: 'STUDENT',
  fullName: '',
  phone: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
  studentCode: '',
  educationLevel: '',
  employeeCode: '',
  position: '',
  department: '',
  organization: '',
  expertise: '',
};

const TYPE_ICONS: Record<RegisterableUserType, LucideIcon> = {
  STUDENT: GraduationCap,
  TEACHER: BookOpen,
  EXPERT: Award,
};

const TYPE_HINTS: Record<RegisterableUserType, string> = {
  STUDENT: 'ปวช. / ปวส.',
  TEACHER: 'ครูและบุคลากร',
  EXPERT: 'ผู้ทรงคุณวุฒิภายนอก',
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (submitError) setSubmitError(null);
  }

  function selectUserType(nextType: RegisterableUserType) {
    setForm((prev) => ({ ...prev, userType: nextType }));
    setErrors({});
    if (submitError) setSubmitError(null);
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 2) next.fullName = 'กรุณากรอกชื่อ-นามสกุล';
    const phoneDigits = form.phone.replace(/\D/g, '');
    if (!/^[0-9+\-\s]{9,15}$/.test(form.phone.trim()) || phoneDigits.length < 9) {
      next.phone = 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9–10 หลัก)';
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'กรุณากรอกอีเมลให้ถูกต้อง (เช่น name@example.com)';
    }
    const username = form.username.trim();
    if (username.length < 3) next.username = 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร';
    else if (!/^[A-Za-z0-9._-]+$/.test(username)) {
      next.username = 'ใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข และ . _ - เท่านั้น';
    }
    if (form.password.length < 8) next.password = 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน';
    }

    if (form.userType === 'STUDENT') {
      if (form.studentCode.trim().length < 2) next.studentCode = 'กรุณากรอกรหัสนักศึกษา';
      if (!form.educationLevel) next.educationLevel = 'กรุณาเลือกระดับการศึกษา (ปวช. / ปวส.)';
      if (form.department.trim().length < 2) next.department = 'กรุณากรอกแผนกวิชา/สาขา';
    } else if (form.userType === 'TEACHER') {
      if (form.employeeCode.trim().length < 2) next.employeeCode = 'กรุณากรอกรหัสบุคลากร/ครู';
      if (form.position.trim().length < 2) next.position = 'กรุณากรอกตำแหน่ง';
      if (form.department.trim().length < 2) next.department = 'กรุณากรอกแผนกวิชา/ฝ่าย';
    } else {
      if (form.organization.trim().length < 2) next.organization = 'กรุณากรอกหน่วยงาน/สังกัด';
      if (form.expertise.trim().length < 2) next.expertise = 'กรุณาระบุด้านความเชี่ยวชาญ';
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitError('กรุณาตรวจสอบข้อมูลในช่องที่ไฮไลต์ก่อนสมัครสมาชิก');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userType: form.userType,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          username: form.username.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
          ...(form.userType === 'STUDENT'
            ? {
                studentCode: form.studentCode.trim(),
                educationLevel: form.educationLevel,
                department: form.department.trim(),
              }
            : {}),
          ...(form.userType === 'TEACHER'
            ? {
                employeeCode: form.employeeCode.trim(),
                position: form.position.trim(),
                department: form.department.trim(),
              }
            : {}),
          ...(form.userType === 'EXPERT'
            ? {
                organization: form.organization.trim(),
                expertise: form.expertise.trim(),
              }
            : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { user?: unknown; redirectTo?: string; error?: string; fieldErrors?: Record<string, string[]> }
        | null;
      if (!response.ok || !data?.user) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setErrors(mapped);
        }
        setSubmitError(data?.error ?? 'ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      router.replace(data.redirectTo ?? '/');
      router.refresh();
    } catch {
      setSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  const activeTone = USER_TYPE_CONFIG[form.userType];

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm leading-relaxed text-[#F87171]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      ) : null}

      {/* ───────────── เลือกประเภทผู้ใช้งาน ───────────── */}
      <fieldset>
        <legend className="label-base">
          ประเภทผู้ใช้งาน <span className="text-[#F87171]">*</span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="เลือกประเภทผู้ใช้งาน">
          {REGISTERABLE_USER_TYPES.map((type) => {
            const tone = USER_TYPE_CONFIG[type];
            const Icon = TYPE_ICONS[type];
            const active = form.userType === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                aria-pressed={active}
                onClick={() => selectUserType(type)}
                disabled={submitting}
                className={cn(
                  'flex min-h-[72px] items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-not-allowed disabled:opacity-60',
                  !active && 'border-matte-border bg-matte-elevated hover:border-matte-border-hover',
                )}
                style={
                  active
                    ? { backgroundColor: tone.bg, borderColor: tone.border, color: tone.text }
                    : undefined
                }
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                    !active && 'border-matte-border bg-matte-canvas/50 text-matte-text-secondary',
                  )}
                  style={active ? { borderColor: tone.border, backgroundColor: 'rgba(0,0,0,0.15)' } : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-normal">{tone.label}</span>
                  <span
                    className={cn(
                      'mt-0.5 block text-[11px] leading-normal',
                      !active && 'text-matte-text-muted',
                    )}
                  >
                    {TYPE_HINTS[type]}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-matte-text-secondary">
          {activeTone.description} — ข้อมูลเฉพาะกลุ่ม: {activeTone.profileLabel}
        </p>
      </fieldset>

      <div className="h-px bg-matte-border" aria-hidden="true" />

      {/* ───────────── ข้อมูลบัญชี ───────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="register-fullname" className="label-base">
            ชื่อ-นามสกุล <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-fullname"
              type="text"
              value={form.fullName}
              onChange={(event) => updateField('fullName', event.target.value)}
              placeholder="เช่น นายสมชาย ใจดี"
              autoComplete="name"
              maxLength={100}
              className={cn('input-base pl-10', errors.fullName && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.fullName)}
              disabled={submitting}
            />
          </div>
          <FieldError message={errors.fullName} />
        </div>

        <div>
          <label htmlFor="register-phone" className="label-base">
            เบอร์โทรศัพท์ติดต่อ <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-phone"
              type="tel"
              inputMode="tel"
              value={form.phone}
              onChange={(event) => updateField('phone', event.target.value)}
              placeholder="เช่น 0812345678"
              autoComplete="tel"
              maxLength={15}
              className={cn('input-base pl-10 tabular-nums', errors.phone && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.phone)}
              disabled={submitting}
            />
          </div>
          <FieldError message={errors.phone} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="register-email" className="label-base">
            อีเมล{' '}
            <span className="font-normal text-matte-text-muted">(ไม่บังคับ)</span>
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-email"
              type="email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              maxLength={120}
              className={cn('input-base pl-10', errors.email && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.email)}
              disabled={submitting}
            />
          </div>
          <FieldError message={errors.email} />
        </div>
      </div>

      {/* ───────────── ข้อมูลเฉพาะกลุ่ม (เปลี่ยนตามประเภทที่เลือก) ───────────── */}
      <fieldset
        className="rounded-2xl border p-4 transition-colors"
        style={{ borderColor: activeTone.border, backgroundColor: 'rgba(0,0,0,0.12)' }}
      >
        <legend className="px-1.5 text-xs font-semibold leading-normal" style={{ color: activeTone.text }}>
          ข้อมูลเฉพาะ{activeTone.label}
        </legend>

        {form.userType === 'STUDENT' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-student-code" className="label-base">
                รหัสนักศึกษา <span className="text-[#F87171]">*</span>
              </label>
              <div className="relative">
                <IdCard
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="register-student-code"
                  type="text"
                  value={form.studentCode}
                  onChange={(event) => updateField('studentCode', event.target.value)}
                  placeholder="เช่น 68201010001"
                  maxLength={30}
                  className={cn('input-base pl-10 tabular-nums', errors.studentCode && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.studentCode)}
                  disabled={submitting}
                />
              </div>
              <FieldError message={errors.studentCode} />
            </div>

            <div>
              <label htmlFor="register-education-level" className="label-base">
                ระดับการศึกษา <span className="text-[#F87171]">*</span>
              </label>
              <select
                id="register-education-level"
                value={form.educationLevel}
                onChange={(event) => updateField('educationLevel', event.target.value)}
                className={cn('select-base', errors.educationLevel && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.educationLevel)}
                disabled={submitting}
              >
                <option value="">เลือกระดับการศึกษา</option>
                {EDUCATION_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level === 'ปวช.' ? 'ประกาศนียบัตรวิชาชีพ (ปวช.)' : 'ประกาศนียบัตรวิชาชีพชั้นสูง (ปวส.)'}
                  </option>
                ))}
              </select>
              <FieldError message={errors.educationLevel} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="register-department" className="label-base">
                แผนกวิชา / สาขา <span className="text-[#F87171]">*</span>
              </label>
              <div className="relative">
                <Building2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="register-department"
                  type="text"
                  value={form.department}
                  onChange={(event) => updateField('department', event.target.value)}
                  placeholder="เช่น แผนกวิชาช่างไฟฟ้ากำลัง"
                  maxLength={100}
                  className={cn('input-base pl-10', errors.department && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.department)}
                  disabled={submitting}
                />
              </div>
              <FieldError message={errors.department} />
            </div>
          </div>
        ) : null}

        {form.userType === 'TEACHER' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-employee-code" className="label-base">
                รหัสบุคลากร / ครู <span className="text-[#F87171]">*</span>
              </label>
              <div className="relative">
                <IdCard
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="register-employee-code"
                  type="text"
                  value={form.employeeCode}
                  onChange={(event) => updateField('employeeCode', event.target.value)}
                  placeholder="เช่น T-1024"
                  maxLength={30}
                  className={cn('input-base pl-10 tabular-nums', errors.employeeCode && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.employeeCode)}
                  disabled={submitting}
                />
              </div>
              <FieldError message={errors.employeeCode} />
            </div>

            <div>
              <label htmlFor="register-position" className="label-base">
                ตำแหน่ง <span className="text-[#F87171]">*</span>
              </label>
              <input
                id="register-position"
                type="text"
                value={form.position}
                onChange={(event) => updateField('position', event.target.value)}
                placeholder="เช่น ครูผู้ช่วย / ครูชำนาญการ"
                maxLength={100}
                className={cn('input-base', errors.position && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.position)}
                disabled={submitting}
              />
              <FieldError message={errors.position} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="register-department" className="label-base">
                แผนกวิชา / ฝ่าย <span className="text-[#F87171]">*</span>
              </label>
              <div className="relative">
                <Building2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="register-department"
                  type="text"
                  value={form.department}
                  onChange={(event) => updateField('department', event.target.value)}
                  placeholder="เช่น แผนกวิชาช่างยนต์ / ฝ่ายวิชาการ"
                  maxLength={100}
                  className={cn('input-base pl-10', errors.department && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.department)}
                  disabled={submitting}
                />
              </div>
              <FieldError message={errors.department} />
            </div>
          </div>
        ) : null}

        {form.userType === 'EXPERT' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="register-organization" className="label-base">
                หน่วยงาน / สังกัด <span className="text-[#F87171]">*</span>
              </label>
              <div className="relative">
                <Building2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="register-organization"
                  type="text"
                  value={form.organization}
                  onChange={(event) => updateField('organization', event.target.value)}
                  placeholder="เช่น บริษัท ตรังเทคโนโลยียานยนต์ จำกัด"
                  maxLength={150}
                  className={cn('input-base pl-10', errors.organization && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.organization)}
                  disabled={submitting}
                />
              </div>
              <FieldError message={errors.organization} />
            </div>

            <div>
              <label htmlFor="register-expertise" className="label-base">
                ด้านความเชี่ยวชาญ <span className="text-[#F87171]">*</span>
              </label>
              <input
                id="register-expertise"
                type="text"
                value={form.expertise}
                onChange={(event) => updateField('expertise', event.target.value)}
                placeholder="เช่น ระบบไฟฟ้ายานยนต์ / ระบบขับเคลื่อนมอเตอร์"
                maxLength={200}
                className={cn('input-base', errors.expertise && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.expertise)}
                disabled={submitting}
              />
              <FieldError message={errors.expertise} />
            </div>
          </div>
        ) : null}
      </fieldset>

      {/* ───────────── ตั้งรหัสผ่าน ───────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="register-username" className="label-base">
            ชื่อผู้ใช้ <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-username"
              type="text"
              value={form.username}
              onChange={(event) => updateField('username', event.target.value)}
              placeholder="เช่น somchai.k"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={30}
              className={cn('input-base pl-10', errors.username && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.username)}
              disabled={submitting}
            />
          </div>
          <FieldError message={errors.username} />
        </div>

        <div>
          <label htmlFor="register-password" className="label-base">
            รหัสผ่าน <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              placeholder="อย่างน้อย 8 ตัวอักษร"
              autoComplete="new-password"
              maxLength={72}
              className={cn('input-base pl-10 pr-12', errors.password && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.password)}
              disabled={submitting}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-matte-text-muted transition-colors hover:bg-matte-surface hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldError message={errors.password} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="register-confirm" className="label-base">
            ยืนยันรหัสผ่าน <span className="text-[#F87171]">*</span>
          </label>
          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="register-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(event) => updateField('confirmPassword', event.target.value)}
              placeholder="กรอกรหัสผ่านอีกครั้ง"
              autoComplete="new-password"
              maxLength={72}
              className={cn('input-base pl-10', errors.confirmPassword && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.confirmPassword)}
              disabled={submitting}
            />
          </div>
          <FieldError message={errors.confirmPassword} />
        </div>
      </div>

      <p className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
        บัญชีที่สมัครผ่านหน้านี้ได้รับสิทธิ์{' '}
        <span className="font-medium text-matte-text-primary">ผู้ใช้งานทั่วไป (USER)</span>{' '}
        และบันทึกประเภทผู้ใช้ตามที่เลือก (นักเรียน/นักศึกษา · ครู · ผู้เชี่ยวชาญ)
        ระบบจะนำชื่อ ประเภทผู้ใช้ แผนก/สังกัด และเบอร์โทรไปเติมในฟอร์มจองรถให้อัตโนมัติ
      </p>

      <Button type="submit" size="lg" loading={submitting} className="w-full">
        {submitting ? 'กำลังสร้างบัญชี...' : 'สมัครสมาชิกและเข้าสู่ระบบ'}
        {!submitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : null}
      </Button>
    </form>
  );
}
