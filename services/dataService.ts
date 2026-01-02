import {
  AIResult,
  AiAlert,
  AnalyticsKPI,
  AiActionLog,
  CaseDetailData,
  CaseSummary,
  CaseSummaryPage,
  CaseSummaryQuery,
  CaseStatus,
  ChatMessage,
  ChartPoint,
  CustomerStatusData,
  EmailThreadItem,
  EvidenceItem,
  KPI,
  OCRReviewData,
  OCRField,
  StageDistribution,
  CaseSourceChat,
  CallSummary,
} from '../types';
import { chatWithAI, correctOCR, generateCaseAnalysis } from './geminiService';
import { getAiBaseUrl, getApiBaseUrl } from './env';
import { logError } from './logger';
import { createAppError, createHttpError, createNetworkError } from './errorPolicy';

const apiBaseUrl = getApiBaseUrl();
const aiBaseUrl = getAiBaseUrl();

const API_ROUTES = {
  cases: '/cases',
  caseDetail: (caseId: string) => `/cases/${caseId}`,
  caseAssignees: '/cases/assignees',
  caseOcr: (caseId: string) => `/cases/${caseId}/ocr`,
  caseStatus: (caseId: string) => `/cases/${caseId}/status`,
  caseChat: (caseId: string) => `/cases/${caseId}/chat`,
  dashboard: {
    kpis: '/dashboard/kpis',
    chart: '/dashboard/chart',
    alerts: '/dashboard/alerts',
  },
  analytics: {
    kpis: '/analytics/kpis',
    volume: '/analytics/volume',
    stages: '/analytics/stages',
  },
  aiAudit: '/audit/ai-action',
} as const;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const withJsonHeaders = (options: RequestInit) => {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return { ...options, headers };
};

const readResponseBody = async <T>(response: Response) => {
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch (_err) {
    return text as T;
  }
};

const requestJson = async <T>(
  path: string,
  options: RequestInit = {},
  baseUrl: string | undefined = apiBaseUrl
): Promise<T> => {
  if (!baseUrl) {
    throw createAppError({
      message: 'API base URL is not configured.',
      code: 'UNKNOWN',
      context: path,
      userMessage: '서비스 설정이 필요합니다.',
    });
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, withJsonHeaders(options));
  } catch (error) {
    throw createNetworkError(error, path);
  }

  if (!response.ok) {
    throw await createHttpError(response, path);
  }

  return readResponseBody<T>(response);
};

const defaultEvidence: EvidenceItem[] = [
  {
    id: 'ev-1',
    title: '경력 공백 사유',
    detail: '2022년 1~6월 가족 병간호로 휴직했다고 상담 기록에 명시됨.',
    source: '고객 상담 채팅',
  },
  {
    id: 'ev-2',
    title: '직무 적합성',
    detail: '소프트웨어 엔지니어 직무와 컴퓨터공학 학력 일치.',
    source: '이력서',
  },
  {
    id: 'ev-3',
    title: '고용주 정보',
    detail: 'TechGlobal Inc.에서 LCA 제출 완료.',
    source: 'LCA 문서',
  },
];

const chatLog: CaseSourceChat[] = [
  {
    id: 'chat-1',
    sender: 'AG',
    role: 'agent',
    message: '경력 공백(2022년 1~6월)에 대한 설명 자료를 요청했습니다.',
    time: '오늘 14:00',
  },
  {
    id: 'chat-2',
    sender: 'CL',
    role: 'client',
    message: '해당 기간 가족 병간호로 인해 휴직했습니다. 관련 진단서를 첨부하겠습니다.',
    time: '오늘 16:15',
  },
];

const callSummary: CallSummary = {
  date: '2025-12-30',
  duration: '18분',
  summary:
    '고객은 경력 공백을 가족 병간호로 설명했으며 추가 서류 제출 의사를 확인했습니다. 인터뷰 가능 일정은 다음 주 수요일 오후입니다.',
  actionItems: ['병간호 관련 진단서 업로드', '인터뷰 일정 확정', 'LCA 재검토'],
};

