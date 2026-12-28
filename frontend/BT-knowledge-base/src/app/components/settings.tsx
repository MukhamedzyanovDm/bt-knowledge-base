import { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Eye,
  EyeSlash,
  Plugs,
  Key,
  Trash,
  CircleNotch,
  WarningCircle,
  CheckCircle,
} from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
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
import { useAuth } from '../auth';
import { AccessDenied } from './access-denied';
import { RagSettingsPanel } from './settings-rag';
import {
  LlmConnection,
  MOCK_CONNECTIONS,
  MOCK_ACTIVE_CONNECTION_ID,
  PROVIDER_PRESETS,
} from '../data/llm-connections';

const GOOD = '#1F7A4D';
const WARN = '#A35700';

type ProviderKey = keyof typeof PROVIDER_PRESETS;

function maskToken(token: string) {
  if (token.length <= 8) return '••••••••';
  return `${token.slice(0, 3)}••••••••${token.slice(-4)}`;
}

export function Settings() {
  const { can } = useAuth();
  if (!can('manageSettings')) {
    return (
      <AccessDenied
        title="Настройки недоступны"
        text="Управлять подключениями к LLM могут только администраторы базы знаний."
      />
    );
  }
  return <SettingsContent />;
}

type SettingsTab = 'structure' | 'llm' | 'rag';

const SETTINGS_TABS: { key: SettingsTab; label: string }[] = [
  { key: 'structure', label: 'Структура компании' },
  { key: 'llm', label: 'Настройки LLM' },
  { key: 'rag', label: 'Индексация и RAG' },
];

const SETTINGS_SUBTITLES: Record<SettingsTab, string> = {
  structure: 'Отделы и подразделения компании.',
  llm: 'Подключения к языковым моделям: провайдеры, модели и токены доступа. Настройки видны только администраторам.',
  rag: 'Параметры индексации и генерации ответов: качество поиска, размер фрагментов и тонкая настройка LLM.',
};

