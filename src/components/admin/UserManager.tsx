'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  KeyRound,
  Pencil,
  Plus,
  Search,
  SearchX,
  UserCheck,
  UserRound,
  UsersRound,
  UserX,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { UserTypeBadge } from '@/components/ui/UserTypeBadge';
import { useToast } from '@/components/ui/Toast';
import {
  USER_TYPE_CONFIG,
  USER_TYPE_FILTER_ORDER,
  affiliationOf,
  profileSummary,
  type UserTypeFilter,
} from '@/lib/user-config';
import type { UserType, UserView } from '@/lib/types';
import { cn, getInitials } from '@/lib/utils';
import { UserFormModal } from './UserFormModal';

const TABLE_ACTION_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-secondary transition-colors hover:border-matte-border-hover hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-not-allowed disabled:opacity-50';

const ACTIVE_TONE = {
  color: '#4ADE80',
  bg: 'rgba(34, 197, 94, 0.14)',
  border: 'rgba(34, 197, 94, 0.35)',
};
const INACTIVE_TONE = {
  color: '#F87171',
  bg: 'rgba(239, 68, 68, 0.14)',
  border: 'rgba(239, 68, 68, 0.35)',
};

function ActiveBadge({ isActive }: { isActive: boolean }) {
  const tone = isActive ? ACTIVE_TONE : INACTIVE_TONE;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-normal"
      style={{ backgroundColor: tone.bg, borderColor: tone.border, color: tone.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tone.color }} aria-hidden="true" />
      {isActive ? 'ใช้งานอยู่' : 'ปิดการใช้งาน'}
    </span>
  );
}

