import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // เปิด standalone เฉพาะตอน build ใน Docker (ตั้ง DOCKER_BUILD=1 ใน Dockerfile)
  // บน Vercel ไม่ต้องใช้ standalone เพื่อเลี่ยงปัญหากับ build pipeline ของ Vercel
  ...(process.env.DOCKER_BUILD === '1' ? { output: 'standalone' as const } : {}),
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
