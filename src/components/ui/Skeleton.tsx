import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('skeleton-shimmer animate-pulse rounded-lg bg-matte-elevated', className)}
    />
  );
}

export function VehicleCardSkeleton() {
  return (
    <div className="matte-panel overflow-hidden">
      <Skeleton className="h-[3px] w-full rounded-none" />
      <div className="p-3">
        <Skeleton className="aspect-[16/10] w-full rounded-xl" />
        <div className="px-1 pb-1 pt-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-5 w-2/3" />
          <Skeleton className="mt-3 h-7 w-36" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="h-9 flex-1" />
          </div>
          <Skeleton className="mt-4 h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function TableRowSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-[92px] w-full rounded-2xl" />
      ))}
    </div>
  );
}
