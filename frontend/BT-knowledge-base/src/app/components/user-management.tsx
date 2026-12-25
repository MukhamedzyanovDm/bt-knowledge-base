import { useMemo, useState } from 'react';
import { UserPlus, CaretDown, CheckCircle, MagnifyingGlass } from '@phosphor-icons/react';
import { PageHeader } from './ui/page-header';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import { DEPARTMENTS } from '../data/departments';
import { useAuth } from '../auth';
import { AccessDenied } from './access-denied';
import {
  MOCK_USERS,
  AppUser,
  UserRole,
  ROLE_LABELS,
  ROLE_PLURALS,
  STATUS_LABELS,
} from '../data/users';

const ROLE_OPTIONS: UserRole[] = ['reader', 'editor', 'admin'];

const STATUS_STYLES: Record<AppUser['status'], string> = {
  active: 'text-[#1F7A4D]',
  invited: 'text-tertiary-text',
  disabled: 'text-bronze',
};

export function UserManagement() {
  const { can } = useAuth();
  if (!can('manageUsers')) {
    return <AccessDenied />;
  }
  return <UsersContent />;
}

function UsersContent() {
  const [users, setUsers] = useState<AppUser[]>(MOCK_USERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [notice, setNotice] = useState('');

  // Поля формы приглашения
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDepartment, setInviteDepartment] = useState(DEPARTMENTS[0].name);
  const [inviteRole, setInviteRole] = useState<UserRole>('reader');

  const tabs: { key: 'all' | UserRole; label: string }[] = [
    { key: 'all', label: 'Все' },
    ...ROLE_OPTIONS.map((role) => ({ key: role, label: ROLE_PLURALS[role] })),
  ];

  const countByRole = useMemo(() => {
    const counts: Record<string, number> = { all: users.length };
    ROLE_OPTIONS.forEach((role) => {
      counts[role] = users.filter((u) => u.role === role).length;
    });
    return counts;
  }, [users]);

  const filteredUsers = users.filter((user) => {
    if (roleFilter !== 'all' && user.role !== roleFilter) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      user.name.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.department.toLowerCase().includes(q)
    );
  });

  const updateRole = (id: string, role: UserRole) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
  };

  const toggleAccess = (id: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id && u.status !== 'invited'
          ? { ...u, status: u.status === 'active' ? 'disabled' : 'active' }
          : u,
      ),
    );
  };

  const openInvite = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteDepartment(DEPARTMENTS[0].name);
    setInviteRole('reader');
    setIsInviteOpen(true);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const name = inviteName.trim();
    const email = inviteEmail.trim();
    if (!name || !email) return;

    const newUser: AppUser = {
      id: `u-${Date.now()}`,
      name,
      email,
      department: inviteDepartment,
      role: inviteRole,
      status: 'invited',
    };

    setUsers((prev) => [newUser, ...prev]);
    setIsInviteOpen(false);
    setNotice(`Приглашение отправлено на ${email}`);
    window.setTimeout(() => setNotice(''), 4000);
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <PageHeader
        title="Пользователи"
        subtitle={`Доступы · ${users.length} сотрудников`}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Поиск по имени, email или отделу..."
        onClearSearch={() => setSearchQuery('')}
        action={{
          label: 'Пригласить сотрудника',
          icon: UserPlus,
          onClick: openInvite,
        }}
      />

      {/* Tabs by role */}
      <div className="px-4 sm:px-8 lg:px-12 border-b border-border flex-shrink-0">
        <div className="max-w-5xl flex gap-6 sm:gap-8 overflow-x-auto">
          {tabs.map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`relative whitespace-nowrap pb-3.5 pt-4 font-display text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  active ? 'text-foreground' : 'text-bronze hover:text-foreground'
                }`}
              >
                {tab.label}
                <span className={`ml-2 text-[11px] font-medium tabular-nums ${active ? 'text-tertiary-text' : 'text-bronze/80'}`}>
                  {countByRole[tab.key] ?? 0}
                </span>
                {active && (
                  <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-tertiary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-5xl">
            {notice && (
              <div role="status" className="mb-4 flex items-center gap-2 text-[13.5px] text-[#1F7A4D]">
                <CheckCircle weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
                {notice}
              </div>
            )}

            {filteredUsers.length === 0 ? (
              <div className="py-24 flex flex-col items-center text-center">
                <MagnifyingGlass weight="bold" className="w-6 h-6 text-bronze mb-5" aria-hidden="true" />
                <h3 className="text-[18px] font-semibold text-foreground">Ничего не найдено</h3>
                <p className="text-[14px] text-bronze mt-2 max-w-[380px]">
                  Попробуйте изменить запрос или выбрать другую роль.
                </p>
              </div>
            ) : (
              <>
                {/* Column headers (desktop) */}
                <div className="hidden lg:grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_170px_190px] gap-x-6 pb-3 label-caps text-[11px] text-bronze">
                  <span>Сотрудник</span>
                  <span>Отдел</span>
                  <span>Роль</span>
                  <span>Доступ</span>
                </div>

                {filteredUsers.map((user) => {
                  const isActive = user.status === 'active';
                  const isInvited = user.status === 'invited';
                  return (
                    <div
                      key={user.id}
                      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_170px_190px] items-center gap-x-6 gap-y-2.5 py-4 border-b border-border"
                    >
                      {/* Employee */}
                      <div className="min-w-0">
                        <div className="text-[15.5px] font-medium leading-snug tracking-[-0.01em] text-foreground">
                          {user.name}
                        </div>
                        <div className="text-[12.5px] text-bronze mt-0.5 truncate">{user.email}</div>
                      </div>

                      {/* Department */}
                      <div className="text-[13.5px] text-bronze leading-snug">{user.department}</div>

                      {/* Role */}
                      <div>
                        <label className="sr-only" htmlFor={`role-${user.id}`}>Роль</label>
                        <div className="relative inline-block">
                          <select
                            id={`role-${user.id}`}
                            value={user.role}
                            onChange={(e) => updateRole(user.id, e.target.value as UserRole)}
                            className="input-heritage select-compact h-9 text-[13px] appearance-none cursor-pointer w-[150px]"
                          >
                            {ROLE_OPTIONS.map((role) => (
                              <option key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </option>
                            ))}
                          </select>
                          <CaretDown
                            weight="bold"
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-bronze"
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      {/* Access */}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          aria-label={`Доступ для ${user.name}`}
                          disabled={isInvited}
                          onClick={() => toggleAccess(user.id)}
                          className={`relative w-9 h-5 rounded-full shrink-0 transition-colors ${
                            isActive ? 'bg-[#1F7A4D]' : 'bg-[#D6D2CC]'
                          } ${isInvited ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                              isActive ? 'translate-x-4' : ''
                            }`}
                          />
                        </button>
                        <span className={`text-[13px] font-medium whitespace-nowrap ${STATUS_STYLES[user.status]}`}>
                          {STATUS_LABELS[user.status]}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Invite dialog */}
      <Dialog open={isInviteOpen} onOpenChange={(open) => !open && setIsInviteOpen(false)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[24px] font-bold tracking-[-0.02em] text-foreground">
              Пригласить сотрудника
            </DialogTitle>
            <DialogDescription className="text-[14px] text-bronze leading-relaxed">
              Сотрудник получит письмо со ссылкой для входа. Роль и доступ можно изменить в любой момент.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleInvite} className="flex flex-col gap-5 mt-1">
            <div className="flex flex-col gap-2">
              <label htmlFor="invite-name" className="label-caps text-[11px] text-bronze">ФИО</label>
              <input
                id="invite-name"
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Иван Петров"
                className="input-heritage"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="invite-email" className="label-caps text-[11px] text-bronze">Рабочий email</label>
              <input
                id="invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="name@blacktyres.ru"
                className="input-heritage"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="invite-department" className="label-caps text-[11px] text-bronze">Отдел</label>
                <div className="relative">
                  <select
                    id="invite-department"
                    value={inviteDepartment}
                    onChange={(e) => setInviteDepartment(e.target.value)}
                    className="input-heritage appearance-none pr-9 cursor-pointer"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.slug} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                  <CaretDown
                    weight="bold"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-bronze"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="invite-role" className="label-caps text-[11px] text-bronze">Роль</label>
                <div className="relative">
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="input-heritage appearance-none pr-9 cursor-pointer"
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                    ))}
                  </select>
                  <CaretDown
                    weight="bold"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-bronze"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button type="button" onClick={() => setIsInviteOpen(false)} className="btn-secondary">
                Отмена
              </button>
              <button type="submit" className="btn-primary">
                <UserPlus weight="bold" className="w-4 h-4" aria-hidden="true" />
                Пригласить
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