const emailThread: EmailThreadItem[] = [
  {
    id: 'email-1',
    subject: 'H-1B 추가 서류 요청',
    from: 'case@immigration.ai',
    preview: '경력 공백 설명서와 진단서 제출을 요청드립니다.',
    time: '어제 10:12',
  },
  {
    id: 'email-2',
    subject: '제출 예정 서류 안내',
    from: 'client@email.com',
    preview: '오늘 중으로 진단서와 경력 증빙을 첨부하겠습니다.',
    time: '어제 11:05',
  },
];

const mockCases: CaseDetailData[] = [
  {
    id: 'C-2024-001',
    applicantName: '김민수',
    type: 'H-1B 취업 비자',
    status: CaseStatus.RISK,
    lastUpdated: '10일 전',
    lastUpdatedDays: 10,
    assignee: 'Sarah J.',
    riskScore: 85,
    customerId: 'CU-001',
    context: `신청자: 김민수는 H-1B 전문직 비자를 신청 중입니다.
고용주: TechGlobal Inc.
직책: 소프트웨어 엔지니어.
연봉: $95,000.
학력: 서울대학교 컴퓨터공학과 학사.
경력: StartUp Co(한국) 2년 근무.
현재 이슈: 2022년 1월부터 6월까지 경력 공백 존재.
제출 서류: 경력증명서, 여권, 학위 증명서, LCA.`,
    documents: [
      { id: 'doc-1', name: 'Resume.pdf', pageCount: 2, url: 'https://picsum.photos/seed/resume/600/800', kind: 'pdf' },
      { id: 'doc-2', name: 'Passport.jpg', pageCount: 1, url: 'https://picsum.photos/seed/passport/600/800', kind: 'image' },
      { id: 'doc-3', name: 'Degree.pdf', pageCount: 1, url: 'https://picsum.photos/seed/degree/600/800', kind: 'pdf' },
      { id: 'doc-4', name: 'LCA_Form.pdf', pageCount: 2, url: 'https://picsum.photos/seed/lca/600/800', kind: 'pdf' },
    ],
    sources: {
      chat: chatLog,
      call: callSummary,
      email: emailThread,
    },
    ai: {
      summary: '신청자는 H-1B 비자를 위해 관련 서류를 제출했으며 경력 공백에 대한 설명이 필요합니다.',
      riskAssessment: '중간 위험. 경력 공백 증빙 제출 여부 확인이 필요합니다.',
      recommendations: ['경력 공백 설명서 요청', '추가 급여 명세서 확보'],
      evidence: defaultEvidence,
      confidence: {
        score: 68,
        cautions: ['경력 공백 증빙 서류 미제출', '직무 변경 여부 확인 필요'],
      },
      generatedAt: '오늘 10:32',
    },
  },
  {
    id: 'C-2024-002',
    applicantName: 'Elena V.',
    type: '가족 이민',
    status: CaseStatus.IN_PROGRESS,
    lastUpdated: '2일 전',
    lastUpdatedDays: 2,
    assignee: 'Mike R.',
    riskScore: 20,
    customerId: 'CU-002',
    context: '가족 초청 이민 케이스로 주요 서류는 제출 완료, 인터뷰 일정 조율 중입니다.',
    documents: [
      { id: 'doc-5', name: 'Family_Record.pdf', pageCount: 3, url: 'https://picsum.photos/seed/family/600/800', kind: 'pdf' },
      { id: 'doc-6', name: 'Passport.jpg', pageCount: 1, url: 'https://picsum.photos/seed/passport2/600/800', kind: 'image' },
    ],
    sources: {
      chat: [
        {
          id: 'chat-3',
          sender: 'AG',
          role: 'agent',
          message: '가족 관계 증명서 업데이트를 요청드렸습니다.',
          time: '어제 09:20',
        },
        {
          id: 'chat-4',
          sender: 'CL',
          role: 'client',
          message: '이번 주 내로 업데이트 서류 제출하겠습니다.',
          time: '어제 09:45',
        },
      ],
      call: {
        date: '2025-12-28',
        duration: '9분',
        summary: '고객은 인터뷰 일정 조율과 추가 서류 제출을 확인했습니다.',
        actionItems: ['가족관계 증명서 최신본 제출', '인터뷰 일정 확정'],
      },
      email: [
        {
          id: 'email-3',
          subject: '가족 초청 이민 진행 안내',
          from: 'case@immigration.ai',
          preview: '인터뷰 일정 조율을 위해 가능한 일정을 알려주세요.',
          time: '어제 08:10',
        },
      ],
    },
  },
  {
    id: 'C-2024-003',
    applicantName: 'Chen Wei',
    type: 'O-1 특기자 비자',
    status: CaseStatus.NEW,
    lastUpdated: '4일 전',
    lastUpdatedDays: 4,
    assignee: '박서연',
    riskScore: 10,
    customerId: 'CU-003',
    context: 'O-1 비자 초기 상담 단계입니다. 포트폴리오 자료를 요청했습니다.',
    documents: [],
    sources: {
      chat: [],
      call: {
        date: '2025-12-27',
        duration: '12분',
        summary: '포트폴리오 제출 및 추천서 준비를 안내했습니다.',
        actionItems: ['추천서 요청', '포트폴리오 제출'],
      },
      email: [],
    },
  },
  {
    id: 'C-2024-004',
    applicantName: 'John Doe',
    type: '유학생 비자',
    status: CaseStatus.PENDING,
    lastUpdated: '1주 전',
    lastUpdatedDays: 7,
    assignee: 'Sarah J.',
    riskScore: 45,
    customerId: 'CU-004',
    context: '재정 증빙 서류 보완이 필요합니다. 추가 스폰서 문서를 요청했습니다.',
    documents: [],
    sources: {
      chat: [],
      call: callSummary,
      email: emailThread,
    },
  },
  {
    id: 'C-2024-005',
    applicantName: 'Alice Smith',
    type: 'H-1B 취업 비자',
    status: CaseStatus.COMPLETED,
    lastUpdated: '2주 전',
    lastUpdatedDays: 14,
    assignee: 'Mike R.',
    riskScore: 5,
    customerId: 'CU-005',
    context: '승인 완료된 케이스입니다.',
    documents: [],
    sources: {
      chat: [],
      call: callSummary,
      email: emailThread,
    },
  },
  {
    id: 'C-2024-006',
    applicantName: '박준호',
    type: 'EB-2 NIW',
    status: CaseStatus.IN_PROGRESS,
    lastUpdated: '3일 전',
    lastUpdatedDays: 3,
    assignee: '윤지민',
    riskScore: 35,
    customerId: 'CU-006',
    context: 'NIW 자료 준비 단계로 연구 실적 목록 정리가 필요합니다.',
    documents: [],
    sources: {
      chat: chatLog,
      call: callSummary,
      email: emailThread,
    },
  },
  {
    id: 'C-2024-007',
    applicantName: 'Emily Park',
    type: 'F-1 학생 비자',
    status: CaseStatus.NEW,
    lastUpdated: '1일 전',
    lastUpdatedDays: 1,
    assignee: '박서연',
    riskScore: 12,
    customerId: 'CU-007',
    context: '학교 입학 서류 검토 요청 중입니다.',
    documents: [],
    sources: {
      chat: [],
      call: callSummary,
      email: [],
    },
  },
];

