import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router';
import { MOCK_USERS, ROLE_LABELS, type AppUser } from './data/users';
import { Layout } from './components/layout';

type Permission = 'edit' | 'manageUsers';

const STORAGE_KEY = 'bt-kb-user-id';

interface AuthContextValue {
  user: AppUser | null;
  roleLabel: string | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  loginAs: (userId: string) => { ok: boolean; error?: string };
  logout: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUserId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredUserId(id: string | null) {
  try {
    if (id) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // localStorage может быть недоступен — сессия просто не сохранится
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() => {
    const id = readStoredUserId();
    return id ? MOCK_USERS.find((u) => u.id === id) ?? null : null;
  });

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
    writeStoredUserId(found.id);
    return { ok: true };
  };

  // Демо-авторизация: принимаем любой непустой пароль для сотрудника из демо-базы
  const login = (email: string, password: string): { ok: boolean; error?: string } => {
    if (!password.trim()) return { ok: false, error: 'Введите пароль' };
    const found = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!found) {
      return { ok: false, error: 'Сотрудник с таким email не найден в демо-базе' };
    }
    return loginAs(found.id);
  };

  const logout = () => {
    setUser(null);
    writeStoredUserId(null);
  };

  const can = (permission: Permission): boolean => {
    if (!user) return false;
    if (permission === 'manageUsers') return user.role === 'admin';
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
