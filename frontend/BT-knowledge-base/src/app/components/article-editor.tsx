import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, FloppyDisk, CircleNotch, Check } from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { fetchArticle, updateArticle } from '../api/client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function ArticleEditor() {
  const { id } = useParams();
  const [initialContent, setInitialContent] = useState('');
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setLoadError('');
    fetchArticle(id)
      .then(article => {
        setInitialContent(article.content);
        setContent(article.content);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to load article for editing:', err);
        setLoadError('Не удалось загрузить статью');
        setIsLoading(false);
      });
  }, [id]);

  const isDirty = content !== initialContent;

  const handleSave = useCallback(async () => {
    if (!id || !isDirty || isSaving) return;
    setIsSaving(true);
    setSaveError('');
    setJustSaved(false);
    try {
      await updateArticle(id, content);
      setInitialContent(content);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 3000);
    } catch (err: any) {
      setSaveError(err?.message || 'Не удалось сохранить статью');
    } finally {
      setIsSaving(false);
    }
  }, [id, content, isDirty, isSaving]);

  // Cmd/Ctrl + S — сохранить
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  // Предупреждение при закрытии вкладки с несохранёнными правками
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <CircleNotch weight="bold" className="w-7 h-7 animate-spin text-foreground" aria-label="Загрузка статьи" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-background px-4 text-center">
        <div className="label-caps text-[11px] text-bronze mb-3">Ошибка</div>
        <h2 className="text-[24px] font-bold text-foreground">{loadError}</h2>
        <Link to="/docs" className="btn-secondary mt-6">
          <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          К списку статей
        </Link>
      </div>
    );
  }

  const previewProse = `prose prose-neutral max-w-none
    prose-headings:font-sans prose-headings:text-foreground prose-headings:tracking-[-0.015em]
    prose-h1:text-[30px] prose-h1:mb-5 prose-h1:font-bold
    prose-h2:text-[22px] prose-h2:mt-10 prose-h2:mb-4 prose-h2:font-semibold
    prose-h3:text-[18px] prose-h3:mt-8 prose-h3:mb-3 prose-h3:font-semibold
    prose-p:text-[15.5px] prose-p:leading-[1.7] prose-p:text-foreground/90 prose-p:my-3.5
    prose-li:text-[15.5px] prose-li:leading-[1.65] prose-li:text-foreground/90 prose-li:my-1
    prose-a:text-tertiary-text prose-a:underline prose-a:decoration-tertiary/50 prose-a:underline-offset-4 prose-a:font-medium
    prose-strong:text-foreground prose-strong:font-semibold
    prose-blockquote:border-l-tertiary prose-blockquote:not-italic prose-blockquote:text-bronze
    prose-hr:border-border
    prose-table:text-[14px] prose-thead:border-b-2 prose-thead:border-foreground
    prose-th:font-display prose-th:text-[11px] prose-th:uppercase prose-th:tracking-[0.06em] prose-th:text-bronze prose-th:font-semibold prose-th:py-3 prose-th:px-3
    prose-td:border-b prose-td:border-border prose-td:py-3 prose-td:px-3 prose-td:align-top
    prose-img:my-0`;

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <header className="px-4 sm:px-8 lg:px-12 pt-6 lg:pt-8 pb-5 border-b border-border flex-shrink-0">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <Link
              to={`/articles/${id}`}
              className="inline-flex items-center gap-2 label-caps text-[11px] text-bronze hover:text-foreground transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              Назад к статье
            </Link>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-tight text-foreground">
                Редактор статьи
              </h1>
              <span className="text-[13px] text-bronze" aria-live="polite">
                {justSaved ? (
                  <span className="inline-flex items-center gap-1.5 text-tertiary-text font-medium">
                    <Check weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    Сохранено и переиндексировано
                  </span>
                ) : isDirty ? (
                  'Есть несохранённые изменения'
                ) : (
                  'Все изменения сохранены'
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to={`/articles/${id}`} className="btn-secondary">
              Отмена
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || isSaving}
              className="btn-primary"
            >
              {isSaving ? (
                <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <FloppyDisk weight="bold" className="w-4 h-4" aria-hidden="true" />
              )}
              {isSaving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </div>
        {saveError && (
          <div className="max-w-[1400px] mx-auto mt-3 text-[13px] text-destructive" role="alert">
            {saveError}
          </div>
        )}
      </header>

      {/* Переключатель панелей на мобильных */}
      <div className="lg:hidden px-4 sm:px-8 border-b border-border flex gap-6 flex-shrink-0">
        {(['edit', 'preview'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={`relative pb-3 pt-3.5 font-display text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors ${
              mobileTab === tab ? 'text-foreground' : 'text-bronze hover:text-foreground'
            }`}
          >
            {tab === 'edit' ? 'Редактор' : 'Предпросмотр'}
            {mobileTab === tab && (
              <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-tertiary" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      {/* Two panes */}
      <div className="flex-1 min-h-0 grid lg:grid-cols-2">
        {/* Markdown */}
        <section
          className={`min-h-0 flex-col border-r border-border bg-card ${
            mobileTab === 'edit' ? 'flex' : 'hidden'
          } lg:flex`}
        >
          <div className="px-6 py-3 border-b border-border flex items-center justify-between gap-4 flex-shrink-0">
            <span className="label-caps text-[11px] text-bronze">Markdown</span>
            <span className="text-[11.5px] text-bronze tabular-nums">
              {content.length} символов
            </span>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            spellCheck={false}
            aria-label="Текст статьи в формате Markdown"
            className="flex-1 min-h-0 w-full resize-none bg-card px-6 py-5 font-mono text-[13.5px] leading-[1.7] text-foreground focus:outline-none selection:bg-tertiary/25"
          />
          <div className="px-6 py-2.5 border-t border-border text-[11.5px] text-bronze flex-shrink-0">
            Cmd/Ctrl + S — сохранить. После сохранения статья переиндексируется для ИИ.
          </div>
        </section>

        {/* Preview */}
        <section
          className={`min-h-0 flex-col bg-background ${
            mobileTab === 'preview' ? 'flex' : 'hidden'
          } lg:flex`}
        >
          <div className="px-6 py-3 border-b border-border flex items-center justify-between gap-4 flex-shrink-0">
            <span className="label-caps text-[11px] text-bronze">Предпросмотр</span>
            <span className="text-[11.5px] text-bronze">Как увидит читатель</span>
          </div>
          <div className="flex-1 min-h-0 overflow-auto p-5 sm:p-8">
            <article className={`bg-card border border-border rounded-[8px] px-6 sm:px-10 py-8 ${previewProse}`}>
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
                      <span className="block my-8 not-prose">
                        <img
                          {...props}
                          src={src}
                          className="max-w-full h-auto border border-border rounded-[8px]"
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
                {content}
              </ReactMarkdown>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}