function SettingsContent() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('llm');
  const [connections, setConnections] = useState<LlmConnection[]>(MOCK_CONNECTIONS);
  const [activeId, setActiveId] = useState<string | null>(MOCK_ACTIVE_CONNECTION_ID);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<LlmConnection | null>(null);

  // Форма «Новое подключение»
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [providerKey, setProviderKey] = useState<ProviderKey>('deepseek');
  const [formName, setFormName] = useState(PROVIDER_PRESETS.deepseek.name);
  const [formModel, setFormModel] = useState(PROVIDER_PRESETS.deepseek.model);
  const [formBaseUrl, setFormBaseUrl] = useState(PROVIDER_PRESETS.deepseek.baseUrl);
  const [formToken, setFormToken] = useState('');

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const activeConnection = connections.find((c) => c.id === activeId) || null;

  const showNotice = (text: string) => {
    setNotice(text);
    timersRef.current.push(window.setTimeout(() => setNotice(''), 4000));
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const checkConnection = (id: string) => {
    if (checkingIds.has(id)) return;
    setCheckingIds((prev) => new Set(prev).add(id));
    // Имитация проверки: через ~1 секунду считаем подключение доступным
    timersRef.current.push(
      window.setTimeout(() => {
        setConnections((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: 'online' } : c)),
        );
        setCheckingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, 1000),
    );
  };

  const makeActive = (conn: LlmConnection) => {
    setActiveId(conn.id);
    showNotice(`Активное подключение: ${conn.name} (${conn.model})`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setConnections((prev) => {
      const rest = prev.filter((c) => c.id !== target.id);
      if (activeId === target.id) {
        setActiveId(rest.length > 0 ? rest[0].id : null);
      }
      return rest;
    });
    setDeleteTarget(null);
    showNotice(`Подключение «${target.name}» удалено`);
  };

  const openAddDialog = () => {
    const preset = PROVIDER_PRESETS.deepseek;
    setProviderKey('deepseek');
    setFormName(preset.name);
    setFormModel(preset.model);
    setFormBaseUrl(preset.baseUrl);
    setFormToken('');
    setIsAddOpen(true);
  };

  const handleProviderChange = (key: ProviderKey) => {
    const preset = PROVIDER_PRESETS[key];
    setProviderKey(key);
    setFormName(preset.name);
    setFormModel(preset.model);
    setFormBaseUrl(preset.baseUrl);
    setFormToken('');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = PROVIDER_PRESETS[providerKey];
    const name = formName.trim();
    const model = formModel.trim();
    const baseUrl = formBaseUrl.trim();
    const token = formToken.trim();
    if (!name || !model || !baseUrl) return;
    if (preset.needsToken && !token) return;

    const created: LlmConnection = {
      id: `conn-${Date.now()}`,
      name,
      type: preset.type,
      provider: preset.provider,
      model,
      baseUrl,
      token: preset.needsToken ? token : undefined,
      status: 'unknown',
    };

    setConnections((prev) => [...prev, created]);
    if (!activeId) setActiveId(created.id);
    setIsAddOpen(false);
    showNotice(`Подключение «${name}» добавлено. Проверьте его кнопкой «Проверить»`);
  };

  const preset = PROVIDER_PRESETS[providerKey];

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="px-4 sm:px-8 lg:px-12 pt-7 sm:pt-10 pb-6 sm:pb-8 border-b border-border flex-shrink-0">
        <div className="max-w-5xl flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.05] text-foreground">
              Настройки
            </h1>
            <p className="text-[14.5px] text-bronze mt-2.5 leading-snug max-w-[620px]">
              {SETTINGS_SUBTITLES[activeTab]}
            </p>
          </div>
          {activeTab === 'llm' && (
            <button type="button" onClick={openAddDialog} className="btn-primary shrink-0">
              <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
              Добавить подключение
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div className="px-4 sm:px-8 lg:px-12 border-b border-border flex-shrink-0">
        <div className="max-w-5xl flex gap-6 sm:gap-8 overflow-x-auto overflow-y-hidden">
          {SETTINGS_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative whitespace-nowrap pb-3.5 pt-4 font-display text-[12px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                  active ? 'text-foreground' : 'text-bronze hover:text-foreground'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-tertiary" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'llm' && (
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-5xl flex flex-col gap-5">
            {/* Active connection summary */}
            <div className="bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] px-4 sm:px-5 py-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Key weight="bold" className="w-[15px] h-[15px] text-tertiary-text shrink-0" aria-hidden="true" />
              <span className="label-caps text-[10.5px] text-tertiary-text">Активное подключение</span>
              {activeConnection ? (
                <>
                  <span className="text-[14px] font-medium text-foreground">
                    {activeConnection.name} · {activeConnection.model}
                  </span>
                  <span className="text-[12.5px] text-bronze">
                    {activeConnection.type === 'local' ? 'локальная' : 'API'}
                  </span>
                </>
              ) : (
                <span className="text-[14px] text-bronze">не выбрано</span>
              )}
            </div>

            {notice && (
              <div role="status" className="flex items-center gap-2 text-[13.5px] text-[#1F7A4D]">
                <CheckCircle weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
                {notice}
              </div>
            )}

            {/* Connections list */}
            {connections.length === 0 ? (
              <div className="py-20 flex flex-col items-center text-center bg-card border border-border rounded-[8px] px-5">
                <Plugs weight="bold" className="w-6 h-6 text-bronze mb-4" aria-hidden="true" />
                <h3 className="text-[18px] font-semibold text-foreground">Подключений пока нет</h3>
                <p className="text-[14px] text-bronze mt-2 max-w-[380px]">
                  Добавьте облачный API (DeepSeek, OpenAI) или укажите локальную модель Ollama.
                </p>
                <button type="button" onClick={openAddDialog} className="btn-primary mt-6">
                  <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
                  Добавить подключение
                </button>
              </div>
            ) : (
              connections.map((conn) => {
                const isActive = conn.id === activeId;
                const isChecking = checkingIds.has(conn.id);
                const isRevealed = revealedIds.has(conn.id);
                const statusTone =
                  isChecking ? WARN : conn.status === 'online' ? GOOD : '#7B6E5B';
                const statusLabel = isChecking
                  ? 'Проверяем…'
                  : conn.status === 'online'
                    ? 'На связи'
                    : 'Не проверено';

                return (
                  <section
                    key={conn.id}
                    className={`bg-card border border-border rounded-[8px] p-5 sm:p-6 ${
                      isActive ? 'border-l-[3px] border-l-tertiary' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h2 className="text-[17.5px] font-semibold tracking-[-0.01em] leading-snug text-foreground">
                            {conn.name}
                          </h2>
                          <span className="label-caps text-[10.5px] text-bronze border border-border rounded-[3px] px-1.5 py-0.5">
                            {conn.type === 'local' ? 'Локальная' : 'API'}
                          </span>
                          {isActive && (
                            <span className="label-caps text-[10.5px] text-tertiary-text">Активное</span>
                          )}
                        </div>
                        <div className="mt-2 text-[13.5px] text-bronze leading-relaxed break-words">
                          Модель <span className="text-foreground font-medium">{conn.model}</span>
                          <span className="mx-2 text-border" aria-hidden="true">·</span>
                          {conn.baseUrl}
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-2 text-[13px] whitespace-nowrap shrink-0">
                        {isChecking ? (
                          <CircleNotch weight="bold" className="w-3.5 h-3.5 animate-spin" style={{ color: statusTone }} aria-hidden="true" />
                        ) : (
                          <span className="w-2 h-2 rounded-full" style={{ background: statusTone }} aria-hidden="true" />
                        )}
                        <span style={{ color: statusTone }} className="font-medium">
                          {statusLabel}
                        </span>
                      </span>
                    </div>

                    {/* Token / local note */}
                    {conn.type === 'api' && conn.token ? (
                      <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="label-caps text-[11px] text-bronze w-full sm:w-[88px] shrink-0">Токен</span>
                        <code className="font-mono text-[13px] text-foreground break-all">
                          {isRevealed ? conn.token : maskToken(conn.token)}
                        </code>
                        <button
                          type="button"
                          onClick={() => toggleReveal(conn.id)}
                          aria-label={isRevealed ? 'Скрыть токен' : 'Показать токен'}
                          title={isRevealed ? 'Скрыть токен' : 'Показать токен'}
                          className="p-1.5 -m-1 rounded-[4px] text-bronze hover:text-foreground transition-colors"
                        >
                          {isRevealed ? (
                            <EyeSlash weight="bold" className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye weight="bold" className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 pt-4 border-t border-border text-[13.5px] text-bronze leading-relaxed">
                        Локальная модель на вашем сервере, токен не требуется. Убедитесь, что Ollama запущен и модель загружена.
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => checkConnection(conn.id)}
                        disabled={isChecking}
                        className="btn-secondary"
                      >
                        {isChecking ? (
                          <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Plugs weight="bold" className="w-4 h-4" aria-hidden="true" />
                        )}
                        {isChecking ? 'Проверяем…' : 'Проверить подключение'}
                      </button>

                      {!isActive && (
                        <button type="button" onClick={() => makeActive(conn)} className="btn-secondary">
                          Сделать активным
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(conn)}
                        className="sm:ml-auto inline-flex items-center gap-2 px-2 py-2 font-display text-[13px] font-medium tracking-[0.01em] text-bronze hover:text-destructive transition-colors"
                      >
                        <Trash weight="bold" className="w-4 h-4" aria-hidden="true" />
                        Удалить
                      </button>
                    </div>
                  </section>
                );
              })
            )}
          </div>
        </div>
      </div>
      )}

      {activeTab === 'rag' && <RagSettingsPanel />}

      {/* Add connection dialog */}
      <Dialog open={isAddOpen} onOpenChange={(open) => !open && setIsAddOpen(false)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="text-[24px] font-bold tracking-[-0.02em] text-foreground">
              Новое подключение
            </DialogTitle>
            <DialogDescription className="text-[14px] text-bronze leading-relaxed">
              Выберите провайдера и укажите модель. Токен нужен только для облачных API, локальная модель работает без него.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAdd} className="flex flex-col gap-5 mt-1">
            <div className="flex flex-col gap-2">
              <label htmlFor="add-provider" className="label-caps text-[11px] text-bronze">
                Провайдер
              </label>
              <HeritageSelect
                id="add-provider"
                value={providerKey}
                onValueChange={(value) => handleProviderChange(value as ProviderKey)}
                options={(Object.keys(PROVIDER_PRESETS) as ProviderKey[]).map((key) => ({
                  value: key,
                  label: PROVIDER_PRESETS[key].label,
                }))}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="add-name" className="label-caps text-[11px] text-bronze">
                Название подключения
              </label>
              <input
                id="add-name"
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="input-heritage"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="add-model" className="label-caps text-[11px] text-bronze">
                  Модель
                </label>
                <input
                  id="add-model"
                  type="text"
                  required
                  value={formModel}
                  onChange={(e) => setFormModel(e.target.value)}
                  className="input-heritage"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="add-base" className="label-caps text-[11px] text-bronze">
                  Базовый URL
                </label>
                <input
                  id="add-base"
                  type="text"
                  required
                  value={formBaseUrl}
                  onChange={(e) => setFormBaseUrl(e.target.value)}
                  className="input-heritage"
                />
              </div>
            </div>

            {preset.needsToken ? (
              <div className="flex flex-col gap-2">
                <label htmlFor="add-token" className="label-caps text-[11px] text-bronze">
                  Токен API
                </label>
                <input
                  id="add-token"
                  type="password"
                  required
                  autoComplete="off"
                  value={formToken}
                  onChange={(e) => setFormToken(e.target.value)}
                  placeholder="sk-..."
                  className="input-heritage"
                />
                <span className="text-[12.5px] text-bronze leading-snug">
                  Токен хранится только в настройках демо-версии и не отправляется на сервер.
                </span>
              </div>
            ) : (
              <div className="bg-background border border-border rounded-[4px] px-4 py-3.5 text-[13px] text-bronze leading-relaxed">
                Локальная модель работает без токена. Убедитесь, что Ollama запущен по адресу{' '}
                <span className="text-foreground">{formBaseUrl}</span> и модель {formModel} загружена.
              </div>
            )}

            <div className="btn-pair ml-auto pt-1">
              <button type="button" onClick={() => setIsAddOpen(false)} className="btn-secondary">
                Отмена
              </button>
              <button type="submit" className="btn-primary">
                <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
                Добавить
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2.5 text-[20px] font-semibold text-foreground">
              <WarningCircle weight="bold" className="w-5 h-5 text-destructive" aria-hidden="true" />
              Удалить подключение?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[14.5px] leading-relaxed text-bronze">
              Подключение <strong className="font-medium text-foreground">«{deleteTarget?.name}»</strong> будет
              удалено вместе с токеном.
              {deleteTarget?.id === activeId && ' Активным станет следующее доступное подключение.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-secondary">Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-[8px] font-display text-[13px] font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
