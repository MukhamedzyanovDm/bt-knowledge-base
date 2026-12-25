import { useState } from 'react';
import { UserPlus, Shield, GearSix } from '@phosphor-icons/react';
import { PageHeader } from './ui/page-header';

export function UserManagement() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="h-full flex flex-col bg-gray-50/30">
      <PageHeader 
        title="Управление доступом"
        subtitle="Настройка ролей и прав доступа сотрудников"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Поиск сотрудников..."
        onClearSearch={() => setSearchQuery('')}
        action={{
          label: "Добавить пользователя",
          icon: UserPlus,
          disabled: true
        }}
      />

      {/* Placeholder State */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="bg-blue-50 p-6 rounded-full mb-6">
          <Shield weight="bold" className="w-12 h-12 text-blue-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Раздел в разработке</h2>
        <p className="text-gray-600 max-w-md mx-auto">
          Управление пользователями и правами доступа будет реализовано на следующем этапе. 
          Сейчас все сотрудники имеют доступ к чтению базы знаний.
        </p>
        <button className="mt-6 flex items-center gap-2 text-blue-600 font-semibold hover:underline">
          <GearSix weight="bold" className="w-4 h-4" />
          Настроить интеграцию с Active Directory
        </button>
      </div>
    </div>
  );
}
