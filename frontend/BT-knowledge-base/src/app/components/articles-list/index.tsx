import { useState, useEffect, useCallback } from 'react';
import { Search, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { ArticleListItem, AIAnswer } from '../../types';
import { fetchArticles, askAI } from '../../api/client';
import { PageHeader } from '../ui/page-header';
import { AIChatSection } from './AIChatSection';
import { ArticleCard } from './ArticleCard';
import { UploadDialog } from './UploadDialog';

const categories = ['Все', 'Инструкции', 'Регламенты', 'Документы', 'Приказы', 'Прочие'];

export function ArticlesList() {
  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  
  // AI State
  const [aiAnswer, setAiAnswer] = useState<AIAnswer | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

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

  const handleSearch = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim().length > 3) {
      // Эксперимент: отключаем глобальный чат ИИ, чтобы фокус был на списке статей
      /* 
      setIsAiLoading(true);
      setAiAnswer(null);
      
      try {
        const data = await askAI(searchQuery);
        setAiAnswer(data);
      } catch (err) {
        console.error('AI Request failed:', err);
        setAiAnswer({ 
          answer: 'Произошла ошибка при обращении к ИИ. Убедитесь, что бэкенд и Ollama запущены.', 
          sources: [] 
        });
      } finally {
        setIsAiLoading(false);
      }
      */
    }
  };

  const filteredArticles = articles.filter((article) => {
    const matchesCategory = selectedCategory === 'Все' || article.category === selectedCategory;
    if (!matchesCategory) return false;

    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    // 1. Если статья найдена ИИ — показываем её безусловно
    const isAiSource = aiAnswer?.sources?.includes(article.id);
    if (isAiSource) return true;

    const title = (article.title || '').toLowerCase();
    
    // 2. Расшифровка сокращений для поиска
    const expansions: Record<string, string> = {
      'шц': 'шинный центр',
      'ппв': 'партнерский пункт выдачи'
    };
    
    // 3. Список "шумовых" слов
    const stopWords = ['новый', 'новая', 'новое', 'как', 'создать', 'инструкция', 'помощь', 'база', 'знаний', 'сделать'];
    
    const queryWords = query.split(/\s+/).filter(w => w.length >= 2);
    if (queryWords.length > 0) {
      const importantWords = queryWords.filter(w => !stopWords.includes(w));
      
      if (importantWords.length > 0) {
        return importantWords.some(word => {
          const expanded = expansions[word] || word;
          // Ищем и сокращение, и расшифровку
          return title.includes(word) || title.includes(expanded) || 
                 Object.keys(expansions).some(k => expansions[k].includes(word) && title.includes(k));
        });
      }
      
      return queryWords.every(word => title.includes(word));
    }

    return title.includes(query);
  }).sort((a, b) => {
    // Сортировка: источники от ИИ всегда первые
    const aIsAiSource = aiAnswer?.sources?.includes(a.id) ? 1 : 0;
    const bIsAiSource = aiAnswer?.sources?.includes(b.id) ? 1 : 0;
    
    if (aIsAiSource !== bIsAiSource) {
      return bIsAiSource - aIsAiSource;
    }
    
    return (a.title || '').localeCompare(b.title || '');
  });

  return (
    <div className="h-full flex flex-col bg-gray-50/50">
      <PageHeader 
        title="База знаний BlackTyres"
        /* subtitle="Интеллектуальный поиск и инструкции" */
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Задайте вопрос ассистенту или ищите статьи... (Enter для вопроса ИИ)"
        onSearchKeyDown={handleSearch}
        onClearSearch={() => {setSearchQuery(''); setAiAnswer(null);}}
        action={{
          label: "Загрузить документ",
          icon: Plus,
          onClick: () => setIsUploadOpen(true)
        }}
      />

      <UploadDialog 
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={loadArticles}
      />

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto flex flex-col">
        <AIChatSection isLoading={isAiLoading} answer={aiAnswer} />

        {/* Categories Filter */}
        <div className="px-8 py-4 flex gap-2 overflow-x-auto no-scrollbar flex-shrink-0">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-1.5 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${
                selectedCategory === category
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Articles List */}
        <div className="flex-1 flex flex-col px-8 pb-8">
          <div className="max-w-5xl w-full flex-1 flex flex-col">
            {filteredArticles.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 min-h-[300px]">
                <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-gray-900 font-medium text-center">Документы в этом разделе не найдены</h3>
                <p className="text-gray-500 mt-1 text-center">Попробуйте изменить запрос или категорию</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-0.5">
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
