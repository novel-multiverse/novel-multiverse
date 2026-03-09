export type ModelProvider = 'openai' | 'gemini' | 'deepseek' | 'anthropic' | 'custom' | string;

export type AIConfig = {
  provider: ModelProvider;
  model: string;
  apiKey?: string;
  baseUrl?: string;
};

export type AICallPhase =
  | 'planning'
  | 'drafting'
  | 'selfReview'
  | 'summary'
  | 'characterState'
  | 'plotGraph'
  | 'timeline'
  | 'outline'
  | 'other';

export type AICallTrace = {
  phase: AICallPhase;
  provider: string;
  model: string;
  durationMs: number;
  estimatedPromptTokens: number;
  estimatedOutputTokens: number;
  stopReason?: string;
  error?: string;
  retryAttempt: number;
  maxTokensUsed?: number;
};

export class AICallTracer {
  readonly traces: AICallTrace[] = [];

  record(trace: AICallTrace): void {
    this.traces.push(trace);
  }

  get totalDurationMs(): number {
    return this.traces.reduce((sum, trace) => sum + trace.durationMs, 0);
  }

  get callCount(): number {
    return this.traces.length;
  }

  toJSON(): AICallTrace[] {
    return [...this.traces];
  }
}

export type AICallOptions = {
  tracer?: AICallTracer;
  phase?: AICallPhase;
  timeoutMs?: number;
  maxRetries?: number;
};

export type TextGenerationRequest = {
  system?: string;
  prompt: string;
  temperature?: number;
  maxTokens?: number;
};

export type TextGenerationResult = {
  text: string;
  provider: ModelProvider;
  model: string;
};

export interface TextGenerationAdapter {
  generateText(request: TextGenerationRequest, callOptions?: AICallOptions): Promise<TextGenerationResult>;
}

export type ProviderProtocol = 'openai' | 'gemini' | 'anthropic';

export type ProviderPreset = {
  id: string;
  label: string;
  protocol: ProviderProtocol;
  defaultBaseUrl?: string;
  aliases?: string[];
  isCustom?: boolean;
  color?: string;
};

export type ErrorType =
  | 'rate_limit'
  | 'server_error'
  | 'timeout'
  | 'auth_error'
  | 'invalid_request'
  | 'truncated'
  | 'unknown';

export type FallbackConfig = {
  primary: AIConfig;
  fallback?: AIConfig[];
  switchConditions?: ErrorType[];
};

