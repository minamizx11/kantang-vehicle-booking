import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

/** API กลางสำหรับล็อกอิน/สมัครสมาชิก/ออกจากระบบ และ Health Check ที่ไม่ต้องมีเซสชัน */
const PUBLIC_AUTH_APIS = ['/api/auth/login', '/api/auth/register', '/api/auth/logout', '/api/health'];
/** หน้าล็อกอินและสมัครสมาชิก (ถ้ามีเซสชันอยู่แล้วจะถูกส่งกลับหน้าของตนเอง) */
const PUBLIC_PAGES = ['/login', '/register'];
/** หน้าสาธารณะที่เปิดดูได้ทั้งผู้ที่ยังไม่ล็อกอินและผู้ที่ล็อกอินแล้ว (เช่น สแกน QR ตรวจใบขอใช้รถ) */
function isAlwaysPublicPage(pathname: string): boolean {
  return pathname === '/verify' || pathname.startsWith('/verify/');
}

/** ตรวจว่า API ปลายทางนี้สงวนไว้สำหรับผู้ดูแลระบบ (ADMIN) เท่านั้น */
function isAdminOnlyApi(method: string, pathname: string): boolean {
  if (pathname === '/api/maintenance' || pathname.startsWith('/api/maintenance/')) return true;
  if (pathname === '/api/vehicles' || pathname.startsWith('/api/vehicles/')) {
    return method !== 'GET' && method !== 'HEAD';
  }
  if (pathname === '/api/bookings' || pathname === '/api/bookings/') {
    return method === 'GET' || method === 'HEAD';
  }
  if (pathname.startsWith('/api/bookings/') && pathname !== '/api/bookings/cancel') return true;
  if (pathname === '/api/users' || pathname.startsWith('/api/users/')) return true;
  if (pathname === '/api/drivers' || pathname.startsWith('/api/drivers/')) return true;
  if (pathname === '/api/reports' || pathname.startsWith('/api/reports/')) return true;
  if (pathname === '/api/analytics' || pathname.startsWith('/api/analytics/')) return true;
  if (pathname === '/api/settings' || pathname.startsWith('/api/settings/')) {
    return method !== 'GET' && method !== 'HEAD';
  }
  if (pathname === '/api/notifications' || pathname.startsWith('/api/notifications/')) return true;
  if (pathname === '/api/uploads' || pathname.startsWith('/api/uploads/')) return true;
  return false;
}

export async function middleware(request: NextRequest) {
  const rawPath = request.nextUrl.pathname;
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const method = request.method.toUpperCase();
  const isApi = pathname === '/api' || pathname.startsWith('/api/');

  // 1) API กลางสำหรับเข้าสู่ระบบ/สมัครสมาชิก/ออกจากระบบ เปิดให้เรียกได้เสมอ
  if (isApi && PUBLIC_AUTH_APIS.includes(pathname)) {
    return NextResponse.next();
  }

  // 1.5) หน้าสาธารณะที่เข้าดูได้เสมอไม่ว่าจะล็อกอินหรือไม่ (/verify/[bookingCode])
  if (!isApi && isAlwaysPublicPage(pathname)) {
    return NextResponse.next();
  }

  // 2) /admin/login เดิม → รวมศูนย์ที่ /login?role=admin
  if (pathname === '/admin/login') {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('role', 'admin');
    return NextResponse.redirect(url);
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  // 3) ยังไม่ล็อกอิน: API ตอบ 401, หน้าอื่นทั้งหมดดีดไป /login
  if (!session) {
    if (isApi) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' }, { status: 401 });
    }
    if (isPublicPage) return NextResponse.next();

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = '';
    return NextResponse.redirect(loginUrl);
  }

  // 4) ล็อกอินแล้วห้ามกลับไปหน้า /login หรือ /register → ส่งกลับหน้าของสิทธิ์ตนเอง
  if (isPublicPage) {
    const url = request.nextUrl.clone();
    url.pathname = session.role === 'ADMIN' ? '/admin' : '/';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // 5) USER เรียก API ของ ADMIN → 403 Forbidden
  if (isApi && session.role !== 'ADMIN' && isAdminOnlyApi(method, pathname)) {
    return NextResponse.json(
      { error: 'ไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ (สำหรับผู้ดูแลระบบเท่านั้น)' },
      { status: 403 },
    );
  }

  // 6) USER พยายามเข้าหน้า /admin/* → ดีดกลับหน้าเว็บผู้ใช้งาน
  if (!isApi && pathname.startsWith('/admin') && session.role !== 'ADMIN') {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/|favicon\\.ico|manifest\\.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
