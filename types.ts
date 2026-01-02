export enum Role {
  ADMIN = 'ADMIN',
  OPERATOR = 'OPERATOR',
  CUSTOMER = 'CUSTOMER'
}

export enum CaseStatus {
  NEW = 'NEW',
  IN_PROGRESS = 'IN_PROGRESS',
  PENDING = 'PENDING',
  RISK = 'RISK',
  COMPLETED = 'COMPLETED'
}

export interface Case {
  id: string;
  applicantName: string;
  type: string;
  status: CaseStatus;
  lastUpdated: string;
  assignee: string;
  riskScore: number; // 0-100
  summary?: string;
}

export interface CaseSummary extends Case {
  lastUpdatedDays: number;
  customerId: string;
}

export interface KPI {
  label: string;
  value: string | number;
  change: number; // percentage
  trend: 'up' | 'down' | 'neutral';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  text: string;
  timestamp: Date;
}

export interface OCRField {
  id: string;
  label: string;
  value: string;
  confidence: number; // 0-1
  isEdited: boolean;
  suggestedValue?: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  detail: string;
  source: string;
}

export interface AIResult {
  summary: string;
  riskAssessment: string;
  recommendations: string[];
  evidence: EvidenceItem[];
  confidence: {
    score: number;
    cautions: string[];
  };
  generatedAt: string;
}

export interface CaseSourceChat {
  id: string;
  sender: 'AG' | 'CL';
  role: 'agent' | 'client';
  message: string;
  time: string;
}

export interface CallSummary {
  date: string;
  duration: string;
  summary: string;
  actionItems: string[];
}

export interface EmailThreadItem {
  id: string;
  subject: string;
  from: string;
  preview: string;
  time: string;
}

export interface CaseDocument {
  id: string;
  name: string;
  pageCount: number;
  url: string;
  kind: 'pdf' | 'image';
}

export interface CaseDetailData extends CaseSummary {
  context: string;
  documents: CaseDocument[];
  sources: {
    chat: CaseSourceChat[];
    call: CallSummary;
    email: EmailThreadItem[];
  };
  ai?: AIResult;
}

export interface ChartPoint {
  name: string;
  cases: number;
}

export interface AiAlert {
  id: string;
  severity: 'danger' | 'warning' | 'info';
  title: string;
  description: string;
  caseId: string;
  confidence: number;
  type: string;
  createdAt: string;
}

export interface CaseSummaryQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: CaseStatus | 'ALL';
  assignee?: string | 'ALL';
  sort?: 'recent' | 'oldest' | 'risk_high' | 'risk_low' | 'name_asc' | 'name_desc';
  riskMin?: number;
  riskMax?: number;
  updatedWithin?: number;
}

export interface CaseSummaryPage {
  items: CaseSummary[];
  total: number;
}

export interface OCRDocumentPage {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
}

export interface OCRReviewData {
  caseId: string;
  fields: OCRField[];
  documents: OCRDocumentPage[];
}

export interface CustomerStatusStep {
  id: string;
  title: string;
  date?: string;
  status: 'completed' | 'current' | 'upcoming';
}

export interface RequiredInfoItem {
  id: string;
  title: string;
  description: string;
  required: boolean;
}

export interface CustomerStatusData {
  caseId: string;
  steps: CustomerStatusStep[];
  requiredInfo: RequiredInfoItem[];
  assignee: string;
  contactNote: string;
}

export interface AnalyticsKPI {
  label: string;
  value: string;
  change: string;
}

export interface StageDistribution {
  name: string;
  value: number;
}

export interface AiActionLog {
  id?: string;
  caseId: string;
  action: 'accept' | 'reject' | 'edit' | 'save';
  actor: string;
  summaryBefore?: string;
  summaryAfter?: string;
  note?: string;
  timestamp?: string;
}
