import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/password';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 กำลังเตรียมข้อมูลตัวอย่างระบบจองรถ วิทยาลัยการอาชีพกันตัง...');

  // ─────────────────────────── บัญชีผู้ใช้งานเริ่มต้น (upsert, ไม่ลบข้อมูลเดิม) ───────────────────────────
  const users = [
    {
      username: 'admin',
      passwordHash: hashPassword('kice-admin-2569'),
      fullName: 'ผู้ดูแลระบบยานพาหนะ',
      department: 'งานยานพาหนะ',
      phone: '075210000',
      email: 'admin@kice.ac.th',
      role: 'ADMIN' as const,
      userType: 'ADMIN' as const,
      isActive: true,
    },
    {
      username: 'teacher01',
      passwordHash: hashPassword('kice-1234'),
      fullName: 'นายสมชาย ใจดี',
      department: 'แผนกวิชาช่างยนต์',
      phone: '0812345678',
      email: 'somchai.j@kice.ac.th',
      role: 'USER' as const,
      userType: 'TEACHER' as const,
      isActive: true,
    },
    {
      username: 'student01',
      passwordHash: hashPassword('kice-1234'),
      fullName: 'นายณัฐพล เพชรแก้ว',
      department: 'แผนกวิชาช่างไฟฟ้ากำลัง',
      phone: '0823337788',
      email: 'natthaphon.p@kice.ac.th',
      role: 'USER' as const,
      userType: 'STUDENT' as const,
      isActive: true,
    },
    {
      username: 'expert01',
      passwordHash: hashPassword('kice-1234'),
      fullName: 'นายอนุชา รักษ์ธรรม',
      department: '',
      phone: '0847779911',
      email: 'anucha.r@trangauto.co.th',
      role: 'USER' as const,
      userType: 'EXPERT' as const,
      isActive: true,
      organization: 'บริษัท ตรังเทคโนโลยียานยนต์ จำกัด',
      expertise: 'ระบบไฟฟ้ายานยนต์และระบบขับเคลื่อนมอเตอร์',
    },
  ];

  for (const u of users) {
    const { organization, expertise, ...rest } = u;
    await prisma.user.upsert({
      where: { username: u.username },
      update: {
        fullName: rest.fullName,
        department: rest.department,
        phone: rest.phone,
        email: rest.email,
        role: rest.role,
        userType: rest.userType,
        isActive: rest.isActive,
        ...(organization !== undefined ? { organization } : {}),
        ...(expertise !== undefined ? { expertise } : {}),
      },
      create: {
        ...rest,
        passwordHash: u.passwordHash,
        ...(organization !== undefined ? { organization } : {}),
        ...(expertise !== undefined ? { expertise } : {}),
      },
    });
  }
  console.log('✅ บัญชีผู้ใช้งานพร้อมใช้งาน (ไม่ได้ลบข้อมูลเดิม)');

  // ─────────────────────────── ยานพาหนะ (upsert ตามรหัสรถ code, ไม่ลบการจองเดิม) ───────────────────────────
  const vehicles = [
    // รถยนต์เดิม (ซ่อมภาพที่เสียให้เป็น PNG โปร่งใส)
    {
      code: 'CAR-001',
      name: 'Toyota Commuter',
      brand: 'Toyota',
      model: 'Commuter',
      plateNumber: 'นข 1011 ตรัง',
      group: 'CAR',
      subType: 'VAN',
      seats: 12,
      transmission: 'อัตโนมัติ',
      fuelType: 'ดีเซล',
      mileage: 128450,
      serviceIntervalKm: 10000,
      lastServiceMileage: 118000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/toyota-commuter.png',
      note: 'รถตู้ส่วนกลางสำหรับคณะศึกษาดูงานและกิจกรรมของวิทยาลัยฯ',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-002',
      name: 'Hyundai H-1 (รถตู้วิทยาลัย)',
      brand: 'Hyundai',
      model: 'H-1',
      plateNumber: 'นข 2045 ตรัง',
      group: 'CAR',
      subType: 'VAN',
      seats: 11,
      transmission: 'อัตโนมัติ',
      fuelType: 'ดีเซล',
      mileage: 96320,
      serviceIntervalKm: 10000,
      lastServiceMileage: 86600,
      status: 'IN_USE',
      imageUrl: '/images/vehicles/hyundai-h1.png',
      note: 'รถตู้วิทยาลัยสำหรับรับส่งแขกและกิจกรรมพิเศษ',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-003',
      name: 'Toyota Hilux Revo',
      brand: 'Toyota',
      model: 'Hilux Revo',
      plateNumber: 'กข 4421 ตรัง',
      group: 'CAR',
      subType: 'PICKUP',
      seats: 5,
      transmission: 'อัตโนมัติ',
      fuelType: 'ดีเซล',
      mileage: 74210,
      serviceIntervalKm: 10000,
      lastServiceMileage: 70000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/toyota-revo.png',
      note: 'รถกระบะสำหรับขนอุปกรณ์และปฏิบัติงานภาคสนาม',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-004',
      name: 'Honda City',
      brand: 'Honda',
      model: 'City',
      plateNumber: 'กง 7890 ตรัง',
      group: 'CAR',
      subType: 'SEDAN',
      seats: 5,
      transmission: 'อัตโนมัติ',
      fuelType: 'เบนซิน',
      mileage: 58930,
      serviceIntervalKm: 10000,
      lastServiceMileage: 50000,
      status: 'MAINTENANCE',
      imageUrl: '/images/vehicles/honda-city.png',
      note: 'รถเก๋งส่วนกลางสำหรับติดต่อราชการและประสานงานภายนอก',
      needDriverAvailable: true,
    },
    {
      code: 'MOTO-001',
      name: 'Honda Wave 125i',
      brand: 'Honda',
      model: 'Wave 125i',
      plateNumber: '1กข 1122 ตรัง',
      group: 'MOTORCYCLE',
      subType: 'UNDERBONE',
      cc: 125,
      helmets: 2,
      fuelType: 'เบนซิน',
      mileage: 18450,
      serviceIntervalKm: 4000,
      lastServiceMileage: 14700,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/honda-wave-125i.png',
      note: 'รถจักรยานยนต์ส่วนกลางสำหรับติดต่อราชการในเขตอำเภอกันตัง',
      needDriverAvailable: false,
    },
    {
      code: 'MOTO-002',
      name: 'Honda Wave 110i',
      brand: 'Honda',
      model: 'Wave 110i',
      plateNumber: '1กค 3344 ตรัง',
      group: 'MOTORCYCLE',
      subType: 'UNDERBONE',
      cc: 110,
      helmets: 2,
      fuelType: 'เบนซิน',
      mileage: 24110,
      serviceIntervalKm: 4000,
      lastServiceMileage: 20000,
      status: 'IN_USE',
      imageUrl: '/images/vehicles/honda-wave-110i.png',
      note: 'รถจักรยานยนต์ส่วนกลางสำหรับงานธุรการและส่งเอกสาร',
      needDriverAvailable: false,
    },
    // รถยนต์ใหม่ (หมวด CAR)
    {
      code: 'CAR-005',
      name: 'Toyota Fortuner',
      brand: 'Toyota',
      model: 'Fortuner',
      plateNumber: 'กต 5510 ตรัง',
      group: 'CAR',
      subType: 'SUV',
      seats: 7,
      transmission: 'อัตโนมัติ',
      fuelType: 'ดีเซล',
      mileage: 32400,
      serviceIntervalKm: 10000,
      lastServiceMileage: 30000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/toyota-fortuner.png',
      note: 'รถอเนกประสงค์ SUV สำหรับเดินทางไกลและรับส่งผู้บริหาร',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-006',
      name: 'Isuzu D-Max',
      brand: 'Isuzu',
      model: 'D-Max',
      plateNumber: 'บง 6623 ตรัง',
      group: 'CAR',
      subType: 'PICKUP',
      seats: 5,
      transmission: 'ธรรมดา',
      fuelType: 'ดีเซล',
      mileage: 21850,
      serviceIntervalKm: 10000,
      lastServiceMileage: 20000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/isuzu-dmax.png',
      note: 'รถกระบะสำหรับขนอุปกรณ์ช่างและงานภาคสนาม',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-007',
      name: 'Toyota Yaris ATIV',
      brand: 'Toyota',
      model: 'Yaris ATIV',
      plateNumber: 'กจ 8891 ตรัง',
      group: 'CAR',
      subType: 'SEDAN',
      seats: 5,
      transmission: 'อัตโนมัติ',
      fuelType: 'เบนซิน',
      mileage: 14720,
      serviceIntervalKm: 10000,
      lastServiceMileage: 10000,
      status: 'IN_USE',
      imageUrl: '/images/vehicles/toyota-yaris-ativ.png',
      note: 'รถเก๋งส่วนกลางสำหรับงานประสานงานและติดต่อหน่วยงาน',
      needDriverAvailable: true,
    },
    // รถมอเตอร์ไซค์ใหม่ (หมวด MOTORCYCLE)
    {
      code: 'MOTO-003',
      name: 'Honda Click 125i',
      brand: 'Honda',
      model: 'Click 125i',
      plateNumber: '1กง 5544 ตรัง',
      group: 'MOTORCYCLE',
      subType: 'SCOOTER',
      cc: 125,
      helmets: 2,
      fuelType: 'เบนซิน',
      mileage: 9300,
      serviceIntervalKm: 4000,
      lastServiceMileage: 8000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/honda-click-125i.png',
      note: 'รถจักรยานยนต์ออโตเมติกสำหรับงานธุรการในเขตกันตัง',
      needDriverAvailable: false,
    },
    {
      code: 'MOTO-004',
      name: 'Honda PCX 160',
      brand: 'Honda',
      model: 'PCX 160',
      plateNumber: '1กจ 7788 ตรัง',
      group: 'MOTORCYCLE',
      subType: 'SCOOTER',
      cc: 160,
      helmets: 2,
      fuelType: 'เบนซิน',
      mileage: 6150,
      serviceIntervalKm: 4000,
      lastServiceMileage: 4000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/honda-pcx-160.png',
      note: 'รถจักรยานยนต์ออโตเมติกรุ่นใหญ่สำหรับเดินทางต่างจังหวัด',
      needDriverAvailable: false,
    },
    {
      code: 'MOTO-005',
      name: 'Yamaha Grand Filano Hybrid',
      brand: 'Yamaha',
      model: 'Grand Filano Hybrid',
      plateNumber: '1กข 9900 ตรัง',
      group: 'MOTORCYCLE',
      subType: 'SCOOTER',
      cc: 125,
      helmets: 2,
      fuelType: 'เบนซิน',
      mileage: 4500,
      serviceIntervalKm: 4000,
      lastServiceMileage: 4000,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/yamaha-grand-filano.png',
      note: 'รถจักรยานยนต์ออโตเมติกสำหรับงานบริหารและเดินทางในเมือง',
      needDriverAvailable: false,
    },
    // ยานพาหนะจริงของวิทยาลัยการอาชีพกันตัง (หมวด CAR)
    {
      code: 'CAR-008',
      name: 'รถฟอร์ด (กระบะ/รถยนต์ส่วนกลาง)',
      brand: 'Ford',
      model: 'กระบะส่วนกลาง',
      plateNumber: 'กข 4062 ตรัง',
      group: 'CAR',
      subType: 'PICKUP',
      seats: 5,
      transmission: 'ธรรมดา',
      fuelType: 'ดีเซล',
      mileage: 0,
      serviceIntervalKm: 10000,
      lastServiceMileage: 0,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/ford-ranger.png',
      note: 'รถกระบะ/รถยนต์ส่วนกลาง วิทยาลัยการอาชีพกันตัง',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-009',
      name: 'รถตู้ส่วนกลาง (Toyota Commuter)',
      brand: 'Toyota',
      model: 'Commuter',
      plateNumber: 'ฮบ 7037 กทม.',
      group: 'CAR',
      subType: 'VAN',
      seats: 14,
      transmission: 'อัตโนมัติ',
      fuelType: 'ดีเซล',
      mileage: 0,
      serviceIntervalKm: 10000,
      lastServiceMileage: 0,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/toyota-commuter.png',
      note: 'รถตู้ส่วนกลาง วิทยาลัยการอาชีพกันตัง',
      needDriverAvailable: true,
    },
    {
      code: 'CAR-010',
      name: 'รถ 6 ล้อส่วนกลาง (Isuzu)',
      brand: 'Isuzu',
      model: '6 ล้อ',
      plateNumber: '40-0216 ตรัง',
      group: 'CAR',
      subType: 'PICKUP',
      seats: 25,
      transmission: 'ธรรมดา',
      fuelType: 'ดีเซล',
      mileage: 0,
      serviceIntervalKm: 10000,
      lastServiceMileage: 0,
      status: 'AVAILABLE',
      imageUrl: '/images/vehicles/isuzu-6wheel.png',
      note: 'รถ 6 ล้อรับส่งนักเรียน/นักศึกษา',
      needDriverAvailable: true,
    },
  ];

  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { code: v.code },
      update: {
        name: v.name,
        brand: v.brand,
        model: v.model,
        plateNumber: v.plateNumber,
        group: v.group,
        subType: v.subType,
        seats: v.seats,
        transmission: v.transmission,
        fuelType: v.fuelType,
        cc: v.cc,
        helmets: v.helmets,
        mileage: v.mileage,
        serviceIntervalKm: v.serviceIntervalKm,
        lastServiceMileage: v.lastServiceMileage,
        status: v.status,
        imageUrl: v.imageUrl,
        note: v.note,
        needDriverAvailable: v.needDriverAvailable,
      },
      create: v,
    });
  }
  console.log(`✅ อัปเซิร์ตรถทั้งหมด ${vehicles.length} คัน (ไม่ได้ลบการจองเดิม)`);

  // ─────────────────────────── พนักงานขับรถ (upsert ตามรหัส code) ───────────────────────────
  const drivers = [
    {
      code: 'DRV-001',
      fullName: 'นายประเสริฐ ขับดี',
      phone: '0891112233',
      licenseNo: '52001482',
      licenseType: 'ท.2',
      isActive: true,
      note: 'พนักงานขับรถตู้ประจำวิทยาลัยฯ เชี่ยวชาญเส้นทางต่างจังหวัด',
    },
    {
      code: 'DRV-002',
      fullName: 'นายสุรชัย มั่นคง',
      phone: '0892223344',
      licenseNo: '52002915',
      licenseType: 'ท.2',
      isActive: true,
      note: 'พนักงานขับรถส่วนกลาง รองรับรถตู้และรถเก๋งผู้บริหาร',
    },
    {
      code: 'DRV-003',
      fullName: 'นายวิเชียร ปลอดภัย',
      phone: '0893334455',
      licenseNo: '52003764',
      licenseType: 'บ.2',
      isActive: true,
      note: 'พนักงานขับรถกระบะและงานขนส่งอุปกรณ์ภาคสนาม',
    },
    {
      code: 'DRV-004',
      fullName: 'นายสมพงษ์ ใจเย็น',
      phone: '0894445566',
      licenseNo: '52004120',
      licenseType: 'รถยนต์ส่วนบุคคล',
      isActive: false,
      note: 'พักปฏิบัติหน้าที่ชั่วคราว',
    },
    // พนักงานขับรถจริงของวิทยาลัยการอาชีพกันตัง
    {
      code: 'DRV-005',
      fullName: 'นายอเสน',
      phone: '-',
      licenseNo: null,
      licenseType: 'ท.2',
      isActive: true,
      note: 'ตำแหน่ง พขร. (พนักงานขับรถ วิทยาลัยการอาชีพกันตัง)',
    },
    {
      code: 'DRV-006',
      fullName: 'นายบุญฤทธิ์',
      phone: '-',
      licenseNo: null,
      licenseType: 'ท.2',
      isActive: true,
      note: 'ตำแหน่ง พขร. (พนักงานขับรถ วิทยาลัยการอาชีพกันตัง)',
    },
  ];

  for (const d of drivers) {
    await prisma.driver.upsert({
      where: { code: d.code },
      update: {
        fullName: d.fullName,
        phone: d.phone,
        licenseNo: d.licenseNo,
        licenseType: d.licenseType,
        isActive: d.isActive,
        note: d.note,
      },
      create: d,
    });
  }
  console.log(`✅ อัปเซิร์ตพนักงานขับรถทั้งหมด ${drivers.length} คน`);

  // ─────────────────────────── ข้อมูลตัวอย่างวันหมดอายุเอกสารรถ (ภาษี / พ.ร.บ. / ประกันภัย) ───────────────────────────
  const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const expirySamples: Array<{
    code: string;
    taxExpiryDate: Date;
    actExpiryDate: Date;
    insuranceExpiryDate: Date;
    insuranceProvider: string;
  }> = [
    {
      code: 'CAR-001',
      taxExpiryDate: daysFromNow(-12), // หมดอายุแล้ว
      actExpiryDate: daysFromNow(18), // ใกล้หมดอายุ
      insuranceExpiryDate: daysFromNow(140),
      insuranceProvider: 'วิริยะประกันภัย (ชั้น 1)',
    },
    {
      code: 'CAR-002',
      taxExpiryDate: daysFromNow(14), // ใกล้หมดอายุ
      actExpiryDate: daysFromNow(95),
      insuranceExpiryDate: daysFromNow(22), // ใกล้หมดอายุ
      insuranceProvider: 'ทิพยประกันภัย (ชั้น 1)',
    },
    {
      code: 'CAR-003',
      taxExpiryDate: daysFromNow(180),
      actExpiryDate: daysFromNow(180),
      insuranceExpiryDate: daysFromNow(-5), // หมดอายุแล้ว
      insuranceProvider: 'เมืองไทยประกันภัย (ชั้น 2+)',
    },
    {
      code: 'MOTO-001',
      taxExpiryDate: daysFromNow(20), // ใกล้หมดอายุ
      actExpiryDate: daysFromNow(20),
      insuranceExpiryDate: daysFromNow(200),
      insuranceProvider: 'พ.ร.บ. คุ้มครองผู้ประสบภัยจากรถ',
    },
  ];

  for (const item of expirySamples) {
    await prisma.vehicle.updateMany({
      where: { code: item.code },
      data: {
        taxExpiryDate: item.taxExpiryDate,
        actExpiryDate: item.actExpiryDate,
        insuranceExpiryDate: item.insuranceExpiryDate,
        insuranceProvider: item.insuranceProvider,
      },
    });
  }
  console.log('✅ อัปเดตข้อมูลตัวอย่างวันหมดอายุ พ.ร.บ./ภาษี/ประกันภัย เรียบร้อย');

  // ─────────────────────────── กฎสิทธิ์การจองเริ่มต้น (BookingPolicy) ───────────────────────────
  await prisma.bookingPolicy.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      studentCanBookCar: false,
      studentRequireAdvisor: true,
      maxAdvanceBookingDays: 30,
      maxBookingDurationHours: 72,
      expiryAlertDays: 30,
    },
  });
  console.log('✅ ตั้งค่ากฎสิทธิ์การจองเริ่มต้น (BookingPolicy) เรียบร้อย');

  const counts = {
    users: await prisma.user.count(),
    vehicles: await prisma.vehicle.count(),
    drivers: await prisma.driver.count(),
  };
  console.log('📊 สรุปข้อมูลในฐานข้อมูล:', counts);
}

main()
  .catch((error) => {
    console.error('❌ Seed ล้มเหลว:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
