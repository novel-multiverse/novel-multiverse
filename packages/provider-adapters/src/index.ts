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

export function estimateTokenCount(text: string | undefined): number {
  if (!text) {
    return 0;
  }
  return Math.ceil(text.length / 2);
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
