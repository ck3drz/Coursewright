import type { StorageLike } from './store';
import {
  DEFAULT_CUSTOM_BASE_URL,
  DEFAULT_PROVIDER_ID,
  getAiProvider,
  isAiProviderId,
  type AiProviderId,
} from './aiProviders';

const SETTINGS_KEY = 'coursewright/ai/v1';
const LEGACY_SETTINGS_KEY = 'coursewright/openrouter/v1';

const RETIRED_MODELS = new Set(['google/gemini-2.0-flash-exp:free']);

// Ключ без «Запомнить» живёт в памяти вкладки: так он переживает переход между
// уроками, но исчезает после перезагрузки страницы.
let sessionSettings: AiSettings | null = null;

export interface AiSettings {
  provider: AiProviderId;
  /** Адрес своего OpenAI-совместимого сервера; у готовых провайдеров не используется. */
  baseUrl: string;
  apiKey: string;
  model: string;
  remember: boolean;
}

export function defaultAiSettings(): AiSettings {
  const provider = getAiProvider(DEFAULT_PROVIDER_ID);
  return {
    provider: provider.id,
    baseUrl: DEFAULT_CUSTOM_BASE_URL,
    apiKey: '',
    model: provider.defaultModel,
    remember: false,
  };
}

function normalize(source: Record<string, unknown>): AiSettings {
  const defaults = defaultAiSettings();
  const provider = isAiProviderId(source.provider) ? source.provider : defaults.provider;
  const preset = getAiProvider(provider);
  const storedModel = typeof source.model === 'string' ? source.model.trim() : '';
  const storedBaseUrl = typeof source.baseUrl === 'string' ? source.baseUrl.trim() : '';

  return {
    provider,
    baseUrl: storedBaseUrl || defaults.baseUrl,
    apiKey: typeof source.apiKey === 'string' ? source.apiKey : '',
    model:
      !storedModel || (provider === 'openrouter' && RETIRED_MODELS.has(storedModel))
        ? preset.defaultModel
        : storedModel,
    remember: source.remember === true,
  };
}

function parseStored(raw: string): AiSettings | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    return normalize(parsed as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function loadAiSettings(storage?: StorageLike): AiSettings {
  const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
  const useSession = storage === undefined;
  if (!target) return sessionSettings ? { ...sessionSettings } : defaultAiSettings();

  let settings: AiSettings | null = null;
  try {
    const raw = target.getItem(SETTINGS_KEY) ?? target.getItem(LEGACY_SETTINGS_KEY);
    if (raw) settings = parseStored(raw);
  } catch {
    settings = null;
  }

  if (!settings) return useSession && sessionSettings ? { ...sessionSettings } : defaultAiSettings();

  // В localStorage без согласия ключа нет, но в памяти вкладки он ещё жив.
  if (useSession && sessionSettings && !settings.apiKey) {
    if (sessionSettings.provider === settings.provider) {
      settings = { ...settings, apiKey: sessionSettings.apiKey };
    }
  }

  return settings;
}

export function saveAiSettings(settings: AiSettings, storage?: StorageLike): void {
  sessionSettings = { ...settings };
  const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
  if (!target) return;

  try {
    // Провайдер, модель и адрес сервера — не секреты, их полезно помнить всегда.
    // Ключ попадает в localStorage только при явном согласии.
    target.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        provider: settings.provider,
        baseUrl: settings.baseUrl,
        model: settings.model,
        remember: settings.remember,
        ...(settings.remember && settings.apiKey.trim() ? { apiKey: settings.apiKey } : {}),
      }),
    );
    target.removeItem(LEGACY_SETTINGS_KEY);
  } catch {
    // Настройки не критичны: приложение продолжает работать без сохранения ключа.
  }
}

/** Запоминает настройки в памяти вкладки, не записывая ключ в localStorage. */
export function saveAiSession(settings: AiSettings): void {
  sessionSettings = { ...settings };
}

/** Забывает ключ и в памяти вкладки, и в localStorage, сохраняя провайдера, модель и адрес. */
export function forgetAiKey(storage?: StorageLike): void {
  if (sessionSettings) sessionSettings = { ...sessionSettings, apiKey: '' };

  const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
  if (!target) return;

  try {
    const raw = target.getItem(SETTINGS_KEY);
    if (raw) {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // Повреждённую запись нельзя безопасно сохранить — удаляем её целиком.
      }
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        const next = { ...(parsed as Record<string, unknown>) };
        delete next.apiKey;
        target.setItem(SETTINGS_KEY, JSON.stringify(next));
      } else {
        target.removeItem(SETTINGS_KEY);
      }
    }
  } catch {
    // Если хранилище недоступно, из памяти вкладки ключ уже стёрт.
  }

  // Старый ключ OpenRouter хранится отдельно и должен удаляться даже при
  // повреждённой записи актуальных настроек.
  try {
    target.removeItem(LEGACY_SETTINGS_KEY);
  } catch {
    // Хранилище недоступно — удалить нечего.
  }
}

/** Модель для запроса: пустое поле заменяется моделью провайдера по умолчанию. */
export function resolvedModel(settings: AiSettings): string {
  return settings.model.trim() || getAiProvider(settings.provider).defaultModel;
}
