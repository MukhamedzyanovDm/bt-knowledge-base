import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowClockwise,
  CircleNotch,
  ChartBarHorizontal,
  Clock,
  Cpu,
  Database,
  FileText,
  Stack,
  WarningCircle,
} from '@phosphor-icons/react';
import { DashboardStats } from '../types';
import { fetchStats } from '../api/client';

const GOOD = '#1F7A4D';
const WARN = '#A35700';

function StatCard({
  label,
  value,
  hint,
  tone = 'default',
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint: string;
  tone?: 'default' | 'warn' | 'good' | 'bad';
  icon: React.ComponentType<{ weight?: 'bold'; className?: string; 'aria-hidden'?: boolean | 'true' }>;
}) {
  const valueColor =
    tone === 'warn'
      ? 'text-tertiary-text'
      : tone === 'good'
        ? 'text-[#1F7A4D]'
        : tone === 'bad'
          ? 'text-destructive'
          : 'text-foreground';

  return (
    <div className="bg-card border border-border rounded-[8px] p-5 flex flex-col">
      <div className="flex items-center justify-between gap-3">
        <span className="label-caps text-[11px] text-bronze">{label}</span>
        <Icon weight="bold" className="w-4 h-4 text-bronze shrink-0" aria-hidden="true" />
      </div>
      <div className={`mt-4 text-[34px] leading-none font-bold tracking-[-0.02em] tabular-nums ${valueColor}`}>
        {value}
      </div>
      <div className="mt-2.5 text-[12.5px] leading-snug text-bronze">{hint}</div>
    </div>
  );
}

