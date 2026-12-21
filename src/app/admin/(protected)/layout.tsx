import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect('/login?role=admin');
  }

  const pendingCount = await prisma.booking.count({ where: { status: 'PENDING' } });

  return (
    <AdminShell username={session.username} fullName={session.fullName} pendingCount={pendingCount}>
      {children}
    </AdminShell>
  );
}
