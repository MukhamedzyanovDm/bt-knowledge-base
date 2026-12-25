import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowRight, Sparkle, CircleNotch, Check } from '@phosphor-icons/react';
import { fetchArticle } from '../api/client';
import { useAuth } from '../auth';
import { AccessDenied } from './access-denied';

/* Концепт-сценарий для портфолио: правка инструкции «Создать новый ШЦ» по кейсу редактора.
   Ответ ИИ и diff заготовлены — реальный запрос к модели не выполняется,
   а «Применить правку» меняет состояние экрана, не записывая файл. */

const PRESET_ARTICLE_ID = 'INF_Создать_новый_ШЦ.md';

const CASE_TEXT =
  'После сохранения ШЦ в 1С не подтягивается график работы постов, пока не откроем карточку склада и не нажмём «Обновить». В инструкции этого шага нет, новички теряются.';

const SECTION_TITLE = 'Создание графика работы ШЦ в 1С';

const BEFORE_PARAGRAPH =
  'После сохранения, переходим во вкладку «Графики работы», которая находится слева.';

const ADDED_PARAGRAPH =
  'Если после сохранения график работы не отображается, откройте карточку ШЦ (склада) и нажмите «Обновить» — без этого график не подтянется.';

const REASON_TEXT =
  'В кейсе описан шаг, которого нет в инструкции: без кнопки «Обновить» график не подтягивается в карточку ШЦ. Добавлен абзац сразу после перехода во вкладку «Графики работы».';

type Stage = 'idle' | 'thinking' | 'proposal' | 'applied' | 'no-preset';

interface DiffLine {
  kind: 'context' | 'added';
  text: string;
}

const DIFF_LINES: DiffLine[] = [
  { kind: 'context', text: SECTION_TITLE },
  { kind: 'context', text: BEFORE_PARAGRAPH },
  { kind: 'added', text: ADDED_PARAGRAPH },
];

