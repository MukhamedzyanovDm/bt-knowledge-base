import { Outlet, Link, useLocation } from 'react-router';
import { Building2, FileText, Users, LogOut } from 'lucide-react';

export function Layout() {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Структура компании', icon: Building2 },
    { path: '/docs', label: 'Документы', icon: FileText },
    { path: '/users', label: 'Пользователи', icon: Users },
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

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Rail */}
      <aside className="w-[236px] shrink-0 border-r border-border flex flex-col px-8 py-9">
        <Link to="/" className="block group">
          <div className="font-display font-bold text-[17px] leading-none tracking-[-0.01em] text-foreground">
            BlackTyres
          </div>
          <div className="label-caps text-[11px] text-bronze mt-2">База знаний</div>
        </Link>

        <nav className="mt-14 flex flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-start gap-3 py-3 font-display text-[12.5px] font-semibold uppercase tracking-[0.08em] leading-[1.25] transition-colors ${
                  active ? 'text-foreground' : 'text-bronze hover:text-foreground'
                }`}
              >
                {active && (
                  <span className="absolute -left-8 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-tertiary" aria-hidden="true" />
                )}
                <Icon className="w-[15px] h-[15px] mt-px shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-6 border-t border-border">
          <div className="text-[13.5px] font-medium text-foreground leading-tight">Администратор</div>
          <div className="text-[12px] text-bronze mt-1">admin@blacktyres.ru</div>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center gap-2 font-display text-[11.5px] font-semibold uppercase tracking-[0.08em] text-bronze hover:text-foreground transition-colors"
          >
            <LogOut className="w-[14px] h-[14px]" strokeWidth={1.75} aria-hidden="true" />
            Выход
          </Link>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
