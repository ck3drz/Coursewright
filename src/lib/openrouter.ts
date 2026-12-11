export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const DEFAULT_OPENROUTER_MODEL = 'google/gemma-4-31b-it:free';

export const FREE_MODEL_SUGGESTIONS = [
  DEFAULT_OPENROUTER_MODEL,
  'google/gemma-4-26b-a4b-it:free',
  'meta/muse-ember-1.1:free',
];

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatOptions {
  model: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ChatResult {
  content: string;
  model?: string;
}

export type ChatFn = (options: ChatOptions) => Promise<ChatResult>;

export class OpenRouterError extends Error {
  readonly status: number;
  readonly retryAfter: number | null;
  readonly provider: string | null;
  readonly code: string | null;
  readonly retryable: boolean;

  constructor(
    status: number,
    message: string,
    retryAfter: number | null = null,
    details: {
      provider?: string | null;
      code?: string | null;
      retryable?: boolean;
    } = {},
  ) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
    this.retryAfter = retryAfter;
    this.provider = details.provider ?? null;
    this.code = details.code ?? null;
    this.retryable = details.retryable ?? false;
  }
}

function retryAfterSeconds(response: Response): number | null {
  const value = response.headers.get('retry-after');
  if (!value) return null;
  const seconds = Number(value);
  return Number.isFinite(seconds) ? seconds : null;
}

async function responseError(response: Response): Promise<OpenRouterError> {
  let detail = '';
  let provider: string | null = null;
  let code: string | null = null;

  try {
    const text = await response.text();
    try {
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === 'object' && parsed !== null) {
        const root = parsed as Record<string, unknown>;
        const error = root.error;
        if (typeof error === 'object' && error !== null) {
          const record = error as Record<string, unknown>;
          if (typeof record.message === 'string') detail = record.message;
          if (typeof record.code === 'string' || typeof record.code === 'number') {
            code = String(record.code);
          }

          const metadata = record.metadata;
          if (typeof metadata === 'object' && metadata !== null) {
            const meta = metadata as Record<string, unknown>;
            if (typeof meta.provider_name === 'string') provider = meta.provider_name;
            if (!provider && typeof meta.provider === 'string') provider = meta.provider;
          }
        }
        if (!provider && typeof root.provider === 'string') provider = root.provider;
        if (!detail) detail = text;
      } else {
        detail = text;
      }
    } catch {
      detail = text;
    }
  } catch {
    detail = '';
  }

  const message = detail.trim() || `OpenRouter вернул HTTP ${response.status}.`;
  return new OpenRouterError(response.status, message, retryAfterSeconds(response), {
    provider,
    code,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function contentFromMessage(message: Record<string, unknown> | null): string {
  if (!message) return '';
  const content = message.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        return isRecord(part) && typeof part.text === 'string' ? part.text : '';
      })
      .join('');
  }
  return '';
}

interface ParsedCompletion {
  content: string;
  model?: string;
  finishReason?: string;
  hasReasoning: boolean;
  error?: { message: string; code?: string; provider?: string };
}

