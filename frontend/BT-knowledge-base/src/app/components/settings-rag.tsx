import { useEffect, useRef, useState } from 'react';
import {
  ArrowsClockwise,
  CheckCircle,
  CircleNotch,
  Cpu,
  Sliders,
  Stack,
  WarningCircle,
} from '@phosphor-icons/react';
import { HeritageSelect } from './ui/heritage-select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';

type QualityProfile = 'fast' | 'standard' | 'accurate';
type ChunkProfile = 'standard' | 'detailed' | 'large' | 'custom';

interface RagSettings {
  quality: QualityProfile;
  chunkSize: number;
  chunkOverlap: number;
  autoReindex: boolean;
  temperature: number;
  maxTokens: number;
}

const DEFAULTS: RagSettings = {
  quality: 'standard',
  chunkSize: 1500,
  chunkOverlap: 150,
  autoReindex: true,
  temperature: 0.1,
  maxTokens: 1024,
};

const QUALITY_OPTIONS: {
  key: QualityProfile;
  label: string;
  searchK: number;
  contextChunks: number;
  description: string;
}[] = [
  {
    key: 'fast',
    label: 'Быстро',
    searchK: 8,
    contextChunks: 3,
    description: '8 фрагментов в поиске, до 3 в контексте. Минимальная задержка ответа.',
  },
  {
    key: 'standard',
    label: 'Стандарт',
    searchK: 15,
    contextChunks: 5,
    description: '15 фрагментов, до 5 в контексте. Баланс скорости и точности.',
  },
  {
    key: 'accurate',
    label: 'Точнее',
    searchK: 25,
    contextChunks: 8,
    description: '25 фрагментов, до 8 в контексте. Медленнее, но полнее опирается на инструкции.',
  },
];

const CHUNK_PROFILES: { key: ChunkProfile; label: string; size?: number; overlap?: number }[] = [
  { key: 'standard', label: 'Стандартный · 1500 / 150', size: 1500, overlap: 150 },
  { key: 'detailed', label: 'Детальный · 800 / 100', size: 800, overlap: 100 },
  { key: 'large', label: 'Крупный · 2500 / 250', size: 2500, overlap: 250 },
  { key: 'custom', label: 'Свой размер' },
];

// Оценка объёма базы для демонстрации влияния настроек на число фрагментов
const APPROX_TOTAL_CHARS = 142000;
const CHUNK_SIZE_MIN = 400;
const CHUNK_SIZE_MAX = 4000;
const OVERLAP_MAX = 500;
const TOKENS_MIN = 256;
const TOKENS_MAX = 4096;

function matchChunkProfile(size: number, overlap: number): ChunkProfile {
  const found = CHUNK_PROFILES.find((p) => p.size === size && p.overlap === overlap);
  return found ? found.key : 'custom';
}

function estimateChunks(size: number, overlap: number) {
  const step = Math.max(1, size - overlap);
  return Math.max(1, Math.ceil(APPROX_TOTAL_CHARS / step));
}