const PRESETS: ProviderPreset[] = [
  { id: 'openai', label: 'OpenAI', protocol: 'openai', defaultBaseUrl: 'https://api.openai.com/v1', color: '#10a37f' },
  { id: 'anthropic', label: 'Anthropic', protocol: 'anthropic', defaultBaseUrl: 'https://api.anthropic.com', color: '#d97757' },
  { id: 'gemini', label: 'Google Gemini', protocol: 'gemini', defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta', color: '#4285f4' },
  { id: 'deepseek', label: 'DeepSeek', protocol: 'openai', defaultBaseUrl: 'https://api.deepseek.com/v1', color: '#4d6bfe' },
  { id: 'zai', label: 'Zhipu GLM (zAI)', protocol: 'openai', defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4', aliases: ['zhipu', 'glm', 'bigmodel', 'z-ai'], color: '#3b5ccc' },
  { id: 'moonshot', label: 'Moonshot (Kimi)', protocol: 'openai', defaultBaseUrl: 'https://api.moonshot.cn/v1', aliases: ['kimi'], color: '#000000' },
  { id: 'qwen', label: 'Qwen / DashScope', protocol: 'openai', defaultBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', aliases: ['dashscope', 'aliyun', 'bailian'], color: '#615ced' },
  { id: 'openrouter', label: 'OpenRouter', protocol: 'openai', defaultBaseUrl: 'https://openrouter.ai/api/v1', color: '#6466f1' },
  { id: 'groq', label: 'Groq', protocol: 'openai', defaultBaseUrl: 'https://api.groq.com/openai/v1', color: '#f55036' },
  { id: 'xai', label: 'xAI', protocol: 'openai', defaultBaseUrl: 'https://api.x.ai/v1', aliases: ['grok'], color: '#000000' },
  { id: 'together', label: 'Together AI', protocol: 'openai', defaultBaseUrl: 'https://api.together.xyz/v1', color: '#0f6fff' },
  { id: 'siliconflow', label: 'SiliconFlow', protocol: 'openai', defaultBaseUrl: 'https://api.siliconflow.cn/v1', color: '#7c3aed' },
  { id: 'mistral', label: 'Mistral', protocol: 'openai', defaultBaseUrl: 'https://api.mistral.ai/v1', color: '#ff7000' },
  { id: 'fireworks', label: 'Fireworks AI', protocol: 'openai', defaultBaseUrl: 'https://api.fireworks.ai/inference/v1', color: '#e25822' },
  { id: 'custom', label: 'Custom (OpenAI-compatible)', protocol: 'openai', isCustom: true, color: '#6b7280' },
];

const BASE_URL_HINTS: Array<{ pattern: RegExp; providerId: string }> = [
  { pattern: /open\.bigmodel\.cn|api\.z\.ai/i, providerId: 'zai' },
  { pattern: /api\.deepseek\.com/i, providerId: 'deepseek' },
  { pattern: /generativelanguage\.googleapis\.com/i, providerId: 'gemini' },
  { pattern: /api\.anthropic\.com/i, providerId: 'anthropic' },
  { pattern: /openrouter\.ai/i, providerId: 'openrouter' },
  { pattern: /api\.moonshot\.cn/i, providerId: 'moonshot' },
  { pattern: /dashscope\.aliyuncs\.com/i, providerId: 'qwen' },
  { pattern: /api\.groq\.com/i, providerId: 'groq' },
  { pattern: /api\.x\.ai/i, providerId: 'xai' },
  { pattern: /api\.together\.xyz/i, providerId: 'together' },
  { pattern: /api\.siliconflow\.cn/i, providerId: 'siliconflow' },
  { pattern: /api\.mistral\.ai/i, providerId: 'mistral' },
  { pattern: /api\.fireworks\.ai/i, providerId: 'fireworks' },
];

const PRESET_BY_ID = new Map<string, ProviderPreset>();
const ALIAS_TO_ID = new Map<string, string>();

for (const preset of PRESETS) {
  PRESET_BY_ID.set(preset.id, preset);
  ALIAS_TO_ID.set(preset.id, preset.id);
  for (const alias of preset.aliases ?? []) {
    ALIAS_TO_ID.set(alias, preset.id);
  }
}

export function estimateTokenCount(text: string | undefined): number {
  if (!text) {
    return 0;
  }
  return Math.ceil(text.length / 2);
}

function sanitizeProvider(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

export function normalizeProviderId(provider?: string): string {
  const raw = (provider || '').trim();
  if (!raw) return 'custom';
  const candidate = sanitizeProvider(raw);
  return ALIAS_TO_ID.get(candidate) || candidate;
}

export function detectProviderByBaseUrl(baseUrl?: string): string | null {
  if (!baseUrl) return null;
  for (const hint of BASE_URL_HINTS) {
    if (hint.pattern.test(baseUrl)) {
      return hint.providerId;
    }
  }
  return null;
}

export function getProviderPreset(provider?: string): ProviderPreset | null {
  const normalized = normalizeProviderId(provider);
  return PRESET_BY_ID.get(normalized) || null;
}

export function normalizeGeminiBaseUrl(baseUrl?: string): string | undefined {
  const raw = String(baseUrl || '').trim();
  if (!raw) return undefined;

  let normalized = raw.replace(/\/+$/, '');
  normalized = normalized.replace(/\/models(?:\/.*)?$/i, '');

  if (!/generativelanguage\.googleapis\.com/i.test(normalized)) {
    return normalized;
  }

  if (/\/v\d+(?:beta|alpha)?$/i.test(normalized)) {
    return normalized;
  }

  return `${normalized}/v1beta`;
}

export function classifyError(error: Error): ErrorType {
  const message = error.message.toLowerCase();

  if (message.includes('输出被截断') || message.includes('truncated') || message.includes('stopreason=length')) {
    return 'truncated';
  }
  if (message.includes('quota') || message.includes('429') || message.includes('rate')) {
    return 'rate_limit';
  }
  if (message.includes('500') || message.includes('502') || message.includes('503') || message.includes('server')) {
    return 'server_error';
  }
  if (
    message.includes('timeout')
    || message.includes('timed out')
    || message.includes('aborted')
    || error.name === 'AbortError'
    || error.name === 'TimeoutError'
  ) {
    return 'timeout';
  }
  if (message.includes('401') || message.includes('403') || message.includes('unauthorized') || message.includes('invalid api key')) {
    return 'auth_error';
  }
  if (message.includes('404') || message.includes('not found')) {
    return 'invalid_request';
  }
  if (message.includes('400') || message.includes('invalid')) {
    return 'invalid_request';
  }
  return 'unknown';
}

export function isRetryableError(errorType: ErrorType): boolean {
  return ['rate_limit', 'server_error', 'timeout', 'truncated', 'unknown'].includes(errorType);
}

export function getRetryDelay(errorType: ErrorType, attempt: number): number {
  if (errorType === 'truncated') {
    return 0;
  }
  if (errorType === 'rate_limit') {
    return 3000 * Math.pow(2, attempt);
  }
  if (errorType === 'server_error') {
    return 3000 * (attempt + 1);
  }
  return 2000 * (attempt + 1);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runWithRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      const errorType = classifyError(lastError);
      if (!isRetryableError(errorType)) {
        throw lastError;
      }
      await sleep(getRetryDelay(errorType, attempt));
    }
  }

  throw new Error(`Failed after ${maxRetries} retries: ${lastError?.message}`);
}

export async function runWithFallback<T>(
  configs: FallbackConfig,
  operation: (config: AIConfig) => Promise<T>,
  maxRetriesPerProvider = 2,
): Promise<T> {
  const allConfigs = [configs.primary, ...(configs.fallback ?? [])];
  const switchConditions = configs.switchConditions ?? ['rate_limit', 'server_error', 'timeout'];
  let lastError: Error | undefined;

  for (const [index, config] of allConfigs.entries()) {
    const isLastConfig = index === allConfigs.length - 1;

    for (let attempt = 0; attempt < maxRetriesPerProvider; attempt += 1) {
      try {
        return await operation(config);
      } catch (error) {
        lastError = error as Error;
        const errorType = classifyError(lastError);
        if (!isRetryableError(errorType)) {
          if (isLastConfig) {
            throw lastError;
          }
          break;
        }
        if (attempt === maxRetriesPerProvider - 1 && switchConditions.includes(errorType) && !isLastConfig) {
          break;
        }
        await sleep(getRetryDelay(errorType, attempt));
      }
    }
  }

  throw new Error(`All providers failed. Last error: ${lastError?.message}`);
}

function getProtocol(config: AIConfig): ProviderProtocol {
  const detected = detectProviderByBaseUrl(config.baseUrl);
  const preset = getProviderPreset(detected || config.provider);
  return preset?.protocol ?? 'openai';
}

function getBaseUrl(config: AIConfig): string {
  const detected = detectProviderByBaseUrl(config.baseUrl);
  const preset = getProviderPreset(detected || config.provider);
  const protocol = preset?.protocol ?? getProtocol(config);

  if (protocol === 'gemini') {
    return normalizeGeminiBaseUrl(config.baseUrl || preset?.defaultBaseUrl) || 'https://generativelanguage.googleapis.com/v1beta';
  }

  return config.baseUrl || preset?.defaultBaseUrl || 'https://api.openai.com/v1';
}

function getTextFromOpenAIResponse(data: any): string {
  return String(
    data?.choices?.[0]?.message?.content
      ?? data?.choices?.[0]?.text
      ?? '',
  ).trim();
}

function getTextFromGeminiResponse(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    return '';
  }
  return parts
    .map((part: any) => typeof part?.text === 'string' ? part.text : '')
    .join('')
    .trim();
}

function getTextFromAnthropicResponse(data: any): string {
  const content = data?.content;
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part: any) => typeof part?.text === 'string' ? part.text : '')
    .join('')
    .trim();
}

