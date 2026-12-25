import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { MOCK_USERS, ROLE_LABELS, type AppUser, type UserRole } from './data/users';
import { Layout } from './components/layout';

type Permission = 'edit' | 'manageUsers' | 'manageSettings';

const STORAGE_KEY = 'bt-kb-user';

interface AuthContextValue {
  user: AppUser | null;
  roleLabel: string | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginAs: (userId: string) => { ok: boolean; error?: string };
  logout: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AppUser | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.email && parsed.role) return parsed as AppUser;
    return null;
  } catch {
    return null;
  }
}

function writeStoredUser(user: AppUser | null) {
  try {
    if (user) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage может быть недоступен — сессия просто не сохранится
  }
}

/** Демо-сотрудник для любого email, которого нет в мок-базе */
function buildGuest(email: string): AppUser {
  const local = email.split('@')[0] || '';
  const role: UserRole = local.includes('admin')
    ? 'admin'
    : local.includes('edit') || local.includes('content')
      ? 'editor'
      : 'reader';
  return {
    id: `guest:${email}`,
    name: 'Сотрудник',
    email,
    department: 'BlackTyres',
    role,
    status: 'active',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() => readStoredUser());

  const loginAs = (userId: string): { ok: boolean; error?: string } => {
    const found = MOCK_USERS.find((u) => u.id === userId);
    if (!found) return { ok: false, error: 'Пользователь не найден' };
    if (found.status === 'disabled') {
      return { ok: false, error: 'Доступ сотрудника отключён администратором' };
    }
    if (found.status === 'invited') {
      return { ok: false, error: 'Приглашение ещё не принято — войти пока нельзя' };
    }
    setUser(found);
    writeStoredUser(found);
    return { ok: true };
  };

  // Демо-авторизация: любой email и любой непустой пароль.
  // Если email есть в мок-базе — входим под этим сотрудником с его ролью,
  // иначе создаём демо-сессию «Сотрудник» (роль подсказывается адресом: admin / edit / content).
  const login = (email: string, password: string): { ok: boolean; error?: string } => {
    if (!password.trim()) return { ok: false, error: 'Введите пароль' };
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return { ok: false, error: 'Введите email' };

    const found = MOCK_USERS.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (found) return loginAs(found.id);

    const guest = buildGuest(normalizedEmail);
    setUser(guest);
    writeStoredUser(guest);
    return { ok: true };
  };

  const logout = () => {
    setUser(null);
    writeStoredUser(null);
  };

  const can = (permission: Permission): boolean => {
    if (!user) return false;
    if (permission === 'manageUsers' || permission === 'manageSettings') return user.role === 'admin';
    return user.role === 'editor' || user.role === 'admin';
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      roleLabel: user ? ROLE_LABELS[user.role] : null,
      login,
      loginAs,
      logout,
      can,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth должен использоваться внутри AuthProvider');
  return ctx;
}

/** Пропускает только авторизованных, иначе отправляет на /login */
export function ProtectedLayout() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Layout />;
}
