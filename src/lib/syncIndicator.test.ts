import { describe, expect, it } from 'vitest';
import { deriveIndicator } from './syncIndicator';

const base = { signedIn: true, online: true, status: 'idle' as const, lastSyncedAt: null };

describe('deriveIndicator', () => {
  it('гостевой режим не обещает синхронизацию', () => {
    const state = deriveIndicator({ ...base, signedIn: false, status: 'synced', lastSyncedAt: Date.now() });
    expect(state.kind).toBe('guest');
    expect(state.label).toBe('Только на этом устройстве');
  });

  it('без сети показывает офлайн, даже если последний статус был успешным', () => {
    const state = deriveIndicator({ ...base, online: false, status: 'synced', lastSyncedAt: Date.now() });
    expect(state.kind).toBe('offline');
    expect(state.detail).toContain('сохраняются на этом устройстве');
  });

  it('во время запроса показывает «Синхронизация…»', () => {
    expect(deriveIndicator({ ...base, status: 'syncing' }).kind).toBe('syncing');
  });

  it('после успеха показывает время последней синхронизации', () => {
    const at = new Date(2026, 11, 19, 13, 21).getTime();
    const state = deriveIndicator({ ...base, status: 'synced', lastSyncedAt: at });
    expect(state.kind).toBe('synced');
    expect(state.detail).toContain('13:21');
  });

  it('ошибка сохраняет локальные данные в тексте', () => {
    const state = deriveIndicator({ ...base, status: 'error' });
    expect(state.kind).toBe('error');
    expect(state.detail).toContain('сохранены локально');
  });

  it('конфликт выделяется отдельно от ошибки', () => {
    expect(deriveIndicator({ ...base, status: 'conflict' }).kind).toBe('conflict');
  });
});