async function performTextGeneration(
  config: AIConfig,
  request: TextGenerationRequest,
): Promise<TextGenerationResult> {
  const protocol = getProtocol(config);
  const baseUrl = getBaseUrl(config);
  const apiKey = config.apiKey;

  if (!apiKey) {
    throw new Error(`Missing API key for ${config.provider}/${config.model}`);
  }

  const startedAt = Date.now();
  let response: Response;

  if (protocol === 'gemini') {
    const url = `${baseUrl}/models/${config.model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: request.system
          ? {
              parts: [{ text: request.system }],
            }
          : undefined,
        contents: [
          {
            role: 'user',
            parts: [{ text: request.prompt }],
          },
        ],
        generationConfig: {
          temperature: request.temperature ?? 0.7,
          maxOutputTokens: request.maxTokens ?? 1200,
        },
      }),
    });
  } else if (protocol === 'anthropic') {
    response = await fetch(`${baseUrl.replace(/\/+$/, '')}/v1/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model,
        system: request.system,
        max_tokens: request.maxTokens ?? 1200,
        temperature: request.temperature ?? 0.7,
        messages: [
          {
            role: 'user',
            content: request.prompt,
          },
        ],
      }),
    });
  } else {
    response = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? 1200,
        messages: [
          ...(request.system ? [{ role: 'system', content: request.system }] : []),
          { role: 'user', content: request.prompt },
        ],
      }),
    });
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      `${config.provider}/${config.model} request failed with ${response.status}: ${JSON.stringify(data)}`,
    );
  }

  let text = '';
  if (protocol === 'gemini') {
    text = getTextFromGeminiResponse(data);
  } else if (protocol === 'anthropic') {
    text = getTextFromAnthropicResponse(data);
  } else {
    text = getTextFromOpenAIResponse(data);
  }

  if (!text) {
    throw new Error(`Empty text response from ${config.provider}/${config.model} after ${Date.now() - startedAt}ms`);
  }

  return {
    text,
    provider: config.provider,
    model: config.model,
  };
}

