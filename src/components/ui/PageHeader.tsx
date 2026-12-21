import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="flex items-center gap-2">
            {Icon ? (
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-matte-border bg-matte-surface text-matte-text-secondary">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            ) : null}
            <span className="eyebrow">{eyebrow}</span>
          </p>
        ) : null}
        <h1 className="mt-2 text-2xl font-semibold leading-snug tracking-tight text-matte-text-primary md:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-matte-text-secondary">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
