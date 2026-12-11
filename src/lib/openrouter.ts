export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const DEFAULT_OPENROUTER_MODEL = 'google/gemini-2.0-flash-exp:free';

export const FREE_MODEL_SUGGESTIONS = [
  DEFAULT_OPENROUTER_MODEL,
  'google/gemma-3-27b-it:free',
  'meta-llama/llama-3.3-70b-instruct:free',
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

  constructor(
    status: number,
    message: string,
    retryAfter: number | null = null,
    details: { provider?: string | null; code?: string | null } = {},
  ) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
    this.retryAfter = retryAfter;
    this.provider = details.provider ?? null;
    this.code = details.code ?? null;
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

function contentFromResponse(value: unknown): string {
  if (typeof value !== 'object' || value === null || !('choices' in value)) return '';
  const choices = value.choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const first = choices[0];
  if (typeof first !== 'object' || first === null || !('message' in first)) return '';
  const message = first.message;
  if (typeof message !== 'object' || message === null || !('content' in message)) return '';
  return typeof message.content === 'string' ? message.content : '';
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

  let response: Response;
  try {
    response = await fetchImpl(OPENROUTER_URL, {
      method: 'POST',
      signal: options.signal,
      headers,
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 4096,
      }),
    });
  } catch (error) {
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
  } catch {
    throw new OpenRouterError(response.status, 'OpenRouter вернул ответ, который не является JSON.');
  }

  const content = contentFromResponse(payload);
  if (!content.trim()) {
    throw new OpenRouterError(response.status, 'Модель вернула пустой ответ. Попробуйте другую модель.');
  }

  const model =
    typeof payload === 'object' &&
    payload !== null &&
    'model' in payload &&
    typeof payload.model === 'string'
      ? payload.model
      : undefined;

  return { content, model };
}