const mockKpis: KPI[] = [
  { label: '신규 케이스', value: 24, change: 12, trend: 'up' },
  { label: '진행 케이스', value: 142, change: 5, trend: 'up' },
  { label: '리스크 케이스', value: 8, change: -2, trend: 'down' },
  { label: '완료 케이스', value: 1256, change: 8, trend: 'up' },
];

const mockChartData: ChartPoint[] = [
  { name: '7월', cases: 12 },
  { name: '8월', cases: 19 },
  { name: '9월', cases: 15 },
  { name: '10월', cases: 22 },
  { name: '11월', cases: 28 },
  { name: '12월', cases: 10 },
  { name: '1월', cases: 8 },
];

const mockAlerts: AiAlert[] = [
  {
    id: 'A-001',
    severity: 'danger',
    title: '낮은 신뢰 결과',
    description: '경력 공백 관련 근거가 부족하여 추가 서류 확인이 필요합니다.',
    caseId: 'C-2024-001',
    confidence: 42,
    type: '근거 부족',
    createdAt: '오늘 09:40',
  },
  {
    id: 'A-002',
    severity: 'warning',
    title: 'OCR 검토 필요',
    description: '여권 번호 필드의 OCR 신뢰도가 낮습니다.',
    caseId: 'C-2024-002',
    confidence: 58,
    type: 'OCR 저신뢰',
    createdAt: '오늘 08:15',
  },
  {
    id: 'A-003',
    severity: 'info',
    title: 'AI 요약 편집 필요',
    description: '고객 요청사항이 요약에 반영되지 않았습니다.',
    caseId: 'C-2024-006',
    confidence: 76,
    type: '요약 누락',
    createdAt: '어제 17:20',
  },
];

