import React, { useState } from 'react';
import { Card, Button, Input, TextArea, Badge } from './ui';
import { Sparkles, ShieldCheck, FileText, ClipboardCheck } from 'lucide-react';

type ReviewItem = {
  id: string;
  caseId: string;
  type: string;
  confidence: number;
  reviewer?: string;
  status: 'pending' | 'approved' | 'rejected';
};

const reviewQueue: ReviewItem[] = [
  { id: 'R-001', caseId: 'C-2024-001', type: '요약 검토', confidence: 42, status: 'pending' },
  { id: 'R-002', caseId: 'C-2024-006', type: '근거 검토', confidence: 58, status: 'pending' },
  { id: 'R-003', caseId: 'C-2024-002', type: 'OCR 보정', confidence: 76, status: 'approved', reviewer: '관리자' },
];

export const AdminAIPolicy: React.FC = () => {
  const [summaryPrompt, setSummaryPrompt] = useState(
    '케이스 맥락을 3문장 이내로 요약하고, 리스크와 다음 액션을 명확히 제시하세요.'
  );
  const [evidencePrompt, setEvidencePrompt] = useState(
    '근거는 반드시 원본 데이터(채팅, 통화, 문서)와 연결하여 제시하세요.'
  );
  const [requireEvidence, setRequireEvidence] = useState(true);
  const [requireHumanConfirm, setRequireHumanConfirm] = useState(true);
  const [showConfidence, setShowConfidence] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-textStrong">AI 결과 / 정책 관리</h1>
          <p className="text-neutral-textMuted">AI 결과 품질을 검토하고 프롬프트/정책을 관리합니다.</p>
        </div>
        <Button variant="secondary" icon={<ClipboardCheck className="h-4 w-4" />}>
          정책 변경 기록
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="AI 결과 검토 큐">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-border">
                <thead className="bg-neutral-bg">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-neutral-textMuted uppercase">케이스</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-neutral-textMuted uppercase">유형</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-neutral-textMuted uppercase">신뢰도</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-neutral-textMuted uppercase">상태</th>
                    <th className="px-4 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-border">
                  {reviewQueue.map((item) => (
                    <tr key={item.id} className="text-sm">
                      <td className="px-4 py-3 text-neutral-textStrong font-medium">{item.caseId}</td>
                      <td className="px-4 py-3 text-neutral-text">{item.type}</td>
                      <td className="px-4 py-3 text-neutral-text">{item.confidence}%</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            item.status === 'pending'
                              ? 'warning'
                              : item.status === 'approved'
                                ? 'success'
                                : 'danger'
                          }
                          showIcon
                        >
                          {item.status === 'pending' ? '대기' : item.status === 'approved' ? '승인' : '반려'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" className="text-xs text-brand-primary">
                          검토
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <Card title="AI 품질 정책">
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-brand-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-neutral-textStrong">근거 제공 의무화</p>
                <p className="text-xs text-neutral-textMuted">AI 결과에는 반드시 근거가 포함됩니다.</p>
              </div>
              <input type="checkbox" checked={requireEvidence} onChange={(e) => setRequireEvidence(e.target.checked)} />
            </div>
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-brand-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-neutral-textStrong">사람 확정 필수</p>
                <p className="text-xs text-neutral-textMuted">AI는 최종 결정을 내리지 않습니다.</p>
              </div>
              <input
                type="checkbox"
                checked={requireHumanConfirm}
                onChange={(e) => setRequireHumanConfirm(e.target.checked)}
              />
            </div>
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-full bg-brand-primary/10 flex items-center justify-center">
                <FileText className="h-4 w-4 text-brand-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-neutral-textStrong">신뢰도 표시</p>
                <p className="text-xs text-neutral-textMuted">AI 결과에 신뢰도와 주의를 표시합니다.</p>
              </div>
              <input
                type="checkbox"
                checked={showConfidence}
                onChange={(e) => setShowConfidence(e.target.checked)}
              />
            </div>
            <Button variant="secondary" className="w-full">
              정책 저장
            </Button>
          </div>
        </Card>
      </div>

      <Card title="프롬프트 설정">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <Input label="요약 프롬프트" value="AI 요약" readOnly />
            <TextArea value={summaryPrompt} onChange={(e) => setSummaryPrompt(e.target.value)} rows={6} />
          </div>
          <div>
            <Input label="근거 프롬프트" value="AI 근거" readOnly />
            <TextArea value={evidencePrompt} onChange={(e) => setEvidencePrompt(e.target.value)} rows={6} />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <Button variant="primary">프롬프트 저장</Button>
        </div>
      </Card>
    </div>
  );
};
