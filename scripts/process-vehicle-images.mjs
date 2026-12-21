import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const ROOT = 'c:\\ระบบจองรถในวิทลัยการอาชีพกันตัง';
const VEHICLES_DIR = path.join(ROOT, 'public', 'images', 'vehicles');

/** สีขาวล้วน: R>240, G>240, B>240 */
function isWhite(r, g, b) {
  return r > 240 && g > 240 && b > 240;
}

/**
 * ตรวจพิกเซล 4 มุมของภาพ
 * คืนค่า { corners: [{x,y,r,g,b,a,transparent,white}], pass: boolean }
 */
async function inspectCorners(filePath) {
  const img = sharp(filePath);
  const meta = await img.metadata();
  const { width, height } = meta;
  const hasAlpha = meta.hasAlphaChannel === true;
  const channels = meta.channels || 3;

  const buf = Buffer.from(await img.raw().toBuffer());
  const cp = channels; // channels per pixel (3=RGB, 4=RGBA)

  function px(x, y) {
    const i = (y * width + x) * cp;
    return {
      x, y,
      r: buf[i], g: buf[i + 1], b: buf[i + 2],
      a: cp === 4 ? buf[i + 3] : 255,
    };
  }

  // 4 มุม + เล็กน้อยเข้ามาในภาพ (กันขอบ 1 px ผิดปกติ)
  const sample = [
    px(0, 0), px(width - 1, 0), px(0, height - 1), px(width - 1, height - 1),
    px(3, 3), px(width - 4, 3), px(3, height - 4), px(width - 4, height - 4),
  ];

  const corners = sample.map((p) => ({
    ...p,
    transparent: p.a === 0,
    white: isWhite(p.r, p.g, p.b) && p.a === 255,
    ok: p.a === 0 || (isWhite(p.r, p.g, p.b) && p.a === 255),
  }));

  const pass = corners.every((c) => c.ok);
  return { width, height, channels, hasAlpha, corners, pass };
}

/**
 * ตัดพื้นหลังสีขาวรอบนอกออกโดย flood-fill จาก 4 มุม
 * เฉพาะพิกเซลสีขาวที่เชื่อมต่อถึงมุมใดมุมหนึ่งเท่านั้นที่จะถูกทำให้โปร่งใส
 */
async function removeWhiteBackground(filePath, outPath) {
  const img = sharp(filePath);
  const meta = await img.metadata();
  const { width, height } = meta;
  const cp = meta.channels || 3;
  const buf = Buffer.from(await img.raw().toBuffer());

  const visited = new Uint8Array(width * height);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const id = y * width + x;
    if (visited[id]) return;
    const i = id * cp;
    const r = buf[i], g = buf[i + 1], b = buf[i + 2], a = cp === 4 ? buf[i + 3] : 255;
    if (a === 0 || isWhite(r, g, b)) {
      visited[id] = 1;
      queue.push({ x, y, id });
      // ทำให้โปร่งใส (ตั้งค่า alpha = 0)
      if (cp === 4) buf[i + 3] = 0;
    }
  };

  // เมล็ดจาก 4 มุม
  push(0, 0);
  push(width - 1, 0);
  push(0, height - 1);
  push(width - 1, height - 1);

  // ตรวจสอบเพิ่มเติมบริเวณใกล้มุมเพื่อความครอบคลุม
  push(3, 0); push(0, 3); push(width - 4, 0); push(width - 1, 3);
  push(3, height - 1); push(0, height - 4); push(width - 4, height - 1); push(width - 1, height - 4);

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dx, dy] of dirs) {
      push(cur.x + dx, cur.y + dy);
    }
  }

  // ถ้าภาพเดิมไม่มีแถบ alpha ให้สร้างแถบ alpha ขึ้นมา (channels 3 -> 4)
  let finalBuf = buf;
  if (cp === 3) {
    finalBuf = Buffer.alloc(width * height * 4);
    for (let id = 0; id < width * height; id++) {
      const si = id * 3;
      const di = id * 4;
      finalBuf[di] = buf[si];
      finalBuf[di + 1] = buf[si + 1];
      finalBuf[di + 2] = buf[si + 2];
      finalBuf[di + 3] = visited[id] ? 0 : 255;
    }
  }

  await sharp(finalBuf, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outPath);
  return { clearedPixels: visited.reduce((a, b) => a + b, 0) };
}

async function main() {
  const targets = [
    { in: path.join(VEHICLES_DIR, 'honda-wave-125i.src.png'), out: path.join(VEHICLES_DIR, 'honda-wave-125i.png') },
    { in: path.join(VEHICLES_DIR, 'honda-wave-110i.src.png'), out: path.join(VEHICLES_DIR, 'honda-wave-110i.png') },
  ];

  console.log('==================================================');
  console.log('ตรวจพิกเซล 4 มุมของภาพรถ (ก่อนตัดพื้นหลัง)');
  console.log('==================================================');

  for (const t of targets) {
    if (!fs.existsSync(t.in)) {
      console.log(`\n[ไม่พบไฟล์ต้นทาง] ${t.in}`);
      continue;
    }
    const report = await inspectCorners(t.in);
    console.log(`\n--- ${path.basename(t.in)} ---`);
    console.log(`ขนาด: ${report.width}x${report.height} channels=${report.channels} hasAlpha=${report.hasAlpha}`);
    for (const c of report.corners) {
      let tag = c.transparent ? 'โปร่งใส' : c.white ? 'ขาวล้วน' : 'สีฉากหลัง';
      console.log(`มุม(${c.x},${c.y}) R=${c.r} G=${c.g} B=${c.b} A=${c.a} | ${tag}`);
    }
    console.log(`ผลการตรวจ: ${report.pass ? 'PASS (ผ่านเกณฑ์)' : 'FAIL (ไม่ผ่าน — มีฉากหลังสีอื่น)'}`);

    if (!report.pass) {
      console.log('>>> ลบทิ้งและหาใหม่ (ห้ามนำมาใช้ในเว็บ)');
      fs.unlinkSync(t.in);
      continue;
    }

    // ถ้าผ่านและเป็นพื้นหลังขาวล้วน → ตัดพื้นหลังออกเป็นโปร่งใส PNG
    const anyWhite = report.corners.some((c) => c.white);
    if (anyWhite) {
      const res = await removeWhiteBackground(t.in, t.out);
      console.log(`>>> ตัดพื้นหลังขาวออก (flood-fill) แล้ว → ${t.out} (เคลียร์ ${res.clearedPixels} พิกเซล)`);
      fs.unlinkSync(t.in);
    } else {
      // โปร่งใสอยู่แล้ว → แปลงเป็น PNG ธรรมดา
      await sharp(t.in).png({ compressionLevel: 9 }).toFile(t.out);
      fs.unlinkSync(t.in);
      console.log(`>>> โปร่งใสอยู่แล้ว → บันทึกเป็น ${t.out}`);
    }
  }

  console.log('\n==================================================');
  console.log('ตรวจสอบซ้ำหลังบันทึกไฟล์ PNG ใหม่ (ต้องเป็นโปร่งใสทั้ง 4 มุม)');
  console.log('==================================================');
  const outs = fs.readdirSync(VEHICLES_DIR).filter((f) => f.endsWith('.png'));
  for (const f of outs) {
    const fp = path.join(VEHICLES_DIR, f);
    const r = await inspectCorners(fp);
    const allTransparent = r.corners.every((c) => c.transparent);
    console.log(`${f}: ${r.width}x${r.height} | 4มุมโปร่งใส=${allTransparent} | ${r.corners.map((c) => `A=${c.a}`).join(' ')}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
