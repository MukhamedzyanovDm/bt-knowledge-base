import { Link } from 'react-router';
import { MagnifyingGlass, X, ArrowLeft } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  backLink?: { label: string; to: string };
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchPlaceholder?: string;
  onSearchKeyDown?: (e: React.KeyboardEvent) => void;
  onClearSearch?: () => void;
  action?: {
    label: string;
    icon?: Icon;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
    component?: any;
  };
}

export function PageHeader({
  title,
  subtitle,
  backLink,
  searchQuery,
  setSearchQuery,
  searchPlaceholder = 'Поиск...',
  onSearchKeyDown,
  onClearSearch,
  action,
}: PageHeaderProps) {
  const ActionIcon = action?.icon;
  const ActionComponent = action?.component || 'button';

  return (
    <header className="bg-background border-b border-border px-4 sm:px-8 lg:px-12 pt-7 sm:pt-10 pb-6 sm:pb-8">
      <div className="max-w-5xl">
        {backLink && (
          <Link
            to={backLink.to}
            className="inline-flex items-center gap-2 label-caps text-[11px] text-bronze hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            {backLink.label}
          </Link>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            {subtitle && (
              <div className="label-caps text-[11px] text-bronze mb-3">{subtitle}</div>
            )}
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.05] text-foreground">
              {title}
            </h1>
          </div>

          {action && (
            <ActionComponent
              to={action.href}
              onClick={action.onClick}
              disabled={action.disabled}
              className={`btn-primary ${action.disabled ? 'pointer-events-none opacity-50' : ''}`}
            >
              {ActionIcon && <ActionIcon weight="bold" className="w-4 h-4" aria-hidden="true" />}
              {action.label}
            </ActionComponent>
          )}
        </div>

        <div className="relative mt-5 sm:mt-7">
          <MagnifyingGlass weight="bold"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-bronze"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={onSearchKeyDown}
            className="input-heritage h-12" style={{ paddingLeft: 44, paddingRight: 44 }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Очистить поиск"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-sm text-bronze hover:text-foreground transition-colors"
            >
              <X weight="bold" className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
