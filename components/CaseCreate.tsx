import React, { useState } from 'react';
import { Banner, Button, Card, Input, TextArea } from './ui';
import { CaseStatus } from '../types';
import { createCase } from '../services/dataService';
import { handleError } from '../services/errorPolicy';
import { useAppStore } from '../store/useAppStore';
import { useNavigate } from 'react-router-dom';

export const CaseCreate: React.FC = () => {
  const navigate = useNavigate();
  const setSelectedCaseId = useAppStore((state) => state.setSelectedCaseId);
  const [applicantName, setApplicantName] = useState('');
  const [caseType, setCaseType] = useState('');
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState<CaseStatus>(CaseStatus.NEW);
  const [riskScore, setRiskScore] = useState('10');
  const [context, setContext] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!applicantName.trim() || !caseType.trim()) {
      setError('신청자명과 케이스 유형은 필수입니다.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const parsedRisk = riskScore.trim() === '' ? undefined : Number(riskScore);
      const created = await createCase({
        applicantName: applicantName.trim(),
        type: caseType.trim(),
        assignee: assignee.trim(),
        status,
        riskScore: parsedRisk,
        context: context.trim(),
      });
      setSelectedCaseId(created.id);
      navigate(`/cases/${created.id}`);
    } catch (err) {
      setError(handleError('case.create', err, '케이스 등록에 실패했습니다.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-textStrong">신규 케이스 등록</h1>
          <p className="text-neutral-textMuted">기본 정보를 입력하면 케이스가 즉시 생성됩니다.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            취소
          </Button>
          <Button variant="primary" isLoading={isSubmitting} onClick={handleSubmit}>
            등록
          </Button>
        </div>
      </div>

      {error && (
        <Banner variant="danger" title="등록 오류">
          {error}
        </Banner>
      )}

      <Card title="케이스 기본 정보">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="신청자명"
            requiredIndicator
            placeholder="예: 김민수"
            value={applicantName}
            onChange={(e) => setApplicantName(e.target.value)}
          />
          <Input
            label="케이스 유형"
            requiredIndicator
            placeholder="예: H-1B 취업 비자"
            value={caseType}
            onChange={(e) => setCaseType(e.target.value)}
          />
          <Input
            label="담당자"
            placeholder="예: 박서연"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-neutral-textStrong mb-1">상태</label>
            <select
              className="w-full h-10 px-3 border border-neutral-border rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              value={status}
              onChange={(e) => setStatus(e.target.value as CaseStatus)}
            >
              <option value={CaseStatus.NEW}>신규</option>
              <option value={CaseStatus.IN_PROGRESS}>진행중</option>
              <option value={CaseStatus.PENDING}>보류</option>
              <option value={CaseStatus.RISK}>리스크</option>
              <option value={CaseStatus.COMPLETED}>완료</option>
            </select>
          </div>
          <Input
            label="리스크 점수 (0-100)"
            type="number"
            min={0}
            max={100}
            value={riskScore}
            onChange={(e) => setRiskScore(e.target.value)}
          />
        </div>
        <TextArea
          label="케이스 요약/맥락"
          placeholder="케이스 배경 및 현재 상황을 간단히 입력하세요."
          rows={4}
          value={context}
          onChange={(e) => setContext(e.target.value)}
        />
      </Card>
    </div>
  );
};
