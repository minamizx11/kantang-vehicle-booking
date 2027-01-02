'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';

interface LoginFormProps {
  role: UserRole;
}

interface DemoAccount {
  role: UserRole;
  label: string;
  username: string;
  password: string;
  description: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'USER',
    label: 'นักเรียน / นักศึกษา',
    username: 'student01',
    password: 'kice-1234',
    description: 'นักเรียน/นักศึกษา วิทยาลัยการอาชีพกันตัง',
  },
  {
    role: 'USER',
    label: 'ครู',
    username: 'teacher01',
    password: 'kice-1234',
    description: 'ครูและบุคลากรทางการศึกษา',
  },
  {
    role: 'USER',
    label: 'ผู้เชี่ยวชาญ',
    username: 'expert01',
    password: 'kice-1234',
    description: 'ผู้เชี่ยวชาญจากหน่วยงานภายนอก',
  },
  {
    role: 'ADMIN',
    label: 'ผู้ดูแลระบบ',
    username: 'admin',
    password: 'kice-admin-2569',
    description: 'เจ้าหน้าที่ดูแลยานพาหนะ',
  },
];

const SHOW_DEMO_ACCOUNTS = process.env.NODE_ENV !== 'production';

export function LoginForm({ role }: LoginFormProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminTab = role === 'ADMIN';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (!username.trim() || !password) {
      setError('กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await response.json().catch(() => null)) as
        | { user?: { role?: UserRole }; redirectTo?: string; error?: string }
        | null;
      if (!response.ok || !data?.user) {
        setError(data?.error ?? 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      // สิทธิ์จริงจากเซิร์ฟเวอร์เป็นตัวกำหนดปลายทาง (USER → /, ADMIN → /admin)
      const destination =
        data.redirectTo ?? (data.user.role === 'ADMIN' ? '/admin' : '/');
      // ใช้ hard-navigate เพื่อล้าง cache middleware และให้ cookie มีผล
      window.location.href = destination;
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(account: DemoAccount) {
    setUsername(account.username);
    setPassword(account.password);
    setError(null);
    setDemoOpen(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm leading-relaxed text-[#F87171]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="login-username" className="label-base">
          ชื่อผู้ใช้
        </label>
        <div className="relative">
          <UserRound
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
            aria-hidden="true"
          />
          <input
            id="login-username"
            type="text"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              if (error) setError(null);
            }}
            placeholder={isAdminTab ? 'กรอกชื่อผู้ใช้ผู้ดูแล' : 'กรอกชื่อผู้ใช้งานทั่วไป'}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={60}
            className="input-base pl-10"
            disabled={submitting}
          />
        </div>
      </div>

      <div>
        <label htmlFor="login-password" className="label-base">
          รหัสผ่าน
        </label>
        <div className="relative">
          <LockKeyhole
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
            aria-hidden="true"
          />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError(null);
            }}
            placeholder="กรอกรหัสผ่าน"
            autoComplete="current-password"
            maxLength={120}
            className="input-base pl-10 pr-12"
            disabled={submitting}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
            className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-matte-text-muted transition-colors hover:bg-matte-surface hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <Button type="submit" size="lg" loading={submitting} className="w-full">
        {submitting ? 'กำลังเข้าสู่ระบบ...' : isAdminTab ? 'เข้าสู่ระบบผู้ดูแลระบบ' : 'เข้าสู่ระบบผู้ใช้งาน'}
        {!submitting ? <LogIn className="h-4 w-4" aria-hidden="true" /> : null}
      </Button>

      {/* กล่องบัญชีเริ่มต้นสำหรับทดลองใช้งาน (Accordion พับเก็บได้ — แสดงเฉพาะนอก Production) */}
      {SHOW_DEMO_ACCOUNTS ? (
        <section
          aria-label="บัญชีเริ่มต้นสำหรับทดลองใช้งาน"
          className="overflow-hidden rounded-xl border border-dashed border-matte-border bg-matte-canvas/50 transition-colors duration-200 hover:border-matte-border-hover"
        >
          <button
            type="button"
            id="demo-accounts-trigger"
            aria-expanded={demoOpen}
            aria-controls="demo-accounts-panel"
            onClick={() => setDemoOpen((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-medium leading-normal text-matte-text-primary transition-colors hover:bg-matte-elevated/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-matte-accent/60 active:scale-[0.995]"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-matte-text-muted" aria-hidden="true" />
              <span>บัญชีเริ่มต้นสำหรับทดลองใช้งาน</span>
              <span className="rounded-md border border-matte-border bg-matte-surface px-1.5 py-0.5 font-inter text-[10px] font-medium text-matte-text-muted">
                DEV
              </span>
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-matte-text-muted transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                demoOpen && 'rotate-180 text-matte-text-primary',
              )}
              aria-hidden="true"
            />
          </button>

          <div
            id="demo-accounts-panel"
            role="region"
            aria-labelledby="demo-accounts-trigger"
            aria-hidden={!demoOpen}
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[grid-template-rows,opacity]',
              demoOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="overflow-hidden">
              <ul className="space-y-2 border-t border-dashed border-matte-border/80 px-4 pb-3.5 pt-3">
                {DEMO_ACCOUNTS.map((account) => {
                  const active = account.role === role;
                  return (
                    <li
                      key={account.username}
                      className="flex flex-col gap-2 rounded-lg border border-matte-border bg-matte-surface/70 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-medium leading-normal text-matte-text-primary">
                          {account.role === 'ADMIN' ? (
                            <ShieldCheck className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
                          ) : (
                            <UserRound className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
                          )}
                          {account.label}
                          <span className="font-inter text-[10px] font-semibold uppercase tracking-[0.08em] text-matte-text-muted">
                            {account.role}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-matte-text-muted">
                          {account.description}
                        </p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-normal text-matte-text-secondary">
                          <span>
                            ชื่อผู้ใช้:{' '}
                            <code className="rounded-md border border-matte-border bg-matte-elevated px-1.5 py-0.5 font-inter text-[11px] text-matte-text-primary">
                              {account.username}
                            </code>
                          </span>
                          <span>
                            รหัสผ่าน:{' '}
                            <code className="rounded-md border border-matte-border bg-matte-elevated px-1.5 py-0.5 font-inter text-[11px] text-matte-text-primary">
                              {account.password}
                            </code>
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        tabIndex={demoOpen ? 0 : -1}
                        onClick={() => fillDemo(account)}
                        disabled={submitting}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated px-3 text-xs font-medium leading-normal text-matte-text-secondary transition-all duration-150 hover:border-matte-border-hover hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[36px]"
                        aria-label={`เติมข้อมูลบัญชีทดลอง ${account.label}`}
                      >
                        เติมข้อมูล
                        {active ? ' (แท็บนี้)' : ''}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </form>
  );
}
