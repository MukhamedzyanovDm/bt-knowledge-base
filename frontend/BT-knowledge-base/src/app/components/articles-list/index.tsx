import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Plus, MagnifyingGlass, ArrowLeft } from '@phosphor-icons/react';
import { ArticleListItem, AIAnswer } from '../../types';
import { fetchArticles } from '../../api/client';
import { PageHeader } from '../ui/page-header';
import { getDepartmentBySlug, getDocTypeByKey, getDepartmentNameLines } from '../../data/departments';
import { useAuth } from '../../auth';
import { AIChatSection } from './AIChatSection';
import { ArticleCard } from './ArticleCard';
import { UploadDialog } from './UploadDialog';

const categories = ['Все', 'Инструкции', 'Регламенты', 'Документы', 'Приказы'];

export function ArticlesList() {
  const [searchParams] = useSearchParams();
  // Вкладка «Документы» без параметра открывает материалы отдела контента — единственного, у которого они есть
  const department = getDepartmentBySlug(searchParams.get('department')) || getDepartmentBySlug('content');
  const docType = getDocTypeByKey(searchParams.get('type'));

  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(docType?.category || 'Все');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { can } = useAuth();
  const canEdit = can('edit');

  // При переходе из карточки отдела с конкретным типом документа — выбираем нужную вкладку
  useEffect(() => {
    setSelectedCategory(docType?.category || 'Все');
  }, [docType?.category]);

  // AI State (глобальный чат отключён, используется саммаризация внутри статьи)
  const [aiAnswer, setAiAnswer] = useState<AIAnswer | null>(null);
  const [isAiLoading] = useState(false);

  const loadArticles = useCallback(() => {
    fetchArticles()
      .then(data => {
        setArticles(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch articles:', err);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  // Документы отдела: пока материалы есть только у Отдела контента
  const departmentArticles = department
    ? articles.filter(a => department.categories.includes(a.category))
    : articles;

  const activeCategoryCount = selectedCategory === 'Все'
    ? departmentArticles.length
    : departmentArticles.filter(a => a.category === selectedCategory).length;

  const filteredArticles = departmentArticles.filter((article) => {
    const matchesCategory = selectedCategory === 'Все' || article.category === selectedCategory;
    if (!matchesCategory) return false;

    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const title = (article.title || '').toLowerCase();

    // Расшифровка сокращений для поиска
    const expansions: Record<string, string> = {
      'шц': 'шинный центр',
      'ппв': 'партнерский пункт выдачи',
    };

    // Список «шумовых» слов
    const stopWords = ['новый', 'новая', 'новое', 'как', 'создать', 'инструкция', 'помощь', 'база', 'знаний', 'сделать'];

    const queryWords = query.split(/\s+/).filter(w => w.length >= 2);
    if (queryWords.length > 0) {
      const importantWords = queryWords.filter(w => !stopWords.includes(w));

      if (importantWords.length > 0) {
        return importantWords.some(word => {
          const expanded = expansions[word] || word;
          return title.includes(word) || title.includes(expanded) ||
            Object.keys(expansions).some(k => expansions[k].includes(word) && title.includes(k));
        });
      }

      return queryWords.every(word => title.includes(word));
    }

    return title.includes(query);
  });

  return (
    <div className="h-full flex flex-col bg-background">
      <PageHeader
        title={department ? getDepartmentNameLines(department.name).join(' ') : 'Документы'}
        subtitle={
          department
            ? `${docType ? `${docType.label} · ` : ''}${activeCategoryCount} ${activeCategoryCount === 1 ? 'документ' : 'документов'}`
            : `Каталог · ${activeCategoryCount} ${activeCategoryCount === 1 ? 'документ' : 'документов'}`
        }
        backLink={department ? { label: 'Все отделы', to: '/' } : undefined}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Найти инструкцию по названию..."
        onClearSearch={() => setSearchQuery('')}
        action={
          canEdit
            ? {
                label: 'Загрузить документ',
                icon: Plus,
                onClick: () => setIsUploadOpen(true),
              }
            : undefined
        }
      />

      {canEdit && (
        <UploadDialog
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onUploadSuccess={loadArticles}
        />
      )}

      {/* Tabs */}
      <div className="px-4 sm:px-8 lg:px-12 border-b border-border">
        <div className="max-w-5xl flex gap-6 sm:gap-8 overflow-x-auto overflow-y-hidden">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`relative whitespace-nowrap pb-3.5 pt-4 font-display text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  active ? 'text-foreground' : 'text-bronze hover:text-foreground'
                }`}
              >
                {category}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-tertiary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main scrollable content */}
      <div className="flex-1 overflow-y-auto">
        <AIChatSection isLoading={isAiLoading} answer={aiAnswer} />

        <div className="px-4 sm:px-8 lg:px-12 pb-16">
          <div className="max-w-5xl">
            {isLoading ? (
              <div className="py-16 space-y-5" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-5 bg-muted rounded-sm animate-pulse w-2/3" />
                ))}
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="py-24 flex flex-col items-center text-center">
                <MagnifyingGlass weight="bold" className="w-6 h-6 text-bronze mb-5" aria-hidden="true" />
                {department && !searchQuery ? (
                  <>
                    <h3 className="text-[18px] font-semibold text-foreground">
                      {docType ? `Пока нет документов раздела «${docType.label}»` : 'Пока нет документов'}
                    </h3>
                    <p className="text-[14px] text-bronze mt-2 max-w-[420px]">
                      В отделе «{getDepartmentNameLines(department.name).join(' ')}» ещё нет загруженных материалов. Загляните позже или откройте другой отдел.
                    </p>
                    <Link to="/" className="btn-secondary mt-6">
                      <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      Все отделы
                    </Link>
                  </>
                ) : (
                  <>
                    <h3 className="text-[18px] font-semibold text-foreground">Ничего не найдено</h3>
                    <p className="text-[14px] text-bronze mt-2 max-w-[380px]">
                      Попробуйте изменить запрос или выбрать другую категорию.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div>
                {filteredArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onRefresh={loadArticles}
                    searchQuery={searchQuery}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
