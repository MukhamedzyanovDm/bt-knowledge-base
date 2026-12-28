import { useMemo, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  UserPlus,
  CheckCircle,
  MagnifyingGlass,
  CaretLeft,
  CaretRight,
  DotsThreeVertical,
  PencilSimple,
  Trash,
  Warning,
} from '@phosphor-icons/react';
import { PageHeader } from './ui/page-header';
import { HeritageSelect } from './ui/heritage-select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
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
const PAGE_SIZE = 10;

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
  const [page, setPage] = useState(1);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<AppUser | null>(null);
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

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(pageStart, pageStart + PAGE_SIZE);
  const visibleFrom = filteredUsers.length === 0 ? 0 : pageStart + 1;
  const visibleTo = Math.min(filteredUsers.length, pageStart + PAGE_SIZE);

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
    setEditingUser(null);
    setInviteName('');
    setInviteEmail('');
    setInviteDepartment(DEPARTMENTS[0].name);
    setInviteRole('reader');
    setIsInviteOpen(true);
  };

  const openEdit = (user: AppUser) => {
    setEditingUser(user);
    setInviteName(user.name);
    setInviteEmail(user.email);
    setInviteDepartment(user.department);
    setInviteRole(user.role);
    setIsInviteOpen(true);
  };

  const showNotice = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 4000);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const name = inviteName.trim();
    const email = inviteEmail.trim();
    if (!name || !email) return;

    if (editingUser) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? { ...u, name, email, department: inviteDepartment, role: inviteRole }
            : u,
        ),
      );
      setIsInviteOpen(false);
      setEditingUser(null);
      showNotice(`Данные сотрудника ${name} обновлены`);
      return;
    }

    const newUser: AppUser = {
      id: `u-${Date.now()}`,
      name,
      email,
      department: inviteDepartment,
      role: inviteRole,
      status: 'invited',
    };

    setUsers((prev) => [newUser, ...prev]);
    setPage(1);
    setIsInviteOpen(false);
    showNotice(`Приглашение отправлено на ${email}`);
  };

  const handleDeleteUser = () => {
    if (!userToDelete) return;
    const deleted = userToDelete;
    setUsers((prev) => prev.filter((u) => u.id !== deleted.id));
    setUserToDelete(null);
    showNotice(`Сотрудник ${deleted.name} удалён`);
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <PageHeader
        title="Пользователи"
        subtitle={`Доступы · ${users.length} сотрудников`}
        searchQuery={searchQuery}
        setSearchQuery={(value) => {
          setSearchQuery(value);
          setPage(1);
        }}
        searchPlaceholder="Поиск по имени, email или отделу..."
        onClearSearch={() => {
          setSearchQuery('');
          setPage(1);
        }}
        action={{
          label: 'Пригласить сотрудника',
          icon: UserPlus,
          onClick: openInvite,
        }}
      />

      {/* Tabs by role */}
      <div className="px-4 sm:px-8 lg:px-12 border-b border-border flex-shrink-0">
        <div className="max-w-5xl flex gap-6 sm:gap-8 overflow-x-auto overflow-y-hidden">
          {tabs.map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setRoleFilter(tab.key);
                  setPage(1);
                }}
                className={`relative whitespace-nowrap pb-3.5 pt-4 font-display text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  active ? 'text-foreground' : 'text-bronze hover:text-foreground'
                }`}
              >
                {tab.label}
                <span className={`ml-2 text-[11px] font-medium tabular-nums ${active ? 'text-tertiary-text' : 'text-bronze/80'}`}>
                  {countByRole[tab.key] ?? 0}
                </span>
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-tertiary" aria-hidden="true" />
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
                <div className="hidden lg:grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_170px_190px_36px] gap-x-6 pb-3 label-caps text-[11px] text-bronze">
                  <span>Сотрудник</span>
                  <span>Отдел</span>
                  <span>Роль</span>
                  <span>Доступ</span>
                  <span aria-hidden="true" />
                </div>

                {paginatedUsers.map((user) => {
                  const isActive = user.status === 'active';
                  const isInvited = user.status === 'invited';
                  return (
                    <div
                      key={user.id}
                      className="relative group -mx-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_170px_190px_36px] items-center gap-x-6 gap-y-2.5 py-4 pl-4 pr-14 lg:pr-4 border-b border-border transition-colors hover:bg-card"
                    >
                      {/* Employee */}
                      <div className="min-w-0">
                        <div className="text-[15.5px] font-medium leading-snug tracking-[-0.01em] text-foreground group-hover:text-tertiary-text transition-colors">
                          {user.name}
                        </div>
                        <div className="text-[12.5px] text-bronze mt-0.5 truncate">{user.email}</div>
                      </div>

                      {/* Department */}
                      <div className="text-[13.5px] text-bronze leading-snug">{user.department}</div>

                      {/* Role */}
                      <div>
                        <label className="sr-only" htmlFor={`role-${user.id}`}>Роль</label>
                        <HeritageSelect
                          id={`role-${user.id}`}
                          value={user.role}
                          onValueChange={(value) => updateRole(user.id, value as UserRole)}
                          options={ROLE_OPTIONS.map((role) => ({
                            value: role,
                            label: ROLE_LABELS[role],
                          }))}
                          className="select-compact"
                        />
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

                      {/* Row actions */}
                      <DropdownMenu.Root modal={false}>
                        <DropdownMenu.Trigger asChild>
                          <button
                            type="button"
                            aria-label={`Действия с сотрудником «${user.name}»`}
                            className="absolute right-0 top-3 lg:static lg:justify-self-end p-2 rounded-sm text-bronze hover:text-foreground hover:bg-secondary focus-visible:text-foreground focus-visible:bg-secondary transition-colors"
                          >
                            <DotsThreeVertical weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content align="end" sideOffset={4} collisionPadding={8} className="row-menu-content">
                            <DropdownMenu.Item className="row-menu-item" onSelect={() => openEdit(user)}>
                              <PencilSimple weight="bold" className="row-menu-icon" aria-hidden="true" />
                              Редактировать
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              className="row-menu-item row-menu-item--danger"
                              onSelect={() => setUserToDelete(user)}
                            >
                              <Trash weight="bold" className="row-menu-icon" aria-hidden="true" />
                              Удалить
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                    </div>
                  );
                })}

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Пагинация списка сотрудников"
                    className="mt-6 flex flex-wrap items-center justify-between gap-4"
                  >
                    <span className="text-[13px] text-bronze tabular-nums">
                      Показано {visibleFrom}–{visibleTo} из {filteredUsers.length}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        aria-label="Предыдущая страница"
                        className="w-9 h-9 inline-flex items-center justify-center rounded-[4px] border border-border text-bronze hover:border-bronze hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-bronze"
                      >
                        <CaretLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => {
                        const active = pageNumber === currentPage;
                        return (
                          <button
                            key={pageNumber}
                            type="button"
                            onClick={() => setPage(pageNumber)}
                            aria-label={`Страница ${pageNumber}`}
                            aria-current={active ? 'page' : undefined}
                            className={`w-9 h-9 inline-flex items-center justify-center rounded-[4px] border font-display text-[13px] font-semibold tabular-nums transition-colors ${
                              active
                                ? 'border-tertiary bg-[#FFF7EB] text-foreground'
                                : 'border-border text-bronze hover:border-bronze hover:text-foreground'
                            }`}
                          >
                            {pageNumber}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        aria-label="Следующая страница"
                        className="w-9 h-9 inline-flex items-center justify-center rounded-[4px] border border-border text-bronze hover:border-bronze hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-bronze"
                      >
                        <CaretRight weight="bold" className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Invite / edit dialog */}
      <Dialog
        open={isInviteOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsInviteOpen(false);
            setEditingUser(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[24px] font-bold tracking-[-0.02em] text-foreground">
              {editingUser ? 'Редактировать сотрудника' : 'Пригласить сотрудника'}
            </DialogTitle>
            <DialogDescription className="text-[14px] text-bronze leading-relaxed">
              {editingUser
                ? 'Измените данные, отдел или роль. Доступ можно включить или отключить в списке.'
                : 'Сотрудник получит письмо со ссылкой для входа. Роль и доступ можно изменить в любой момент.'}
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
                <HeritageSelect
                  id="invite-department"
                  value={inviteDepartment}
                  onValueChange={setInviteDepartment}
                  options={DEPARTMENTS.map((d) => ({ value: d.name, label: d.name }))}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="invite-role" className="label-caps text-[11px] text-bronze">Роль</label>
                <HeritageSelect
                  id="invite-role"
                  value={inviteRole}
                  onValueChange={(value) => setInviteRole(value as UserRole)}
                  options={ROLE_OPTIONS.map((role) => ({
                    value: role,
                    label: ROLE_LABELS[role],
                  }))}
                />
              </div>
            </div>

            <div className="btn-pair ml-auto pt-1">
              <button type="button" onClick={() => setIsInviteOpen(false)} className="btn-secondary">
                Отмена
              </button>
              <button type="submit" className="btn-primary">
                {editingUser ? (
                  'Сохранить'
                ) : (
                  <>
                    <UserPlus weight="bold" className="w-4 h-4" aria-hidden="true" />
                    Пригласить
                  </>
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={userToDelete !== null} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2.5 text-[20px] font-semibold text-foreground">
              <Warning weight="bold" className="w-5 h-5 text-destructive" aria-hidden="true" />
              Удалить сотрудника?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[14.5px] leading-relaxed text-bronze">
              Сотрудник <strong className="font-medium text-foreground">«{userToDelete?.name}»</strong> будет удалён
              из списка, а его доступ отозван. Это действие необратимо.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-secondary">Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[4px] font-display text-[13px] font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
            >
              Удалить сотрудника
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