const mockOcrFields: OCRField[] = [
  { id: '1', label: '이름 (Given Name)', value: 'Min-su', confidence: 0.98, isEdited: false },
  { id: '2', label: '성 (Surname)', value: 'Kim', confidence: 0.99, isEdited: false },
  { id: '3', label: '여권 번호 (Passport No)', value: 'M12345678', confidence: 0.95, isEdited: false },
  { id: '4', label: '생년월일 (DOB)', value: '1995-O5-12', confidence: 0.45, isEdited: false },
  { id: '5', label: '국적 (Nationality)', value: 'Korea, Republic of', confidence: 0.92, isEdited: false },
];

const mockOcrReview: OCRReviewData = {
  caseId: 'C-2024-001',
  fields: mockOcrFields,
  documents: [
    { id: 'p1', name: 'Passport_Scan_Front.jpg', src: 'https://picsum.photos/seed/passport-front/600/800', width: 600, height: 800 },
    { id: 'p2', name: 'Passport_Scan_Back.jpg', src: 'https://picsum.photos/seed/passport-back/600/800', width: 600, height: 800 },
  ],
};

const mockCustomerStatus: CustomerStatusData = {
  caseId: 'C-2024-001',
  steps: [
    { id: 's1', title: '상담 완료', date: '2025-12-18', status: 'completed' },
    { id: 's2', title: '서류 제출', date: '2025-12-27', status: 'current' },
    { id: 's3', title: '케이스 검토', status: 'upcoming' },
    { id: 's4', title: '이민국 제출', status: 'upcoming' },
    { id: 's5', title: '승인 완료', status: 'upcoming' },
  ],
  requiredInfo: [
    {
      id: 'r1',
      title: '경력 공백 설명서',
      description: '가족 병간호 기간에 대한 서면 설명 및 증빙 서류',
      required: true,
    },
    {
      id: 'r2',
      title: '최근 급여 명세서',
      description: '최근 2개월분 급여 명세서를 제출해주세요.',
      required: false,
    },
  ],
  assignee: '박서연',
  contactNote: '문의 시간: 평일 10:00 - 18:00',
};

const analyticsKpis: AnalyticsKPI[] = [
  { label: '월간 처리 케이스', value: '248건', change: '+8%' },
  { label: '평균 처리일', value: '12.4일', change: '-1.2일' },
  { label: '리스크 케이스 비율', value: '9.2%', change: '+0.6%' },
  { label: 'AI 도움 활용률', value: '78%', change: '+4%' },
];

const stageDistribution: StageDistribution[] = [
  { name: '신규', value: 42 },
  { name: '진행', value: 128 },
  { name: '보류', value: 18 },
  { name: '리스크', value: 9 },
  { name: '완료', value: 96 },
];

const mockChatHistory: ChatMessage[] = [
  {
    id: '1',
    sender: 'agent' as const,
    text: '안녕하세요! AI 이민 도우미입니다. 어떤 도움이 필요하신가요?',
    timestamp: new Date(),
  },
];

