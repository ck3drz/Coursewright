import type { SupabaseClient, User } from '@supabase/supabase-js';
import { loadSupabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
}

export const AUTH_ERROR_KEY = 'coursewright/auth-error';

export function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? '' };
}

/** Supabase отдаёт ошибки по-английски; переводим частые случаи на русский. */
export function describeAuthError(message?: string | null): string {
  const text = (message ?? '').trim();
  if (!text) return 'Не получилось войти. Попробуйте ещё раз.';

  const lower = text.toLowerCase();
  const has = (...needles: string[]) => needles.some((needle) => lower.includes(needle));

  if (has('invalid login credentials')) return 'Неверная почта или пароль.';
  if (has('token has expired or is invalid', 'invalid otp', 'otp expired', 'invalid token')) {
    return 'Код не подошёл или уже истёк. Запросите новый.';
  }
  if (has('email link is invalid or has expired', 'link has expired')) {
    return 'Ссылка устарела или уже использована. Запросите новую.';
  }
  if (has('email not confirmed')) return 'Почта ещё не подтверждена — откройте письмо со ссылкой.';
  if (has('user already registered')) return 'Аккаунт с этой почтой уже есть — войдите в него.';
  if (has('signups not allowed', 'signup is disabled')) return 'Регистрация выключена в настройках проекта Supabase.';
  if (has('email address is invalid', 'invalid email', 'unable to validate email')) {
    return 'Проверьте адрес почты.';
  }
  if (has('rate limit', 'too many requests', 'over_email_send_rate_limit')) {
    return 'Слишком много попыток. Подождите минуту и повторите.';
  }
  if (has('provider is not enabled', 'unsupported provider')) {
    return 'Этот способ входа не включён в Supabase.';
  }
  if (has('redirect_uri_mismatch', 'redirect url')) {
    return 'Адрес возврата не совпадает с настройками OAuth в Supabase и Google.';
  }
  if (has('failed to fetch', 'networkerror', 'load failed', 'fetch failed')) {
    return 'Нет связи с Supabase. Проверьте интернет и повторите.';
  }
  if (has('database error')) return 'Supabase вернул ошибку базы. Попробуйте позже.';

  return `Не получилось войти: ${text}`;
}

/** Читает ошибку из query после возврата с OAuth или из письма. */
export function readAuthError(search: string): string | null {
  const params = new URLSearchParams(search);
  const description = params.get('error_description') ?? params.get('error');
  if (!description) return null;
  return description.trim() || null;
}

export function readAuthCode(search: string): string | null {
  const code = new URLSearchParams(search).get('code');
  return code ? code.trim() || null : null;
}

async function requireClient(): Promise<SupabaseClient> {
  const client = await loadSupabase();
  if (!client) throw new Error('Supabase не настроен: нет VITE_SUPABASE_URL или анонимного ключа.');
  return client;
}

export async function sendMagicLink(email: string, redirectTo: string): Promise<void> {
  const client = await requireClient();
  const { error } = await client.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw new Error(describeAuthError(error.message));
}

/** Убирает пробелы и дефисы, чтобы код можно было вставить из письма как есть. */
export function normalizeEmailCode(value: string): string {
  return value.replace(/[\s-]/g, '');
}

/** Supabase присылает 6 цифр по умолчанию; длину можно поднять до 10. */
export function isEmailCodeComplete(value: string): boolean {
  return /^\d{6,10}$/.test(normalizeEmailCode(value));
}

/**
 * Вход по коду из письма. В отличие от ссылки, код вводят прямо в приложении,
 * поэтому он работает в установленной PWA, где ссылка открывается в браузере.
 */
export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const token = normalizeEmailCode(code);
  if (!isEmailCodeComplete(token)) {
    throw new Error('Введите код из письма: это 6 цифр.');
  }
  const client = await requireClient();
  const { error } = await client.auth.verifyOtp({
    email: email.trim(),
    token,
    type: 'email',
  });
  if (error) throw new Error(describeAuthError(error.message));
}

export async function signInWithGoogle(redirectTo: string): Promise<void> {
  const client = await requireClient();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error(describeAuthError(error.message));
}

export async function signOut(): Promise<void> {
  const client = await loadSupabase();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) throw new Error(describeAuthError(error.message));
}

/** Убирает ?code=... и ?error=... из адреса после обмена кода на сессию. */
export function cleanAuthParams(): void {
  const url = new URL(window.location.href);
  const keys = ['code', 'error', 'error_description', 'error_code', 'state', 'type'];
  let changed = false;
  for (const key of keys) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  if (!changed) return;
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}
