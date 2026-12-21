import http from 'http';

const images = [
  '/images/vehicles/toyota-commuter.png',
  '/images/vehicles/hyundai-h1.png',
  '/images/vehicles/toyota-revo.png',
  '/images/vehicles/honda-city.png',
  '/images/vehicles/toyota-fortuner.png',
  '/images/vehicles/isuzu-dmax.png',
  '/images/vehicles/toyota-yaris-ativ.png',
  '/images/vehicles/honda-wave-125i.png',
  '/images/vehicles/honda-wave-110i.png',
  '/images/vehicles/honda-click-125i.png',
  '/images/vehicles/honda-pcx-160.png',
];

function get(url) {
  return new Promise((resolve) => {
    const req = http.get({ hostname: 'localhost', port: 3000, path: url }, (res) => {
      let data = 0;
      res.on('data', () => { data += 1; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, contentType: res.headers['content-type'] ?? null, bytes: data }));
    });
    req.on('error', () => resolve({ status: 0, contentType: null, bytes: 0 }));
    req.setTimeout(5000, () => { req.destroy(); resolve({ status: 0, contentType: null, bytes: 0 }); });
  });
}

(async () => {
  console.log('==================================================');
  console.log('HTTP ตรวจสอบภาพรถทั้งหมดบน http://localhost:3000');
  console.log('==================================================');
  let allPass = true;
  for (const img of images) {
    const r = await get(img);
    const ok = r.status === 200 && r.contentType === 'image/png' && r.bytes > 0;
    if (!ok) allPass = false;
    console.log(`${img} -> HTTP ${r.status} | ${r.contentType} | ${r.bytes} bytes | ${ok ? 'PASS' : 'FAIL'}`);
  }
  console.log('==================================================');
  console.log(allPass ? 'ทุกภาพตอบ 200 OK และ Content-Type: image/png' : 'มีภาพบางส่วนไม่ผ่าน');
  process.exit(allPass ? 0 : 1);
})();
