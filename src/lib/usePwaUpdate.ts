import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { isIos, isNewSession, isStandalone, requestPersistentStorage } from './pwa';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface NavigatorStandalone extends Navigator {
  standalone?: boolean;
}

export interface PwaState {
  /** Браузер разрешает установку и ещё не установлено. */
  canInstall: boolean;
  /** Приложение открыто в отдельном окне. */
  installed: boolean;
  /** Нет сети: синхронизация подождёт, локальные правки сохраняются. */
  offline: boolean;
  /** Готова новая версия, но страница ещё работает на старой. */
  needRefresh: boolean;
  /** Подсказку об обновлении закрыли до конца сессии. */
  updateDismissed: boolean;
  /** iOS: установка только через «Поделиться → На экран „Домой“». */
  ios: boolean;
  install: () => Promise<void>;
  applyUpdate: () => void;
  dismissUpdate: () => void;
}

function readStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const navigatorStandalone = (navigator as NavigatorStandalone).standalone === true;
  return isStandalone(
    window.matchMedia('(display-mode: standalone)').matches ? 'standalone' : 'browser',
    navigatorStandalone,
  );
}

export function usePwaUpdate(): PwaState {
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(readStandalone);
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  const installEventRef = useRef<BeforeInstallPromptEvent | null>(null);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const newSessionRef = useRef(
    isNewSession(typeof window === 'undefined' ? null : window.sessionStorage),
  );
  const autoAppliedRef = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    updateSwRef.current = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
    });
  }, []);

  useEffect(() => {
    if (!needRefresh || !newSessionRef.current || autoAppliedRef.current) return;
    // Новый запуск приложения: ожидающую версию применяем сразу и без баннера.
    autoAppliedRef.current = true;
    void updateSwRef.current?.(true);
  }, [needRefresh]);

  useEffect(() => {
    if (!installed) return;
    void requestPersistentStorage();
  }, [installed]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      installEventRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      installEventRef.current = null;
      setCanInstall(false);
      setInstalled(true);
    };
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const install = useCallback(async () => {
    const event = installEventRef.current;
    if (!event) return;
    installEventRef.current = null;
    setCanInstall(false);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
    } catch {
      // Браузер может отменить установку — молча ждём следующего предложения.
    }
  }, []);

  const applyUpdate = useCallback(() => {
    void updateSwRef.current?.(true);
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  return {
    canInstall,
    installed,
    offline,
    needRefresh,
    updateDismissed,
    ios: typeof navigator !== 'undefined' && isIos(navigator.userAgent),
    install,
    applyUpdate,
    dismissUpdate,
  };
}
