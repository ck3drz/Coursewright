// @vitest-environment jsdom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSupabase } from './supabase';
import { useAuth, type AuthState } from './useAuth';

vi.mock('./supabase', () => ({
  isSupabaseConfigured: () => true,
  loadSupabase: vi.fn(),
}));

const mockedLoadSupabase = vi.mocked(loadSupabase);

let latest: AuthState;

function Probe() {
  latest = useAuth();
  return null;
}

describe('useAuth', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockedLoadSupabase.mockReset();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('завершает загрузку, если Supabase не удалось инициализировать', async () => {
    mockedLoadSupabase.mockRejectedValue(new Error('нет связи'));

    await act(async () => {
      root.render(createElement(Probe));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(latest).toMatchObject({ configured: true, loading: false, user: null });
  });

  it('завершает загрузку и отписывается, если не удалось получить сессию', async () => {
    const unsubscribe = vi.fn();
    mockedLoadSupabase.mockResolvedValue({
      auth: {
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe } } }),
        getSession: () => Promise.reject(new Error('сессия недоступна')),
      },
    } as unknown as Awaited<ReturnType<typeof loadSupabase>>);

    await act(async () => {
      root.render(createElement(Probe));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(latest).toMatchObject({ loading: false, user: null });
    act(() => root.unmount());
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    root = createRoot(container);
  });
});
