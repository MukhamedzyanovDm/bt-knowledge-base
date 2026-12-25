import { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router';
import { PencilSimple, ArrowLeft, CircleNotch, Sparkle } from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Article } from '../types';
import { fetchArticle, fetchArticleSummary } from '../api/client';
import { useAuth } from '../auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function ArticleView() {
  const { id } = useParams();
  const location = useLocation();
  const [article, setArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const { can } = useAuth();
  const canEdit = can('edit');

  // Вопрос из строки поиска, если пользователь пришёл из списка
  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get('q') || undefined;

  useEffect(() => {
    if (!id) return;

    setIsLoading(true);
    setSummary(null);
    fetchArticle(id)
      .then(data => {
        setArticle(data);
        setIsLoading(false);

        // Стриминг саммаризации ИИ
        setIsSummaryLoading(true);
        setSummary('');

        fetchArticleSummary(id, searchQuery, (chunk) => {
          setSummary(prev => (prev || '') + chunk);
          setIsSummaryLoading(false);
        })
          .catch(err => {
            console.error('Failed to fetch summary:', err);
            setIsSummaryLoading(false);
          });
      })
      .catch(err => {
        console.error('Failed to fetch article:', err);
        setIsLoading(false);
      });
  }, [id, searchQuery]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <CircleNotch weight="bold" className="w-7 h-7 animate-spin text-foreground" aria-label="Загрузка статьи" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-background px-8 text-center">
        <div className="label-caps text-[11px] text-bronze mb-3">Ошибка</div>
        <h2 className="text-[24px] font-bold text-foreground">Статья не найдена</h2>
        <Link to="/docs" className="btn-secondary mt-6">
          <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
          К списку статей
        </Link>
      </div>
    );
  }

  const lines = article.content.split(/\r?\n/);
  const bodyContent = lines.slice(1).join('\n');
  const hasSummaryBlock = isSummaryLoading || !!summary;

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <header className="px-4 sm:px-8 lg:px-12 pt-6 sm:pt-8 pb-6 sm:pb-8 flex-shrink-0">
        <div className="max-w-[880px] mx-auto">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/docs"
              className="inline-flex items-center gap-2 label-caps text-[11px] text-bronze hover:text-foreground transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              Назад к списку
            </Link>
            {canEdit && (
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/articles/${id}/edit`} className="btn-secondary">
                  <PencilSimple weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                  Редактировать
                </Link>
                <Link to={`/articles/${id}/improve`} className="btn-primary">
                  <Sparkle weight="bold" className="w-4 h-4" aria-hidden="true" />
                  Исправить по кейсу
                </Link>
              </div>
            )}
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-3 gap-y-1 label-caps text-[11px] text-bronze">
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.lastUpdated}</span>
          </div>
          <h1 className="mt-3 text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.05] text-foreground text-balance">
            {article.title}
          </h1>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 sm:px-8 lg:px-12 pb-16">
        <div className="max-w-[880px] mx-auto bg-card border border-border rounded-[8px] px-5 sm:px-14 py-7 sm:py-12">
          {/* AI summary block */}
          {hasSummaryBlock && (
            <section className="mb-12 bg-background border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-5 sm:px-6 py-5">
              <div className="flex items-center gap-2.5 mb-3">
                <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text" aria-hidden="true" />
                <span className="label-caps text-[11px] text-tertiary-text">
                  ИИ · {searchQuery ? 'ответ на ваш вопрос' : 'самое главное в инструкции'}
                </span>
                {isSummaryLoading && (
                  <CircleNotch weight="bold" className="w-3.5 h-3.5 animate-spin text-bronze ml-auto" aria-hidden="true" />
                )}
              </div>

              {isSummaryLoading ? (
                <div className="space-y-2.5 py-1" aria-hidden="true">
                  <div className="h-3.5 bg-muted rounded-sm animate-pulse w-3/4" />
                  <div className="h-3.5 bg-muted rounded-sm animate-pulse w-1/2" />
                </div>
              ) : summary ? (
                <div className="prose prose-sm max-w-none text-foreground prose-p:my-2 prose-p:leading-[1.65] prose-li:my-1 prose-strong:font-semibold prose-strong:text-foreground">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-[13.5px] text-bronze">
                  ИИ не смог подготовить сводку. Проверьте, запущена ли Ollama.
                </p>
              )}
            </section>
          )}

          <article className="prose prose-neutral max-w-none
            prose-headings:font-sans prose-headings:text-foreground prose-headings:tracking-[-0.015em]
            prose-h2:text-[24px] prose-h2:mt-12 prose-h2:mb-5 prose-h2:font-semibold
            prose-h3:text-[19px] prose-h3:mt-9 prose-h3:mb-3 prose-h3:font-semibold
            prose-p:text-[16px] prose-p:leading-[1.7] prose-p:text-foreground/90 prose-p:my-4
            prose-li:text-[16px] prose-li:leading-[1.65] prose-li:text-foreground/90 prose-li:my-1.5
            prose-a:text-tertiary-text prose-a:underline prose-a:decoration-tertiary/50 prose-a:underline-offset-4 prose-a:font-medium
            prose-strong:text-foreground prose-strong:font-semibold
            prose-blockquote:border-l-tertiary prose-blockquote:not-italic prose-blockquote:text-bronze
            prose-hr:border-border
            prose-table:text-[14px] prose-thead:border-b-2 prose-thead:border-foreground
            prose-th:font-display prose-th:text-[11px] prose-th:uppercase prose-th:tracking-[0.06em] prose-th:text-bronze prose-th:font-semibold prose-th:py-3 prose-th:px-3
            prose-td:border-b prose-td:border-border prose-td:py-3 prose-td:px-3 prose-td:align-top
            prose-img:my-0">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              components={{
                img: ({ node, ...props }) => {
                  let src = props.src;
                  if (src) {
                    src = src.replace(/^(\.\.\/)+assets\//, `${API_BASE_URL}/assets/`);
                  }
                  return (
                    <span className="block my-10 not-prose">
                      <img
                        {...props}
                        src={src}
                        className="max-w-full sm:max-w-[85%] h-auto border border-border rounded-[8px]"
                      />
                      {props.alt && (
                        <span className="block text-[13px] text-bronze mt-3 leading-snug">
                          {props.alt}
                        </span>
                      )}
                    </span>
                  );
                },
                a: ({ node, children, ...props }) => (
                  <a
                    {...props}
                    {...(props.href?.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {bodyContent}
            </ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
}