export async function generateTextWithRetry(
  config: AIConfig,
  request: TextGenerationRequest,
  maxRetries = 3,
  callOptions?: AICallOptions,
): Promise<TextGenerationResult> {
  const retryLimit = callOptions?.maxRetries ?? maxRetries;

  return runWithRetry(async () => {
    const startedAt = Date.now();
    try {
      const result = await performTextGeneration(config, request);
      callOptions?.tracer?.record({
        phase: callOptions.phase ?? 'other',
        provider: config.provider,
        model: config.model,
        durationMs: Date.now() - startedAt,
        estimatedPromptTokens: estimateTokenCount(request.system) + estimateTokenCount(request.prompt),
        estimatedOutputTokens: estimateTokenCount(result.text),
        retryAttempt: 0,
        maxTokensUsed: request.maxTokens,
      });
      return result;
    } catch (error) {
      callOptions?.tracer?.record({
        phase: callOptions.phase ?? 'other',
        provider: config.provider,
        model: config.model,
        durationMs: Date.now() - startedAt,
        estimatedPromptTokens: estimateTokenCount(request.system) + estimateTokenCount(request.prompt),
        estimatedOutputTokens: 0,
        error: (error as Error).message,
        retryAttempt: 0,
        maxTokensUsed: request.maxTokens,
      });
      throw error;
    }
  }, retryLimit);
}

export async function generateTextWithFallback(
  configs: FallbackConfig,
  request: TextGenerationRequest,
  maxRetriesPerProvider = 2,
  callOptions?: AICallOptions,
): Promise<TextGenerationResult> {
  return runWithFallback(
    configs,
    (config) => generateTextWithRetry(config, request, maxRetriesPerProvider, callOptions),
    maxRetriesPerProvider,
  );
}

export function readPrimaryAIConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AIConfig | null {
  const provider = env.NMV_AI_PROVIDER;
  const model = env.NMV_AI_MODEL;
  const apiKey = env.NMV_AI_API_KEY;
  const baseUrl = env.NMV_AI_BASE_URL;

  if (!provider || !model || !apiKey) {
    return null;
  }

  return {
    provider,
    model,
    apiKey,
    baseUrl: baseUrl || undefined,
  };
}
