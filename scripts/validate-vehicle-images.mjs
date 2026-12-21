import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const DIR = 'C:\\ระบบจองรถในวิทลัยการอาชีพกันตัง\\public\\images\\vehicles';
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.png')).sort();

let allPass = true;

async function inspect(file) {
  const fp = path.join(DIR, file);
  const img = sharp(fp);
  const meta = await img.metadata();
  const { width, height, format } = meta;
  const hasAlpha = meta.hasAlphaChannel === true;
  const channels = meta.channels || 3;
  const buf = Buffer.from(await img.raw().toBuffer());
  const cp = channels;
  const corners = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  const cornerVals = corners.map(([x, y]) => {
    const i = (y * width + x) * cp;
    return { x, y, r: buf[i], g: buf[i + 1], b: buf[i + 2], a: cp === 4 ? buf[i + 3] : 255 };
  });
  const allTransparent = cornerVals.every((c) => c.a === 0);
  const size = fs.statSync(fp).size;
  const okWidth = width >= 400;
  const ok = format === 'png' && okWidth && allTransparent;
  if (!ok) allPass = false;
  console.log(
    `${file}: ${format} ${width}x${height} ch=${channels} alpha=${hasAlpha} size=${size} ` +
      `width>=400=${okWidth} 4cornersAlpha0=${allTransparent} corners=[${cornerVals.map((c) => `A=${c.a}`).join(' ')}] ` +
      `${ok ? 'PASS' : 'FAIL'}`,
  );
}

(async () => {
  console.log('==================================================');
  console.log('ตรวจสอบไฟล์ภาพรถทั้งหมด (ก่อนอัปเดตฐานข้อมูล)');
  console.log('==================================================');
  for (const f of files) await inspect(f);
  console.log('==================================================');
  console.log(allPass ? 'ทุกไฟล์ผ่านเกณฑ์ (PNG, กว้าง>=400px, 4มุมโปร่งใส alpha=0)' : 'มีไฟล์ไม่ผ่านเกณฑ์ — ห้ามอัปเดตฐานข้อมูล');
  process.exit(allPass ? 0 : 1);
})();
