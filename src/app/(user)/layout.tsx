import { redirect } from 'next/navigation';
import { LiveRefresh } from '@/components/user/LiveRefresh';
import { MobileBottomNav } from '@/components/user/MobileBottomNav';
import { UserFooter } from '@/components/user/UserFooter';
import { UserHeader } from '@/components/user/UserHeader';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <LiveRefresh />
      <UserHeader user={user} />
      <main className="flex-1">{children}</main>
      <UserFooter />
      <MobileBottomNav />
    </div>
  );
}
