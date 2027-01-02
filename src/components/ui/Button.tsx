import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const BASE =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium leading-normal transition-all duration-200 ease-out active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-matte-canvas disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border border-matte-gold/35 bg-matte-brand text-white hover:-translate-y-px hover:border-matte-gold/60 hover:bg-matte-brand-hover',
  secondary:
    'border border-matte-border bg-matte-elevated text-matte-text-primary hover:border-matte-border-hover hover:bg-[var(--matte-secondary-hover)]',
  outline:
    'border border-matte-border bg-transparent text-matte-text-primary hover:border-matte-border-hover hover:bg-matte-elevated',
  ghost:
    'border border-transparent bg-transparent text-matte-text-secondary hover:bg-matte-elevated hover:text-matte-text-primary',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-11 px-3 text-xs',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-[15px]',
  icon: 'h-11 w-11 p-0',
};

export function buttonStyles(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  const { variant = 'primary', size = 'md', className } = options;
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonStyles({ variant, size, className })}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
