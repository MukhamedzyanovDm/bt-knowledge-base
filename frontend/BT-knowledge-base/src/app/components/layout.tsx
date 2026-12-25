import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { Buildings, FileText, Sparkle, ChartBar, Users, GearSix, SignOut, List, X } from '@phosphor-icons/react';
import { useAuth } from '../auth';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, roleLabel, logout, can } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Закрываем мобильное меню при переходе на другую страницу
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Escape и блокировка прокрутки, пока открыто меню
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen]);

  const navItems = [
    { path: '/', label: 'Структура компании', icon: Buildings },
    { path: '/docs', label: 'Документы', icon: FileText },
    { path: '/ask', label: 'ИИ-поиск', icon: Sparkle },
    { path: '/dashboard', label: 'Дашборд', icon: ChartBar },
    ...(can('manageUsers') ? [{ path: '/users', label: 'Пользователи', icon: Users }] : []),
    ...(can('manageSettings') ? [{ path: '/settings', label: 'Настройки', icon: GearSix }] : []),
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    if (path === '/docs') {
      return location.pathname.startsWith('/docs') || location.pathname.startsWith('/articles/');
    }
    return location.pathname.startsWith(path);
  };

  const renderNav = (markerClass: string) => (
    <nav className="mt-14 flex flex-col">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`relative flex items-start gap-3 py-2.5 font-display text-[14px] font-medium tracking-[0.01em] leading-snug transition-colors ${
              active ? 'text-foreground' : 'text-bronze hover:text-tertiary-text'
            }`}
          >
            {active && (
              <span
                className={`absolute ${markerClass} top-1/2 -translate-y-1/2 w-[3px] h-4 bg-tertiary`}
                aria-hidden="true"
              />
            )}
            <Icon weight="bold" className="w-[15px] h-[15px] mt-px shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderUser = () => (
    <div className="mt-auto pt-6 border-t border-border">
      <div className="text-[13.5px] font-medium text-foreground leading-tight">{user?.name}</div>
      <div className="text-[12px] text-bronze mt-1 break-all">{user?.email}</div>
      {roleLabel && <div className="label-caps text-[10.5px] text-bronze mt-2">{roleLabel}</div>}
      <button
        type="button"
        onClick={handleLogout}
        className="mt-5 inline-flex items-center gap-2 font-display text-[13px] font-medium tracking-[0.01em] text-bronze hover:text-tertiary-text transition-colors"
      >
        <SignOut weight="bold" className="w-[14px] h-[14px]" aria-hidden="true" />
        Выход
      </button>
    </div>
  );

  return (
    <div className="flex h-dvh bg-background text-foreground">
      {/* Rail (desktop) */}
      <aside className="hidden lg:flex w-[252px] shrink-0 border-r border-border flex-col px-8 py-9">
        <Link to="/" className="block group">
          <div className="font-display font-bold text-[17px] leading-none tracking-[-0.01em] text-foreground">
            BlackTyres
          </div>
          <div className="label-caps text-[11px] text-bronze mt-2">База знаний</div>
        </Link>

        {renderNav('-left-8')}
        {renderUser()}
      </aside>

      {/* Mobile drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 ${isMenuOpen ? 'visible' : 'invisible pointer-events-none'}`}
        aria-hidden={!isMenuOpen}
      >
        <div
          className={`absolute inset-0 bg-[#232323]/45 transition-opacity duration-200 ${
            isMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
        <aside
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Меню"
          className={`absolute left-0 top-0 h-full w-[280px] max-w-[85vw] bg-background border-r border-border px-6 py-6 flex flex-col transition-transform duration-200 ease-out ${
            isMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-start justify-between">
            <Link to="/" className="block">
              <div className="font-display font-bold text-[17px] leading-none tracking-[-0.01em] text-foreground">
                BlackTyres
              </div>
              <div className="label-caps text-[11px] text-bronze mt-2">База знаний</div>
            </Link>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Закрыть меню"
              className="-mr-2 -mt-2 p-2 rounded-[6px] text-bronze hover:text-tertiary-text transition-colors"
            >
              <X weight="bold" className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {renderNav('-left-6')}
          {renderUser()}
        </aside>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="lg:hidden h-14 shrink-0 px-4 flex items-center justify-between border-b border-border bg-background">
          <Link to="/" className="flex items-baseline gap-2">
            <span className="font-display font-bold text-[16px] leading-none tracking-[-0.01em] text-foreground">
              BlackTyres
            </span>
            <span className="label-caps text-[10px] text-bronze">База знаний</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Открыть меню"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            className="-mr-2 p-2 rounded-[6px] text-foreground hover:text-tertiary-text transition-colors"
          >
            <List weight="bold" className="w-[22px] h-[22px]" aria-hidden="true" />
          </button>
        </header>

        <main className="flex-1 min-h-0 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
