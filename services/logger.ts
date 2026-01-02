import { ENV, LogLevel } from './env';

type ErrorPayload = {
  name?: string;
  message: string;
  stack?: string;
};

type LogPayload = {
  level: LogLevel;
  message: string;
  context?: string;
  error?: ErrorPayload;
  meta?: Record<string, unknown>;
  timestamp: string;
  mode: string;
};

const levelWeight: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const shouldLog = (level: LogLevel) => levelWeight[level] >= levelWeight[ENV.LOG_LEVEL];

const serializeError = (error: unknown): ErrorPayload | undefined => {
  if (!error) return undefined;
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { message: String(error) };
};

const logToConsole = (payload: LogPayload) => {
  const label = `[${payload.level.toUpperCase()}] ${payload.message}`;
  const method = payload.level === 'error' ? 'error' : payload.level === 'warn' ? 'warn' : 'log';
  const consoleMethod = console[method as 'log' | 'warn' | 'error'] || console.log;
  // eslint-disable-next-line no-console
  consoleMethod(label, payload);
};

const sendRemote = (payload: LogPayload) => {
  if (!ENV.LOG_ENDPOINT) return;
  try {
    void fetch(ENV.LOG_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (_err) {
    // Ignore remote logging failures
  }
};

const log = (level: LogLevel, message: string, options?: { context?: string; error?: unknown; meta?: Record<string, unknown> }) => {
  const payload: LogPayload = {
    level,
    message,
    context: options?.context,
    error: serializeError(options?.error),
    meta: options?.meta,
    timestamp: new Date().toISOString(),
    mode: ENV.MODE,
  };

  if (shouldLog(level)) {
    logToConsole(payload);
  }
  sendRemote(payload);
};

export const logInfo = (message: string, meta?: Record<string, unknown>) => {
  log('info', message, { meta });
};

export const logWarn = (message: string, meta?: Record<string, unknown>) => {
  log('warn', message, { meta });
};

export const logError = (context: string, error: unknown, meta?: Record<string, unknown>) => {
  log('error', context, { error, meta });
};
