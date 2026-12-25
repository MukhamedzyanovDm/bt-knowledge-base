import { Search, X, LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchPlaceholder?: string;
  onSearchKeyDown?: (e: React.KeyboardEvent) => void;
  onClearSearch?: () => void;
  action?: {
    label: string;
    icon: LucideIcon;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
    component?: any; // For Link from react-router
  };
}

export function PageHeader({
  title,
  subtitle,
  searchQuery,
  setSearchQuery,
  searchPlaceholder = "Поиск...",
  onSearchKeyDown,
  onClearSearch,
  action
}: PageHeaderProps) {
  const ActionIcon = action?.icon;
  const ActionComponent = action?.component || 'button';

  return (
    <div className="bg-white border-b border-gray-200 px-8 py-6 flex-shrink-0">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-600 mt-1">{subtitle}</p>
        </div>
        {action && (
          <ActionComponent
            to={action.href}
            onClick={action.onClick}
            disabled={action.disabled}
            className={`flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all shadow-sm ${
              action.disabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {ActionIcon && <ActionIcon className="w-4 h-4" />}
            {action.label}
          </ActionComponent>
        )}
      </div>

      <div className="relative group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={onSearchKeyDown}
          className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-gray-50/50 focus:bg-white text-base"
        />
        {searchQuery && (
          <button 
            onClick={onClearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-full"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>
    </div>
  );
}
