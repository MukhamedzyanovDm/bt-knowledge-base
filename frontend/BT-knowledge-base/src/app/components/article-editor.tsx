import { Link } from 'react-router';
import { ArrowLeft, HardDrives, GearSix } from '@phosphor-icons/react';

export function ArticleEditor() {
  return (
    <div className="h-full flex flex-col bg-gray-50/30">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="max-w-6xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft weight="bold" className="w-4 h-4" />
            Назад к списку
          </Link>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Редактор инструкций</h1>
              <p className="text-sm text-gray-600 mt-1">Инструмент для создания и редактирования документации</p>
            </div>
          </div>
        </div>
      </div>

      {/* Placeholder State */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="bg-blue-50 p-6 rounded-full mb-6">
          <HardDrives weight="bold" className="w-12 h-12 text-blue-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Раздел в разработке</h2>
        <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
          Полноценное сохранение файлов через интерфейс находится в стадии реализации. 
          <br /><br />
          Сейчас для добавления новых документов используйте прямую правку Markdown-файлов в папке <code>docs/processed/</code> или обратитесь к администратору
        </p>
        <div className="mt-8 flex gap-4">
          <Link 
            to="/" 
            className="text-blue-600 font-semibold hover:underline flex items-center gap-2"
          >
            Вернуться на главную
          </Link>
        </div>
      </div>
    </div>
  );
}
