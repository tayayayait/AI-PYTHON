import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from './ui';
import { CaseStatus, CaseSummary } from '../types';
import { fetchCaseAssignees, fetchCaseSummariesPage } from '../services/dataService';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { maskName } from '../utils/mask';
import { handleError } from '../services/errorPolicy';
import { FolderOpen } from 'lucide-react';

type CaseRow = CaseSummary;

const statusLabelMap: Record<CaseStatus, string> = {
  [CaseStatus.NEW]: '신규',
  [CaseStatus.IN_PROGRESS]: '진행중',
  [CaseStatus.PENDING]: '보류',
  [CaseStatus.RISK]: '리스크',
  [CaseStatus.COMPLETED]: '완료',
};

const statusVariantMap: Record<CaseStatus, 'info' | 'pending' | 'danger' | 'success'> = {
  [CaseStatus.NEW]: 'info',
  [CaseStatus.IN_PROGRESS]: 'info',
  [CaseStatus.PENDING]: 'pending',
  [CaseStatus.RISK]: 'danger',
  [CaseStatus.COMPLETED]: 'success',
};

export const CasesList: React.FC = () => {
  const navigate = useNavigate();
  const setSelectedCaseId = useAppStore((state) => state.setSelectedCaseId);
  const maskSensitive = useAppStore((state) => state.maskSensitive);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseStatus>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<'ALL' | string>('ALL');
  const [riskMin, setRiskMin] = useState('');
  const [riskMax, setRiskMax] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [assignees, setAssignees] = useState<string[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [caseTotal, setCaseTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [assigneeLoading, setAssigneeLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const parsedRiskMin = useMemo(() => (riskMin === '' ? undefined : Number(riskMin)), [riskMin]);
  const parsedRiskMax = useMemo(() => (riskMax === '' ? undefined : Number(riskMax)), [riskMax]);

  useEffect(() => {
    const loadAssignees = async () => {
      try {
        setAssigneeLoading(true);
        const response = await fetchCaseAssignees();
        setAssignees(response);
      } catch (err) {
        setAssignees([]);
      } finally {
        setAssigneeLoading(false);
      }
    };

    loadAssignees();
  }, []);

  useEffect(() => {
    const loadCases = async () => {
      try {
        setError(null);
        setLoading(true);
        const response = await fetchCaseSummariesPage({
          page,
          pageSize,
          search: searchTerm.trim() || undefined,
          status: statusFilter,
          assignee: assigneeFilter,
          sort: 'recent',
          riskMin: Number.isNaN(parsedRiskMin) ? undefined : parsedRiskMin,
          riskMax: Number.isNaN(parsedRiskMax) ? undefined : parsedRiskMax,
        });
        setCases(response.items);
        setCaseTotal(response.total);
      } catch (err) {
        setCases([]);
        setCaseTotal(0);
        setError(handleError('cases.list', err, '케이스 목록을 불러오지 못했습니다.'));
      } finally {
        setLoading(false);
      }
    };

    loadCases();
  }, [searchTerm, statusFilter, assigneeFilter, parsedRiskMin, parsedRiskMax, page]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, assigneeFilter, parsedRiskMin, parsedRiskMax]);

  const totalPages = Math.max(1, Math.ceil(caseTotal / pageSize));
  const safePage = Math.min(page, totalPages);
  const displayStart = caseTotal === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const displayEnd = Math.min(safePage * pageSize, caseTotal);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setAssigneeFilter('ALL');
    setRiskMin('');
    setRiskMax('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="케이스 관리"
        description="접수된 케이스를 필터링하고 상세 정보를 확인하세요."
        actions={<Button onClick={() => navigate('/cases/new')}>신규 케이스 등록</Button>}
      />

      {error && (
        <Banner variant="danger" title="데이터 오류">
          {error}
        </Banner>
      )}

      <Card
        title="필터"
        actions={
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            필터 초기화
          </Button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="검색"
            placeholder="이름, 케이스 ID, 유형, 담당자"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-neutral-textStrong mb-1">상태</label>
            <select
              className="w-full h-10 px-3 border border-neutral-border rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CaseStatus)}
            >
              <option value="ALL">전체</option>
              <option value={CaseStatus.NEW}>신규</option>
              <option value={CaseStatus.IN_PROGRESS}>진행중</option>
              <option value={CaseStatus.PENDING}>보류</option>
              <option value={CaseStatus.RISK}>리스크</option>
              <option value={CaseStatus.COMPLETED}>완료</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-textStrong mb-1">담당자</label>
            <select
              className="w-full h-10 px-3 border border-neutral-border rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
            >
              <option value="ALL">전체</option>
              {assigneeLoading && <option value="loading">불러오는 중...</option>}
              {!assigneeLoading &&
                assignees.map((assignee) => (
                  <option key={assignee} value={assignee}>
                    {assignee}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-textStrong mb-1">리스크 범위</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={100}
                placeholder="최소"
                className="w-full h-10 px-3 border border-neutral-border rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                value={riskMin}
                onChange={(e) => setRiskMin(e.target.value)}
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="최대"
                className="w-full h-10 px-3 border border-neutral-border rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                value={riskMax}
                onChange={(e) => setRiskMax(e.target.value)}
              />
            </div>
          </div>
        </div>
      </Card>

      <Card title="케이스 목록" actions={<Badge variant="info">{caseTotal}건</Badge>}>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>케이스</TableHeaderCell>
              <TableHeaderCell>신청자</TableHeaderCell>
              <TableHeaderCell>유형</TableHeaderCell>
              <TableHeaderCell>상태</TableHeaderCell>
              <TableHeaderCell>담당자</TableHeaderCell>
              <TableHeaderCell>리스크</TableHeaderCell>
              <TableHeaderCell>최근 업데이트</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && cases.length === 0 &&
              Array.from({ length: 3 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  <TableCell colSpan={7}>
                    <div className="flex flex-col gap-2 py-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            {!loading && cases.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState
                    icon={<FolderOpen className="h-6 w-6" />}
                    title="조건에 맞는 케이스가 없습니다."
                    description="필터를 초기화하거나 다른 조건으로 검색하세요."
                    action={
                      <Button variant="secondary" size="sm" onClick={resetFilters}>
                        필터 초기화
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            )}
            {cases.map((item) => (
              <TableRow
                key={item.id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  setSelectedCaseId(item.id);
                  navigate(`/cases/${item.id}`);
                }}
              >
                <TableCell className="font-semibold text-neutral-textStrong">{item.id}</TableCell>
                <TableCell>
                  {maskSensitive ? maskName(item.applicantName) : item.applicantName}
                </TableCell>
                <TableCell>{item.type}</TableCell>
                <TableCell>
                  <Badge variant={statusVariantMap[item.status]} showIcon>
                    {statusLabelMap[item.status]}
                  </Badge>
                </TableCell>
                <TableCell>{item.assignee}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.riskScore > 70
                            ? 'bg-red-500'
                            : item.riskScore > 30
                              ? 'bg-yellow-500'
                              : 'bg-green-500'
                        }`}
                        style={{ width: `${item.riskScore}%` }}
                      />
                    </div>
                    <span className="text-xs text-neutral-textMuted">{item.riskScore}</span>
                  </div>
                </TableCell>
                <TableCell className="text-neutral-textMuted">{item.lastUpdated}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="text-xs text-neutral-textMuted">
            총 {caseTotal}건 중 {displayStart} - {displayEnd}건 표시
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage === 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              이전
            </Button>
            <div className="text-sm text-neutral-textMuted">
              {safePage} / {totalPages}
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage === totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              다음
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
