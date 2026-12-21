import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** หน้า /admin/login เดิม — รวมศูนย์ไปที่หน้า /login กลาง (แท็บผู้ดูแลระบบ) */
export default async function AdminLoginPage() {
  const session = await getSession();
  if (session?.role === 'ADMIN') redirect('/admin');
  redirect('/login?role=admin');
}
