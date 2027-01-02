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
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: {
    default: 'ระบบจองรถ วิทยาลัยการอาชีพกันตัง',
    template: '%s | ระบบจองรถ วิทยาลัยการอาชีพกันตัง',
  },
  description:
    'ระบบจองยานพาหนะส่วนกลาง วิทยาลัยการอาชีพกันตัง ตรวจสอบสถานะรถแบบเรียลไทม์ จองรถตู้ รถยนต์ และรถมอเตอร์ไซค์ได้ในที่เดียว',
  applicationName: 'KICE Vehicle Booking',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'KICE จองรถ',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: '/kice-logo.png',
    apple: '/kice-logo.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#161214',
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('kice-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-matte-canvas font-sans text-matte-text-primary antialiased transition-colors duration-200">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
