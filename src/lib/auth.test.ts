import { describe, expect, it } from 'vitest';
import { describeAuthError, readAuthCode, readAuthError } from './auth';
import { authRedirectTo } from './supabase';

describe('describeAuthError', () => {
  it('переводит неверные учётные данные', () => {
    expect(describeAuthError('Invalid login credentials')).toBe('Неверная почта или пароль.');
  });

  it('объясняет неподтверждённую почту', () => {
    expect(describeAuthError('Email not confirmed')).toContain('Почта ещё не подтверждена');
  });

  it('распознаёт лимит отправки писем', () => {
    expect(describeAuthError('email rate limit exceeded')).toContain('Слишком много попыток');
  });

  it('подсказывает про выключенный провайдер', () => {
    expect(describeAuthError('Provider is not enabled')).toContain('не включён в Supabase');
  });

  it('переводит сетевую ошибку', () => {
    expect(describeAuthError('TypeError: Failed to fetch')).toContain('Нет связи с Supabase');
  });

  it('оставляет незнакомый текст для диагностики', () => {
    expect(describeAuthError('Something odd')).toBe('Не получилось войти: Something odd');
  });

  it('даёт запасной текст для пустого сообщения', () => {
    expect(describeAuthError('   ')).toBe('Не получилось войти. Попробуйте ещё раз.');
  });
});

describe('readAuthError', () => {
  it('читает error_description', () => {
    expect(readAuthError('?error=access_denied&error_description=Отказано')).toBe('Отказано');
  });

  it('падает обратно на error', () => {
    expect(readAuthError('?error=access_denied')).toBe('access_denied');
  });

  it('возвращает null без ошибки', () => {
    expect(readAuthError('?code=abc')).toBeNull();
    expect(readAuthError('')).toBeNull();
  });
});

describe('readAuthCode', () => {
  it('возвращает PKCE-код', () => {
    expect(readAuthCode('?code=abc123')).toBe('abc123');
  });

  it('возвращает null без кода', () => {
    expect(readAuthCode('?error=denied')).toBeNull();
  });
});

describe('authRedirectTo', () => {
  it('сохраняет подпапку GitHub Pages', () => {
    expect(authRedirectTo('https://user.github.io', '/Coursewright/')).toBe(
      'https://user.github.io/Coursewright/',
    );
  });

  it('дописывает слэш, если его нет', () => {
    expect(authRedirectTo('http://localhost:5173', '')).toBe('http://localhost:5173/');
  });
});
