import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Banner, Card, Badge, Button, Input, Skeleton } from './ui';
import { CaseStatus, KPI, CaseSummary, AiAlert, ChartPoint } from '../types';
import {
  fetchAiAlerts,
  fetchCaseAssignees,
  fetchCaseSummariesPage,
  fetchDashboardChart,
  fetchDashboardKpis,
} from '../services/dataService';
import { ArrowUpRight, ArrowDownRight, MoreHorizontal, Filter, ChevronDown, AlertTriangle, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { maskName } from '../utils/mask';
import { handleError } from '../services/errorPolicy';

type CaseRow = CaseSummary;

const StatusBadge = ({ status }: { status: CaseStatus }) => {
  const map = {
    [CaseStatus.NEW]: 'info',
    [CaseStatus.IN_PROGRESS]: 'info',
    [CaseStatus.PENDING]: 'pending',
    [CaseStatus.RISK]: 'danger',
    [CaseStatus.COMPLETED]: 'success',
  };

  const labelMap = {
    [CaseStatus.NEW]: '신규',
    [CaseStatus.IN_PROGRESS]: '진행중',
    [CaseStatus.PENDING]: '보류',
    [CaseStatus.RISK]: '리스크',
    [CaseStatus.COMPLETED]: '완료',
  };

  return (
    <Badge variant={map[status] as any} showIcon>
      {labelMap[status]}
    </Badge>
  );
};

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const setSelectedCaseId = useAppStore((state) => state.setSelectedCaseId);
  const maskSensitive = useAppStore((state) => state.maskSensitive);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CaseStatus>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<'ALL' | string>('ALL');
  const [sortOption, setSortOption] = useState('recent');
  const [showFilters, setShowFilters] = useState(false);
  const [riskMin, setRiskMin] = useState('');
  const [riskMax, setRiskMax] = useState('');
  const [updatedWithin, setUpdatedWithin] = useState<'all' | '7' | '30' | '90'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [kpis, setKpis] = useState<KPI[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [caseTotal, setCaseTotal] = useState(0);
  const [alerts, setAlerts] = useState<AiAlert[]>([]);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [caseLoading, setCaseLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setError(null);
        setDashboardLoading(true);
        const [kpiData, alertData, chartData, assigneeData] = await Promise.all([
          fetchDashboardKpis(),
          fetchAiAlerts(),
          fetchDashboardChart(),
          fetchCaseAssignees(),
        ]);
        setKpis(kpiData);
        setAlerts(alertData);
        setChart(chartData);
        setAssignees(assigneeData);
      } catch (err) {
        setError(handleError('dashboard.load', err, '대시보드 데이터를 불러오지 못했습니다.'));
      } finally {
        setDashboardLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    const loadCases = async () => {
      try {
        setError(null);
        setCaseLoading(true);
        const parsedRiskMin = riskMin === '' ? undefined : Number(riskMin);
        const parsedRiskMax = riskMax === '' ? undefined : Number(riskMax);
        const parsedUpdatedWithin = updatedWithin === 'all' ? undefined : Number(updatedWithin);

        const response = await fetchCaseSummariesPage({
          page,
          pageSize,
          search: searchTerm.trim() || undefined,
          status: statusFilter,
          assignee: assigneeFilter,
          sort: sortOption as any,
          riskMin: Number.isNaN(parsedRiskMin) ? undefined : parsedRiskMin,
          riskMax: Number.isNaN(parsedRiskMax) ? undefined : parsedRiskMax,
          updatedWithin: Number.isNaN(parsedUpdatedWithin) ? undefined : parsedUpdatedWithin,
        });

        setCases(response.items);
        setCaseTotal(response.total);
      } catch (err) {
        setCases([]);
        setCaseTotal(0);
        setError(handleError('dashboard.cases', err, '케이스 목록을 불러오지 못했습니다.'));
      } finally {
        setCaseLoading(false);
      }
    };

    loadCases();
  }, [searchTerm, statusFilter, assigneeFilter, sortOption, riskMin, riskMax, updatedWithin, page]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, assigneeFilter, sortOption, riskMin, riskMax, updatedWithin]);

  const totalPages = Math.max(1, Math.ceil(caseTotal / pageSize));
  const safePage = Math.min(page, totalPages);
  const displayStart = caseTotal === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const displayEnd = Math.min(safePage * pageSize, caseTotal);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const alertBadgeMap = {
    danger: 'danger',
    warning: 'warning',
    info: 'info',
  } as const;

  const alertSeverityLabel = {
    danger: '긴급',
    warning: '주의',
    info: '알림',
  } as const;

  const alertIconMap = {
    danger: AlertTriangle,
    warning: AlertTriangle,
    info: Info,
  } as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-textStrong">상담·케이스 통합 대시보드</h1>
            <p className="text-neutral-textMuted">최근 케이스 현황과 AI 알림을 빠르게 확인하세요.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<Filter className="h-4 w-4" />}
              onClick={() => setShowFilters((prev) => !prev)}
            >
              필터
            </Button>
            <Button onClick={() => navigate('/cases/new')}>신규 케이스 등록</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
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
              {assignees.map((assignee) => (
                <option key={assignee} value={assignee}>
                  {assignee}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-textStrong mb-1">정렬</label>
            <select
              className="w-full h-10 px-3 border border-neutral-border rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              <option value="recent">최근 업데이트 순</option>
              <option value="oldest">오래된 순</option>
              <option value="risk_high">리스크 높은 순</option>
              <option value="risk_low">리스크 낮은 순</option>
              <option value="name_asc">이름 오름차순</option>
              <option value="name_desc">이름 내림차순</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <div className="bg-white border border-neutral-border rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-neutral-textStrong">
              고급 필터
              <ChevronDown className="h-4 w-4 text-neutral-textMuted" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
              <div>
                <label className="block text-sm font-medium text-neutral-textStrong mb-1">업데이트 기간</label>
                <select
                  className="w-full h-10 px-3 border border-neutral-border rounded bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary"
                  value={updatedWithin}
                  onChange={(e) => setUpdatedWithin(e.target.value as 'all' | '7' | '30' | '90')}
                >
                  <option value="all">전체</option>
                  <option value="7">최근 7일</option>
                  <option value="30">최근 30일</option>
                  <option value="90">최근 90일</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setRiskMin('');
                    setRiskMax('');
                    setUpdatedWithin('all');
                  }}
                >
                  필터 초기화
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <Banner variant="danger" title="데이터 오류">
          {error}
        </Banner>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {dashboardLoading && kpis.length === 0
          ? Array.from({ length: 4 }).map((_, idx) => <Skeleton key={idx} className="h-24" />)
          : kpis.map((kpi, idx) => (
              <Card key={idx} className="border-l-4 border-l-brand-primary">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-neutral-textMuted uppercase">{kpi.label}</p>
                    <h3 className="text-2xl font-bold text-neutral-textStrong mt-1">{kpi.value}</h3>
                  </div>
                  <span
                    className={`flex items-center text-xs font-semibold px-2 py-1 rounded-full ${
                      kpi.trend === 'up' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {kpi.trend === 'up' ? (
                      <ArrowUpRight className="h-3 w-3 mr-1" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3 mr-1" />
                    )}
                    {Math.abs(kpi.change)}%
                  </span>
                </div>
              </Card>
            ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Case Queue (2/3 width) */}
        <div className="lg:col-span-2">
          <Card title="최근 상담/케이스 큐">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-border">
                <thead className="bg-neutral-bg">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-textMuted uppercase tracking-wider">
                      신청자
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-textMuted uppercase tracking-wider">
                      유형
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-textMuted uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-textMuted uppercase tracking-wider">
                      리스크
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-neutral-textMuted uppercase tracking-wider">
                      최근 업데이트
                    </th>
                    <th className="relative px-6 py-3">
                      <span className="sr-only">작업</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-neutral-border">
                  {caseLoading && cases.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-6">
                        <div className="space-y-3">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-4 w-1/2" />
                        </div>
                      </td>
                    </tr>
                  )}
                  {!caseLoading && cases.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-6 text-center text-sm text-neutral-textMuted">
                        조건에 맞는 케이스가 없습니다.
                      </td>
                    </tr>
                  )}
                  {cases.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => {
                        setSelectedCaseId(c.id);
                        navigate(`/cases/${c.id}`);
                      }}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-neutral-textStrong">
                          {maskSensitive ? maskName(c.applicantName) : c.applicantName}
                        </div>
                        <div className="text-xs text-neutral-textMuted">{c.id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-text">{c.type}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                            <div
                              className={`h-2 rounded-full ${
                                c.riskScore > 70
                                  ? 'bg-red-500'
                                  : c.riskScore > 30
                                    ? 'bg-yellow-500'
                                    : 'bg-green-500'
                              }`}
                              style={{ width: `${c.riskScore}%` }}
                            />
                          </div>
                          <span className="text-xs text-neutral-textMuted">{c.riskScore}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-neutral-textMuted">
                        {c.lastUpdated}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <MoreHorizontal className="h-5 w-5 text-neutral-textMuted" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="text-xs text-neutral-textMuted">
                총 {caseTotal}건 중 {displayStart} - {displayEnd}건 표시
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" disabled={safePage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  이전
                </Button>
                <div className="text-sm text-neutral-textMuted">
                  {safePage} / {totalPages}
                </div>
                <Button
                  variant="secondary"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  다음
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Analytics / Alerts (1/3 width) */}
        <div className="space-y-6">
          <Card title="최근 7일 케이스 추이">
            <div className="h-48 w-full">
              {dashboardLoading && chart.length === 0 ? (
                <Skeleton className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis hide />
                    <Tooltip />
                    <Area type="monotone" dataKey="cases" stroke="#1F4B99" fill="#E0E7FF" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card title="AI 품질 경고">
            <div className="divide-y divide-neutral-border">
              {dashboardLoading && alerts.length === 0 ? (
                <div className="py-4">
                  <Skeleton className="h-4 w-full" />
                </div>
              ) : (
                alerts.map((alert) => (
                  <div key={alert.id} className="py-4 first:pt-0 last:pb-0 flex gap-3">
                    <div className="pt-1">
                      {React.createElement(alertIconMap[alert.severity], {
                        className: `h-4 w-4 ${
                          alert.severity === 'danger'
                            ? 'text-status-danger'
                            : alert.severity === 'warning'
                              ? 'text-status-warning'
                              : 'text-status-info'
                        }`,
                      })}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={alertBadgeMap[alert.severity]} showIcon>
                          {alertSeverityLabel[alert.severity]}
                        </Badge>
                        <span className="text-sm font-semibold text-neutral-textStrong">{alert.title}</span>
                        <span className="text-xs text-neutral-textMuted">{alert.createdAt}</span>
                      </div>
                      <p className="text-xs text-neutral-textMuted mt-1">{alert.description}</p>
                      <div className="mt-2 text-xs text-neutral-textMuted">
                        케이스 {alert.caseId} · 신뢰도 {alert.confidence}% · 유형 {alert.type}
                      </div>
                    </div>
                    <div>
                      <Button variant="ghost" className="text-xs text-brand-primary">
                        보기
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
