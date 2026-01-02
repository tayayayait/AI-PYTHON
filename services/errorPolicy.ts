import { logError } from './logger';

export type ErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'SERVER'
  | 'UNKNOWN';

export type AppError = Error & {
  code: ErrorCode;
  status?: number;
  context?: string;
  details?: unknown;
  userMessage?: string;
};

const NETWORK_ERROR_REGEX = /failed to fetch|networkerror|network request failed|load failed|err_network/i;
const TIMEOUT_ERROR_REGEX = /timeout|timed out|aborterror/i;

const DEFAULT_USER_MESSAGES: Record<ErrorCode, string> = {
  NETWORK: '네트워크 연결이 불안정합니다. 잠시 후 다시 시도해주세요.',
  TIMEOUT: '요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.',
  UNAUTHORIZED: '로그인이 필요합니다. 다시 로그인해주세요.',
  FORBIDDEN: '권한이 없습니다. 관리자에게 문의해주세요.',
  NOT_FOUND: '요청한 데이터를 찾을 수 없습니다.',
  BAD_REQUEST: '요청 형식이 올바르지 않습니다.',
  CONFLICT: '이미 처리된 요청입니다. 최신 상태를 확인해주세요.',
  RATE_LIMIT: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
  SERVER: '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  UNKNOWN: '알 수 없는 오류가 발생했습니다.',
};

const statusToCode = (status?: number): ErrorCode => {
  if (!status) return 'UNKNOWN';
  if (status === 400) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMIT';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
};

const isNetworkError = (error: unknown) => {
  if (!(error instanceof Error)) return false;
  return NETWORK_ERROR_REGEX.test(error.message);
};

const isTimeoutError = (error: unknown) => {
  if (!(error instanceof Error)) return false;
  return TIMEOUT_ERROR_REGEX.test(error.message);
};

export const isAppError = (error: unknown): error is AppError => {
  if (!error || typeof error !== 'object') return false;
  return 'code' in error;
};

export const createAppError = (options: {
  message: string;
  code?: ErrorCode;
  status?: number;
  context?: string;
  details?: unknown;
  userMessage?: string;
  cause?: unknown;
}) => {
  const error = new Error(options.message) as AppError;
  error.name = 'AppError';
  error.code = options.code ?? 'UNKNOWN';
  error.status = options.status;
  error.context = options.context;
  error.details = options.details;
  error.userMessage = options.userMessage;
  if (options.cause) {
    (error as Error & { cause?: unknown }).cause = options.cause;
  }
  return error;
};

const readResponsePayload = async (response: Response) => {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch (_err) {
    return text;
  }
};

export const createHttpError = async (response: Response, context?: string) => {
  const details = await readResponsePayload(response);
  const payloadMessage =
    typeof details === 'object' && details && 'message' in details ? String(details.message) : undefined;
  const code = statusToCode(response.status);
  const userMessage =
    typeof details === 'object' && details && 'userMessage' in details
      ? String(details.userMessage)
      : DEFAULT_USER_MESSAGES[code];

  return createAppError({
    message: payloadMessage || response.statusText || 'HTTP Error',
    status: response.status,
    code,
    context,
    details,
    userMessage,
  });
};

export const createNetworkError = (error: unknown, context?: string) => {
  const code = isTimeoutError(error) ? 'TIMEOUT' : 'NETWORK';
  return createAppError({
    message: error instanceof Error ? error.message : 'Network Error',
    code,
    context,
    userMessage: DEFAULT_USER_MESSAGES[code],
    cause: error,
  });
};

export const getUserMessage = (error: unknown, fallback: string) => {
  if (isAppError(error) && error.userMessage) {
    return error.userMessage;
  }
  if (isNetworkError(error)) {
    return DEFAULT_USER_MESSAGES.NETWORK;
  }
  if (isTimeoutError(error)) {
    return DEFAULT_USER_MESSAGES.TIMEOUT;
  }
  if (isAppError(error)) {
    return DEFAULT_USER_MESSAGES[error.code] ?? fallback;
  }
  return fallback;
};

export const handleError = (context: string, error: unknown, fallback: string) => {
  logError(context, error);
  return getUserMessage(error, fallback);
};