export interface CreateCaseInput {
  applicantName: string;
  type: string;
  assignee: string;
  status?: CaseStatus;
  riskScore?: number;
  context?: string;
}

export interface UpdateCaseInput {
  applicantName?: string;
  type?: string;
  assignee?: string;
  status?: CaseStatus;
  riskScore?: number;
  context?: string;
}

const clampRiskScore = (value: number) => Math.min(100, Math.max(0, value));

const nextStatusMap: Record<CaseStatus, CaseStatus> = {
  [CaseStatus.NEW]: CaseStatus.IN_PROGRESS,
  [CaseStatus.IN_PROGRESS]: CaseStatus.PENDING,
  [CaseStatus.PENDING]: CaseStatus.COMPLETED,
  [CaseStatus.RISK]: CaseStatus.IN_PROGRESS,
  [CaseStatus.COMPLETED]: CaseStatus.COMPLETED,
};

const getNextStatus = (status: CaseStatus) => nextStatusMap[status] ?? CaseStatus.IN_PROGRESS;

const buildCaseId = () => {
  const currentYear = String(new Date().getFullYear());
  const sameYearSuffixes = mockCases
    .map((item) => {
      const parts = item.id.split('-');
      if (parts.length !== 3 || parts[1] !== currentYear) return null;
      const suffix = Number(parts[2]);
      return Number.isFinite(suffix) ? suffix : null;
    })
    .filter((value): value is number => value !== null);
  let nextSuffix = sameYearSuffixes.length > 0 ? Math.max(...sameYearSuffixes) + 1 : 1;
  const existing = new Set(mockCases.map((item) => item.id));
  let candidate = `C-${currentYear}-${String(nextSuffix).padStart(3, '0')}`;
  while (existing.has(candidate)) {
    nextSuffix += 1;
    candidate = `C-${currentYear}-${String(nextSuffix).padStart(3, '0')}`;
  }
  return candidate;
};

const buildCustomerId = () => `CU-${String(mockCases.length + 1).padStart(3, '0')}`;

export async function fetchDashboardKpis(): Promise<KPI[]> {
  if (apiBaseUrl) return requestJson<KPI[]>(API_ROUTES.dashboard.kpis);
  await sleep(300);
  return mockKpis;
}

export async function fetchCaseSummaries(): Promise<CaseSummary[]> {
  if (apiBaseUrl) return requestJson<CaseSummary[]>(API_ROUTES.cases);
  await sleep(300);
  return mockCases.map(({ context, documents, sources, ai, ...summary }) => summary);
}

export async function fetchCaseSummariesPage(query: CaseSummaryQuery): Promise<CaseSummaryPage> {
  const safePage = Math.max(1, query.page);
  const safePageSize = Math.max(1, query.pageSize);

  if (apiBaseUrl) {
    const params = new URLSearchParams({
      page: String(safePage),
      pageSize: String(safePageSize),
    });
    if (query.search) params.set('search', query.search);
    if (query.status && query.status !== 'ALL') params.set('status', query.status);
    if (query.assignee && query.assignee !== 'ALL') params.set('assignee', query.assignee);
    if (query.sort) params.set('sort', query.sort);
    if (query.riskMin !== undefined) params.set('riskMin', String(query.riskMin));
    if (query.riskMax !== undefined) params.set('riskMax', String(query.riskMax));
    if (query.updatedWithin !== undefined) params.set('updatedWithin', String(query.updatedWithin));
    return requestJson<CaseSummaryPage>(`${API_ROUTES.cases}?${params.toString()}`);
  }

  await sleep(300);
  const normalized = query.search?.trim().toLowerCase() ?? '';
  let items = mockCases.filter((c) => {
    if (query.status && query.status !== 'ALL' && c.status !== query.status) return false;
    if (query.assignee && query.assignee !== 'ALL' && c.assignee !== query.assignee) return false;
    if (query.updatedWithin !== undefined && c.lastUpdatedDays > query.updatedWithin) return false;
    if (query.riskMin !== undefined && c.riskScore < query.riskMin) return false;
    if (query.riskMax !== undefined && c.riskScore > query.riskMax) return false;

    if (!normalized) return true;

    const haystack = `${c.applicantName} ${c.id} ${c.type} ${c.assignee}`.toLowerCase();
    return haystack.includes(normalized);
  });

  items = [...items].sort((a, b) => {
    switch (query.sort) {
      case 'recent':
        return a.lastUpdatedDays - b.lastUpdatedDays;
      case 'oldest':
        return b.lastUpdatedDays - a.lastUpdatedDays;
      case 'risk_high':
        return b.riskScore - a.riskScore;
      case 'risk_low':
        return a.riskScore - b.riskScore;
      case 'name_asc':
        return a.applicantName.localeCompare(b.applicantName);
      case 'name_desc':
        return b.applicantName.localeCompare(a.applicantName);
      default:
        return 0;
    }
  });

  const total = items.length;
  const start = (safePage - 1) * safePageSize;
  const pageItems = items
    .slice(start, start + safePageSize)
    .map(({ context, documents, sources, ai, ...summary }) => summary);

  return { items: pageItems, total };
}

