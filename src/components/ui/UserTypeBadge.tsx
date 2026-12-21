import type { UserType } from '@/lib/types';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import { cn } from '@/lib/utils';

/** ป้ายแสดงกลุ่มผู้ใช้งาน (นักเรียน/นักศึกษา · ครู · ผู้เชี่ยวชาญ · ผู้ดูแลระบบ) */
export function UserTypeBadge({
  userType,
  size = 'sm',
  showIcon = true,
  className,
}: {
  userType: UserType;
  size?: 'sm' | 'md';
  showIcon?: boolean;
  className?: string;
}) {
  const tone = USER_TYPE_CONFIG[userType];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium leading-normal',
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
        className,
      )}
      style={{ backgroundColor: tone.bg, borderColor: tone.border, color: tone.text }}
    >
      {showIcon ? (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: tone.color }}
          aria-hidden="true"
        />
      ) : null}
      {tone.shortLabel}
    </span>
  );
}
