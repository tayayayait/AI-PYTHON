import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Banner, Button, Modal, Toast, Skeleton } from './ui';
import {
  Check,
  X,
  Sparkles,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { OCRField, OCRReviewData } from '../types';
import { fetchOCRReview, runOcrCorrection } from '../services/dataService';
import { useAppStore } from '../store/useAppStore';
import { isNameLabel, isSensitiveLabel, maskSensitiveFieldValue } from '../utils/mask';
import { handleError } from '../services/errorPolicy';
import { MODAL_MESSAGES, TOAST_MESSAGES } from '../services/uiMessages';

type Region = {
  page: number;
  top: number;
  left: number;
  width: number;
  height: number;
};

export const OCRReview: React.FC = () => {
  const caseId = useAppStore((state) => state.selectedCaseId);
  const maskSensitive = useAppStore((state) => state.maskSensitive);
  const [ocrData, setOcrData] = useState<OCRReviewData | null>(null);
  const [fields, setFields] = useState<OCRField[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(1);
  const [viewMode, setViewMode] = useState<'page' | 'scroll'>('scroll');
  const [activeFieldId, setActiveFieldId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'info' | 'warning' | 'danger'; message: string } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [loading, setLoading] = useState(true);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const zoomLevels = [0.8, 1, 1.25, 1.5];
  const zoom = zoomLevels[zoomIndex];

  const fieldRegions: Record<string, Region> = {
    '1': { page: 0, top: 18, left: 12, width: 40, height: 6 },
    '2': { page: 0, top: 25, left: 12, width: 38, height: 6 },
    '3': { page: 0, top: 42, left: 62, width: 30, height: 6 },
    '4': { page: 0, top: 55, left: 12, width: 30, height: 6 },
    '5': { page: 1, top: 30, left: 15, width: 35, height: 6 },
  };

  const fieldMap = useMemo(() => new Map(fields.map((f) => [f.id, f])), [fields]);

  const regionsByPage = useMemo(() => {
    const map = new Map<number, Array<[string, Region]>>();
    Object.entries(fieldRegions).forEach(([fieldId, region]) => {
      if (!map.has(region.page)) map.set(region.page, []);
      map.get(region.page)?.push([fieldId, region]);
    });
    return map;
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchOCRReview(caseId);
        setOcrData(data);
        setFields(data.fields);
        setActiveFieldId(data.fields[0]?.id ?? null);
      } catch (err) {
        setErrorBanner(handleError('ocrReview.load', err, 'OCR 데이터를 불러오지 못했습니다.'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [caseId]);

  const docPages = ocrData?.documents ?? [];
  const basePage = docPages[0] ?? { width: 600, height: 800 };
  const pageWidth = basePage.width * zoom;
  const pageHeight = basePage.height * zoom;
  const pageGap = 24;
  const blockHeight = pageHeight + pageGap;
  const totalHeight = docPages.length * blockHeight;

  const scrollToPage = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ top: index * blockHeight, behavior: 'smooth' });
  };

  const goToPage = (index: number) => {
    if (docPages.length === 0) return;
    const safeIndex = Math.min(docPages.length - 1, Math.max(0, index));
    setPageIndex(safeIndex);
    if (viewMode === 'scroll') {
      scrollToPage(safeIndex);
    }
  };

  useEffect(() => {
    if (!activeFieldId) return;
    const region = fieldRegions[activeFieldId];
    if (!region) return;
    if (viewMode === 'page') {
      setPageIndex(region.page);
      return;
    }
    setPageIndex(region.page);
    scrollToPage(region.page);
  }, [activeFieldId, viewMode]);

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
    if (docPages.length === 0) return;
    if (pageIndex >= docPages.length) {
      setPageIndex(docPages.length - 1);
    }
  }, [docPages.length, pageIndex]);

  useEffect(() => {
    if (viewMode !== 'scroll') return;
    const node = scrollRef.current;
    if (!node) return;
    const update = () => {
      setViewportHeight(node.clientHeight);
      setScrollTop(node.scrollTop);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [viewMode, blockHeight, docPages.length]);

  useEffect(() => {
    if (viewMode !== 'scroll') return;
    scrollToPage(pageIndex);
  }, [viewMode, zoomIndex]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop: nextScrollTop, clientHeight } = scrollRef.current;
    setScrollTop(nextScrollTop);
    setViewportHeight(clientHeight);
    if (docPages.length > 0) {
      const nextIndex = Math.min(docPages.length - 1, Math.max(0, Math.floor(nextScrollTop / blockHeight)));
      setPageIndex(nextIndex);
    }
  };

  const handleRunAICorrection = async (id: string, currentValue: string, label: string) => {
    setErrorBanner(null);
    setLoadingId(id);
    const corrected = await runOcrCorrection(currentValue, label);
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, suggestedValue: corrected } : f)));
    setLoadingId(null);
  };

  const handleAcceptSuggestion = (id: string) => {
    setFields((prev) =>
      prev.map((f) => {
        if (f.id === id && f.suggestedValue) {
          return { ...f, value: f.suggestedValue, suggestedValue: undefined, isEdited: true, confidence: 1.0 };
        }
        return f;
      })
    );
    setIsDirty(true);
  };

  const handleRejectSuggestion = (id: string) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, suggestedValue: undefined } : f)));
    setIsDirty(true);
  };

  const handleSelectField = (id: string) => {
    setActiveFieldId(id);
    const region = fieldRegions[id];
    if (region) {
      if (viewMode === 'scroll') {
        scrollToPage(region.page);
      } else {
        setPageIndex(region.page);
      }
    }
  };

  const triggerToast = (type: 'success' | 'info' | 'warning' | 'danger', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleSaveReview = () => {
    if (saveState === 'saving') return;
    setSaveState('saving');

    window.setTimeout(() => {
      const hasLowConfidence = fields.some((field) => field.confidence < 0.8 && !field.isEdited);
      if (hasLowConfidence) {
        setSaveState('error');
        setErrorBanner('저신뢰 필드가 아직 검토되지 않았습니다. 수정 후 저장해주세요.');
        triggerToast('danger', TOAST_MESSAGES.REVIEW_SAVE_BLOCKED);
        return;
      }

      setSaveState('saved');
      setIsDirty(false);
      triggerToast('success', TOAST_MESSAGES.REVIEW_SAVE_SUCCESS);
    }, 600);

    window.setTimeout(() => setSaveState('idle'), 2600);
  };

  const handleRejectDocument = () => {
    if (isDirty) {
      setShowExitModal(true);
      return;
    }
    triggerToast('warning', TOAST_MESSAGES.DOCUMENT_REJECTED);
  };

  const renderRegions = (regions: Array<[string, Region]>) =>
    regions.map(([fieldId, region]) => {
      const field = fieldMap.get(fieldId);
      const isLow = field ? field.confidence < 0.8 : false;
      const isActive = fieldId === activeFieldId;
      return (
        <div
          key={fieldId}
          className={`absolute rounded border-2 ${
            isActive
              ? 'border-brand-primary bg-brand-primary/20'
              : isLow
                ? 'border-yellow-400 bg-yellow-200/20'
                : 'border-blue-300 bg-blue-200/10'
          }`}
          style={{
            top: `${region.top}%`,
            left: `${region.left}%`,
            width: `${region.width}%`,
            height: `${region.height}%`,
          }}
        >
          {isActive && (
            <span className="absolute -top-5 left-0 text-[10px] text-white bg-brand-primary px-2 py-0.5 rounded">
              선택됨
            </span>
          )}
        </div>
      );
    });

  const currentRegions = regionsByPage.get(pageIndex) ?? [];

  const startIndex = Math.max(0, Math.floor(scrollTop / blockHeight) - 1);
  const endIndex = Math.min(
    Math.max(docPages.length - 1, 0),
    Math.ceil((scrollTop + viewportHeight) / blockHeight) + 1
  );
  const visiblePages = docPages.slice(startIndex, endIndex + 1);

  return (
    <div className="h-full flex flex-col">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
        <h1 className="text-2xl font-bold text-neutral-textStrong">문서 OCR 검토</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" onClick={handleRejectDocument}>
            문서 반려
          </Button>
          <Button onClick={handleSaveReview} isLoading={saveState === 'saving'}>
            검토 저장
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
        {/* Document Viewer */}
        <div className="flex-1 bg-neutral-textStrong rounded-lg flex flex-col overflow-hidden relative shadow-lg">
          <div className="bg-black/30 p-2 flex justify-between items-center text-white backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">{docPages[pageIndex]?.name ?? '문서 로딩 중'}</span>
              <div className="flex items-center gap-1 text-xs">
                <button
                  className={`px-2 py-1 rounded ${viewMode === 'page' ? 'bg-white/20' : 'text-white/70 hover:bg-white/10'}`}
                  onClick={() => setViewMode('page')}
                >
                  페이지
                </button>
                <button
                  className={`px-2 py-1 rounded ${viewMode === 'scroll' ? 'bg-white/20' : 'text-white/70 hover:bg-white/10'}`}
                  onClick={() => setViewMode('scroll')}
                >
                  스크롤
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="p-1 hover:bg-white/20 rounded"
                onClick={() => goToPage(pageIndex - 1)}
                disabled={docPages.length === 0 || pageIndex === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs">
                {docPages.length === 0 ? '0 / 0' : `${pageIndex + 1} / ${docPages.length}`}
              </span>
              <button
                className="p-1 hover:bg-white/20 rounded"
                onClick={() => goToPage(pageIndex + 1)}
                disabled={docPages.length === 0 || pageIndex === docPages.length - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-white/30 mx-2"></div>
              <button
                className="p-1 hover:bg-white/20 rounded"
                onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                disabled={zoomIndex === 0}
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="text-xs">{Math.round(zoom * 100)}%</span>
              <button
                className="p-1 hover:bg-white/20 rounded"
                onClick={() => setZoomIndex((z) => Math.min(zoomLevels.length - 1, z + 1))}
                disabled={zoomIndex === zoomLevels.length - 1}
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>

          {viewMode === 'page' ? (
            <div className="flex-1 overflow-auto bg-gray-900">
              <div className="p-6 flex justify-center">
                <div className="relative" style={{ width: pageWidth, height: pageHeight }}>
                  {loading || !docPages[pageIndex]?.src ? (
                    <Skeleton className="w-full h-full" />
                  ) : (
                    <img
                      src={docPages[pageIndex].src}
                      alt={docPages[pageIndex].name}
                      className="w-full h-full object-cover rounded-md shadow-lg"
                    />
                  )}
                  <div className="absolute inset-0">{renderRegions(currentRegions)}</div>
                </div>
              </div>
            </div>
          ) : (
            <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-auto bg-gray-900">
              {loading && docPages.length === 0 ? (
                <div className="p-6 flex justify-center">
                  <Skeleton className="w-[600px] h-[800px]" />
                </div>
              ) : (
                <div className="relative w-full" style={{ height: totalHeight }}>
                  {visiblePages.map((page, idx) => {
                    const currentIndex = startIndex + idx;
                    const regions = regionsByPage.get(currentIndex) ?? [];
                    return (
                      <div
                        key={page.id}
                        className="absolute left-0 right-0 flex justify-center"
                        style={{ top: currentIndex * blockHeight }}
                      >
                        <div className="relative" style={{ width: pageWidth, height: pageHeight }}>
                          <img
                            src={page.src}
                            alt={page.name}
                            className="w-full h-full object-cover rounded-md shadow-lg"
                          />
                          <div className="absolute inset-0">{renderRegions(regions)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fields List */}
        <div className="w-full lg:w-[450px] bg-white border border-neutral-border rounded-lg shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-neutral-border bg-gray-50">
            <h3 className="font-bold text-neutral-textStrong">추출 필드</h3>
            <p className="text-xs text-neutral-textMuted">낮은 신뢰도 필드는 주의 깊게 검토하세요.</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-neutral-textMuted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-status-warning"></span> 저신뢰 필드
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-brand-primary"></span> 선택 필드
              </span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loading && fields.length === 0 && <Skeleton className="h-16" />}
            {fields.map((field) => {
              const sensitiveField = maskSensitive && (isNameLabel(field.label) || isSensitiveLabel(field.label));
              const maskedSuggestion = field.suggestedValue
                ? maskSensitive
                  ? maskSensitiveFieldValue(field.label, field.suggestedValue)
                  : field.suggestedValue
                : undefined;

              return (
                <div
                  key={field.id}
                  onClick={() => handleSelectField(field.id)}
                  className={`p-3 rounded-md border transition-colors cursor-pointer ${
                    field.id === activeFieldId
                      ? 'border-brand-primary bg-brand-primary/5'
                      : field.confidence < 0.8
                        ? 'border-yellow-300 bg-yellow-50'
                        : 'border-neutral-border bg-white'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-bold text-neutral-textStrong uppercase">{field.label}</label>
                    {field.confidence < 0.8 && (
                      <div className="flex items-center text-yellow-700 text-xs">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        낮은 신뢰도
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <div className="flex-1">
                      <input
                        type={sensitiveField ? 'password' : 'text'}
                        value={field.value}
                        onChange={(e) => {
                          setFields((prev) =>
                            prev.map((f) => (f.id === field.id ? { ...f, value: e.target.value, isEdited: true } : f))
                          );
                          setIsDirty(true);
                        }}
                        className="w-full text-sm border-b border-dashed border-neutral-textMuted bg-transparent focus:outline-none focus:border-brand-primary pb-1"
                      />
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRunAICorrection(field.id, field.value, field.label);
                      }}
                      className="text-brand-primary hover:bg-brand-primary/10 p-1 rounded"
                      disabled={!!loadingId}
                      title="AI 수정 제안"
                    >
                      <Sparkles className={`h-4 w-4 ${loadingId === field.id ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  {/* AI Suggestion UI */}
                  {field.suggestedValue && (
                    <div className="mt-2 p-2 bg-brand-primary/5 rounded border border-brand-primary/20 flex justify-between items-center animate-in fade-in slide-in-from-top-1">
                      <div className="text-xs">
                        <span className="font-semibold text-brand-primary">AI 제안:</span>
                        <span className="ml-2 text-neutral-textStrong">{maskedSuggestion}</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAcceptSuggestion(field.id);
                          }}
                          className="p-1 hover:bg-green-100 text-green-600 rounded"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRejectSuggestion(field.id);
                          }}
                          className="p-1 hover:bg-red-100 text-red-600 rounded"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {toast && <Toast variant={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <Modal
        isOpen={showExitModal}
        title={MODAL_MESSAGES.UNSAVED_REJECT.title}
        description={MODAL_MESSAGES.UNSAVED_REJECT.description}
        confirmLabel={MODAL_MESSAGES.UNSAVED_REJECT.confirmLabel}
        cancelLabel={MODAL_MESSAGES.UNSAVED_REJECT.cancelLabel}
        onConfirm={() => {
          setShowExitModal(false);
          setIsDirty(false);
          triggerToast('warning', TOAST_MESSAGES.DOCUMENT_REJECTED);
        }}
        onCancel={() => setShowExitModal(false)}
      />
    </div>
  );
};
