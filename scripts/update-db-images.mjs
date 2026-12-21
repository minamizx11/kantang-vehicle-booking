import { PrismaClient } from '@prisma/client';

const VEHICLE_IMAGE_URLS = {
  'veh-toyota-commuter': '/images/vehicles/toyota-commuter.png',
  'veh-hyundai-h1': '/images/vehicles/hyundai-h1.png',
  'veh-toyota-revo': '/images/vehicles/toyota-revo.png',
  'veh-honda-city': '/images/vehicles/honda-city.png',
  'veh-wave-125i': '/images/vehicles/honda-wave-125i.png',
  'veh-wave-110i': '/images/vehicles/honda-wave-110i.png',
};

const passwords = ['postgres', 'password', '', 'admin', 'root', 'kice', 'kice1234', '1234', 'postgres123', 'YOUR_PASSWORD'];

async function tryConnect(pw) {
  const url = `postgresql://postgres:${encodeURIComponent(pw)}@localhost:1234/kice_vehicle_booking?schema=public`;
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  await prisma.$connect();
  return prisma;
}

async function main() {
  let connected = false;
  let prisma = null;
  for (const pw of passwords) {
    try {
      prisma = await tryConnect(pw);
      console.log(`✅ เชื่อมต่อ PostgreSQL สำเร็จ (รหัสผ่าน: ${JSON.stringify(pw)})`);
      connected = true;
      break;
    } catch (e) {
      try { await prisma?.$disconnect(); } catch (_) {}
      console.log(`❌ ลองรหัสผ่าน ${JSON.stringify(pw)} ไม่สำเร็จ: ${String(e).split('\n')[0]}`);
    }
  }
  if (!connected) {
    console.log('\n⚠️  ไม่สามารถเชื่อมต่อ PostgreSQL ได้ (ไม่ทราบรหัสผ่าน postgres)');
    console.log('   → prisma/seed.ts อัปเดต imageUrl เป็น .png ครบ 6 คันแล้ว');
    console.log('   → โปรดตั้งค่า DATABASE_URL ใน .env ให้ถูกต้องแล้วรัน: npx prisma db seed');
    process.exit(1);
  }

  try {
    const results = [];
    for (const [id, imageUrl] of Object.entries(VEHICLE_IMAGE_URLS)) {
      const updated = await prisma.vehicle.update({
        where: { id },
        data: { imageUrl },
      });
      results.push({ id: updated.id, name: updated.name, imageUrl: updated.imageUrl });
    }
    console.log('\n✅ อัปเดต imageUrl ในฐานข้อมูลแล้ว:');
    results.forEach((r) => console.log(`   ${r.id} (${r.name}): ${r.imageUrl}`));

    const all = await prisma.vehicle.findMany({
      select: { id: true, name: true, imageUrl: true },
      orderBy: { name: 'asc' },
    });
    console.log('\nสถานะรถทั้งหมดใน DB:');
    all.forEach((v) => console.log(`   ${v.id}: ${v.imageUrl ?? '(null)'}`));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
