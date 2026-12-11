import type { StorageLike } from './store';
import { DEFAULT_OPENROUTER_MODEL } from './openrouter';

const SETTINGS_KEY = 'coursewright/openrouter/v1';

const RETIRED_MODELS = new Set(['google/gemini-2.0-flash-exp:free']);

// Ключ без «Запомнить» живёт в памяти вкладки: так он переживает переход между
// уроками, но исчезает после перезагрузки страницы.
let sessionSettings: AiSettings | null = null;

export interface AiSettings {
  apiKey: string;
  model: string;
  remember: boolean;
}

export function defaultAiSettings(): AiSettings {
  return {
    apiKey: '',
    model: DEFAULT_OPENROUTER_MODEL,
    remember: false,
  };
}

export function loadAiSettings(storage?: StorageLike): AiSettings {
  const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
  const useSession = storage === undefined;
  if (!target) return sessionSettings ? { ...sessionSettings } : defaultAiSettings();

  try {
    const raw = target.getItem(SETTINGS_KEY);
    if (!raw) {
      return useSession && sessionSettings ? { ...sessionSettings } : defaultAiSettings();
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return useSession && sessionSettings ? { ...sessionSettings } : defaultAiSettings();
    }

    const source = parsed as Record<string, unknown>;
    const storedModel =
      typeof source.model === 'string' && source.model.trim()
        ? source.model
        : DEFAULT_OPENROUTER_MODEL;
    return {
      apiKey: typeof source.apiKey === 'string' ? source.apiKey : '',
      model: RETIRED_MODELS.has(storedModel) ? DEFAULT_OPENROUTER_MODEL : storedModel,
      remember: source.remember === true,
    };
  } catch {
    return useSession && sessionSettings ? { ...sessionSettings } : defaultAiSettings();
  }
}

export function saveAiSettings(settings: AiSettings, storage?: StorageLike): void {
  sessionSettings = { ...settings };
  const target = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage);
  if (!target) return;

  try {
    if (!settings.remember || !settings.apiKey.trim()) {
      target.removeItem(SETTINGS_KEY);
      return;
    }
    target.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        apiKey: settings.apiKey,
        model: settings.model,
        remember: true,
      }),
    );
  } catch {
    // Настройки не критичны: приложение продолжает работать без сохранения ключа.
  }
}
