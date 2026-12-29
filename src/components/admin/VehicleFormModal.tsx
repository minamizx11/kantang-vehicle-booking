'use client';

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AlertCircle, ImageIcon, Loader2, Save, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StatusDot, toneSelectedStyle } from '@/components/ui/StatusBadge';
import {
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import { VEHICLE_IMAGE_PRESETS } from '@/lib/vehicle-image-presets';
import type {
  VehicleGroup,
  VehicleStatus,
  VehicleSubType,
  VehicleView,
} from '@/lib/types';
import { cn } from '@/lib/utils';

interface VehicleFormState {
  name: string;
  brand: string;
  model: string;
  plateNumber: string;
  subType: VehicleSubType;
  seats: string;
  transmission: string;
  fuelType: string;
  cc: string;
  helmets: string;
  mileage: string;
  serviceIntervalKm: string;
  lastServiceMileage: string;
  taxExpiryDate: string;
  actExpiryDate: string;
  insuranceExpiryDate: string;
  insuranceProvider: string;
  status: VehicleStatus;
  imageUrl: string;
  note: string;
  needDriverAvailable: boolean;
}

const CAR_SUBTYPES: VehicleSubType[] = ['VAN', 'SEDAN', 'PICKUP', 'SUV'];
const MOTO_SUBTYPES: VehicleSubType[] = ['UNDERBONE', 'SCOOTER'];
const TRANSMISSION_OPTIONS = ['อัตโนมัติ', 'กึ่งอัตโนมัติ', 'ธรรมดา'];
const FUEL_OPTIONS = ['ดีเซล', 'เบนซิน', 'ไฮบริด', 'ไฟฟ้า'];
const BRAND_SUGGESTIONS = ['Toyota', 'Honda', 'Hyundai', 'Isuzu', 'Mitsubishi', 'Mazda', 'Suzuki', 'Yamaha', 'Kawasaki'];

function defaultState(group: VehicleGroup): VehicleFormState {
  return {
    name: '',
    brand: '',
    model: '',
    plateNumber: '',
    subType: group === 'CAR' ? 'VAN' : 'UNDERBONE',
    seats: group === 'CAR' ? '5' : '',
    transmission: group === 'CAR' ? 'อัตโนมัติ' : '',
    fuelType: group === 'CAR' ? 'ดีเซล' : 'เบนซิน',
    cc: group === 'MOTORCYCLE' ? '125' : '',
    helmets: group === 'MOTORCYCLE' ? '2' : '',
    mileage: '0',
    serviceIntervalKm: group === 'CAR' ? '10000' : '4000',
    lastServiceMileage: '0',
    taxExpiryDate: '',
    actExpiryDate: '',
    insuranceExpiryDate: '',
    insuranceProvider: '',
    status: 'AVAILABLE',
    imageUrl: '/vehicles/placeholder.svg',
    note: '',
    needDriverAvailable: group === 'CAR',
  };
}

function isoToDateInput(value: string | null): string {
  if (!value) return '';
  return value.slice(0, 10);
}

function stateFromVehicle(vehicle: VehicleView): VehicleFormState {
  return {
    name: vehicle.name,
    brand: vehicle.brand,
    model: vehicle.model,
    plateNumber: vehicle.plateNumber,
    subType: vehicle.subType,
    seats: vehicle.seats !== null ? String(vehicle.seats) : '',
    transmission: vehicle.transmission ?? '',
    fuelType: vehicle.fuelType ?? '',
    cc: vehicle.cc !== null ? String(vehicle.cc) : '',
    helmets: vehicle.helmets !== null ? String(vehicle.helmets) : '',
    mileage: String(vehicle.mileage),
    serviceIntervalKm: String(vehicle.serviceIntervalKm),
    lastServiceMileage: String(vehicle.lastServiceMileage),
    taxExpiryDate: isoToDateInput(vehicle.taxExpiryDate),
    actExpiryDate: isoToDateInput(vehicle.actExpiryDate),
    insuranceExpiryDate: isoToDateInput(vehicle.insuranceExpiryDate),
    insuranceProvider: vehicle.insuranceProvider ?? '',
    status: vehicle.status,
    imageUrl: vehicle.imageUrl || '/vehicles/placeholder.svg',
    note: vehicle.note ?? '',
    needDriverAvailable: vehicle.needDriverAvailable,
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

function parseOptionalInt(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? Math.trunc(n) : Number.NaN;
}

export function VehicleFormModal({
  open,
  onClose,
  mode,
  group,
  vehicle,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  group: VehicleGroup;
  vehicle: VehicleView | null;
  onSaved: (vehicle: VehicleView) => void;
}) {
  const [form, setForm] = useState<VehicleFormState>(() => defaultState(group));
  const [nameTouched, setNameTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && vehicle) {
      setForm(stateFromVehicle(vehicle));
      setNameTouched(true);
    } else {
      setForm(defaultState(group));
      setNameTouched(false);
    }
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
    setImageError(false);
    setUploadingImage(false);
    setUploadError(null);
    setIsDragging(false);
  }, [open, mode, vehicle, group]);

  const isCar = group === 'CAR';
  const subtypeOptions = isCar ? CAR_SUBTYPES : MOTO_SUBTYPES;
  const inputId = `vehicle-form-${group.toLowerCase()}`;

  function update<K extends keyof VehicleFormState>(key: K, value: VehicleFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'imageUrl') {
      setImageError(false);
      setUploadError(null);
    }
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (submitError) setSubmitError(null);
  }

  async function handleImageFile(file: File) {
    if (uploadingImage) return;
    setUploadError(null);

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setUploadError('รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB');
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/uploads/vehicle-image', {
        method: 'POST',
        body: formData,
      });
      const data = (await response.json().catch(() => null)) as
        | { imageUrl?: string; error?: string }
        | null;

      if (!response.ok || !data?.imageUrl) {
        setUploadError(data?.error ?? 'อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      update('imageUrl', data.imageUrl);
    } catch {
      setUploadError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่ออัปโหลดรูปภาพได้');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleImageFile(file);
  }

  function handleBrandModel(key: 'brand' | 'model', value: string) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (!nameTouched) {
        next.name = `${next.brand.trim()} ${next.model.trim()}`.trim();
      }
      return next;
    });
    setErrors((prev) => {
      if (!prev[key] && !prev.name) return prev;
      const next = { ...prev };
      delete next[key];
      delete next.name;
      return next;
    });
    if (submitError) setSubmitError(null);
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (form.brand.trim().length < 1) next.brand = 'กรุณาระบุยี่ห้อรถ';
    if (form.model.trim().length < 1) next.model = 'กรุณาระบุรุ่นรถ';
    if (form.name.trim().length < 2) next.name = 'กรุณาระบุชื่อรถ (อย่างน้อย 2 ตัวอักษร)';
    if (form.plateNumber.trim().length < 2) next.plateNumber = 'กรุณาระบุทะเบียนรถ';

    const mileage = Number(form.mileage);
    if (form.mileage.trim() === '' || !Number.isInteger(mileage) || mileage < 0) {
      next.mileage = 'เลขไมล์ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป';
    }

    const serviceIntervalKm = Number(form.serviceIntervalKm);
    if (
      form.serviceIntervalKm.trim() === '' ||
      !Number.isInteger(serviceIntervalKm) ||
      serviceIntervalKm < 500 ||
      serviceIntervalKm > 100000
    ) {
      next.serviceIntervalKm = 'รอบเช็คระยะต้องเป็นจำนวนเต็ม 500–100,000 กม.';
    }

    const lastServiceMileage = Number(form.lastServiceMileage);
    if (
      form.lastServiceMileage.trim() === '' ||
      !Number.isInteger(lastServiceMileage) ||
      lastServiceMileage < 0
    ) {
      next.lastServiceMileage = 'เลขไมล์เช็คระยะล่าสุดต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป';
    }

    if (isCar) {
      const seats = Number(form.seats);
      if (form.seats.trim() === '' || !Number.isInteger(seats) || seats < 1 || seats > 60) {
        next.seats = 'จำนวนที่นั่งต้องเป็นจำนวนเต็ม 1–60';
      }
    } else {
      const cc = Number(form.cc);
      if (form.cc.trim() === '' || !Number.isInteger(cc) || cc < 1 || cc > 3000) {
        next.cc = 'ขนาดเครื่องยนต์ต้องเป็นจำนวนเต็ม 1–3000 ซีซี';
      }
      const helmets = Number(form.helmets);
      if (form.helmets.trim() !== '' && (!Number.isInteger(helmets) || helmets < 0 || helmets > 20)) {
        next.helmets = 'จำนวนหมวกกันน็อกต้องเป็นจำนวนเต็ม 0–20 ใบ';
      }
    }

    const imageUrl = form.imageUrl.trim();
    if (imageUrl && !imageUrl.startsWith('/') && !/^https?:\/\//i.test(imageUrl)) {
      next.imageUrl = 'URL รูปภาพต้องขึ้นต้นด้วย / หรือ http(s)://';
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

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      plateNumber: form.plateNumber.trim(),
      group,
      subType: form.subType,
      fuelType: form.fuelType.trim() || null,
      mileage: Number(form.mileage),
      serviceIntervalKm: Number(form.serviceIntervalKm),
      lastServiceMileage: Number(form.lastServiceMileage),
      taxExpiryDate: form.taxExpiryDate ? `${form.taxExpiryDate}T00:00:00.000+07:00` : null,
      actExpiryDate: form.actExpiryDate ? `${form.actExpiryDate}T00:00:00.000+07:00` : null,
      insuranceExpiryDate: form.insuranceExpiryDate
        ? `${form.insuranceExpiryDate}T00:00:00.000+07:00`
        : null,
      insuranceProvider: form.insuranceProvider.trim() || null,
      status: form.status,
      imageUrl: form.imageUrl.trim() || null,
      note: form.note.trim() || null,
    };

    if (isCar) {
      payload.seats = parseOptionalInt(form.seats);
      payload.transmission = form.transmission.trim() || null;
      payload.needDriverAvailable = form.needDriverAvailable;
    } else {
      payload.cc = parseOptionalInt(form.cc);
      payload.helmets = parseOptionalInt(form.helmets);
      payload.needDriverAvailable = false;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const url = mode === 'create' ? '/api/vehicles' : `/api/vehicles/${vehicle?.id}`;
      const response = await fetch(url, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => null)) as
        | { vehicle?: VehicleView; error?: string; fieldErrors?: Record<string, string[]> }
        | null;

      if (!response.ok || !data?.vehicle) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setErrors(mapped);
        }
        setSubmitError(data?.error ?? 'ไม่สามารถบันทึกข้อมูลรถได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      onSaved(data.vehicle);
    } catch {
      setSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  const previewSrc = form.imageUrl.trim() || '/vehicles/placeholder.svg';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? (isCar ? 'เพิ่มรถยนต์ใหม่' : 'เพิ่มรถมอเตอร์ไซค์ใหม่') : 'แก้ไขข้อมูลรถ'}
      description={
        mode === 'create'
          ? 'กรอกข้อมูลรถให้ครบถ้วน รหัสรถจะถูกสร้างโดยอัตโนมัติ'
          : `แก้ไขข้อมูล ${vehicle?.name ?? ''} — การเปลี่ยนแปลงจะแสดงบนหน้าเว็บผู้ใช้งานทันที`
      }
      size="xl"
      preventClose={submitting}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            ยกเลิก
          </Button>
          <Button type="submit" form="vehicle-form" loading={submitting}>
            {!submitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
            {mode === 'create' ? 'เพิ่มรถเข้าระบบ' : 'บันทึกการแก้ไข'}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} noValidate className="space-y-6">
        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm leading-relaxed text-[#F87171]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{submitError}</p>
          </div>
        ) : null}

        {/* ข้อมูลพื้นฐาน */}
        <fieldset>
          <legend className="text-sm font-semibold leading-normal text-matte-text-primary">
            1. ข้อมูลพื้นฐาน
          </legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${inputId}-subtype`} className="label-base">
                ประเภทย่อย <span className="text-[#F87171]">*</span>
              </label>
              <select
                id={`${inputId}-subtype`}
                value={form.subType}
                onChange={(event) => update('subType', event.target.value as VehicleSubType)}
                className="select-base"
              >
                {subtypeOptions.map((subType) => (
                  <option key={subType} value={subType}>
                    {VEHICLE_SUBTYPE_CONFIG[subType].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${inputId}-plate`} className="label-base">
                ทะเบียนรถ <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-plate`}
                type="text"
                value={form.plateNumber}
                onChange={(event) => update('plateNumber', event.target.value)}
                placeholder={isCar ? 'เช่น นข 1011 ตรัง' : 'เช่น 1กข 1122 ตรัง'}
                maxLength={30}
                className={cn('input-base tabular-nums', errors.plateNumber && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.plateNumber)}
              />
              <FieldError message={errors.plateNumber} />
            </div>

            <div>
              <label htmlFor={`${inputId}-brand`} className="label-base">
                ยี่ห้อ <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-brand`}
                type="text"
                list={`${inputId}-brand-list`}
                value={form.brand}
                onChange={(event) => handleBrandModel('brand', event.target.value)}
                placeholder="เช่น Toyota, Honda"
                maxLength={60}
                className={cn('input-base', errors.brand && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.brand)}
              />
              <datalist id={`${inputId}-brand-list`}>
                {BRAND_SUGGESTIONS.map((brand) => (
                  <option key={brand} value={brand} />
                ))}
              </datalist>
              <FieldError message={errors.brand} />
            </div>

            <div>
              <label htmlFor={`${inputId}-model`} className="label-base">
                รุ่น <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-model`}
                type="text"
                value={form.model}
                onChange={(event) => handleBrandModel('model', event.target.value)}
                placeholder={isCar ? 'เช่น Commuter, Hilux Revo' : 'เช่น Wave 125i'}
                maxLength={80}
                className={cn('input-base', errors.model && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.model)}
              />
              <FieldError message={errors.model} />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={`${inputId}-name`} className="label-base">
                ชื่อรถที่แสดงบนหน้าเว็บ <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-name`}
                type="text"
                value={form.name}
                onChange={(event) => {
                  setNameTouched(true);
                  update('name', event.target.value);
                }}
                placeholder="เช่น Toyota Commuter"
                maxLength={120}
                className={cn('input-base', errors.name && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.name)}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
                ระบบจะสร้างชื่อจากยี่ห้อและรุ่นให้อัตโนมัติ หากยังไม่มีการแก้ไขชื่อด้วยตนเอง
              </p>
              <FieldError message={errors.name} />
            </div>
          </div>
        </fieldset>

        <div className="h-px bg-matte-border" aria-hidden="true" />

        {/* สเปกและรายละเอียด */}
        <fieldset>
          <legend className="text-sm font-semibold leading-normal text-matte-text-primary">
            2. สเปกและรายละเอียดการใช้งาน
          </legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {isCar ? (
              <>
                <div>
                  <label htmlFor={`${inputId}-seats`} className="label-base">
                    จำนวนที่นั่ง <span className="text-[#F87171]">*</span>
                  </label>
                  <input
                    id={`${inputId}-seats`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={60}
                    value={form.seats}
                    onChange={(event) => update('seats', event.target.value)}
                    className={cn('input-base tabular-nums', errors.seats && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.seats)}
                  />
                  <FieldError message={errors.seats} />
                </div>
                <div>
                  <label htmlFor={`${inputId}-transmission`} className="label-base">
                    ระบบเกียร์
                  </label>
                  <select
                    id={`${inputId}-transmission`}
                    value={form.transmission}
                    onChange={(event) => update('transmission', event.target.value)}
                    className="select-base"
                  >
                    <option value="">ไม่ระบุ</option>
                    {TRANSMISSION_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor={`${inputId}-cc`} className="label-base">
                    ขนาดเครื่องยนต์ (ซีซี) <span className="text-[#F87171]">*</span>
                  </label>
                  <input
                    id={`${inputId}-cc`}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={3000}
                    value={form.cc}
                    onChange={(event) => update('cc', event.target.value)}
                    placeholder="เช่น 125"
                    className={cn('input-base tabular-nums', errors.cc && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.cc)}
                  />
                  <FieldError message={errors.cc} />
                </div>
                <div>
                  <label htmlFor={`${inputId}-helmets`} className="label-base">
                    จำนวนหมวกกันน็อกพร้อมใช้ (ใบ)
                  </label>
                  <input
                    id={`${inputId}-helmets`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={20}
                    value={form.helmets}
                    onChange={(event) => update('helmets', event.target.value)}
                    className={cn('input-base tabular-nums', errors.helmets && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.helmets)}
                  />
                  <FieldError message={errors.helmets} />
                </div>
              </>
            )}

            <div>
              <label htmlFor={`${inputId}-fuel`} className="label-base">
                เชื้อเพลิง
              </label>
              <select
                id={`${inputId}-fuel`}
                value={form.fuelType}
                onChange={(event) => update('fuelType', event.target.value)}
                className="select-base"
              >
                <option value="">ไม่ระบุ</option>
                {FUEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${inputId}-mileage`} className="label-base">
                เลขไมล์ล่าสุด (กิโลเมตร) <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-mileage`}
                type="number"
                inputMode="numeric"
                min={0}
                value={form.mileage}
                onChange={(event) => update('mileage', event.target.value)}
                className={cn('input-base tabular-nums', errors.mileage && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.mileage)}
              />
              <FieldError message={errors.mileage} />
            </div>

            <div>
              <label htmlFor={`${inputId}-service-interval`} className="label-base">
                รอบเช็คระยะมาตรฐาน (กม.) <span className="text-[#F87171]">*</span>
              </label>
              <input
                id={`${inputId}-service-interval`}
                type="number"
                inputMode="numeric"
                min={500}
                max={100000}
                step={500}
                value={form.serviceIntervalKm}
                onChange={(event) => update('serviceIntervalKm', event.target.value)}
                placeholder={isCar ? 'เช่น 10000' : 'เช่น 4000'}
                className={cn('input-base tabular-nums', errors.serviceIntervalKm && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.serviceIntervalKm)}
              />
              <p className="mt-1 text-[11px] text-matte-text-muted">
                {isCar ? 'แนะนำ 10,000 กม. สำหรับรถยนต์' : 'แนะนำ 4,000–5,000 กม. สำหรับรถมอเตอร์ไซค์'}
              </p>
              <FieldError message={errors.serviceIntervalKm} />
            </div>

            <div>
              <label htmlFor={`${inputId}-last-service`} className="label-base">
                เลขไมล์ตอนเช็คระยะครั้งล่าสุด (กม.)
              </label>
              <input
                id={`${inputId}-last-service`}
                type="number"
                inputMode="numeric"
                min={0}
                value={form.lastServiceMileage}
                onChange={(event) => update('lastServiceMileage', event.target.value)}
                className={cn('input-base tabular-nums', errors.lastServiceMileage && 'border-[#EF4444]')}
                aria-invalid={Boolean(errors.lastServiceMileage)}
              />
              <p className="mt-1 text-[11px] tabular-nums text-matte-text-muted">
                รอบเช็คระยะถัดไป:{' '}
                {(
                  (Number(form.lastServiceMileage) || 0) + (Number(form.serviceIntervalKm) || 0)
                ).toLocaleString('en-US')}{' '}
                กม.
              </p>
              <FieldError message={errors.lastServiceMileage} />
            </div>

            {isCar ? (
              <div className="sm:col-span-2">
                <label
                  htmlFor={`${inputId}-driver`}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3.5 transition-colors hover:border-matte-border-hover"
                >
                  <input
                    id={`${inputId}-driver`}
                    type="checkbox"
                    checked={form.needDriverAvailable}
                    onChange={(event) => update('needDriverAvailable', event.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
                  />
                  <span>
                    <span className="block text-sm font-medium leading-normal text-matte-text-primary">
                      รถคันนี้มีบริการพนักงานขับรถ
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-matte-text-secondary">
                      หากเปิดไว้ ผู้ขอใช้จะเลือก “ต้องการพนักงานขับรถ” ได้ในแบบฟอร์มจอง
                    </span>
                  </span>
                </label>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-matte-border bg-matte-canvas/50 p-3.5 text-xs leading-relaxed text-matte-text-secondary sm:col-span-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-matte-text-muted" aria-hidden="true" />
                รถจักรยานยนต์ไม่มีบริการพนักงานขับรถ ผู้ขอใช้ต้องรับรถและขับเองเสมอ
              </div>
            )}
          </div>
        </fieldset>

        <div className="h-px bg-matte-border" aria-hidden="true" />

        {/* เอกสารรถ: ภาษี / พ.ร.บ. / ประกันภัย */}
        <fieldset>
          <legend className="text-sm font-semibold leading-normal text-matte-text-primary">
            3. เอกสารรถ (ภาษีประจำปี · พ.ร.บ. · ประกันภัย)
          </legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${inputId}-tax-expiry`} className="label-base">
                วันหมดอายุภาษีประจำปี
              </label>
              <input
                id={`${inputId}-tax-expiry`}
                type="date"
                value={form.taxExpiryDate}
                onChange={(event) => update('taxExpiryDate', event.target.value)}
                className="input-base tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={`${inputId}-act-expiry`} className="label-base">
                วันหมดอายุ พ.ร.บ.
              </label>
              <input
                id={`${inputId}-act-expiry`}
                type="date"
                value={form.actExpiryDate}
                onChange={(event) => update('actExpiryDate', event.target.value)}
                className="input-base tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={`${inputId}-insurance-expiry`} className="label-base">
                วันหมดอายุประกันภัย
              </label>
              <input
                id={`${inputId}-insurance-expiry`}
                type="date"
                value={form.insuranceExpiryDate}
                onChange={(event) => update('insuranceExpiryDate', event.target.value)}
                className="input-base tabular-nums"
              />
            </div>

            <div>
              <label htmlFor={`${inputId}-insurance-provider`} className="label-base">
                บริษัทประกัน / ประเภทประกัน
              </label>
              <input
                id={`${inputId}-insurance-provider`}
                type="text"
                value={form.insuranceProvider}
                onChange={(event) => update('insuranceProvider', event.target.value)}
                placeholder="เช่น วิริยะประกันภัย (ชั้น 1)"
                maxLength={120}
                className="input-base"
              />
            </div>
          </div>
        </fieldset>

        <div className="h-px bg-matte-border" aria-hidden="true" />

        {/* สถานะและรูปภาพ */}
        <fieldset>
          <legend className="text-sm font-semibold leading-normal text-matte-text-primary">
            4. สถานะสีและรูปภาพรถ
          </legend>

          <div className="mt-4">
            <p className="label-base">สถานะการใช้งาน</p>
            <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="เลือกสถานะรถ">
              {VEHICLE_STATUS_ORDER.map((status) => {
                const tone = VEHICLE_STATUS_CONFIG[status];
                const active = form.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('status', status)}
                    className={cn(
                      'flex min-h-[56px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                      active
                        ? ''
                        : 'border-matte-border bg-matte-elevated text-matte-text-secondary hover:border-matte-border-hover hover:text-matte-text-primary',
                    )}
                    style={active ? toneSelectedStyle(tone) : undefined}
                  >
                    <StatusDot tone={tone} pulse={false} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium leading-normal">{tone.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-normal opacity-80">
                        {status === 'AVAILABLE' ? 'สีเขียว' : status === 'IN_USE' ? 'สีส้ม' : 'สีแดง'} ·{' '}
                        {status === 'AVAILABLE' ? 'พร้อมจอง' : status === 'IN_USE' ? 'กำลังใช้งาน' : 'งดใช้'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="space-y-4">
              {/* อัปโหลดรูปถ่ายรถจริง (Drag & Drop หรือคลิกเลือกไฟล์) */}
              <div>
                <p className="label-base">อัปโหลดรูปถ่ายรถจริง (JPG / PNG / WebP · ไม่เกิน 5 MB)</p>
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors',
                    isDragging
                      ? 'border-matte-accent bg-matte-elevated'
                      : 'border-matte-border bg-matte-canvas/40 hover:border-matte-border-hover',
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingImage || submitting}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleImageFile(file);
                    }}
                  />
                  {uploadingImage ? (
                    <div className="flex items-center gap-2 text-sm text-matte-text-primary">
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      <span>กำลังอัปโหลดรูปภาพ...</span>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="h-6 w-6 text-matte-text-secondary" aria-hidden="true" />
                      <p className="mt-2 text-xs text-matte-text-secondary">
                        ลากไฟล์รูปภาพมาวางที่นี่ หรือ{' '}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={submitting}
                          className="font-semibold text-matte-text-primary underline underline-offset-2 hover:text-white"
                        >
                          คลิกเลือกไฟล์จากเครื่อง
                        </button>
                      </p>
                      <p className="mt-1 text-[11px] text-matte-text-muted">
                        รองรับ .jpg, .png, .webp ขนาดสูงสุด 5 MB
                      </p>
                    </>
                  )}
                </div>
                {uploadError ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{uploadError}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor={`${inputId}-image`} className="label-base">
                  หรือระบุ URL รูปภาพรถ
                </label>
                <div className="relative">
                  <ImageIcon
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id={`${inputId}-image`}
                    type="text"
                    value={form.imageUrl}
                    onChange={(event) => update('imageUrl', event.target.value)}
                    placeholder="/uploads/vehicles/... หรือ https://..."
                    maxLength={500}
                    className={cn('input-base pl-10', errors.imageUrl && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.imageUrl)}
                  />
                </div>
                <FieldError message={errors.imageUrl} />
              </div>

              <div>
                <p className="text-xs leading-relaxed text-matte-text-muted">หรือเลือกรูปภาพตัวอย่างในระบบ</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {VEHICLE_IMAGE_PRESETS.map((preset) => {
                    const active = form.imageUrl.trim() === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => update('imageUrl', preset.url)}
                        aria-pressed={active}
                        title={preset.label}
                        className={cn(
                          'group overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                          active
                            ? 'border-matte-accent bg-matte-elevated'
                            : 'border-matte-border bg-matte-elevated hover:border-matte-border-hover',
                        )}
                      >
                        <span className="block aspect-[16/9] overflow-hidden bg-matte-canvas">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={preset.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                        </span>
                        <span className="block truncate px-2 py-1.5 text-[11px] leading-normal text-matte-text-secondary">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <p className="label-base">ตัวอย่างรูปภาพ</p>
              <div className="overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
                <div className="relative aspect-[16/10]">
                  {previewSrc && !imageError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={previewSrc}
                      src={previewSrc}
                      alt="ตัวอย่างรูปภาพรถ"
                      className="h-full w-full object-cover"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-matte-text-muted">
                      <ImageIcon className="h-6 w-6" aria-hidden="true" />
                      <span className="px-3 text-center text-xs leading-relaxed">ไม่สามารถแสดงรูปภาพจาก URL นี้ได้</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-matte-border px-3 py-2">
                  <p className="truncate text-[11px] leading-normal text-matte-text-muted">
                    {form.name.trim() || 'ตัวอย่างรถ'}
                  </p>
                  {form.imageUrl && form.imageUrl !== '/vehicles/placeholder.svg' ? (
                    <button
                      type="button"
                      onClick={() => update('imageUrl', '/vehicles/placeholder.svg')}
                      title="ลบรูปและใช้รูปเริ่มต้น"
                      className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#F87171] hover:bg-[rgba(239,68,68,0.12)]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      ลบรูป
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor={`${inputId}-note`} className="label-base">
              หมายเหตุ / รายละเอียดเพิ่มเติม
            </label>
            <textarea
              id={`${inputId}-note`}
              value={form.note}
              onChange={(event) => update('note', event.target.value)}
              placeholder="เช่น รถตู้ส่วนกลางสำหรับคณะศึกษาดูงานและกิจกรรมของวิทยาลัยฯ"
              maxLength={500}
              rows={2}
              className="input-base resize-y"
            />
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