function StatusRow({
  label,
  value,
  tone = 'default',
  hint,
}: {
  label: string;
  value: string;
  tone?: 'default' | 'good' | 'warn' | 'bad';
  hint?: string;
}) {
  const dot =
    tone === 'good' ? GOOD : tone === 'warn' ? WARN : tone === 'bad' ? '#B42318' : '#7B6E5B';
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-t border-border first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <div className="text-[14px] text-foreground leading-snug">{label}</div>
        {hint && <div className="text-[12px] text-bronze mt-0.5 leading-snug">{hint}</div>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: dot }} aria-hidden="true" />
        <span className="text-[13.5px] font-medium text-foreground tabular-nums whitespace-nowrap">{value}</span>
      </div>
    </div>
  );
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback((initial = false) => {
    if (initial) setIsLoading(true);
    else setIsRefreshing(true);
    setError('');
    fetchStats()
      .then((data) => {
        setStats(data);
      })
      .catch((err) => {
        console.error('Failed to fetch stats:', err);
        setError('Не удалось получить данные дашборда. Проверьте, запущен ли бэкенд.');
      })
      .finally(() => {
        setIsLoading(false);
        setIsRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadStats(true);
  }, [loadStats]);

  const maxChunks = stats ? Math.max(1, ...stats.index.topDocuments.map((d) => d.chunks)) : 1;
  const llmProviderLabel = stats?.llm.provider === 'deepseek' ? 'DeepSeek API' : 'Ollama';

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="px-4 sm:px-8 lg:px-12 pt-7 sm:pt-10 pb-6 sm:pb-8 border-b border-border flex-shrink-0">
        <div className="max-w-5xl flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.05] text-foreground">
              Дашборд
            </h1>
            <p className="text-[14.5px] text-bronze mt-2.5 leading-snug">
              Сводка по базе знаний: документы, векторный индекс и ИИ-ассистент.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadStats(false)}
            disabled={isLoading || isRefreshing}
            className="btn-secondary"
          >
            {isRefreshing ? (
              <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowClockwise weight="bold" className="w-4 h-4" aria-hidden="true" />
            )}
            Обновить
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-5xl">
            {isLoading ? (
              <div className="space-y-4" aria-hidden="true">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-[136px] bg-card border border-border rounded-[8px] animate-pulse" />
                  ))}
                </div>
                <div className="grid lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 h-[300px] bg-card border border-border rounded-[8px] animate-pulse" />
                  <div className="h-[300px] bg-card border border-border rounded-[8px] animate-pulse" />
                </div>
              </div>
            ) : error || !stats ? (
              <div className="py-24 flex flex-col items-center text-center">
                <WarningCircle weight="bold" className="w-7 h-7 text-destructive mb-4" aria-hidden="true" />
                <h2 className="text-[18px] font-semibold text-foreground">Данные недоступны</h2>
                <p className="text-[14px] text-bronze mt-2 max-w-[420px]">{error}</p>
                <button type="button" onClick={() => loadStats(true)} className="btn-secondary mt-6">
                  Попробовать снова
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Key metrics */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    label="Документы"
                    value={stats.articles.total.toLocaleString('ru-RU')}
                    hint={
                      Object.entries(stats.articles.byCategory)
                        .map(([cat, n]) => `${cat}: ${n}`)
                        .join(' · ') || 'В каталоге пока пусто'
                    }
                    icon={FileText}
                  />
                  <StatCard
                    label="Фрагменты индекса"
                    value={stats.index.totalChunks.toLocaleString('ru-RU')}
                    hint={`Проиндексировано документов: ${stats.index.indexedFiles.toLocaleString('ru-RU')} из ${stats.articles.total.toLocaleString('ru-RU')}`}
                    icon={Stack}
                  />
                  <StatCard
                    label="Устаревшие фрагменты"
                    value={stats.index.staleChunks}
                    tone={stats.index.staleChunks > 0 || stats.index.unindexedFiles > 0 ? 'warn' : 'good'}
                    hint={
                      stats.index.staleChunks > 0 || stats.index.unindexedFiles > 0
                        ? `${stats.index.staleFiles} старых файлов нет в каталоге · не проиндексировано документов: ${stats.index.unindexedFiles}`
                        : 'Индекс в порядке, всё проиндексировано'
                    }
                    icon={WarningCircle}
                  />
                  <StatCard
                    label="ИИ-ассистент"
                    value={stats.llm.online && stats.llm.modelAvailable ? 'Онлайн' : 'Недоступен'}
                    tone={stats.llm.online && stats.llm.modelAvailable ? 'good' : 'bad'}
                    hint={
                      stats.llm.online
                        ? stats.llm.modelAvailable
                          ? `Модель ${stats.llm.model} готова к работе`
                          : `API отвечает, но модели ${stats.llm.model} нет`
                        : stats.llm.provider === 'deepseek'
                          ? 'DeepSeek API не отвечает или ключ не задан'
                          : 'Ollama не отвечает на localhost:11434'
                    }
                    icon={Cpu}
                  />
                </div>

                {/* Chart + system */}
                <div className="grid lg:grid-cols-3 gap-4">
                  <section className="lg:col-span-2 bg-card border border-border rounded-[8px] p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
                        Фрагменты по документам
                      </h2>
                      <ChartBarHorizontal weight="bold" className="w-4 h-4 text-bronze shrink-0" aria-hidden="true" />
                    </div>

                    {stats.index.topDocuments.length === 0 ? (
                      <p className="text-[14px] text-bronze">В индексе пока нет документов.</p>
                    ) : (
                      <ul className="flex flex-col gap-4">
                        {stats.index.topDocuments.slice(0, 6).map((doc) => {
                          const width = Math.max(2, Math.round((doc.chunks / maxChunks) * 100));
                          return (
                            <li key={doc.id}>
                              <div className="flex items-baseline justify-between gap-4 mb-1.5">
                                <Link
                                  to={`/articles/${doc.id}`}
                                  className="text-[14.5px] font-medium text-foreground leading-snug hover:text-tertiary-text transition-colors truncate"
                                >
                                  {doc.title}
                                </Link>
                                <span className="text-[13px] text-bronze tabular-nums shrink-0">{doc.chunks}</span>
                              </div>
                              <div className="h-[6px] w-full bg-muted rounded-[2px] overflow-hidden" aria-hidden="true">
                                <div className="h-full bg-foreground rounded-[2px]" style={{ width: `${width}%` }} />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>

                  <section className="bg-card border border-border rounded-[8px] p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">Состояние системы</h2>
                      <Database weight="bold" className="w-4 h-4 text-bronze shrink-0" aria-hidden="true" />
                    </div>

                    <div className="flex flex-col">
                      <StatusRow
                        label={llmProviderLabel}
                        value={stats.llm.online ? 'На связи' : 'Не отвечает'}
                        tone={stats.llm.online ? 'good' : 'bad'}
                        hint={stats.llm.model}
                      />
                      <StatusRow
                        label="Модель для саммари"
                        value={stats.llm.modelAvailable ? 'Доступна' : 'Нет'}
                        tone={stats.llm.modelAvailable ? 'good' : 'bad'}
                      />
                      <StatusRow
                        label="Не проиндексировано"
                        value={`${stats.index.unindexedFiles} из ${stats.articles.total.toLocaleString('ru-RU')}`}
                        tone={stats.index.unindexedFiles > 0 ? 'warn' : 'good'}
                        hint="документы есть в каталоге, но без фрагментов в Chroma"
                      />
                      <StatusRow
                        label="Устаревшие фрагменты"
                        value={stats.index.staleChunks.toLocaleString('ru-RU')}
                        tone={stats.index.staleChunks > 0 ? 'warn' : 'good'}
                        hint={
                          stats.index.staleChunks > 0
                            ? `от ${stats.index.staleFiles} старых файлов, которых уже нет в каталоге`
                            : 'в индексе только актуальные документы'
                        }
                      />
                    </div>
                  </section>
                </div>

                {/* Recent */}
                <section className="bg-card border border-border rounded-[8px] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
                      Последние изменения
                    </h2>
                    <Clock weight="bold" className="w-4 h-4 text-bronze shrink-0" aria-hidden="true" />
                  </div>

                  {stats.recent.length === 0 ? (
                    <p className="text-[14px] text-bronze">Документов пока нет.</p>
                  ) : (
                    <div className="flex flex-col">
                      {stats.recent.map((doc) => (
                        <Link
                          key={doc.id}
                          to={`/articles/${doc.id}`}
                          className="group flex flex-wrap sm:flex-nowrap items-baseline gap-x-5 gap-y-1 py-3.5 border-t border-border first:border-t-0 first:pt-0 last:pb-0"
                        >
                          <span className="flex-1 min-w-0 text-[15.5px] font-medium leading-snug tracking-[-0.01em] text-foreground group-hover:text-tertiary-text transition-colors">
                            {doc.title}
                          </span>
                          <span className="label-caps text-[11px] text-bronze/80 shrink-0 whitespace-nowrap">
                            {doc.category}
                          </span>
                          <span className="label-caps text-[11px] text-bronze shrink-0 tabular-nums whitespace-nowrap sm:w-[76px] sm:text-right">
                            {doc.updated}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
