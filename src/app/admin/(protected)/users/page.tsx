import type { Metadata } from 'next';
import { UserManager } from '@/components/admin/UserManager';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { serializeUser } from '@/lib/serializers';

export const metadata: Metadata = { title: 'จัดการผู้ใช้งาน' };
export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const [users, session] = await Promise.all([
    prisma.user.findMany({
      include: { _count: { select: { bookings: true } } },
      orderBy: [{ createdAt: 'desc' }],
      take: 500,
    }),
    getSession(),
  ]);

  return (
    <UserManager
      initialUsers={users.map((user) => serializeUser(user))}
      currentUserId={session?.id ?? ''}
    />
  );
}