export function UserManager({
  initialUsers,
  currentUserId,
}: {
  initialUsers: UserView[];
  currentUserId: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UserView[]>(initialUsers);
  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<UserTypeFilter>('ALL');
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    user: UserView | null;
  }>({ open: false, mode: 'create', user: null });
  const [busyId, setBusyId] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<UserView | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const counts = useMemo(() => {
    const result: Record<UserType, number> = { STUDENT: 0, TEACHER: 0, EXPERT: 0, ADMIN: 0 };
    for (const user of users) result[user.userType] += 1;
    return result;
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (typeFilter !== 'ALL' && user.userType !== typeFilter) return false;
      if (!q) return true;
      const haystack = [
        user.fullName,
        user.username,
        user.phone,
        user.email ?? '',
        user.department,
        user.studentCode ?? '',
        user.employeeCode ?? '',
        user.organization ?? '',
        user.expertise ?? '',
        user.position ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [users, typeFilter, query]);

  function openCreate() {
    setFormState({ open: true, mode: 'create', user: null });
  }

  function openEdit(user: UserView) {
    setFormState({ open: true, mode: 'edit', user });
  }

  function handleSaved(saved: UserView) {
    const wasCreate = formState.mode === 'create';
    setUsers((prev) =>
      wasCreate ? [saved, ...prev] : prev.map((item) => (item.id === saved.id ? saved : item)),
    );
    setFormState((prev) => ({ ...prev, open: false }));
    showToast(
      wasCreate
        ? `เพิ่มผู้ใช้งาน ${saved.fullName} (${saved.username}) เรียบร้อยแล้ว`
        : `บันทึกการแก้ไข ${saved.fullName} เรียบร้อยแล้ว`,
      'success',
    );
    router.refresh();
  }

  async function handleToggleActive(user: UserView) {
    if (busyId) return;
    if (user.id === currentUserId) {
      showToast('ไม่สามารถปิดการใช้งานบัญชีของตนเองได้', 'error');
      return;
    }
    setBusyId(user.id);
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = (await response.json().catch(() => null)) as
        | { user?: UserView; error?: string }
        | null;
      if (!response.ok || !data?.user) {
        showToast(data?.error ?? 'เปลี่ยนสถานะผู้ใช้งานไม่สำเร็จ', 'error');
        return;
      }
      const updated = data.user;
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(
        `${updated.isActive ? 'เปิดใช้งาน' : 'ปิดการใช้งาน'}บัญชี ${updated.fullName} เรียบร้อยแล้ว`,
        'success',
      );
      router.refresh();
    } catch {
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setBusyId(null);
    }
  }

  function openReset(user: UserView) {
    setResetTarget(user);
    setResetPassword('');
    setResetError(null);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget || resetting) return;
    if (resetPassword.length < 8) {
      setResetError('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    setResetting(true);
    setResetError(null);
    try {
      const response = await fetch(`/api/users/${resetTarget.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: resetPassword }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok || !data?.ok) {
        setResetError(data?.error ?? 'รีเซ็ตรหัสผ่านไม่สำเร็จ');
        return;
      }
      showToast(`รีเซ็ตรหัสผ่านของ ${resetTarget.fullName} เรียบร้อยแล้ว`, 'success');
      setResetTarget(null);
      setResetPassword('');
    } catch {
      setResetError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setResetting(false);
    }
  }

  const hasFilters = Boolean(query.trim()) || typeFilter !== 'ALL';
  const tabs: Array<{ value: UserTypeFilter; label: string; count: number }> = [
    { value: 'ALL', label: 'ทั้งหมด', count: users.length },
    ...USER_TYPE_FILTER_ORDER.filter((value) => value !== 'ALL').map((value) => ({
      value,
      label: USER_TYPE_CONFIG[value as UserType].shortLabel,
      count: counts[value as UserType],
    })),
  ];

  return (
    <div>
      <PageHeader
        eyebrow="User Management"
        icon={UsersRound}
        title="จัดการผู้ใช้งาน"
        description="เพิ่ม แก้ไข เปิด/ปิดการใช้งาน และรีเซ็ตรหัสผ่านของผู้ใช้งานทั้ง 3 กลุ่ม (นักเรียน/นักศึกษา, ครู, ผู้เชี่ยวชาญ) รวมถึงผู้ดูแลระบบ"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่มผู้ใช้งาน
          </Button>
        }
      />

      {/* แท็บกรองตามกลุ่มผู้ใช้ + ค้นหา */}
      <div className="matte-panel mb-5 p-3 sm:p-4">
        <div
          className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2"
          role="group"
          aria-label="กรองตามประเภทผู้ใช้งาน"
        >
          {tabs.map((tab) => {
            const active = typeFilter === tab.value;
            const tone = tab.value === 'ALL' ? null : USER_TYPE_CONFIG[tab.value as UserType];
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(tab.value)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  active
                    ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                    : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
                style={
                  active && tone
                    ? { backgroundColor: tone.bg, borderColor: tone.border, color: tone.text }
                    : undefined
                }
              >
                {tab.label}
                <span className="font-inter text-xs tabular-nums opacity-80">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-matte-border pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ค้นหาชื่อผู้ใช้ ชื่อ-นามสกุล เบอร์โทร แผนก หรือรหัสนักศึกษา..."
              aria-label="ค้นหาผู้ใช้งาน"
              className="input-base pl-10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[44px] items-center rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
              แสดง {filtered.length} / {users.length} บัญชี
            </span>
            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setTypeFilter('ALL');
                }}
              >
                ล้างตัวกรอง
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="ยังไม่มีผู้ใช้งานในระบบ"
          description="เริ่มต้นด้วยการเพิ่มบัญชีนักเรียน/นักศึกษา ครู หรือผู้เชี่ยวชาญ พร้อมกำหนดข้อมูลเฉพาะกลุ่ม"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มผู้ใช้งาน
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="ไม่พบผู้ใช้งานที่ตรงกับเงื่อนไข"
          description="ลองเปลี่ยนแท็บประเภทผู้ใช้ หรือค้นหาด้วยชื่อผู้ใช้ ชื่อ-นามสกุล หรือเบอร์โทรอีกครั้ง"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                setTypeFilter('ALL');
              }}
            >
              ล้างตัวกรอง
            </Button>
          }
        />
      ) : (
        <>
          {/* ตารางสำหรับเดสก์ท็อป */}
          <div className="matte-panel hidden overflow-hidden lg:block">
            <div className="scrollbar-thin overflow-x-auto">
              <table className="w-full min-w-[1080px] border-collapse text-sm">
                <caption className="sr-only">รายการผู้ใช้งานทั้งหมด</caption>
                <thead className="border-b border-matte-border bg-matte-canvas/40">
                  <tr>
                    <th scope="col" className="table-th">
                      ผู้ใช้งาน
                    </th>
                    <th scope="col" className="table-th">
                      ประเภทผู้ใช้
                    </th>
                    <th scope="col" className="table-th">
                      ข้อมูลเฉพาะกลุ่ม
                    </th>
                    <th scope="col" className="table-th">
                      แผนก / สังกัด
                    </th>
                    <th scope="col" className="table-th">
                      ติดต่อ
                    </th>
                    <th scope="col" className="table-th">
                      สถานะ
                    </th>
                    <th scope="col" className="table-th text-right">
                      จัดการ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-matte-border">
                  {filtered.map((user) => {
                    const busy = busyId === user.id;
                    const isSelf = user.id === currentUserId;
                    return (
                      <tr key={user.id} className="transition-colors hover:bg-matte-elevated/25">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
                              {getInitials(user.fullName)}
                            </span>
                            <div className="min-w-0">
                              <p className="max-w-[200px] truncate text-sm font-semibold leading-normal text-matte-text-primary">
                                {user.fullName}
                                {isSelf ? (
                                  <span className="ml-1.5 text-[10px] font-normal text-matte-text-muted">(คุณ)</span>
                                ) : null}
                              </p>
                              <p className="mt-0.5 font-inter text-xs leading-normal text-matte-text-secondary">
                                @{user.username}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <UserTypeBadge userType={user.userType} />
                        </td>
                        <td className="table-td">
                          <p className="max-w-[220px] whitespace-normal text-xs leading-relaxed text-matte-text-primary">
                            {profileSummary(user)}
                          </p>
                          {user.userType === 'EXPERT' && user.department ? (
                            <p className="mt-0.5 text-[11px] leading-normal text-matte-text-muted">
                              {user.department}
                            </p>
                          ) : null}
                        </td>
                        <td className="table-td">
                          <p className="max-w-[180px] whitespace-normal text-xs leading-relaxed text-matte-text-primary">
                            {affiliationOf(user) || '—'}
                          </p>
                        </td>
                        <td className="table-td">
                          <p className="whitespace-nowrap text-xs leading-normal tabular-nums text-matte-text-primary">
                            {user.phone || '—'}
                          </p>
                          {user.email ? (
                            <p className="mt-0.5 max-w-[180px] truncate text-[11px] leading-normal text-matte-text-muted">
                              {user.email}
                            </p>
                          ) : null}
                        </td>
                        <td className="table-td">
                          <ActiveBadge isActive={user.isActive} />
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(user)}
                              aria-label={`แก้ไข ${user.fullName}`}
                              title="แก้ไขข้อมูลผู้ใช้"
                              className={TABLE_ACTION_BUTTON}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              disabled={busy || isSelf}
                              aria-label={user.isActive ? `ปิดการใช้งาน ${user.fullName}` : `เปิดใช้งาน ${user.fullName}`}
                              title={
                                isSelf
                                  ? 'ไม่สามารถปิดการใช้งานบัญชีของตนเองได้'
                                  : user.isActive
                                    ? 'ปิดการใช้งานบัญชี'
                                    : 'เปิดใช้งานบัญชี'
                              }
                              className={cn(
                                TABLE_ACTION_BUTTON,
                                user.isActive
                                  ? 'hover:border-[rgba(239,68,68,0.45)] hover:text-[#F87171]'
                                  : 'hover:border-[rgba(34,197,94,0.45)] hover:text-[#4ADE80]',
                              )}
                            >
                              {user.isActive ? (
                                <UserX className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <UserCheck className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openReset(user)}
                              aria-label={`รีเซ็ตรหัสผ่าน ${user.fullName}`}
                              title="รีเซ็ตรหัสผ่าน"
                              className={cn(TABLE_ACTION_BUTTON, 'hover:text-[#FBBF24]')}
                            >
                              <KeyRound className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-matte-border px-4 py-3 text-xs leading-relaxed text-matte-text-muted">
              การปิดใช้งานบัญชีมีผลทันทีกับการเข้าสู่ระบบครั้งถัดไป — ผู้ใช้ที่ถูกปิดจะไม่สามารถส่งคำขอจองรถใหม่ได้
              แต่ประวัติการจองเดิมยังคงแสดงอยู่
            </p>
          </div>

          {/* การ์ดสำหรับมือถือ/แท็บเล็ต */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((user) => {
              const busy = busyId === user.id;
              const isSelf = user.id === currentUserId;
              return (
                <article key={user.id} className="matte-panel overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
                        {getInitials(user.fullName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-normal text-matte-text-primary">
                          {user.fullName}
                          {isSelf ? (
                            <span className="ml-1.5 text-[10px] font-normal text-matte-text-muted">(คุณ)</span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 font-inter text-xs leading-normal text-matte-text-secondary">
                          @{user.username}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <UserTypeBadge userType={user.userType} />
                          <ActiveBadge isActive={user.isActive} />
                        </div>
                      </div>
                    </div>

                    <dl className="mt-4 space-y-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed">
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 text-matte-text-muted">ข้อมูลเฉพาะ</dt>
                        <dd className="min-w-0 text-matte-text-primary">{profileSummary(user)}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 text-matte-text-muted">แผนก/สังกัด</dt>
                        <dd className="min-w-0 text-matte-text-primary">{affiliationOf(user) || '—'}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-24 shrink-0 text-matte-text-muted">ติดต่อ</dt>
                        <dd className="min-w-0 text-matte-text-primary">
                          <span className="tabular-nums">{user.phone || '—'}</span>
                          {user.email ? (
                            <span className="mt-0.5 block break-all text-matte-text-muted">{user.email}</span>
                          ) : null}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(user)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        แก้ไข
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleActive(user)}
                        disabled={busy || isSelf}
                        title={isSelf ? 'ไม่สามารถปิดการใช้งานบัญชีของตนเองได้' : undefined}
                      >
                        {user.isActive ? (
                          <UserX className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                        )}
                        {user.isActive ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openReset(user)}>
                        <KeyRound className="h-4 w-4" aria-hidden="true" />
                        รีเซ็ตรหัส
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
            {hasFilters ? (
              <p className="text-center text-xs leading-relaxed text-matte-text-muted">
                แสดง {filtered.length} จาก {users.length} บัญชีตามตัวกรองที่เลือก
              </p>
            ) : null}
          </div>
        </>
      )}

      {/* Modal เพิ่ม/แก้ไขผู้ใช้งาน */}
      <UserFormModal
        open={formState.open}
        onClose={() => setFormState((prev) => ({ ...prev, open: false }))}
        mode={formState.mode}
        user={formState.user}
        onSaved={handleSaved}
      />

      {/* Modal รีเซ็ตรหัสผ่าน */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => {
          if (!resetting) {
            setResetTarget(null);
            setResetPassword('');
            setResetError(null);
          }
        }}
        title="รีเซ็ตรหัสผ่านผู้ใช้งาน"
        description={
          resetTarget
            ? `${resetTarget.fullName} (@${resetTarget.username}) — ตั้งรหัสผ่านใหม่ให้ผู้ใช้ แล้วแจ้งรหัสผ่านแก่เจ้าของบัญชี`
            : undefined
        }
        size="md"
        preventClose={resetting}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setResetTarget(null);
                setResetPassword('');
                setResetError(null);
              }}
              disabled={resetting}
            >
              ยกเลิก
            </Button>
            <Button
              type="submit"
              form="reset-password-form"
              loading={resetting}
            >
              {!resetting ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
              บันทึกรหัสผ่านใหม่
            </Button>
          </>
        }
      >
        <form id="reset-password-form" onSubmit={handleResetPassword} noValidate className="space-y-4">
          {resetError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={{ backgroundColor: INACTIVE_TONE.bg, borderColor: INACTIVE_TONE.border, color: INACTIVE_TONE.color }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{resetError}</p>
            </div>
          ) : null}
          <div className="flex items-center gap-3 rounded-xl border border-matte-border bg-matte-canvas/50 p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated text-matte-text-primary">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-normal text-matte-text-primary">
                {resetTarget?.fullName}
              </p>
              <p className="mt-0.5 flex items-center gap-2 text-xs leading-normal text-matte-text-secondary">
                {resetTarget ? <UserTypeBadge userType={resetTarget.userType} /> : null}
                <span className="font-inter">@{resetTarget?.username}</span>
              </p>
            </div>
          </div>
          <div>
            <label htmlFor="reset-new-password" className="label-base">
              รหัสผ่านใหม่ <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="reset-new-password"
              type="text"
              value={resetPassword}
              onChange={(event) => {
                setResetPassword(event.target.value);
                if (resetError) setResetError(null);
              }}
              placeholder="อย่างน้อย 8 ตัวอักษร"
              autoComplete="new-password"
              maxLength={72}
              className="input-base font-inter"
              disabled={resetting}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
              รหัสผ่านจะถูกเข้ารหัสด้วย bcryptjs ก่อนบันทึก และผู้ใช้สามารถใช้รหัสใหม่เข้าสู่ระบบได้ทันที
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}
