import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { Buildings, Sparkle, ChartBar, Users, GearSix, SignOut, List, X, CaretDown } from '@phosphor-icons/react';
import { useAuth } from '../auth';
import { DEPARTMENTS, getDepartmentNameLines } from '../data/departments';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, roleLabel, logout, can } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isStructureOpen, setIsStructureOpen] = useState(true);

  // Закрываем мобильное меню при переходе на другую страницу (включая смену отдела в query)
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname, location.search]);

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
    { path: '/ask', label: 'ИИ-поиск', icon: Sparkle },
    { path: '/dashboard', label: 'Дашборд', icon: ChartBar },
    ...(can('manageUsers') ? [{ path: '/users', label: 'Пользователи', icon: Users }] : []),
    ...(can('manageSettings') ? [{ path: '/settings', label: 'Настройки', icon: GearSix }] : []),
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const isStructureSection =
    location.pathname === '/' ||
    location.pathname.startsWith('/docs') ||
    location.pathname.startsWith('/articles/');
  const selectedDepartment =
    location.pathname.startsWith('/docs')
      ? new URLSearchParams(location.search).get('department') || 'content'
      : null;

  const renderNav = (markerClass: string) => (
    <nav className="mt-14 flex flex-col flex-1 min-h-0">
      {/* Структура компании: раскрывающийся список отделов */}
      <div className="flex flex-col">
        <div className="flex items-center gap-1">
          <Link
            to="/"
            className={`relative flex flex-1 min-w-0 items-start gap-3 py-2.5 font-display text-[14px] font-medium tracking-[0.01em] leading-snug transition-colors ${
              isStructureSection ? 'text-foreground' : 'text-bronze hover:text-tertiary-text'
            }`}
          >
            {isStructureSection && (
              <span
                className={`absolute ${markerClass} top-1/2 -translate-y-1/2 w-[3px] h-4 bg-tertiary`}
                aria-hidden="true"
              />
            )}
            <Buildings weight="bold" className="w-[15px] h-[15px] mt-px shrink-0" aria-hidden="true" />
            <span>Структура компании</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsStructureOpen((open) => !open)}
            aria-expanded={isStructureOpen}
            aria-label={isStructureOpen ? 'Свернуть список отделов' : 'Развернуть список отделов'}
            className="-mr-1 p-1.5 rounded-[4px] text-bronze hover:text-foreground transition-colors"
          >
            <CaretDown
              weight="bold"
              className={`w-3.5 h-3.5 transition-transform duration-150 ${isStructureOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {isStructureOpen && (
          <ul className="ml-[7px] mb-1 pl-[19px] border-l border-border flex flex-col">
            {DEPARTMENTS.map((department) => {
              const active = selectedDepartment === department.slug;
              return (
                <li key={department.slug}>
                  <Link
                    to={`/docs?department=${department.slug}`}
                    aria-current={active ? 'page' : undefined}
                    className={`block min-w-0 py-1.5 font-display text-[13px] leading-snug tracking-[0.01em] break-words transition-colors ${
                      active ? 'text-foreground font-medium' : 'text-bronze hover:text-tertiary-text'
                    }`}
                  >
                    {getDepartmentNameLines(department.name).map((line, i) => (
                      <span key={i} className="block">{line}</span>
                    ))}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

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
      <aside className="hidden lg:flex w-[252px] shrink-0 border-r border-border flex-col px-8 pt-10 pb-9 overflow-y-auto">
        <Link to="/" className="block group">
          <div className="font-display font-bold text-[19px] leading-none tracking-[-0.01em] text-foreground">
            BlackTyres
          </div>
          <div className="font-display text-[14px] font-normal leading-none text-bronze mt-0.5">База знаний</div>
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
          className={`absolute left-0 top-0 h-full w-[280px] max-w-[85vw] bg-background border-r border-border px-6 py-6 flex flex-col overflow-y-auto transition-transform duration-200 ease-out ${
            isMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-start justify-between">
            <Link to="/" className="block">
              <div className="font-display font-bold text-[19px] leading-none tracking-[-0.01em] text-foreground">
                BlackTyres
              </div>
              <div className="font-display text-[14px] font-normal leading-none text-bronze mt-0.5">База знаний</div>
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
          <Link to="/" className="flex flex-col items-start">
            <span className="font-display font-bold text-[19px] leading-none tracking-[-0.01em] text-foreground">
              BlackTyres
            </span>
            <span className="font-display text-[14px] font-normal leading-none text-bronze mt-0.5">База знаний</span>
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
