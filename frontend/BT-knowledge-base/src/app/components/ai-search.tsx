import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Sparkle, CircleNotch, FileText, WarningCircle } from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface AskSource {
  id: string;
  title: string;
  category: string;
  updated: string;
}

type AskStage = 'idle' | 'searching' | 'answering' | 'done' | 'error';

const EXAMPLES = [
  'Как создать новый ШЦ?',
  'Как добавить баннер в карусель сайта?',
  'Как скрыть услуги ШМ на сайте?',
  'Как продлить акцию?',
];

export function AiSearch() {
  const [query, setQuery] = useState('');
  const [askedQuery, setAskedQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<AskSource[]>([]);
  const [stage, setStage] = useState<AskStage>('idle');
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  // Прерываем активный запрос при уходе со страницы
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const ask = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (q.length < 3) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setQuery(q);
    setAskedQuery(q);
    setAnswer('');
    setSources([]);
    setError('');
    setStage('searching');

    try {
      const response = await fetch(`${API_BASE_URL}/ask/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let detail = 'Сервис ИИ-поиска вернул ошибку';
        try {
          const data = await response.json();
          if (data?.detail) detail = data.detail;
        } catch {
          // ignore
        }
        throw new Error(detail);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finished = false;

      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        let nl = buffer.indexOf('\n');
        while (nl !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          nl = buffer.indexOf('\n');
          if (!line) continue;

          let event: any;
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }

          if (event.type === 'meta') {
            setSources(Array.isArray(event.sources) ? event.sources : []);
          } else if (event.type === 'delta') {
            setAnswer((prev) => prev + (event.text || ''));
            setStage((prev) => (prev === 'searching' ? 'answering' : prev));
          } else if (event.type === 'done') {
            finished = true;
          } else if (event.type === 'error') {
            throw new Error(event.detail || 'Не удалось сформировать ответ');
          }
        }
      }

      setStage((prev) => (prev === 'error' ? prev : 'done'));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      const message =
        err instanceof TypeError
          ? 'Не удалось связаться с сервером. Проверьте, что бэкенд запущен.'
          : err?.message || 'Не удалось получить ответ';
      setError(message);
      setStage('error');
    }
  }, []);

  const isBusy = stage === 'searching' || stage === 'answering';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(query);
  };

  const proseClasses = `prose prose-neutral max-w-none
    prose-p:text-[16px] prose-p:leading-[1.7] prose-p:text-foreground/90 prose-p:my-3.5
    prose-ol:my-3 prose-ul:my-3
    prose-li:text-[16px] prose-li:leading-[1.65] prose-li:text-foreground/90 prose-li:my-1.5
    prose-strong:text-foreground prose-strong:font-semibold
    prose-a:text-tertiary-text prose-a:underline prose-a:decoration-tertiary/50 prose-a:underline-offset-4`;

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="px-4 sm:px-8 lg:px-12 pt-7 sm:pt-10 pb-6 sm:pb-8 border-b border-border flex-shrink-0">
        <div className="max-w-5xl">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.05] text-foreground">
            ИИ-поиск
          </h1>
          <p className="text-[14.5px] text-bronze mt-2.5 leading-snug max-w-[620px]">
            Задайте вопрос обычными словами: ассистент найдёт подходящую инструкцию по смыслу и даст ответ со ссылкой на источник.
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-5xl">
            {/* Question */}
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Sparkle
                  weight="bold"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-bronze"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Например: как создать новый шинный центр?"
                  aria-label="Вопрос к базе знаний"
                  className="input-heritage h-12"
                  style={{ paddingLeft: 44, paddingRight: 16 }}
                />
              </div>
              <button
                type="submit"
                disabled={isBusy || query.trim().length < 3}
                className="btn-primary h-12 shrink-0"
              >
                {isBusy ? (
                  <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkle weight="bold" className="w-4 h-4" aria-hidden="true" />
                )}
                {isBusy ? 'Ищу…' : 'Спросить'}
              </button>
            </form>

            {/* Examples */}
            <div className="mt-5 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <span className="label-caps text-[11px] text-bronze">Примеры вопросов</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => ask(example)}
                  className="text-left text-[13.5px] text-bronze hover:text-tertiary-text underline decoration-border underline-offset-4 transition-colors"
                >
                  {example}
                </button>
              ))}
            </div>

            {/* Result */}
            {stage !== 'idle' && (
              <section
                aria-live="polite"
                className="mt-8 bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-5 sm:px-8 py-6 sm:py-7"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-4">
                  <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text shrink-0" aria-hidden="true" />
                  <span className="label-caps text-[11px] text-tertiary-text shrink-0">ИИ-ассистент</span>
                  {askedQuery && (
                    <span className="text-[13.5px] font-medium text-foreground min-w-0">
                      «{askedQuery}»
                    </span>
                  )}
                  {isBusy && (
                    <span className="ml-auto inline-flex items-center gap-2 text-[12.5px] text-bronze whitespace-nowrap">
                      <CircleNotch weight="bold" className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      {stage === 'searching' ? 'Ищем по базе знаний…' : 'Формируем ответ…'}
                    </span>
                  )}
                </div>

                {stage === 'error' ? (
                  <div role="alert" className="flex flex-col items-start gap-3">
                    <div className="flex items-start gap-2.5 text-[14.5px] text-destructive">
                      <WarningCircle weight="bold" className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => ask(askedQuery)}
                      className="btn-secondary"
                    >
                      Попробовать снова
                    </button>
                  </div>
                ) : stage === 'searching' && !answer ? (
                  <div className="space-y-3 py-1" aria-hidden="true">
                    <div className="h-4 bg-muted rounded-[2px] animate-pulse w-3/4" />
                    <div className="h-4 bg-muted rounded-[2px] animate-pulse w-1/2" />
                    <div className="h-4 bg-muted rounded-[2px] animate-pulse w-2/3" />
                  </div>
                ) : (
                  <div className={proseClasses}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
                    {stage === 'answering' && (
                      <span
                        className="inline-block w-[7px] h-[15px] bg-tertiary align-middle ml-0.5 animate-pulse"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                )}

                {/* Sources */}
                {sources.length > 0 && stage !== 'error' && (
                  <div className="mt-6 pt-5 border-t border-border">
                    <div className="label-caps text-[11px] text-bronze mb-2">Источники</div>
                    <ul className="flex flex-col">
                      {sources.map((source) => (
                        <li key={source.id}>
                          <Link
                            to={`/articles/${source.id}`}
                            className="group flex flex-wrap sm:flex-nowrap items-baseline gap-x-4 gap-y-1 py-2.5 border-t border-border first:border-t-0"
                          >
                            <span className="hidden sm:inline-flex w-4 h-4 shrink-0 items-center justify-center text-bronze relative top-[3px]">
                              <FileText weight="bold" className="w-[15px] h-[15px]" aria-hidden="true" />
                            </span>
                            <span className="flex-1 min-w-0 text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground group-hover:text-tertiary-text transition-colors">
                              {source.title}
                            </span>
                            <span className="label-caps text-[11px] text-bronze/80 shrink-0 whitespace-nowrap">
                              {source.category}
                            </span>
                            <span className="label-caps text-[11px] text-bronze shrink-0 tabular-nums whitespace-nowrap sm:w-[76px] sm:text-right">
                              {source.updated}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
