'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import {
  EDUCATION_LEVELS,
  USER_TYPES,
  type UserType,
  type UserView,
} from '@/lib/types';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import { cn } from '@/lib/utils';

interface UserFormState {
  userType: UserType;
  username: string;
  password: string;
  fullName: string;
  phone: string;
  email: string;
  isActive: boolean;
  department: string;
  studentCode: string;
  educationLevel: string;
  employeeCode: string;
  position: string;
  organization: string;
  expertise: string;
}

function defaultState(): UserFormState {
  return {
    userType: 'STUDENT',
    username: '',
    password: '',
    fullName: '',
    phone: '',
    email: '',
    isActive: true,
    department: '',
    studentCode: '',
    educationLevel: '',
    employeeCode: '',
    position: '',
    organization: '',
    expertise: '',
  };
}

function stateFromUser(user: UserView): UserFormState {
  return {
    userType: user.userType,
    username: user.username,
    password: '',
    fullName: user.fullName,
    phone: user.phone,
    email: user.email ?? '',
    isActive: user.isActive,
    department: user.department,
    studentCode: user.studentCode ?? '',
    educationLevel: user.educationLevel ?? '',
    employeeCode: user.employeeCode ?? '',
    position: user.position ?? '',
    organization: user.organization ?? '',
    expertise: user.expertise ?? '',
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

export function UserFormModal({
  open,
  onClose,
  mode,
  user,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  user: UserView | null;
  onSaved: (user: UserView) => void;
}) {
  const [form, setForm] = useState<UserFormState>(defaultState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(mode === 'edit' && user ? stateFromUser(user) : defaultState());
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
  }, [open, mode, user]);

  const inputId = `user-form-${mode}`;

  function update<K extends keyof UserFormState>(key: K, value: UserFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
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

    if (mode === 'create') {
      const username = form.username.trim();
      if (username.length < 3) next.username = 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร';
      else if (!/^[A-Za-z0-9._-]+$/.test(username)) {
        next.username = 'ใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข และ . _ - เท่านั้น';
      }
      if (form.password.length < 8) next.password = 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร';
    }

    if (form.userType === 'STUDENT') {
      if (form.studentCode.trim().length < 2) next.studentCode = 'กรุณากรอกรหัสนักศึกษา';
      if (!form.educationLevel) next.educationLevel = 'กรุณาเลือกระดับการศึกษา (ปวช. / ปวส.)';
      if (form.department.trim().length < 2) next.department = 'กรุณากรอกแผนกวิชา/สาขา';
    } else if (form.userType === 'TEACHER') {
      if (form.employeeCode.trim().length < 2) next.employeeCode = 'กรุณากรอกรหัสบุคลากร/ครู';
      if (form.position.trim().length < 2) next.position = 'กรุณากรอกตำแหน่ง';
      if (form.department.trim().length < 2) next.department = 'กรุณากรอกแผนกวิชา/ฝ่าย';
    } else if (form.userType === 'EXPERT') {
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
      setSubmitError('กรุณาตรวจสอบข้อมูลในช่องที่ไฮไลต์ก่อนบันทึก');
      return;
    }

    const profilePayload: Record<string, string> = {};
    if (form.userType === 'STUDENT') {
      profilePayload.studentCode = form.studentCode.trim();
      profilePayload.educationLevel = form.educationLevel;
      profilePayload.department = form.department.trim();
    } else if (form.userType === 'TEACHER') {
      profilePayload.employeeCode = form.employeeCode.trim();
      profilePayload.position = form.position.trim();
      profilePayload.department = form.department.trim();
    } else if (form.userType === 'EXPERT') {
      profilePayload.organization = form.organization.trim();
      profilePayload.expertise = form.expertise.trim();
    } else {
      profilePayload.department = form.department.trim();
    }

    const payload: Record<string, unknown> = {
      userType: form.userType,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || '',
      isActive: form.isActive,
      ...profilePayload,
    };
    if (mode === 'create') {
      payload.username = form.username.trim();
      payload.password = form.password;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const url = mode === 'create' ? '/api/users' : `/api/users/${user?.id}`;
      const response = await fetch(url, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as
        | { user?: UserView; error?: string; fieldErrors?: Record<string, string[]> }
        | null;

      if (!response.ok || !data?.user) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setErrors(mapped);
        }
        setSubmitError(data?.error ?? 'ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      onSaved(data.user);
    } catch {
      setSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  const activeTone = USER_TYPE_CONFIG[form.userType];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'เพิ่มผู้ใช้งานใหม่' : `แก้ไขข้อมูล ${user?.fullName ?? ''}`}
      description={
        mode === 'create'
          ? 'เลือกประเภทผู้ใช้งานแล้วกรอกข้อมูลเฉพาะกลุ่มให้ครบถ้วน รหัสผ่านจะถูกเข้ารหัสด้วย bcryptjs'
          : `บัญชี ${user?.username ?? ''} — แก้ไขข้อมูลส่วนตัว ประเภทผู้ใช้ และสถานะการใช้งาน`
      }
      size="lg"
      preventClose={submitting}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            ยกเลิก
          </Button>
          <Button type="submit" form={`${inputId}-form`} loading={submitting}>
            {!submitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
            {mode === 'create' ? 'เพิ่มผู้ใช้งาน' : 'บันทึกการแก้ไข'}
          </Button>
        </>
      }
    >
      <form id={`${inputId}-form`} onSubmit={handleSubmit} noValidate className="space-y-5">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm leading-relaxed text-[#F87171]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{submitError}</p>
          </div>
        ) : null}

        {/* ประเภทผู้ใช้งาน */}
        <div>
          <label htmlFor={`${inputId}-type`} className="label-base">
            ประเภทผู้ใช้งาน <span className="text-[#F87171]">*</span>
          </label>
          <select
            id={`${inputId}-type`}
            value={form.userType}
            onChange={(event) => update('userType', event.target.value as UserType)}
            className="select-base"
            disabled={submitting}
          >
            {USER_TYPES.map((type) => (
              <option key={type} value={type}>
                {USER_TYPE_CONFIG[type].label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
            {activeTone.description} — ข้อมูลเฉพาะ: {activeTone.profileLabel}
          </p>
        </div>

        <div className="h-px bg-matte-border" aria-hidden="true" />

        {/* ข้อมูลบัญชี */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${inputId}-fullname`} className="label-base">
              ชื่อ-นามสกุล <span className="text-[#F87171]">*</span>
            </label>
            <input
              id={`${inputId}-fullname`}
              type="text"
              value={form.fullName}
              onChange={(event) => update('fullName', event.target.value)}
              placeholder="เช่น นายสมชาย ใจดี"
              maxLength={100}
              className={cn('input-base', errors.fullName && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.fullName)}
              disabled={submitting}
            />
            <FieldError message={errors.fullName} />
          </div>

          <div>
            <label htmlFor={`${inputId}-phone`} className="label-base">
              เบอร์โทรศัพท์ <span className="text-[#F87171]">*</span>
            </label>
            <input
              id={`${inputId}-phone`}
              type="tel"
              inputMode="tel"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="เช่น 0812345678"
              maxLength={15}
              className={cn('input-base tabular-nums', errors.phone && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.phone)}
              disabled={submitting}
            />
            <FieldError message={errors.phone} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${inputId}-email`} className="label-base">
              อีเมล <span className="font-normal text-matte-text-muted">(ไม่บังคับ)</span>
            </label>
            <input
              id={`${inputId}-email`}
              type="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              placeholder="name@example.com"
              maxLength={120}
              className={cn('input-base', errors.email && 'border-[#EF4444]')}
              aria-invalid={Boolean(errors.email)}
              disabled={submitting}
            />
            <FieldError message={errors.email} />
          </div>

          {mode === 'create' ? (
            <>
              <div>
                <label htmlFor={`${inputId}-username`} className="label-base">
                  ชื่อผู้ใช้ <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-username`}
                  type="text"
                  value={form.username}
                  onChange={(event) => update('username', event.target.value)}
                  placeholder="เช่น somchai.k"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={30}
                  className={cn('input-base', errors.username && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.username)}
                  disabled={submitting}
                />
                <FieldError message={errors.username} />
              </div>
              <div>
                <label htmlFor={`${inputId}-password`} className="label-base">
                  รหัสผ่านเริ่มต้น <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-password`}
                  type="text"
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  placeholder="อย่างน้อย 8 ตัวอักษร"
                  autoComplete="new-password"
                  maxLength={72}
                  className={cn('input-base', errors.password && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.password)}
                  disabled={submitting}
                />
                <FieldError message={errors.password} />
                <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
                  แนะนำให้รีเซ็ตรหัสผ่านอีกครั้งหลังส่งมอบบัญชีให้ผู้ใช้งาน
                </p>
              </div>
            </>
          ) : (
            <div className="sm:col-span-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-2.5 text-xs leading-relaxed text-matte-text-secondary">
              ชื่อผู้ใช้: <span className="font-inter font-medium text-matte-text-primary">{form.username}</span>
              {' · '}หากต้องการเปลี่ยนรหัสผ่าน ให้ใช้ปุ่ม “รีเซ็ตรหัสผ่าน” ในรายการผู้ใช้งาน
            </div>
          )}
        </div>

        {/* ข้อมูลเฉพาะกลุ่ม */}
        <fieldset
          className="rounded-2xl border p-4"
          style={{ borderColor: activeTone.border, backgroundColor: 'rgba(0,0,0,0.12)' }}
        >
          <legend className="px-1.5 text-xs font-semibold leading-normal" style={{ color: activeTone.text }}>
            ข้อมูลเฉพาะ{activeTone.label}
          </legend>

          {form.userType === 'STUDENT' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${inputId}-student-code`} className="label-base">
                  รหัสนักศึกษา <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-student-code`}
                  type="text"
                  value={form.studentCode}
                  onChange={(event) => update('studentCode', event.target.value)}
                  placeholder="เช่น 68201010001"
                  maxLength={30}
                  className={cn('input-base tabular-nums', errors.studentCode && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.studentCode)}
                  disabled={submitting}
                />
                <FieldError message={errors.studentCode} />
              </div>
              <div>
                <label htmlFor={`${inputId}-education-level`} className="label-base">
                  ระดับการศึกษา <span className="text-[#F87171]">*</span>
                </label>
                <select
                  id={`${inputId}-education-level`}
                  value={form.educationLevel}
                  onChange={(event) => update('educationLevel', event.target.value)}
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
                <label htmlFor={`${inputId}-department`} className="label-base">
                  แผนกวิชา / สาขา <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-department`}
                  type="text"
                  value={form.department}
                  onChange={(event) => update('department', event.target.value)}
                  placeholder="เช่น แผนกวิชาช่างไฟฟ้ากำลัง"
                  maxLength={100}
                  className={cn('input-base', errors.department && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.department)}
                  disabled={submitting}
                />
                <FieldError message={errors.department} />
              </div>
            </div>
          ) : null}

          {form.userType === 'TEACHER' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${inputId}-employee-code`} className="label-base">
                  รหัสบุคลากร / ครู <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-employee-code`}
                  type="text"
                  value={form.employeeCode}
                  onChange={(event) => update('employeeCode', event.target.value)}
                  placeholder="เช่น T-1024"
                  maxLength={30}
                  className={cn('input-base tabular-nums', errors.employeeCode && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.employeeCode)}
                  disabled={submitting}
                />
                <FieldError message={errors.employeeCode} />
              </div>
              <div>
                <label htmlFor={`${inputId}-position`} className="label-base">
                  ตำแหน่ง <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-position`}
                  type="text"
                  value={form.position}
                  onChange={(event) => update('position', event.target.value)}
                  placeholder="เช่น ครูชำนาญการ"
                  maxLength={100}
                  className={cn('input-base', errors.position && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.position)}
                  disabled={submitting}
                />
                <FieldError message={errors.position} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${inputId}-department`} className="label-base">
                  แผนกวิชา / ฝ่าย <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-department`}
                  type="text"
                  value={form.department}
                  onChange={(event) => update('department', event.target.value)}
                  placeholder="เช่น แผนกวิชาช่างยนต์"
                  maxLength={100}
                  className={cn('input-base', errors.department && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.department)}
                  disabled={submitting}
                />
                <FieldError message={errors.department} />
              </div>
            </div>
          ) : null}

          {form.userType === 'EXPERT' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${inputId}-organization`} className="label-base">
                  หน่วยงาน / สังกัด <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-organization`}
                  type="text"
                  value={form.organization}
                  onChange={(event) => update('organization', event.target.value)}
                  placeholder="เช่น บริษัท ตรังเทคโนโลยียานยนต์ จำกัด"
                  maxLength={150}
                  className={cn('input-base', errors.organization && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.organization)}
                  disabled={submitting}
                />
                <FieldError message={errors.organization} />
              </div>
              <div>
                <label htmlFor={`${inputId}-expertise`} className="label-base">
                  ด้านความเชี่ยวชาญ <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id={`${inputId}-expertise`}
                  type="text"
                  value={form.expertise}
                  onChange={(event) => update('expertise', event.target.value)}
                  placeholder="เช่น ระบบไฟฟ้ายานยนต์"
                  maxLength={200}
                  className={cn('input-base', errors.expertise && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.expertise)}
                  disabled={submitting}
                />
                <FieldError message={errors.expertise} />
              </div>
            </div>
          ) : null}

          {form.userType === 'ADMIN' ? (
            <div>
              <label htmlFor={`${inputId}-department`} className="label-base">
                ฝ่าย / งานที่รับผิดชอบ
              </label>
              <input
                id={`${inputId}-department`}
                type="text"
                value={form.department}
                onChange={(event) => update('department', event.target.value)}
                placeholder="เช่น งานยานพาหนะ"
                maxLength={100}
                className="input-base"
                disabled={submitting}
              />
            </div>
          ) : null}
        </fieldset>

        {/* สถานะการใช้งาน */}
        <label
          htmlFor={`${inputId}-active`}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3.5 transition-colors hover:border-matte-border-hover"
        >
          <input
            id={`${inputId}-active`}
            type="checkbox"
            checked={form.isActive}
            onChange={(event) => update('isActive', event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
            disabled={submitting}
          />
          <span>
            <span className="block text-sm font-medium leading-normal text-matte-text-primary">
              เปิดใช้งานบัญชี (Active)
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-matte-text-secondary">
              หากปิดใช้งาน ผู้ใช้นี้จะไม่สามารถเข้าสู่ระบบหรือส่งคำขอจองรถใหม่ได้ แต่ประวัติการจองเดิมยังคงอยู่
            </span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
