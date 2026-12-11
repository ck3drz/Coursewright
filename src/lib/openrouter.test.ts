import { describe, expect, it, vi } from 'vitest';
import { OpenRouterError, openRouterChat } from './openrouter';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('openRouterChat', () => {
  it('отправляет ключ и возвращает текст ответа', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        model: 'test/model',
        choices: [{ message: { content: 'готовый ответ' } }],
      }),
    );

    const result = await openRouterChat(
      'secret-key',
      {
        model: 'test/model',
        messages: [{ role: 'user', content: 'привет' }],
      },
      fetchImpl as unknown as typeof fetch,
    );

    expect(result.content).toBe('готовый ответ');
    expect(result.model).toBe('test/model');

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-key');
    expect(JSON.parse(String(init.body))).toMatchObject({
      model: 'test/model',
      messages: [{ role: 'user', content: 'привет' }],
    });
  });

  it('превращает HTTP-ошибку в OpenRouterError с Retry-After', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        {
          error: {
            message: 'Provider returned error',
            code: 429,
            metadata: { provider_name: 'Google' },
          },
        },
        429,
        { 'Retry-After': '7' },
      ),
    );

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      name: 'OpenRouterError',
      status: 429,
      retryAfter: 7,
      provider: 'Google',
      code: '429',
      message: 'Provider returned error',
    });
  });

  it('считает пустой ответ ошибкой', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ choices: [{ message: { content: '' } }] }));

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toBeInstanceOf(OpenRouterError);
  });
});
