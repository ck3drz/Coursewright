import type { CloudSyncStatus } from './useCloudSync';

/** Что видит пользователь в индикаторе. Производное состояние, отдельного хранилища нет. */
export type IndicatorKind = 'guest' | 'syncing' | 'synced' | 'offline' | 'error' | 'conflict' | 'idle';

export interface IndicatorInput {
  signedIn: boolean;
  online: boolean;
  status: CloudSyncStatus;
  lastSyncedAt: number | null;
}

export interface IndicatorState {
  kind: IndicatorKind;
  /** Короткая подпись рядом с иконкой. */
  label: string;
  /** Пояснение в popover: что с данными и что делать. */
  detail: string;
}

/**
 * Переводит статусы приложения в одно понятное состояние.
 * Порядок важен: без входа не обещаем синхронизацию, без сети — офлайн,
 * дальше — конфликт и ошибка, затем обычные состояния синхронизации.
 */
export function deriveIndicator(input: IndicatorInput): IndicatorState {
  if (!input.signedIn) {
    return {
      kind: 'guest',
      label: 'Только на этом устройстве',
      detail: 'Данные сохраняются локально. Войдите, чтобы синхронизировать их между устройствами.',
    };
  }
  if (!input.online) {
    return {
      kind: 'offline',
      label: 'Офлайн-режим',
      detail:
        'Сейчас нет подключения к сети. Локальные изменения сохраняются на этом устройстве и будут отправлены после восстановления соединения.',
    };
  }
  if (input.status === 'conflict') {
    return {
      kind: 'conflict',
      label: 'Нужно выбрать версию',
      detail: 'Одни и те же данные изменены на разных устройствах. Выберите, какую версию оставить.',
    };
  }
  if (input.status === 'error') {
    return {
      kind: 'error',
      label: 'Не синхронизировано',
      detail: 'Не удалось синхронизировать изменения. Они сохранены локально. Повторите попытку.',
    };
  }
  if (input.status === 'syncing') {
    return { kind: 'syncing', label: 'Синхронизация…', detail: 'Отправляем и получаем изменения.' };
  }
  if (input.status === 'synced') {
    return {
      kind: 'synced',
      label: 'Синхронизировано',
      detail: input.lastSyncedAt
        ? `Последняя синхронизация: ${new Date(input.lastSyncedAt).toLocaleString('ru-RU')}. Все изменения сохранены в аккаунте.`
        : 'Все изменения сохранены в аккаунте.',
    };
  }
  return {
    kind: 'idle',
    label: 'Ожидает синхронизации',
    detail: 'Синхронизация начнётся автоматически.',
  };
}