export function ArticleImprove() {
  const { id } = useParams();
  const { can } = useAuth();
  const canEdit = can('edit');

  const [articleTitle, setArticleTitle] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [caseText, setCaseText] = useState(CASE_TEXT);
  const [stage, setStage] = useState<Stage>('idle');
  const [thinkStep, setThinkStep] = useState(0);
  const timersRef = useRef<number[]>([]);

  const isPreset = id === PRESET_ARTICLE_ID;

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    fetchArticle(id)
      .then((article) => {
        setArticleTitle(article.title);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load article:', err);
        setIsLoading(false);
      });
  }, [id]);

  // Чистим таймеры при уходе со страницы
  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const propose = () => {
    if (caseText.trim().length < 10 || stage === 'thinking') return;
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setStage('thinking');
    setThinkStep(0);

    timersRef.current.push(
      window.setTimeout(() => setThinkStep(1), 800),
      window.setTimeout(() => setStage(isPreset ? 'proposal' : 'no-preset'), 1700),
    );
  };

  const reset = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setStage('idle');
    setThinkStep(0);
  };

  if (!canEdit) {
    return (
      <AccessDenied
        title="Редактирование недоступно"
        text="Предлагать правки инструкций могут только редакторы и администраторы базы знаний."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <CircleNotch weight="bold" className="w-7 h-7 animate-spin text-foreground" aria-label="Загрузка статьи" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="px-4 sm:px-8 lg:px-12 pt-6 sm:pt-8 pb-6 border-b border-border flex-shrink-0">
        <div className="max-w-[880px] mx-auto">
          <Link
            to={`/articles/${id}`}
            className="inline-flex items-center gap-2 label-caps text-[11px] text-bronze hover:text-foreground transition-colors"
          >
            <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            Назад к статье
          </Link>

          <h1 className="mt-4 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.05] text-foreground">
            Исправить по кейсу
          </h1>
          <p className="mt-3 text-[14.5px] text-bronze leading-snug max-w-[620px]">
            Опишите, что произошло на практике, — ИИ найдёт место в инструкции и предложит точечную правку.
          </p>
          {articleTitle && (
            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="label-caps text-[11px] text-bronze">Статья</span>
              <Link
                to={`/articles/${id}`}
                className="text-[14px] font-medium text-foreground hover:text-tertiary-text transition-colors underline decoration-border underline-offset-4"
              >
                {articleTitle}
              </Link>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-[880px] mx-auto flex flex-col gap-5">
            {/* Case input */}
            <section className="bg-card border border-border rounded-[8px] p-5 sm:p-7">
              <label htmlFor="improve-case" className="label-caps text-[11px] text-bronze">
                Кейс редактора
              </label>
              <textarea
                id="improve-case"
                value={caseText}
                onChange={(e) => setCaseText(e.target.value)}
                rows={4}
                disabled={stage === 'thinking'}
                className="input-heritage mt-3 text-[15.5px] leading-[1.6]"
                placeholder="Что случилось и что нужно поправить в инструкции?"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12.5px] text-bronze leading-snug">
                  ИИ сверит описание с текстом статьи и предложит правку точечно, не задевая ссылки и картинки.
                </span>
                <button
                  type="button"
                  onClick={propose}
                  disabled={stage === 'thinking' || caseText.trim().length < 10}
                  className="btn-primary shrink-0"
                >
                  {stage === 'thinking' ? (
                    <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkle weight="bold" className="w-4 h-4" aria-hidden="true" />
                  )}
                  {stage === 'thinking'
                    ? 'ИИ думает…'
                    : stage === 'applied'
                      ? 'Предложить ещё раз'
                      : 'Предложить правку'}
                </button>
              </div>
            </section>

            {/* Thinking */}
            {stage === 'thinking' && (
              <section aria-live="polite" className="bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-5 sm:px-7 py-6">
                <div className="flex items-center gap-2.5">
                  <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text" aria-hidden="true" />
                  <span className="label-caps text-[11px] text-tertiary-text">ИИ-ассистент</span>
                </div>
                <div className="mt-4 flex items-center gap-3 text-[14.5px] text-foreground">
                  <CircleNotch weight="bold" className="w-4 h-4 animate-spin text-bronze" aria-hidden="true" />
                  {thinkStep === 0 ? 'Читаем инструкцию…' : 'Ищем подходящее место в тексте…'}
                </div>
                <div className="mt-5 space-y-2.5" aria-hidden="true">
                  <div className="h-3.5 bg-muted rounded-[2px] animate-pulse w-2/3" />
                  <div className="h-3.5 bg-muted rounded-[2px] animate-pulse w-1/2" />
                </div>
              </section>
            )}

            {/* No preset for another article */}
            {stage === 'no-preset' && (
              <section className="bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-5 sm:px-7 py-6">
                <div className="flex items-center gap-2.5">
                  <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text" aria-hidden="true" />
                  <span className="label-caps text-[11px] text-tertiary-text">ИИ-ассистент</span>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-foreground">
                  В прототипе правка по кейсу подготовлена на примере статьи «Создать новый ШЦ». Откройте её, чтобы посмотреть сценарий целиком.
                </p>
                <Link to={`/articles/${PRESET_ARTICLE_ID}/improve`} className="btn-secondary mt-4">
                  Открыть «Создать новый ШЦ»
                </Link>
              </section>
            )}

            {/* Proposal / applied */}
            {(stage === 'proposal' || stage === 'applied') && (
              <section aria-live="polite" className="bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-5 sm:px-7 py-6 sm:py-7">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text shrink-0" aria-hidden="true" />
                  <span className="label-caps text-[11px] text-tertiary-text">ИИ-предложение</span>
                  <span className="text-[13.5px] font-medium text-foreground">Точечная правка инструкции</span>
                  {stage === 'applied' && (
                    <span className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1F7A4D] whitespace-nowrap">
                      <Check weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                      Применено
                    </span>
                  )}
                </div>

                <h2 className="mt-4 text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                  Раздел «{SECTION_TITLE}»
                </h2>
                <p className="mt-1.5 text-[14px] text-bronze leading-relaxed">
                  ИИ нашёл абзац, после которого не хватает шага. Ссылки, якоря и картинки не затронуты.
                </p>

                {/* Diff */}
                <div className="mt-5 border border-border rounded-[4px] overflow-hidden" aria-label="Предлагаемая правка">
                  {DIFF_LINES.map((line, idx) => {
                    const added = line.kind === 'added';
                    return (
                      <div
                        key={idx}
                        className={`grid grid-cols-[26px_minmax(0,1fr)] gap-x-2 px-2.5 py-2 sm:px-3 sm:py-2.5 text-[14.5px] leading-[1.55] ${
                          added ? 'bg-[#EEF6EF] text-[#1F5C3E]' : 'text-foreground'
                        } ${idx > 0 ? 'border-t border-border' : ''}`}
                      >
                        <span
                          className={`font-mono text-[13px] select-none text-center ${
                            added ? 'text-[#1F7A4D] font-semibold' : 'text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          {added ? '+' : '•'}
                        </span>
                        <span className={idx === 0 ? 'font-semibold text-foreground' : ''}>
                          {line.text}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Why */}
                <div className="mt-4 flex items-start gap-2.5 bg-background border border-border rounded-[4px] px-4 py-3.5">
                  <Sparkle weight="bold" className="w-[15px] h-[15px] text-tertiary-text shrink-0 mt-[3px]" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="label-caps text-[10.5px] text-bronze">Почему так</div>
                    <p className="mt-1 text-[14px] leading-relaxed text-foreground/90">{REASON_TEXT}</p>
                  </div>
                </div>

                {/* Actions */}
                {stage === 'proposal' ? (
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => setStage('applied')} className="btn-primary">
                      <Check weight="bold" className="w-4 h-4" aria-hidden="true" />
                      Применить правку
                    </button>
                    <button type="button" onClick={reset} className="btn-secondary">
                      Отклонить
                    </button>
                    <span className="text-[12.5px] text-bronze sm:ml-auto">
                      После применения статья сохранится и переиндексируется
                    </span>
                  </div>
                ) : (
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link to={`/articles/${id}`} className="btn-primary">
                      Открыть статью
                      <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <button type="button" onClick={reset} className="btn-secondary">
                      Ещё один кейс
                    </button>
                    <span className="text-[12.5px] text-bronze sm:ml-auto">
                      Правка сохранена, инструкция обновлена
                    </span>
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
