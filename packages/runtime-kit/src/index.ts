export type Logger = {
  info(message: string, payload?: unknown): void;
  warn(message: string, payload?: unknown): void;
  error(message: string, payload?: unknown): void;
};

export function createLogger(scope: string): Logger {
  return {
    info(message, payload) {
      console.log(`[${scope}] ${message}`, payload ?? '');
    },
    warn(message, payload) {
      console.warn(`[${scope}] ${message}`, payload ?? '');
    },
    error(message, payload) {
      console.error(`[${scope}] ${message}`, payload ?? '');
    },
  };
}

export function createId(prefix: string): string {
  const seed = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${seed}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

