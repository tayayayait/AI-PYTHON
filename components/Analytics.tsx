import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { Banner, Card, Button, Skeleton } from './ui';
import { Download, TrendingUp } from 'lucide-react';
import { AnalyticsKPI, ChartPoint, StageDistribution } from '../types';
import { fetchAnalyticsKpis, fetchAnalyticsStageDistribution, fetchAnalyticsVolume } from '../services/dataService';
import { handleError } from '../services/errorPolicy';

export const Analytics: React.FC = () => {
  const [kpis, setKpis] = useState<AnalyticsKPI[]>([]);
  const [volumeData, setVolumeData] = useState<ChartPoint[]>([]);
  const [stageData, setStageData] = useState<StageDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const [kpiData, volume, stages] = await Promise.all([
          fetchAnalyticsKpis(),
          fetchAnalyticsVolume(),
          fetchAnalyticsStageDistribution(),
        ]);
        setKpis(kpiData);
        setVolumeData(volume);
        setStageData(stages);
      } catch (err) {
        setError(handleError('analytics.load', err, '지표 데이터를 불러오지 못했습니다.'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-textStrong">지표 분석</h1>
          <p className="text-neutral-textMuted">케이스 처리 현황과 AI 활용률을 확인하세요.</p>
        </div>
        <Button variant="secondary" icon={<Download className="h-4 w-4" />}>
          리포트 다운로드
        </Button>
      </div>

      {error && (
        <Banner variant="danger" title="오류">
          {error}
        </Banner>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading && kpis.length === 0
          ? Array.from({ length: 4 }).map((_, idx) => <Skeleton key={idx} className="h-24" />)
          : kpis.map((kpi) => (
              <Card key={kpi.label} className="border-l-4 border-l-brand-primary">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-neutral-textMuted uppercase">{kpi.label}</p>
                    <p className="text-2xl font-bold text-neutral-textStrong mt-1">{kpi.value}</p>
                  </div>
                  <span className="text-xs text-status-info flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {kpi.change}
                  </span>
                </div>
              </Card>
            ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="월별 처리 건수">
          <div className="h-64">
            {loading && volumeData.length === 0 ? (
              <Skeleton className="h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="cases" stroke="#1F4B99" fill="#E0E7FF" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card title="케이스 단계 분포">
          <div className="h-64">
            {loading && stageData.length === 0 ? (
              <Skeleton className="h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#1F4B99" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card title="AI 품질 지표">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 border border-neutral-border rounded-lg">
            <p className="text-neutral-textMuted">평균 신뢰도</p>
            <p className="text-xl font-semibold text-neutral-textStrong">76%</p>
          </div>
          <div className="p-4 border border-neutral-border rounded-lg">
            <p className="text-neutral-textMuted">편집 필요 비율</p>
            <p className="text-xl font-semibold text-neutral-textStrong">18%</p>
          </div>
          <div className="p-4 border border-neutral-border rounded-lg">
            <p className="text-neutral-textMuted">근거 누락 알림</p>
            <p className="text-xl font-semibold text-neutral-textStrong">6건</p>
          </div>
        </div>
      </Card>
    </div>
  );
};
