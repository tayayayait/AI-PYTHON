import React, { useEffect, useState } from 'react';
import { Banner, Card, Badge, Button, Skeleton } from './ui';
import { CheckCircle, Loader, Circle, FileText, UploadCloud } from 'lucide-react';
import { CustomerStatusData } from '../types';
import { fetchCustomerStatus } from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import { handleError } from '../services/errorPolicy';

export const CustomerStatus: React.FC = () => {
  const caseId = useAppStore((state) => state.selectedCaseId);
  const [data, setData] = useState<CustomerStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetchCustomerStatus(caseId);
        setData(response);
      } catch (err) {
        setError(handleError('customerStatus.load', err, '진행 상태 데이터를 불러오지 못했습니다.'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [caseId]);

  const statusLabel = {
    completed: '완료',
    current: '진행 중',
    upcoming: '예정',
  } as const;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!data) {
    return (
      <Banner variant="danger" title="오류">
        {error || '진행 상태를 불러오지 못했습니다.'}
      </Banner>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-textStrong">진행 상태</h1>
        <p className="text-neutral-textMuted">현재 케이스의 진행 상황과 필요한 정보를 확인하세요.</p>
      </div>

      <Card title="케이스 진행 타임라인">
        <div className="space-y-4">
          {data.steps.map((step, index) => (
            <div key={step.id} className="flex items-start gap-4">
              <div className="flex flex-col items-center">
                {step.status === 'completed' && <CheckCircle className="h-5 w-5 text-status-success" />}
                {step.status === 'current' && <Loader className="h-5 w-5 text-status-info animate-spin" />}
                {step.status === 'upcoming' && <Circle className="h-4 w-4 text-status-pending" />}
                {index < data.steps.length - 1 && <div className="w-px h-8 bg-neutral-border mt-1"></div>}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-neutral-textStrong">{step.title}</p>
                  <Badge
                    variant={step.status === 'completed' ? 'success' : step.status === 'current' ? 'info' : 'pending'}
                    showIcon
                  >
                    {statusLabel[step.status]}
                  </Badge>
                </div>
                {step.date ? (
                  <p className="text-xs text-neutral-textMuted mt-1">완료일: {step.date}</p>
                ) : (
                  <p className="text-xs text-neutral-textMuted mt-1">예정 단계입니다.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="다음 제출 요청 정보">
        <div className="space-y-4">
          {data.requiredInfo.map((info) => (
            <div key={info.id} className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-primary/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-brand-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-textStrong">{info.title}</p>
                <p className="text-xs text-neutral-textMuted">{info.description}</p>
              </div>
              <Badge variant={info.required ? 'warning' : 'info'} showIcon>
                {info.required ? '필수' : '권장'}
              </Badge>
            </div>
          ))}
          <div className="flex justify-end">
            <Button variant="primary" icon={<UploadCloud className="h-4 w-4" />}>
              서류 업로드
            </Button>
          </div>
        </div>
      </Card>

      <Card title="담당자 안내">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-neutral-textStrong">담당 실무자: {data.assignee}</p>
            <p className="text-xs text-neutral-textMuted">{data.contactNote}</p>
          </div>
          <Button variant="secondary">상담 요청</Button>
        </div>
      </Card>
    </div>
  );
};
