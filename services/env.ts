export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

type EnvShape = {
  VITE_API_BASE_URL?: string;
  VITE_AI_BASE_URL?: string;
  VITE_DISABLE_AI?: string;
  VITE_LOG_LEVEL?: LogLevel;
  VITE_LOG_ENDPOINT?: string;
  VITE_ENABLE_ERROR_TOASTS?: string;
  MODE: string;
  DEV: boolean;
};

const env = import.meta.env as EnvShape;

const normalizeUrl = (value?: string) => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.replace(/\/$/, '');
};

const toBool = (value?: string) => {
  if (!value) return false;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
};

export const ENV = {
  API_BASE_URL: normalizeUrl(env.VITE_API_BASE_URL),
  AI_BASE_URL: normalizeUrl(env.VITE_AI_BASE_URL),
  DISABLE_AI: toBool(env.VITE_DISABLE_AI),
  LOG_LEVEL: (env.VITE_LOG_LEVEL as LogLevel | undefined) ?? (env.DEV ? 'debug' : 'info'),
  LOG_ENDPOINT: normalizeUrl(env.VITE_LOG_ENDPOINT),
  ENABLE_ERROR_TOASTS: env.VITE_ENABLE_ERROR_TOASTS === 'true',
  MODE: env.MODE,
  DEV: env.DEV,
};

export const getApiBaseUrl = () => ENV.API_BASE_URL;
export const getAiBaseUrl = () => {
  if (ENV.DISABLE_AI) return undefined;
  return ENV.AI_BASE_URL || ENV.API_BASE_URL || '/api';
};