export async function fetchCaseAssignees(): Promise<string[]> {
  if (apiBaseUrl) return requestJson<string[]>(API_ROUTES.caseAssignees);
  await sleep(200);
  return Array.from(new Set(mockCases.map((c) => c.assignee))).sort();
}

export async function fetchDashboardChart(): Promise<ChartPoint[]> {
  if (apiBaseUrl) return requestJson<ChartPoint[]>(API_ROUTES.dashboard.chart);
  await sleep(250);
  return mockChartData;
}

export async function fetchAiAlerts(): Promise<AiAlert[]> {
  if (apiBaseUrl) return requestJson<AiAlert[]>(API_ROUTES.dashboard.alerts);
  await sleep(250);
  return mockAlerts;
}

export async function fetchCaseDetail(caseId: string): Promise<CaseDetailData> {
  if (apiBaseUrl) return requestJson<CaseDetailData>(API_ROUTES.caseDetail(caseId));
  await sleep(350);
  const found = mockCases.find((item) => item.id === caseId);
  if (!found) throw new Error('케이스를 찾을 수 없습니다.');
  return found;
}

export async function createCase(input: CreateCaseInput): Promise<CaseDetailData> {
  if (apiBaseUrl) {
    return requestJson<CaseDetailData>(API_ROUTES.cases, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  await sleep(300);

  const now = new Date();
  const riskScore =
    typeof input.riskScore === 'number' && Number.isFinite(input.riskScore) ? clampRiskScore(input.riskScore) : 10;
  const created: CaseDetailData = {
    id: buildCaseId(),
    applicantName: input.applicantName,
    type: input.type,
    status: input.status ?? CaseStatus.NEW,
    lastUpdated: '방금 전',
    lastUpdatedDays: 0,
    assignee: input.assignee || '미지정',
    riskScore,
    customerId: buildCustomerId(),
    context:
      input.context?.trim() ||
      `신규 케이스: ${input.applicantName} (${input.type}). 기본 정보가 등록되었습니다.`,
    documents: [],
    sources: {
      chat: [],
      call: {
        date: now.toISOString().slice(0, 10),
        duration: '-',
        summary: '통화 기록 없음',
        actionItems: [],
      },
      email: [],
    },
  };

  mockCases.unshift(created);
  return created;
}

export async function updateCase(caseId: string, updates: UpdateCaseInput): Promise<CaseDetailData> {
  if (apiBaseUrl) {
    return requestJson<CaseDetailData>(API_ROUTES.caseDetail(caseId), {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  await sleep(250);
  const index = mockCases.findIndex((item) => item.id === caseId);
  if (index === -1) throw new Error('케이스를 찾을 수 없습니다.');

  const riskScore =
    updates.riskScore !== undefined && Number.isFinite(updates.riskScore)
      ? clampRiskScore(updates.riskScore)
      : mockCases[index].riskScore;

  const normalizedUpdates = Object.fromEntries(
    Object.entries(updates).filter(([, value]) => value !== undefined)
  ) as UpdateCaseInput;

  const updated: CaseDetailData = {
    ...mockCases[index],
    ...normalizedUpdates,
    riskScore,
    lastUpdated: '방금 전',
    lastUpdatedDays: 0,
  };

  mockCases[index] = updated;
  return updated;
}

export async function advanceCaseStatus(caseId: string, currentStatus?: CaseStatus): Promise<CaseDetailData> {
  const baseStatus = currentStatus ?? mockCases.find((item) => item.id === caseId)?.status;
  if (!baseStatus) throw new Error('케이스를 찾을 수 없습니다.');
  const nextStatus = getNextStatus(baseStatus);

  if (apiBaseUrl) {
    return updateCase(caseId, { status: nextStatus });
  }

  return updateCase(caseId, { status: nextStatus });
}

export async function fetchOCRReview(caseId: string): Promise<OCRReviewData> {
  if (apiBaseUrl) return requestJson<OCRReviewData>(API_ROUTES.caseOcr(caseId));
  await sleep(300);
  return { ...mockOcrReview, caseId };
}

export async function fetchCustomerStatus(caseId: string): Promise<CustomerStatusData> {
  if (apiBaseUrl) return requestJson<CustomerStatusData>(API_ROUTES.caseStatus(caseId));
  await sleep(250);
  return { ...mockCustomerStatus, caseId };
}

export async function fetchChatHistory(caseId: string): Promise<ChatMessage[]> {
  if (apiBaseUrl) return requestJson<ChatMessage[]>(API_ROUTES.caseChat(caseId));
  await sleep(200);
  return mockChatHistory;
}

export async function sendChatMessage(caseId: string, message: string, history: ChatMessage[]) {
  if (apiBaseUrl) {
    const data = await requestJson<{ reply: string }>(API_ROUTES.caseChat(caseId), {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    });
    return data.reply;
  }

  try {
    const historyPayload = history.map((m) => ({ role: m.sender === 'agent' ? 'model' : 'user', content: m.text }));
    return await chatWithAI(historyPayload, message);
  } catch (error) {
    logError('chat.aiFallback', error, { caseId });
    return '죄송합니다. 현재 응답을 생성할 수 없습니다.';
  }
}

export async function runCaseAnalysis(context: string): Promise<AIResult> {
  try {
    return await generateCaseAnalysis(context);
  } catch (error) {
    logError('caseAnalysis.fallback', error);
    return {
      summary: '현재 AI 분석을 수행할 수 없습니다. 핵심 서류 제출 여부를 확인해주세요.',
      riskAssessment: '중간 위험. 증빙 서류 확인이 필요합니다.',
      recommendations: ['추가 서류 요청', '인터뷰 일정 확인'],
      evidence: defaultEvidence,
      confidence: {
        score: 60,
        cautions: ['AI 결과가 최신이 아닐 수 있습니다.'],
      },
      generatedAt: '방금 전',
    };
  }
}

export async function runOcrCorrection(value: string, label: string) {
  return correctOCR(value, label);
}

export async function logAiAction(entry: AiActionLog) {
  if (!aiBaseUrl) return;
  try {
    await requestJson(API_ROUTES.aiAudit, {
      method: 'POST',
      body: JSON.stringify(entry),
    }, aiBaseUrl);
  } catch (error) {
    // Fail silently for demo mode
  }
}

export async function fetchAnalyticsKpis(): Promise<AnalyticsKPI[]> {
  if (apiBaseUrl) return requestJson<AnalyticsKPI[]>(API_ROUTES.analytics.kpis);
  await sleep(250);
  return analyticsKpis;
}

export async function fetchAnalyticsVolume(): Promise<ChartPoint[]> {
  if (apiBaseUrl) return requestJson<ChartPoint[]>(API_ROUTES.analytics.volume);
  await sleep(250);
  return mockChartData;
}

export async function fetchAnalyticsStageDistribution(): Promise<StageDistribution[]> {
  if (apiBaseUrl) return requestJson<StageDistribution[]>(API_ROUTES.analytics.stages);
  await sleep(250);
  return stageDistribution;
}
