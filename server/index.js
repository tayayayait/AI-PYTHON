import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local', override: true });

const apiKey = process.env.CHATGPTAPIKEY || process.env.OPENAI_API_KEY || process.env.API_KEY;
const model = process.env.CHATGPT_MODEL || process.env.OPENAI_MODEL || process.env.GEMINI_MODEL || 'gpt-4o-mini';
const openAiBaseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const auditLog = [];

const fallbackResult = (_context) => ({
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
  generatedAt: new Date().toISOString(),
});

const normalizeAiResult = (raw, fallback) => {
  return {
    summary: raw.summary || fallback.summary,
    riskAssessment: raw.riskAssessment || fallback.riskAssessment,
    recommendations: Array.isArray(raw.recommendations) ? raw.recommendations : fallback.recommendations,
    evidence: Array.isArray(raw.evidence) ? raw.evidence : fallback.evidence,
    confidence: {
      score: typeof raw.confidence?.score === 'number' ? raw.confidence.score : fallback.confidence.score,
      cautions: Array.isArray(raw.confidence?.cautions) ? raw.confidence.cautions : fallback.confidence.cautions,
    },
    generatedAt: raw.generatedAt || new Date().toISOString(),
  };
};

const coerceRole = (role) => {
  if (role === 'assistant' || role === 'model') return 'assistant';
  if (role === 'system') return 'system';
  return 'user';
};

const callOpenAI = async ({ messages, responseFormat }) => {
  if (!apiKey) throw new Error('Missing API key');
  const payload = {
    model,
    messages,
    temperature: 0.2,
  };
  if (responseFormat) {
    payload.response_format = responseFormat;
  }

  const response = await fetch(`${openAiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || 'OpenAI request failed';
    throw new Error(message);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI response was empty');
  }
  return content;
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiReady: Boolean(apiKey) });
});

app.post('/api/ai/case-analysis', async (req, res) => {
  const { context } = req.body || {};
  if (!context) {
    return res.status(400).json({ error: 'context is required' });
  }

  const fallback = fallbackResult(context);

  if (!apiKey) {
    return res.json(fallback);
  }

  try {
    const system = `당신은 이민 케이스 매니저입니다. 아래 케이스 맥락을 분석해 JSON 형식으로 답변하세요.

요구 형식:
{
  "summary": "요약 (3문장 이내)",
  "riskAssessment": "위험 평가 및 사유",
  "recommendations": ["다음 조치 1", "다음 조치 2"],
  "evidence": [
    { "id": "ev-1", "title": "근거 제목", "detail": "근거 내용", "source": "출처" }
  ],
  "confidence": { "score": 0-100, "cautions": ["주의 사항"] }
}

모든 값은 한국어로 작성하세요.`;

    const text = await callOpenAI({
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `케이스 맥락:\n${context}` },
      ],
      responseFormat: { type: 'json_object' },
    });

    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch (_error) {
      parsed = {};
    }

    const result = normalizeAiResult(parsed, fallback);
    result.generatedAt = new Date().toISOString();
    return res.json(result);
  } catch (error) {
    console.error('[ai-proxy] case-analysis failed', error);
    return res.json(fallback);
  }
});

app.post('/api/ai/chat', async (req, res) => {
  const { message, history } = req.body || {};
  if (!message) {
    return res.status(400).json({ error: 'message is required' });
  }

  if (!apiKey) {
    return res.json({ reply: '현재 AI는 데모 모드입니다. 관리자에게 문의해주세요.' });
  }

  try {
    const normalizedHistory = Array.isArray(history)
      ? history.map((item) => ({
          role: coerceRole(item?.role),
          content: item?.content || '',
        }))
      : [];

    const system = `당신은 이민 서비스의 친절한 고객 상담원입니다.
전문적이고 간결하며 공감하는 태도로 한국어로 답변하세요.`;

    const text = await callOpenAI({
      messages: [
        { role: 'system', content: system },
        ...normalizedHistory,
        { role: 'user', content: message },
      ],
    });

    return res.json({ reply: text.trim() || '죄송합니다. 응답을 생성하지 못했습니다.' });
  } catch (error) {
    console.error('[ai-proxy] chat failed', error);
    return res.json({ reply: '죄송합니다. 응답을 생성하지 못했습니다.' });
  }
});

app.post('/api/ai/ocr-correction', async (req, res) => {
  const { value, label } = req.body || {};
  if (!value || !label) {
    return res.status(400).json({ error: 'value and label are required' });
  }

  if (!apiKey) {
    return res.json({ corrected: value });
  }

  try {
    const prompt = `"${label}" 필드의 OCR 결과를 교정하세요. 값이 정확하면 그대로 반환하세요.\n\n텍스트: ${value}`;
    const text = await callOpenAI({
      messages: [
        {
          role: 'system',
          content: '당신은 OCR 교정 도우미입니다. 결과는 교정된 텍스트만 반환하세요.',
        },
        { role: 'user', content: prompt },
      ],
    });

    return res.json({ corrected: text.trim() || value });
  } catch (error) {
    console.error('[ai-proxy] ocr failed', error);
    return res.json({ corrected: value });
  }
});

app.post('/api/audit/ai-action', (req, res) => {
  const { caseId, action, actor, summaryBefore, summaryAfter, note } = req.body || {};
  if (!caseId || !action || !actor) {
    return res.status(400).json({ error: 'caseId, action, actor are required' });
  }

  const entry = {
    id: `log-${auditLog.length + 1}`,
    caseId,
    action,
    actor,
    summaryBefore,
    summaryAfter,
    note,
    timestamp: new Date().toISOString(),
  };

  auditLog.push(entry);
  return res.json({ ok: true, entry });
});

app.get('/api/audit/ai-action', (_req, res) => {
  res.json(auditLog);
});

const port = Number(process.env.PORT || 5050);
app.listen(port, () => {
  console.log(`[ai-proxy] listening on http://localhost:${port}`);
});
