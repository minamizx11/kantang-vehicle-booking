import type { Metadata } from 'next';
import { SettingsManager } from '@/components/admin/SettingsManager';
import { getLineConfigStatus } from '@/lib/line-notify';
import { getBookingPolicy } from '@/lib/policy';

export const metadata: Metadata = { title: 'ตั้งค่าระบบ' };
export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [policy, lineStatus] = await Promise.all([
    getBookingPolicy(),
    Promise.resolve(getLineConfigStatus()),
  ]);

  return (
    <SettingsManager
      initialPolicy={policy}
      lineConfigured={lineStatus.configured}
    />
  );
}
