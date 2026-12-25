export type LlmConnectionType = 'api' | 'local';
export type LlmConnectionStatus = 'online' | 'unknown';

export interface LlmConnection {
  id: string;
  name: string;
  type: LlmConnectionType;
  provider: 'deepseek' | 'openai' | 'ollama';
  model: string;
  baseUrl: string;
  /** Токен только для облачных API, у локальной модели его нет */
  token?: string;
  status: LlmConnectionStatus;
}

export const PROVIDER_PRESETS: Record<
  'deepseek' | 'openai' | 'local',
  {
    label: string;
    type: LlmConnectionType;
    provider: LlmConnection['provider'];
    name: string;
    model: string;
    baseUrl: string;
    needsToken: boolean;
  }
> = {
  deepseek: {
    label: 'DeepSeek Flash (API)',
    type: 'api',
    provider: 'deepseek',
    name: 'DeepSeek Flash',
    model: 'deepseek-flash',
    baseUrl: 'https://api.deepseek.com',
    needsToken: true,
  },
  openai: {
    label: 'OpenAI (API)',
    type: 'api',
    provider: 'openai',
    name: 'OpenAI',
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    needsToken: true,
  },
  local: {
    label: 'Локальная модель (Ollama)',
    type: 'local',
    provider: 'ollama',
    name: 'Локальная модель (Ollama)',
    model: 'llama3.1:8b',
    baseUrl: 'http://localhost:11434',
    needsToken: false,
  },
};

/** Мок-данные для экрана «Настройки» (бэкенд не используется) */
export const MOCK_CONNECTIONS: LlmConnection[] = [
  {
    id: 'conn-deepseek',
    name: 'DeepSeek Flash',
    type: 'api',
    provider: 'deepseek',
    model: 'deepseek-flash',
    baseUrl: 'https://api.deepseek.com',
    token: 'sk-ds-4c9e7a1b2f3c8d5e7f90',
    status: 'online',
  },
  {
    id: 'conn-ollama',
    name: 'Локальная модель (Ollama)',
    type: 'local',
    provider: 'ollama',
    model: 'llama3.1:8b',
    baseUrl: 'http://localhost:11434',
    status: 'online',
  },
  {
    id: 'conn-openai',
    name: 'OpenAI',
    type: 'api',
    provider: 'openai',
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    token: 'sk-proj-mock-81a2f5c0d9b3',
    status: 'unknown',
  },
];

export const MOCK_ACTIVE_CONNECTION_ID = 'conn-deepseek';
