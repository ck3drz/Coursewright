import { describe, expect, it, vi } from 'vitest';
import { openRouterChat } from './openrouter';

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

  it('считает пустой ответ ошибкой и помечает её как повторяемую', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ choices: [{ message: { content: '' } }] }));

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      name: 'OpenRouterError',
      status: 200,
      retryable: true,
      message: expect.stringContaining('пустой ответ'),
    });
  });

  it('понимает content частями и объясняет обрезанный ответ', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        choices: [
          {
            finish_reason: 'length',
            message: { content: [{ type: 'text', text: '' }] },
          },
        ],
      }),
    );

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      status: 200,
      message: expect.stringContaining('лимиту токенов'),
    });
  });

  it('видит ошибку провайдера внутри ответа со статусом 200', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        model: 'test/model',
        error: {
          message: 'Provider returned error',
          code: 'provider_error',
          metadata: { provider_name: 'Google' },
        },
      }),
    );

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      status: 200,
      provider: 'Google',
      code: 'provider_error',
      retryable: true,
      message: 'Provider returned error',
    });
  });

  it('распознаёт ответ, где есть только рассуждения модели', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        choices: [{ message: { content: '', reasoning: 'думаю над курсом…' } }],
      }),
    );

    await expect(
      openRouterChat(
        'key',
        { model: 'test/model', messages: [{ role: 'user', content: 'привет' }] },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      status: 200,
      message: expect.stringContaining('только рассуждения'),
    });
  });

  it('прерывает зависший запрос по таймауту', async () => {
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    await expect(
      openRouterChat(
        'key',
        {
          model: 'test/model',
          messages: [{ role: 'user', content: 'привет' }],
          timeoutMs: 20,
        },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({
      name: 'OpenRouterError',
      status: 0,
      message: expect.stringContaining('не ответила'),
    });
  });

  it('пробрасывает ручную отмену как AbortError', async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
          controller.abort();
        }),
    );

    await expect(
      openRouterChat(
        'key',
        {
          model: 'test/model',
          messages: [{ role: 'user', content: 'привет' }],
          signal: controller.signal,
          timeoutMs: 5_000,
        },
        fetchImpl as unknown as typeof fetch,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});
