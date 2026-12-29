import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { jsonError, requireAdminApi, serverError } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TO_EXT: Record<string, 'jpg' | 'png' | 'webp'> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** ตรวจสอบ Magic Bytes เพื่อยืนยันว่าเป็นไฟล์ภาพ JPEG / PNG / WebP จริง */
function detectImageTypeFromMagicBytes(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'webp';
  }

  return null;
}

/** POST /api/uploads/vehicle-image — อัปโหลดรูปถ่ายรถจริง (Admin เท่านั้น, JPG/PNG/WebP ≤ 5MB) */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const formData = await request.formData();
    const entry = formData.get('file');

    if (!entry || !(entry instanceof File)) {
      return jsonError('กรุณาเลือกไฟล์รูปภาพที่ต้องการอัปโหลด', 400);
    }

    if (entry.size <= 0) {
      return jsonError('ไฟล์รูปภาพว่างเปล่า กรุณาเลือกไฟล์ใหม่', 400);
    }

    if (entry.size > MAX_FILE_SIZE_BYTES) {
      return jsonError('ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB', 413);
    }

    const declaredExt = ALLOWED_MIME_TO_EXT[entry.type];
    if (!declaredExt) {
      return jsonError('รองรับเฉพาะไฟล์รูปภาพนามสกุล JPG, PNG หรือ WebP เท่านั้น', 415);
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detectedExt = detectImageTypeFromMagicBytes(buffer);
    if (!detectedExt) {
      return jsonError('เนื้อหาไฟล์ไม่ตรงกับรูปแบบภาพ JPG, PNG หรือ WebP ที่ถูกต้อง', 415);
    }

    // สร้างชื่อไฟล์ใหม่ทั้งหมด (ไม่ใช้ชื่อไฟล์ดิบจากผู้ใช้เพื่อป้องกัน Path Traversal)
    const filename = `vehicle-${Date.now()}-${randomBytes(6).toString('hex')}.${detectedExt}`;
    const contentType =
      detectedExt === 'jpg' ? 'image/jpeg' : detectedExt === 'png' ? 'image/png' : 'image/webp';

    const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    const isVercel = Boolean(process.env.VERCEL);

    // 1) Production บน Vercel: ใช้ Vercel Blob (filesystem เป็น read-only)
    if (blobToken) {
      const blob = await put(`vehicles/${filename}`, buffer, {
        access: 'public',
        contentType,
        addRandomSuffix: false,
        token: blobToken,
      });

      return NextResponse.json({ imageUrl: blob.url }, { status: 201 });
    }

    // 2) บน Vercel แต่ยังไม่ได้ผูก Blob storage: แจ้ง error ชัดเจน
    if (isVercel) {
      return jsonError(
        'ยังไม่ได้ตั้งค่า Vercel Blob (BLOB_READ_WRITE_TOKEN) กรุณาเพิ่ม Blob Storage ในโปรเจกต์ Vercel ก่อนอัปโหลดรูป',
        503,
      );
    }

    // 3) Local / Docker (ไม่ใช่ Vercel): บันทึกลง public/uploads/vehicles ตามเดิม
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'vehicles');
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json(
      { imageUrl: `/uploads/vehicles/${filename}` },
      { status: 201 },
    );
  } catch (error) {
    return serverError('POST /api/uploads/vehicle-image', error);
  }
}