function parseCompletion(value: unknown): ParsedCompletion {
  if (!isRecord(value)) return { content: '', hasReasoning: false };

  const model = typeof value.model === 'string' ? value.model : undefined;

  const rootError = value.error;
  if (isRecord(rootError) && typeof rootError.message === 'string') {
    const metadata = isRecord(rootError.metadata) ? rootError.metadata : null;
    return {
      content: '',
      model,
      hasReasoning: false,
      error: {
        message: rootError.message,
        ...(typeof rootError.code === 'string' || typeof rootError.code === 'number'
          ? { code: String(rootError.code) }
          : {}),
        ...(metadata && typeof metadata.provider_name === 'string'
          ? { provider: metadata.provider_name }
          : {}),
      },
    };
  }

  const choices = value.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    return { content: '', model, hasReasoning: false };
  }

  const first = choices[0];
  if (!isRecord(first)) return { content: '', model, hasReasoning: false };

  const finishReason = typeof first.finish_reason === 'string' ? first.finish_reason : undefined;
  const choiceError = first.error;
  if (isRecord(choiceError)) {
    const metadata = isRecord(choiceError.metadata) ? choiceError.metadata : null;
    return {
      content: '',
      model,
      finishReason,
      hasReasoning: false,
      error: {
        message:
          typeof choiceError.message === 'string'
            ? choiceError.message
            : 'Провайдер вернул ошибку внутри ответа.',
        ...(typeof choiceError.code === 'string' || typeof choiceError.code === 'number'
          ? { code: String(choiceError.code) }
          : {}),
        ...(metadata && typeof metadata.provider_name === 'string'
          ? { provider: metadata.provider_name }
          : {}),
      },
    };
  }

  const message = isRecord(first.message) ? first.message : null;
  const content = contentFromMessage(message) || (typeof first.text === 'string' ? first.text : '');
  const hasReasoning = Boolean(
    message && typeof message.reasoning === 'string' && message.reasoning.trim(),
  );

  return { content, model, finishReason, hasReasoning };
}

function emptyResponseMessage(completion: ParsedCompletion): string {
  if (completion.finishReason === 'length') {
    return 'Модель обрезала ответ по лимиту токенов. Повторите запрос или выберите другую модель.';
  }
  if (completion.finishReason === 'content_filter') {
    return 'Модель отклонила запрос из-за фильтра содержимого. Переформулируйте тему курса.';
  }
  if (completion.hasReasoning) {
    return 'Модель вернула только рассуждения без текста ответа. Попробуйте другую модель.';
  }
  return 'Модель вернула пустой ответ. Повторите запрос или выберите другую модель.';
}

export const DEFAULT_TIMEOUT_MS = 120_000;

interface TimeoutGuard {
  signal: AbortSignal;
  didTimeout: () => boolean;
  cleanup: () => void;
}

function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): TimeoutGuard {
  const controller = new AbortController();
  let timedOut = false;

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', forwardAbort);
    },
  };
}

function timeoutError(timeoutMs: number): OpenRouterError {
  const seconds = Math.round(timeoutMs / 1000);
  return new OpenRouterError(
    0,
    `Модель не ответила за ${seconds} с. Попробуйте другую модель или повторите запрос позже.`,
  );
}

export async function openRouterChat(
  apiKey: string,
  options: ChatOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<ChatResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey.trim()}`,
  };

  if (typeof window !== 'undefined') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'Coursewright';
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const guard = withTimeout(options.signal, timeoutMs);

  try {
    let response: Response;
    try {
      response = await fetchImpl(OPENROUTER_URL, {
        method: 'POST',
        signal: guard.signal,
        headers,
        body: JSON.stringify({
          model: options.model,
          messages: options.messages,
          temperature: options.temperature ?? 0.4,
          max_tokens: options.maxTokens ?? 4096,
        }),
      });
    } catch (error) {
      if (guard.didTimeout()) throw timeoutError(timeoutMs);
      if ((error as Error).name === 'AbortError') throw error;
      throw new OpenRouterError(
        0,
        'Не удалось связаться с OpenRouter. Проверьте интернет, VPN или блокировку запросов браузером.',
      );
    }

    if (!response.ok) throw await responseError(response);

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (guard.didTimeout()) throw timeoutError(timeoutMs);
      if ((error as Error).name === 'AbortError') throw error;
      throw new OpenRouterError(response.status, 'OpenRouter вернул ответ, который не является JSON.');
    }

    const completion = parseCompletion(payload);

    if (completion.error) {
      throw new OpenRouterError(
        response.status,
        completion.error.message,
        retryAfterSeconds(response),
        {
          provider: completion.error.provider ?? null,
          code: completion.error.code ?? null,
          retryable: true,
        },
      );
    }

    if (!completion.content.trim()) {
      throw new OpenRouterError(response.status, emptyResponseMessage(completion), null, {
        retryable: true,
      });
    }

    return { content: completion.content, model: completion.model };
  } finally {
    guard.cleanup();
  }
}
