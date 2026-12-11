import type { StorageLike } from './store';
import { DEFAULT_OPENROUTER_MODEL } from './openrouter';

const SETTINGS_KEY = 'coursewright/openrouter/v1';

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
  if (!target) return defaultAiSettings();

  try {
    const raw = target.getItem(SETTINGS_KEY);
    if (!raw) return defaultAiSettings();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaultAiSettings();

    const source = parsed as Record<string, unknown>;
    return {
      apiKey: typeof source.apiKey === 'string' ? source.apiKey : '',
      model:
        typeof source.model === 'string' && source.model.trim()
          ? source.model
          : DEFAULT_OPENROUTER_MODEL,
      remember: source.remember === true,
    };
  } catch {
    return defaultAiSettings();
  }
}

export function saveAiSettings(settings: AiSettings, storage?: StorageLike): void {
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
