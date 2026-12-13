import type { SupabaseClient } from '@supabase/supabase-js';

// anon-ключ публичен по устройству Supabase: доступ к строкам ограничивают
// RLS-политики, а не секретность ключа. service_role сюда не попадает никогда.
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

let clientPromise: Promise<SupabaseClient | null> | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * SDK грузится отдельным чанком: тем, кто не входит в аккаунт, он не нужен.
 * Возвращает null, если переменные окружения не заданы.
 */
export function loadSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          // PKCE возвращает код в query (?code=...), а не в hash: иначе токены
          // конфликтуют с hash-роутингом приложения.
          flowType: 'pkce',
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      }),
    );
  }
  return clientPromise;
}

/** Адрес возврата после письма или OAuth: без hash, чтобы роутер не мешал. */
export function authRedirectTo(origin: string, pathname: string): string {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return `${origin}${path}`;
}

export function currentRedirectTo(): string {
  return authRedirectTo(window.location.origin, window.location.pathname);
}
