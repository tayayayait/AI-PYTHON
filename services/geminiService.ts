import { AIResult } from '../types';
import { getAiBaseUrl } from './env';
import { logError } from './logger';

const aiBaseUrl = getAiBaseUrl();
const resolvedBaseUrl = aiBaseUrl ? aiBaseUrl.replace(/\/$/, '') : undefined;

const fallbackAnalysis: AIResult = {
  summary: '현재 AI 분석을 수행할 수 없습니다. 핵심 서류 제출 여부를 확인해주세요.',
  riskAssessment: '중간 위험. 증빙 서류 확인이 필요합니다.',
  recommendations: ['추가 서류 요청', '인터뷰 일정 확인'],
  evidence: [
    {
      id: 'ev-fallback-1',
      title: '서류 확인 필요',
      detail: '핵심 서류 제출 여부를 확인하세요.',
      source: '시스템',
    },
  ],
  confidence: {
    score: 60,
    cautions: ['AI 결과가 최신이 아닐 수 있습니다.'],
  },
  generatedAt: '방금 전',
};

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  if (!resolvedBaseUrl) {
    throw new Error('AI disabled');
  }
  const response = await fetch(`${resolvedBaseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    logError('ai.request', new Error('AI 요청 실패'), { path, status: response.status });
    throw new Error('AI 요청 실패');
  }
  return response.json() as Promise<T>;
}

export const generateCaseAnalysis = async (caseContext: string): Promise<AIResult> => {
  try {
    if (!resolvedBaseUrl) return fallbackAnalysis;
    return await postJson<AIResult>('/ai/case-analysis', { context: caseContext });
  } catch (error) {
    logError('ai.caseAnalysis', error);
    return fallbackAnalysis;
  }
};

export const chatWithAI = async (history: { role: string; content: string }[], message: string) => {
  try {
    if (!resolvedBaseUrl) {
      return '현재 AI는 데모 모드입니다. 관리자에게 문의해주세요.';
    }
    const data = await postJson<{ reply: string }>('/ai/chat', { history, message });
    return data.reply;
  } catch (error) {
    logError('ai.chat', error);
    return '죄송합니다. 현재 응답을 생성할 수 없습니다.';
  }
};

export const correctOCR = async (ocrText: string, fieldLabel: string) => {
  try {
    if (!resolvedBaseUrl) return ocrText;
    const data = await postJson<{ corrected: string }>('/ai/ocr-correction', {
      value: ocrText,
      label: fieldLabel,
    });
    return data.corrected || ocrText;
  } catch (error) {
    logError('ai.ocrCorrection', error);
    return ocrText;
  }
};
