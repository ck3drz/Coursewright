import { useEffect, useState } from 'react';
import { cleanAuthParams, toAuthUser, type AuthUser } from './auth';
import { isSupabaseConfigured, loadSupabase } from './supabase';

export interface AuthState {
  configured: boolean;
  loading: boolean;
  user: AuthUser | null;
}

/**
 * Сессия Supabase. Без VITE_SUPABASE_URL и ключа возвращает configured: false,
 * и приложение работает как раньше — полностью локально.
 */
export function useAuth(): AuthState {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(configured);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | null = null;

    void (async () => {
      const client = await loadSupabase();
      if (!client || !active) {
        if (active) setLoading(false);
        return;
      }

      const { data } = client.auth.onAuthStateChange((_event, session) => {
        setUser(toAuthUser(session?.user ?? null));
        setLoading(false);
      });
      unsubscribe = () => data.subscription.unsubscribe();

      const { data: sessionData } = await client.auth.getSession();
      if (!active) return;
      setUser(toAuthUser(sessionData.session?.user ?? null));
      setLoading(false);
      // Обмен ?code= на сессию уже произошёл — чистим адрес.
      cleanAuthParams();
    })();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [configured]);

  return { configured, loading, user };
}