export function RagSettingsPanel() {
  const [quality, setQuality] = useState<QualityProfile>(DEFAULTS.quality);
  const [chunkSize, setChunkSize] = useState(DEFAULTS.chunkSize);
  const [chunkOverlap, setChunkOverlap] = useState(DEFAULTS.chunkOverlap);
  const [autoReindex, setAutoReindex] = useState(DEFAULTS.autoReindex);
  const [temperature, setTemperature] = useState(DEFAULTS.temperature);
  const [maxTokens, setMaxTokens] = useState(DEFAULTS.maxTokens);

  const [saved, setSaved] = useState<RagSettings>(DEFAULTS);
  const [notice, setNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isReindexDialogOpen, setIsReindexDialogOpen] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const current: RagSettings = {
    quality,
    chunkSize,
    chunkOverlap,
    autoReindex,
    temperature,
    maxTokens,
  };

  const chunkProfile = matchChunkProfile(chunkSize, chunkOverlap);
  const chunkingInvalid =
    chunkSize < CHUNK_SIZE_MIN ||
    chunkSize > CHUNK_SIZE_MAX ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize / 2;
  const chunkingChanged =
    saved.chunkSize !== chunkSize || saved.chunkOverlap !== chunkOverlap;
  const dirty = (Object.keys(DEFAULTS) as (keyof RagSettings)[]).some(
    (key) => saved[key] !== current[key],
  );

  const showNotice = (text: string) => {
    setNotice(text);
    timersRef.current.push(window.setTimeout(() => setNotice(''), 5000));
  };

  const handleChunkProfileChange = (key: string) => {
    const profile = CHUNK_PROFILES.find((p) => p.key === key);
    if (!profile || profile.size === undefined || profile.overlap === undefined) return;
    setChunkSize(profile.size);
    setChunkOverlap(profile.overlap);
  };

  const handleChunkSize = (value: number) => {
    setChunkSize(value);
    if (chunkProfile !== 'custom') setChunkOverlap(Math.min(chunkOverlap, Math.floor(value / 4)));
  };

  const resetDefaults = () => {
    setQuality(DEFAULTS.quality);
    setChunkSize(DEFAULTS.chunkSize);
    setChunkOverlap(DEFAULTS.chunkOverlap);
    setAutoReindex(DEFAULTS.autoReindex);
    setTemperature(DEFAULTS.temperature);
    setMaxTokens(DEFAULTS.maxTokens);
    setNotice('');
  };

  const applySave = () => {
    setIsReindexDialogOpen(false);
    setIsSaving(true);
    // Имитация сохранения и (при смене чанкинга) переиндексации
    timersRef.current.push(
      window.setTimeout(() => {
        setSaved(current);
        setIsSaving(false);
        showNotice(
          chunkingChanged
            ? 'Параметры сохранены. Переиндексация поставлена в очередь — прогресс будет виден на дашборде.'
            : 'Параметры сохранены.',
        );
      }, 900),
    );
  };

  const handleSave = () => {
    if (chunkingInvalid || isSaving) return;
    if (chunkingChanged) {
      setIsReindexDialogOpen(true);
      return;
    }
    applySave();
  };

  const activeQuality = QUALITY_OPTIONS.find((q) => q.key === quality) ?? QUALITY_OPTIONS[1];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
        <div className="max-w-5xl flex flex-col gap-5">
          <p className="text-[13px] text-bronze leading-relaxed">
            Демо-режим: значения меняются только в интерфейсе и не отправляются на сервер.
            В рабочей версии изменения сохраняются администратором и применяются к индексации и генерации.
          </p>

          {notice && (
            <div role="status" className="flex items-center gap-2 text-[13.5px] text-[#1F7A4D]">
              <CheckCircle weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
              {notice}
            </div>
          )}

          {/* Качество поиска */}
          <section className="bg-card border border-border rounded-[8px] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 mt-[-2px] shrink-0 rounded-[6px] bg-background border border-border flex items-center justify-center text-bronze">
                <Sliders weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17.5px] font-semibold tracking-[-0.01em] leading-snug text-foreground">
                  Качество поиска
                </h2>
                <p className="text-[13.5px] text-bronze leading-relaxed mt-1">
                  Сколько фрагментов документов находит поиск и сколько попадает в контекст языковой модели.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Профиль качества поиска">
              {QUALITY_OPTIONS.map((option) => {
                const selected = quality === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setQuality(option.key)}
                    className={`text-left rounded-[6px] border p-4 transition-colors ${
                      selected
                        ? 'border-tertiary bg-[#FFF7EB] ring-[3px] ring-[rgba(255,147,0,0.3)]'
                        : 'border-border bg-background hover:border-bronze/60'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-[13px] font-semibold tracking-[0.01em] text-foreground">
                        {option.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected ? 'border-tertiary' : 'border-border'
                        }`}
                        aria-hidden="true"
                      >
                        {selected && <span className="w-2 h-2 rounded-full bg-tertiary" />}
                      </span>
                    </span>
                    <span className="block mt-1.5 text-[12.5px] text-bronze leading-snug">
                      {option.description}
                    </span>
                    <span className="block mt-2.5 text-[11.5px] text-bronze/80 tabular-nums">
                      k = {option.searchK} · контекст: {option.contextChunks} чанков
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[12.5px] text-bronze leading-snug">
              Текущий профиль: <span className="text-foreground font-medium">{activeQuality.label}</span>.
              Смена профиля не требует переиндексации.
            </p>
          </section>

          {/* Чанкинг */}
          <section className="bg-card border border-border rounded-[8px] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 mt-[-2px] shrink-0 rounded-[6px] bg-background border border-border flex items-center justify-center text-bronze">
                <Stack weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17.5px] font-semibold tracking-[-0.01em] leading-snug text-foreground">
                  Разбиение документов на фрагменты
                </h2>
                <p className="text-[13.5px] text-bronze leading-relaxed mt-1">
                  Документы режутся по заголовкам, затем на фрагменты заданного размера. Влияет на точность и стоимость поиска.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-5">
              <div className="flex flex-col gap-2 sm:max-w-[340px]">
                <label htmlFor="rag-chunk-profile" className="label-caps text-[11px] text-bronze">
                  Профиль разбиения
                </label>
                <HeritageSelect
                  id="rag-chunk-profile"
                  value={chunkProfile}
                  onValueChange={handleChunkProfileChange}
                  options={CHUNK_PROFILES.map((p) => ({ value: p.key, label: p.label }))}
                  disabled={isSaving}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor="rag-chunk-size" className="label-caps text-[11px] text-bronze">
                      Размер фрагмента
                    </label>
                    <span className="text-[13px] font-medium tabular-nums text-foreground">
                      {chunkSize} символов
                    </span>
                  </div>
                  <input
                    id="rag-chunk-size"
                    type="range"
                    min={CHUNK_SIZE_MIN}
                    max={CHUNK_SIZE_MAX}
                    step={50}
                    value={chunkSize}
                    disabled={isSaving}
                    onChange={(e) => handleChunkSize(Number(e.target.value))}
                    className="w-full cursor-pointer disabled:cursor-not-allowed"
                    style={{ accentColor: 'var(--tertiary)' }}
                  />
                  <span className="text-[12px] text-bronze leading-snug">
                    Допустимо {CHUNK_SIZE_MIN}–{CHUNK_SIZE_MAX} символов. Короче — точнее поиск, длиннее — больше контекста в одном фрагменте.
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor="rag-chunk-overlap" className="label-caps text-[11px] text-bronze">
                      Перекрытие
                    </label>
                    <span className="text-[13px] font-medium tabular-nums text-foreground">
                      {chunkOverlap} символов
                    </span>
                  </div>
                  <input
                    id="rag-chunk-overlap"
                    type="range"
                    min={0}
                    max={OVERLAP_MAX}
                    step={10}
                    value={Math.min(chunkOverlap, OVERLAP_MAX)}
                    disabled={isSaving}
                    onChange={(e) => setChunkOverlap(Number(e.target.value))}
                    className="w-full cursor-pointer disabled:cursor-not-allowed"
                    style={{ accentColor: 'var(--tertiary)' }}
                  />
                  <span className="text-[12px] text-bronze leading-snug">
                    Не более половины размера фрагмента. Помогает не потерять смысл на стыке фрагментов.
                  </span>
                </div>
              </div>

              {chunkingInvalid && (
                <div role="alert" className="flex items-start gap-2 text-[13px] text-destructive leading-snug">
                  <WarningCircle weight="bold" className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
                  {chunkSize < CHUNK_SIZE_MIN || chunkSize > CHUNK_SIZE_MAX
                    ? `Размер фрагмента должен быть от ${CHUNK_SIZE_MIN} до ${CHUNK_SIZE_MAX} символов.`
                    : `Перекрытие должно быть меньше половины размера фрагмента (сейчас до ${Math.floor(chunkSize / 2) - 1} символов).`}
                </div>
              )}

              <div className="rounded-[4px] bg-background border border-border px-4 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="text-[13.5px] text-foreground font-medium tabular-nums">
                  ≈ {estimateChunks(chunkSize, chunkOverlap)} фрагментов
                </span>
                <span className="text-[12.5px] text-bronze">
                  оценка по объёму базы (~142 тыс. символов · 12 документов)
                </span>
              </div>

              <div className="flex items-start justify-between gap-4 pt-4 border-t border-border">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-foreground">
                    Переиндексировать автоматически
                  </div>
                  <p className="text-[12.5px] text-bronze leading-snug mt-1 max-w-[560px]">
                    Новые и изменённые документы попадают в индекс сразу после сохранения. Если выключить,
                    потребуется ручной запуск переиндексации.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoReindex}
                  aria-label="Переиндексировать автоматически"
                  disabled={isSaving}
                  onClick={() => setAutoReindex((v) => !v)}
                  className={`relative w-9 h-5 rounded-full shrink-0 transition-colors disabled:opacity-50 ${
                    autoReindex ? 'bg-[#1F7A4D]' : 'bg-[#D6D2CC]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                      autoReindex ? 'translate-x-4' : ''
                    }`}
                  />
                </button>
              </div>

              {chunkingChanged && !chunkingInvalid && (
                <div className="flex items-start gap-2.5 rounded-[4px] border border-[#FFE0B8] bg-[#FFF7EB] px-4 py-3 text-[13px] text-[#7A4A12] leading-relaxed">
                  <WarningCircle weight="bold" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  Изменение размера фрагмента или перекрытия требует полной переиндексации базы.
                  После сохранения мы предложим подтверждение; до завершения индексации поиск работает по старому индексу.
                </div>
              )}
            </div>
          </section>

          {/* Параметры генерации */}
          <section className="bg-card border border-border rounded-[8px] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 mt-[-2px] shrink-0 rounded-[6px] bg-background border border-border flex items-center justify-center text-bronze">
                <Cpu weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[17.5px] font-semibold tracking-[-0.01em] leading-snug text-foreground">
                  Генерация ответов LLM
                </h2>
                <p className="text-[13.5px] text-bronze leading-relaxed mt-1">
                  Тонкая настройка модели для саммари и ИИ-поиска. Для базы знаний рекомендуются строгие значения.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="rag-temperature" className="label-caps text-[11px] text-bronze">
                    Температура
                  </label>
                  <span className="text-[13px] font-medium tabular-nums text-foreground">
                    {temperature.toFixed(1)}
                  </span>
                </div>
                <input
                  id="rag-temperature"
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={temperature}
                  disabled={isSaving}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="w-full cursor-pointer disabled:cursor-not-allowed"
                  style={{ accentColor: 'var(--tertiary)' }}
                />
                <span className="text-[12px] text-bronze leading-snug">
                  {temperature <= 0.2
                    ? 'Строго по тексту инструкции — рекомендуемое значение.'
                    : temperature <= 0.5
                      ? 'Умеренно свободные формулировки. Возможны отступления от текста.'
                      : 'Высокий риск галлюцинаций. Не рекомендуется для рабочих инструкций.'}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="rag-max-tokens" className="label-caps text-[11px] text-bronze">
                    Лимит длины ответа
                  </label>
                  <span className="text-[13px] font-medium tabular-nums text-foreground">
                    {maxTokens} токенов
                  </span>
                </div>
                <input
                  id="rag-max-tokens"
                  type="range"
                  min={TOKENS_MIN}
                  max={TOKENS_MAX}
                  step={128}
                  value={maxTokens}
                  disabled={isSaving}
                  onChange={(e) => setMaxTokens(Number(e.target.value))}
                  className="w-full cursor-pointer disabled:cursor-not-allowed"
                  style={{ accentColor: 'var(--tertiary)' }}
                />
                <span className="text-[12px] text-bronze leading-snug">
                  Ограничивает длину саммари и плана действий. Слишком низкий лимит обрежет ответ.
                </span>
              </div>
            </div>

            <p className="mt-4 pt-4 border-t border-border text-[12.5px] text-bronze leading-relaxed">
              Системные промпты не редактируются здесь: они хранятся на бэкенде, версионируются вместе с релизом
              и проверяются на тестовых вопросах.
            </p>
          </section>

          {/* Действия */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetDefaults}
              disabled={isSaving}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowsClockwise weight="bold" className="w-4 h-4" aria-hidden="true" />
              Сбросить по умолчанию
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!dirty || chunkingInvalid || isSaving}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle weight="bold" className="w-4 h-4" aria-hidden="true" />
              )}
              {isSaving ? 'Сохранение…' : chunkingChanged ? 'Сохранить и переиндексировать' : 'Сохранить настройки'}
            </button>
          </div>
        </div>
      </div>

      {/* Подтверждение переиндексации */}
      <AlertDialog open={isReindexDialogOpen} onOpenChange={setIsReindexDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2.5 text-[20px] font-semibold text-foreground">
              <WarningCircle weight="bold" className="w-5 h-5 text-tertiary-text" aria-hidden="true" />
              Переиндексировать базу?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[14.5px] leading-relaxed text-bronze">
              Новые параметры: размер фрагмента{' '}
              <strong className="font-medium text-foreground">{chunkSize} символов</strong>, перекрытие{' '}
              <strong className="font-medium text-foreground">{chunkOverlap} символов</strong>.
              Все документы будут разбиты заново (≈ {estimateChunks(chunkSize, chunkOverlap)} фрагментов).
              До завершения переиндексации поиск продолжит работать по текущему индексу.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-secondary">Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={applySave} className="btn-primary">
              Сохранить и переиндексировать
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
