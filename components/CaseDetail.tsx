import React, { useEffect, useRef, useState } from 'react';
import { Card, Button, Badge, TextArea, Banner, Modal, Toast, Skeleton } from './ui';
import { advanceCaseStatus, fetchCaseDetail, logAiAction, runCaseAnalysis } from '../services/dataService';
import { CaseDetailData, CaseStatus, AIResult } from '../types';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { maskName } from '../utils/mask';
import { handleError } from '../services/errorPolicy';
import { buildAdvanceToast, MODAL_MESSAGES, TOAST_MESSAGES } from '../services/uiMessages';
import {
  ArrowLeft,
  Save,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  XCircle,
  PencilLine,
} from 'lucide-react';

interface CaseDetailProps {
  caseId?: string;
  onBack?: () => void;
}

export const CaseDetail: React.FC<CaseDetailProps> = ({ caseId, onBack }) => {
  const navigate = useNavigate();
  const params = useParams<{ caseId: string }>();
  const storedCaseId = useAppStore((state) => state.selectedCaseId);
  const setSelectedCaseId = useAppStore((state) => state.setSelectedCaseId);
  const maskSensitive = useAppStore((state) => state.maskSensitive);
  const resolvedCaseId = caseId || params.caseId || storedCaseId;

  const [loading, setLoading] = useState(false);
  const [caseLoading, setCaseLoading] = useState(true);
  const [caseError, setCaseError] = useState<string | null>(null);
  const [caseDetail, setCaseDetail] = useState<CaseDetailData | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AIResult | null>(null);
  const [editedSummary, setEditedSummary] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [activeTab, setActiveTab] = useState<'source' | 'documents'>('source');
  const [activeSourceTab, setActiveSourceTab] = useState<'chat' | 'call' | 'email'>('chat');
  const [aiStatus, setAiStatus] = useState<'suggested' | 'confirmed' | 'ignored' | 'edited'>('suggested');
  const [isEditing, setIsEditing] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'info' | 'warning' | 'danger'; message: string } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  useEffect(() => {
    if (!resolvedCaseId) return;

    const loadCase = async () => {
      try {
        setCaseError(null);
        setCaseLoading(true);
        const data = await fetchCaseDetail(resolvedCaseId);
        setCaseDetail(data);
        setSelectedCaseId(data.id);
        if (data.ai) {
          setAiAnalysis(data.ai);
          setEditedSummary(data.ai.summary);
        } else {
          setAiAnalysis(null);
          setEditedSummary('');
        }
        setEvidenceNote('경력 공백 관련 서류 제출 여부 확인 필요');
        setAiStatus('suggested');
        setIsEditing(false);
        setIsDirty(false);
      } catch (err) {
        setCaseError(handleError('caseDetail.load', err, '케이스 데이터를 불러오지 못했습니다.'));
      } finally {
        setCaseLoading(false);
      }
    };

    loadCase();
  }, [resolvedCaseId, setSelectedCaseId]);

  const handleRunAI = async () => {
    if (!caseDetail) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const result = await runCaseAnalysis(caseDetail.context);
      setAiAnalysis(result);
      setEditedSummary(result.summary);
      setEvidenceNote('경력 공백 관련 서류 제출 여부 확인 필요');
      setAiStatus('suggested');
      setIsEditing(false);
      setIsDirty(false);
    } catch (err) {
      setErrorBanner(handleError('caseDetail.ai', err, 'AI 분석 요청에 실패했습니다. 네트워크 상태를 확인해주세요.'));
    } finally {
      setLoading(false);
    }
  };

  const triggerToast = (type: 'success' | 'info' | 'warning' | 'danger', message: string) => {
    setToast({ type, message });
    const timerId = window.setTimeout(() => setToast(null), 3000);
    timersRef.current.push(timerId);
  };

  const handleSave = () => {
    if (saveState === 'saving') return;
    setSaveState('saving');

    const timer1 = window.setTimeout(() => {
      if (editedSummary.trim().length === 0) {
        setSaveState('error');
        setErrorBanner('요약이 비어 있어 저장할 수 없습니다.');
        triggerToast('danger', TOAST_MESSAGES.SAVE_INVALID);
        return;
      }
      setSaveState('saved');
      setIsDirty(false);
      triggerToast('success', TOAST_MESSAGES.SAVE_SUCCESS);
      if (caseDetail && aiAnalysis) {
        logAiAction({
          caseId: caseDetail.id,
          action: 'save',
          actor: 'operator',
          summaryBefore: aiAnalysis.summary,
          summaryAfter: editedSummary,
        });
      }
    }, 600);
    const timer2 = window.setTimeout(() => setSaveState('idle'), 2600);
    timersRef.current.push(timer1, timer2);
  };

  const handleToggleEdit = () => {
    if (!aiAnalysis) return;
    if (!isEditing && caseDetail) {
      logAiAction({
        caseId: caseDetail.id,
        action: 'edit',
        actor: 'operator',
        summaryBefore: aiAnalysis.summary,
        summaryAfter: editedSummary,
      });
    }
    setIsEditing((prev) => !prev);
    setAiStatus('edited');
    setIsDirty(true);
  };

  const handleAccept = () => {
    if (!aiAnalysis) return;
    setAiStatus('confirmed');
    setIsEditing(false);
    setIsDirty(true);
    if (caseDetail) {
      logAiAction({
        caseId: caseDetail.id,
        action: 'accept',
        actor: 'operator',
        summaryBefore: aiAnalysis.summary,
        summaryAfter: editedSummary,
      });
    }
  };

  const handleReject = () => {
    if (!aiAnalysis) return;
    setAiStatus('ignored');
    setIsEditing(false);
    setIsDirty(true);
    if (caseDetail) {
      logAiAction({
        caseId: caseDetail.id,
        action: 'reject',
        actor: 'operator',
        summaryBefore: aiAnalysis.summary,
        summaryAfter: editedSummary,
      });
    }
  };

  const handleAdvanceStep = async () => {
    if (!caseDetail) return;
    if (caseDetail.status === CaseStatus.COMPLETED) {
      triggerToast('info', TOAST_MESSAGES.CASE_ALREADY_COMPLETED);
      return;
    }
    setIsAdvancing(true);
    setErrorBanner(null);
    try {
      const updated = await advanceCaseStatus(caseDetail.id, caseDetail.status);
      setCaseDetail(updated);
      setSelectedCaseId(updated.id);
      triggerToast('success', buildAdvanceToast(statusBadgeLabel[updated.status]));
    } catch (err) {
      setErrorBanner(handleError('caseDetail.advance', err, '다음 단계 처리에 실패했습니다.'));
    } finally {
      setIsAdvancing(false);
    }
  };

  const handleBack = () => {
    if (onBack) return onBack();
    navigate('/dashboard');
  };

  const aiStatusLabel = {
    suggested: 'AI 제안',
    confirmed: '확정됨',
    ignored: '무시됨',
    edited: '편집됨',
  } as const;

  const aiStatusVariant = {
    suggested: 'info',
    confirmed: 'success',
    ignored: 'pending',
    edited: 'warning',
  } as const;

  const statusBadgeLabel = {
    [CaseStatus.NEW]: '신규',
    [CaseStatus.IN_PROGRESS]: '진행중',
    [CaseStatus.PENDING]: '보류',
    [CaseStatus.RISK]: '리스크',
    [CaseStatus.COMPLETED]: '완료',
  };

  const statusBadgeVariant = {
    [CaseStatus.NEW]: 'info',
    [CaseStatus.IN_PROGRESS]: 'info',
    [CaseStatus.PENDING]: 'pending',
    [CaseStatus.RISK]: 'danger',
    [CaseStatus.COMPLETED]: 'success',
  } as const;

  if (!resolvedCaseId) {
    return (
      <Banner variant="warning" title="케이스 없음">
        선택된 케이스가 없습니다.
      </Banner>
    );
  }

  if (caseLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!caseDetail) {
    return (
      <Banner variant="danger" title="케이스 오류">
        {caseError || '케이스 데이터를 불러오지 못했습니다.'}
      </Banner>
    );
  }

  const displayApplicantName = maskSensitive ? maskName(caseDetail.applicantName) : caseDetail.applicantName;
  const displayContext = maskSensitive
    ? caseDetail.context.replaceAll(caseDetail.applicantName, displayApplicantName)
    : caseDetail.context;


  return (
    <div className="h-full flex flex-col">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
        <div className="flex items-center">
          <button
            onClick={() => (isDirty ? setShowExitModal(true) : handleBack())}
            className="mr-4 p-2 hover:bg-neutral-border rounded-full transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-neutral-text" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-neutral-textStrong">{displayApplicantName}</h1>
              <Badge variant={statusBadgeVariant[caseDetail.status]} showIcon>
                {statusBadgeLabel[caseDetail.status]}
              </Badge>
              {saveState === 'saved' && (
                <Badge variant="success" showIcon>
                  저장 완료
                </Badge>
              )}
            </div>
            <p className="text-sm text-neutral-textMuted">
              {caseDetail.type} · ID: {caseDetail.id}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleSave} isLoading={saveState === 'saving'} icon={<Save className="h-4 w-4" />}>
            저장
          </Button>
          <Button
            variant="primary"
            icon={<CheckCircle className="h-4 w-4" />}
            isLoading={isAdvancing}
            onClick={handleAdvanceStep}
          >
            다음 단계 처리
          </Button>
        </div>
      </div>

      {errorBanner && (
        <div className="mb-4">
          <Banner variant="danger" title="오류" onClose={() => setErrorBanner(null)}>
            {errorBanner}
          </Banner>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* Left Pane: Source Data */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="bg-white border-b border-neutral-border flex">
            <button
              onClick={() => setActiveTab('source')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'source' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-neutral-textMuted'
              }`}
            >
              원본 데이터
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-4 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'documents' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-neutral-textMuted'
              }`}
            >
              문서 ({caseDetail.documents.length})
            </button>
          </div>

          <div className="flex-1 bg-white border border-t-0 border-neutral-border overflow-y-auto p-4 shadow-sm rounded-b-lg">
            {activeTab === 'source' ? (
              <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-md border border-neutral-border">
                  <h4 className="text-sm font-bold text-neutral-textStrong mb-2 uppercase text-xs">신청자 입력 원본</h4>
                  <p className="text-sm text-neutral-text whitespace-pre-line">{displayContext}</p>
                </div>

                <div className="bg-white border border-neutral-border rounded-lg">
                  <div className="flex border-b border-neutral-border">
                    <button
                      onClick={() => setActiveSourceTab('chat')}
                      className={`px-4 py-2 text-sm font-medium ${
                        activeSourceTab === 'chat' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-neutral-textMuted'
                      }`}
                    >
                      채팅
                    </button>
                    <button
                      onClick={() => setActiveSourceTab('call')}
                      className={`px-4 py-2 text-sm font-medium ${
                        activeSourceTab === 'call' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-neutral-textMuted'
                      }`}
                    >
                      통화
                    </button>
                    <button
                      onClick={() => setActiveSourceTab('email')}
                      className={`px-4 py-2 text-sm font-medium ${
                        activeSourceTab === 'email' ? 'text-brand-primary border-b-2 border-brand-primary' : 'text-neutral-textMuted'
                      }`}
                    >
                      이메일
                    </button>
                  </div>
                  <div className="p-4">
                    {activeSourceTab === 'chat' && (
                      <div className="space-y-4">
                        {caseDetail.sources.chat.length === 0 && (
                          <p className="text-sm text-neutral-textMuted">채팅 기록이 없습니다.</p>
                        )}
                        {caseDetail.sources.chat.map((msg) => (
                          <div key={msg.id} className={`flex gap-3 ${msg.role === 'client' ? 'flex-row-reverse' : ''}`}>
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                msg.role === 'client' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                              }`}
                            >
                              {msg.sender}
                            </div>
                            <div
                              className={`p-3 rounded-lg text-sm max-w-[70%] ${
                                msg.role === 'client'
                                  ? 'bg-blue-50 text-neutral-text rounded-tr-none'
                                  : 'bg-gray-100 text-neutral-text rounded-tl-none'
                              }`}
                            >
                              <p>{msg.message}</p>
                              <span className="text-xs text-neutral-textMuted mt-1 block">{msg.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeSourceTab === 'call' && (
                      <div className="space-y-3 text-sm text-neutral-text">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-neutral-textMuted">통화 일자: {caseDetail.sources.call.date}</span>
                          <Badge variant="info" showIcon>
                            {caseDetail.sources.call.duration}
                          </Badge>
                        </div>
                        <p className="text-sm text-neutral-text">{caseDetail.sources.call.summary}</p>
                        <div className="pt-2 border-t border-neutral-border">
                          <h5 className="text-xs font-semibold text-neutral-textStrong uppercase mb-2">액션 아이템</h5>
                          <ul className="space-y-1">
                            {caseDetail.sources.call.actionItems.map((item) => (
                              <li key={item} className="flex items-center gap-2 text-sm">
                                <span className="h-1.5 w-1.5 rounded-full bg-brand-primary"></span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {activeSourceTab === 'email' && (
                      <div className="space-y-3">
                        {caseDetail.sources.email.length === 0 && (
                          <p className="text-sm text-neutral-textMuted">이메일 기록이 없습니다.</p>
                        )}
                        {caseDetail.sources.email.map((email) => (
                          <div key={email.id} className="border border-neutral-border rounded-md p-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-semibold text-neutral-textStrong">{email.subject}</p>
                                <p className="text-xs text-neutral-textMuted">{email.from}</p>
                              </div>
                              <span className="text-xs text-neutral-textMuted">{email.time}</span>
                            </div>
                            <p className="text-sm text-neutral-text mt-2">{email.preview}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {caseDetail.documents.length === 0 && (
                  <p className="text-sm text-neutral-textMuted">등록된 문서가 없습니다.</p>
                )}
                {caseDetail.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="border border-neutral-border rounded p-4 flex flex-col items-center justify-center hover:bg-gray-50 cursor-pointer h-32"
                  >
                    <FileTextIcon className="h-8 w-8 text-neutral-textMuted mb-2" />
                    <span className="text-sm font-medium text-neutral-text">{doc.name}</span>
                    <span className="text-xs text-neutral-textMuted mt-1">{doc.pageCount}p</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: AI Analysis */}
        <div className="w-full lg:w-[450px] flex flex-col gap-4 overflow-y-auto">
          {loading ? (
            <Card title="AI 분석 중" className="border-t-4 border-t-brand-primary">
              <div className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              </div>
            </Card>
          ) : !aiAnalysis ? (
            <div className="flex-1 bg-white border border-neutral-border rounded-lg shadow-sm flex flex-col items-center justify-center p-8 text-center">
              <div className="bg-brand-primary/10 p-4 rounded-full mb-4">
                <Sparkles className="h-8 w-8 text-brand-primary" />
              </div>
              <h3 className="text-lg font-bold text-neutral-textStrong mb-2">AI 케이스 어시스턴트</h3>
              <p className="text-neutral-textMuted text-sm mb-6">
                케이스 맥락을 기반으로 요약, 근거, 위험 평가, 추천을 제공합니다.
              </p>
              <Button onClick={handleRunAI} icon={<Sparkles className="h-4 w-4" />}>
                분석 요청
              </Button>
            </div>
          ) : aiStatus === 'ignored' ? (
            <Card title="AI 결과" className="border-t-4 border-t-neutral-border">
              <div className="flex flex-col items-center text-center gap-3">
                <XCircle className="h-8 w-8 text-neutral-textMuted" />
                <p className="text-sm text-neutral-textStrong">AI 결과가 무시되었습니다.</p>
                <p className="text-xs text-neutral-textMuted">필요 시 다시 활성화할 수 있습니다.</p>
                <Button variant="secondary" onClick={() => setAiStatus('suggested')}>
                  AI 결과 복원
                </Button>
              </div>
            </Card>
          ) : (
            <>
              <div className="bg-white border border-neutral-border rounded-lg p-3 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={aiStatusVariant[aiStatus]} showIcon>
                    {aiStatusLabel[aiStatus]}
                  </Badge>
                  <span className="text-xs text-neutral-textMuted">생성: {aiAnalysis.generatedAt}</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="h-8 px-3 text-xs"
                    icon={<PencilLine className="h-3 w-3" />}
                    onClick={handleToggleEdit}
                  >
                    편집
                  </Button>
                  <Button
                    variant="primary"
                    className="h-8 px-3 text-xs"
                    icon={<CheckCircle className="h-3 w-3" />}
                    onClick={handleAccept}
                  >
                    확정
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-8 px-3 text-xs"
                    icon={<XCircle className="h-3 w-3" />}
                    onClick={handleReject}
                  >
                    무시
                  </Button>
                </div>
              </div>

              {/* AI Summary Card */}
              <Card
                title="AI 요약"
                className="border-t-4 border-t-brand-primary"
                actions={
                  <Badge variant="info" showIcon>
                    AI 생성됨
                  </Badge>
                }
              >
                <div className="space-y-4">
                  <TextArea
                    value={editedSummary}
                    onChange={(e) => {
                      setEditedSummary(e.target.value);
                      setIsDirty(true);
                    }}
                    rows={4}
                    className="text-sm"
                    readOnly={!isEditing}
                  />
                  <div className="flex justify-end space-x-2 text-xs">
                    <button
                      className="text-neutral-textMuted hover:text-brand-primary underline"
                      onClick={() => setEditedSummary(aiAnalysis.summary)}
                    >
                      원본으로 초기화
                    </button>
                  </div>
                </div>
              </Card>

              {/* Evidence */}
              <Card title="근거">
                <div className="space-y-3">
                  {aiAnalysis.evidence.map((item) => (
                    <div key={item.id} className="border border-neutral-border rounded-md p-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-neutral-textStrong">{item.title}</h4>
                        <Badge variant="pending" showIcon>
                          {item.source}
                        </Badge>
                      </div>
                      <p className="text-xs text-neutral-textMuted mt-2">{item.detail}</p>
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-textStrong mb-1">근거 메모</label>
                    <TextArea
                      value={evidenceNote}
                      onChange={(e) => {
                        setEvidenceNote(e.target.value);
                        setIsDirty(true);
                      }}
                      rows={3}
                      className="text-sm"
                      readOnly={!isEditing}
                    />
                  </div>
                </div>
              </Card>

              {/* Confidence & Cautions */}
              <Card title="신뢰도 / 주의">
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-neutral-textStrong">신뢰도</span>
                      <span className="text-neutral-textMuted">{aiAnalysis.confidence.score}%</span>
                    </div>
                    <div className="h-2 bg-neutral-border rounded-full mt-2">
                      <div
                        className={`h-2 rounded-full ${
                          aiAnalysis.confidence.score >= 75
                            ? 'bg-status-success'
                            : aiAnalysis.confidence.score >= 50
                              ? 'bg-status-warning'
                              : 'bg-status-danger'
                        }`}
                        style={{ width: `${aiAnalysis.confidence.score}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-neutral-textStrong uppercase mb-2">주의 사항</h5>
                    <ul className="space-y-2 text-xs text-neutral-textMuted">
                      {aiAnalysis.confidence.cautions.map((caution) => (
                        <li key={caution} className="flex items-start gap-2">
                          <AlertTriangle className="h-3 w-3 text-status-warning mt-0.5" />
                          <span>{caution}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>

              {/* Recommendations */}
              <Card title="추천 조치">
                <ul className="space-y-2">
                  {aiAnalysis.recommendations.map((rec: string, i: number) => (
                    <li key={i} className="flex items-start text-sm text-neutral-text">
                      <span className="mr-2 text-brand-primary">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 pt-4 border-t border-neutral-border">
                  <Button variant="secondary" className="w-full text-xs h-8">
                    작업 목록에 추가
                  </Button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      {toast && <Toast variant={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <Modal
        isOpen={showExitModal}
        title={MODAL_MESSAGES.UNSAVED_EXIT.title}
        description={MODAL_MESSAGES.UNSAVED_EXIT.description}
        confirmLabel={MODAL_MESSAGES.UNSAVED_EXIT.confirmLabel}
        cancelLabel={MODAL_MESSAGES.UNSAVED_EXIT.cancelLabel}
        onConfirm={() => {
          setShowExitModal(false);
          setIsDirty(false);
          handleBack();
        }}
        onCancel={() => setShowExitModal(false)}
      />
    </div>
  );
};

// Simple icon component for placeholder usage
const FileTextIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);
