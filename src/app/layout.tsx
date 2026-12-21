import type { Metadata, Viewport } from 'next';
import '@fontsource/ibm-plex-sans-thai/400.css';
import '@fontsource/ibm-plex-sans-thai/500.css';
import '@fontsource/ibm-plex-sans-thai/600.css';
import '@fontsource/ibm-plex-sans-thai/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './globals.css';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: {
    default: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง',
    template: '%s | ระบบจองรถ วิทยาลัยการอาชีพกันตัง',
  },
  description:
    'ระบบจองยานพาหนะส่วนกลาง วิทยาลัยการอาชีพกันตัง ตรวจสอบสถานะรถแบบเรียลไทม์ จองรถตู้ รถยนต์ และรถมอเตอร์ไซค์ได้ในที่เดียว',
  applicationName: 'KICE Vehicle Booking',
  icons: {
    icon: '/favicon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#1C1E21',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-matte-canvas font-sans text-matte-text-primary antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
