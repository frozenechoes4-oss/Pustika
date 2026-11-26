import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  MessageSquarePlus,
  MousePointer2,
  Printer,
  RotateCcw,
  Send,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  formatLocalizedNumber,
  formatRelativeTime,
  getRoleLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import type {
  AccessRole,
  AclEntry,
  AnnotationColor,
  AnnotationRecord,
  DefaultMemberRole,
  DocumentCapabilities,
  FolderRecord,
  Language,
  MemberEntry,
  PdfDocumentRecord,
  PresenceRecord,
  Visibility,
} from '../types';
import { SCHEMA_LIMITS } from '../utils/accessControl';
import { loadPdfDocument } from '../utils/pdfEngine';
import { AccessControlPanel } from './AccessControlPanel';

interface PdfViewerWorkspaceProps {
  lang: Language;
  document: PdfDocumentRecord;
  pdfBytes: Uint8Array | null;
  loadingPdf: boolean;
  capabilities: DocumentCapabilities;
  currentUserId: string;
  aclEntries: AclEntry[];
  members: MemberEntry[];
  folders: FolderRecord[];
  annotations: AnnotationRecord[];
  presence: PresenceRecord[];
  initialTab: 'comments' | 'access';
  onBack: () => void;
  onDownload: () => void;
  onPageChange: (page: number) => void;
  onCreateAnnotation: (input: {
    page: number;
    x: number;
    y: number;
    content: string;
    color: AnnotationColor;
  }) => Promise<void>;
  onToggleAnnotationStatus: (annotationId: string, nextStatus: 'open' | 'resolved') => Promise<void>;
  onDeleteAnnotation: (annotationId: string) => Promise<void>;
  onAddReply: (annotationId: string, content: string) => Promise<void>;
  onUpdatePolicy: (
    patch: Partial<{
      title: string;
      description: string;
      folderId: string;
      visibility: Visibility;
      defaultMemberRole: DefaultMemberRole;
      allowDownload: boolean;
      allowPrint: boolean;
      allowShare: boolean;
      tags: string[];
    }>,
  ) => Promise<void>;
  onUpsertAcl: (member: MemberEntry, role: AccessRole, canDownload: boolean) => Promise<void>;
  onRevokeAcl: (memberUid: string) => Promise<void>;
}

const PIN_BG: Record<AnnotationColor, string> = {
  cobalt: 'bg-[#0F4C81] text-white border-white',
  amber: 'bg-amber-600 text-white border-white',
  emerald: 'bg-emerald-600 text-white border-white',
  rose: 'bg-rose-600 text-white border-white',
};

const COLOR_DOT: Record<AnnotationColor, string> = {
  cobalt: 'bg-[#0F4C81]',
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-600',
  rose: 'bg-rose-600',
};

export function PdfViewerWorkspace({
  lang,
  document,
  pdfBytes,
  loadingPdf,
  capabilities,
  currentUserId,
  aclEntries,
  members,
  folders,
  annotations,
  presence,
  initialTab,
  onBack,
  onDownload,
  onPageChange,
  onCreateAnnotation,
  onToggleAnnotationStatus,
  onDeleteAnnotation,
  onAddReply,
  onUpdatePolicy,
  onUpsertAcl,
  onRevokeAcl,
}: PdfViewerWorkspaceProps) {
  const t = TRANSLATIONS[lang];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<'comments' | 'access'>(initialTab);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(document.pageCount || 1);
  const [scale, setScale] = useState(1.15);
  const [toolMode, setToolMode] = useState<'read' | 'pin'>('read');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderingPage, setRenderingPage] = useState(false);
  const [hasRenderedPage, setHasRenderedPage] = useState(false);

  // Annotation composer & filtering
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [draftPin, setDraftPin] = useState<{ x: number; y: number } | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [draftColor, setDraftColor] = useState<AnnotationColor>('cobalt');
  const [postingNote, setPostingNote] = useState(false);

  // Reply inputs keyed by annotation ID
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, document.id]);

  useEffect(() => {
    setPageNumber(1);
    setDraftPin(null);
    setSelectedAnnotationId(null);
    setHasRenderedPage(false);
  }, [document.id]);

  useEffect(() => {
    onPageChange(pageNumber);
  }, [pageNumber, onPageChange]);

  // Render PDF page onto HTML5 canvas via pdfjs-dist
  useEffect(() => {
    let cancelled = false;
    let destroyTask: (() => Promise<void>) | null = null;
    let activeRenderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    const renderPage = async () => {
      if (!pdfBytes || !canvasRef.current) return;
      setRenderingPage(true);
      setRenderError(null);
      try {
        const loaded = await loadPdfDocument(pdfBytes);
        destroyTask = loaded.destroy;
        if (cancelled) return;
        const pdfHandle = loaded.pdf;
        setTotalPages(pdfHandle.numPages);
        const clampedPage = Math.max(1, Math.min(pageNumber, pdfHandle.numPages));
        if (clampedPage !== pageNumber) {
          setPageNumber(clampedPage);
        }
        const page = await pdfHandle.getPage(clampedPage);
        if (cancelled || !canvasRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        activeRenderTask = page.render({ canvasContext: ctx, viewport, canvas });
        await activeRenderTask.promise;
        if (!cancelled) {
          setHasRenderedPage(true);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          if (!msg.toLowerCase().includes('cancel')) {
            console.error('PDF render failed:', err);
            setRenderError(t.pdfRenderError);
          }
        }
      } finally {
        if (!cancelled) {
          setRenderingPage(false);
        }
        if (destroyTask) {
          await destroyTask().catch(() => {});
        }
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Ignore cancel errors
        }
      }
    };
  }, [pdfBytes, pageNumber, scale, t.pdfRenderError]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'pin' || !capabilities.canComment || !pageContainerRef.current) return;
    const rect = pageContainerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    setDraftPin({ x, y });
    setActiveTab('comments');
  };

  const handlePostAnnotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftPin || !draftContent.trim()) return;
    setPostingNote(true);
    try {
      await onCreateAnnotation({
        page: pageNumber,
        x: draftPin.x,
        y: draftPin.y,
        content: draftContent.trim(),
        color: draftColor,
      });
      setDraftPin(null);
      setDraftContent('');
      setToolMode('read');
    } finally {
      setPostingNote(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, annotationId: string) => {
    e.preventDefault();
    const text = (replyDrafts[annotationId] ?? '').trim();
    if (!text) return;
    setReplyDrafts((prev) => ({ ...prev, [annotationId]: '' }));
    await onAddReply(annotationId, text);
  };

  const handlePrint = () => {
    if (!capabilities.canPrint) return;
    window.print();
  };

  const pageAnnotations = annotations.filter((a) => a.page === pageNumber);
  const filteredAnnotations = annotations.filter((a) => {
    if (statusFilter === 'open') return a.status === 'open';
    if (statusFilter === 'resolved') return a.status === 'resolved';
    return true;
  });

  return (
    <div className="flex-1 flex flex-col min-w-0 h-screen bg-slate-100 overflow-hidden">
      {/* Studio Top Bar */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToLibrary}</span>
          </button>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
          <h1 className="text-sm font-semibold text-slate-900 truncate">{document.title}</h1>
        </div>

        {/* Center / Right Controls: Page, Zoom, Mode, Download */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mode Toggle */}
          {capabilities.canComment && (
            <div
              role="group"
              aria-label="Interaction mode"
              className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
            >
              <button
                type="button"
                onClick={() => {
                  setToolMode('read');
                  setDraftPin(null);
                }}
                aria-pressed={toolMode === 'read'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  toolMode === 'read'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                <span>{t.modeRead}</span>
              </button>
              <button
                type="button"
                onClick={() => setToolMode('pin')}
                aria-pressed={toolMode === 'pin'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  toolMode === 'pin'
                    ? 'bg-[#0F4C81] text-white'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>{t.modePinNote}</span>
              </button>
            </div>
          )}

          {/* Page Navigation */}
          <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1">
            <button
              type="button"
              disabled={pageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-35 rounded"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-700 px-1 whitespace-nowrap">
              {formatLocalizedNumber(pageNumber, lang)} / {formatLocalizedNumber(totalPages, lang)}
            </span>
            <button
              type="button"
              disabled={pageNumber >= totalPages}
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-35 rounded"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="hidden md:inline-flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded-lg px-1 py-1">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
              aria-label={t.zoomOut}
              className="p-1 text-slate-600 hover:text-slate-900 rounded"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setScale(1.15)}
              aria-label={t.zoomFit}
              className="px-1.5 text-xs font-mono tabular-nums text-slate-700 hover:text-slate-900"
            >
              {formatLocalizedNumber(Math.round(scale * 100), lang)}%
            </button>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.0, Number((s + 0.15).toFixed(2))))}
              aria-label={t.zoomIn}
              className="p-1 text-slate-600 hover:text-slate-900 rounded"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Print & Download respecting granular capabilities */}
          {capabilities.canPrint && (
            <button
              type="button"
              onClick={handlePrint}
              aria-label={t.printPdf}
              title={t.printPdf}
              className="hidden sm:inline-flex p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
            </button>
          )}

          {capabilities.canDownload ? (
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.downloadPdf}</span>
            </button>
          ) : (
            <span
              title={t.downloadBlockedNotice}
              className="inline-flex items-center gap-1 text-xs text-slate-500 px-2 py-1"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span className="hidden xl:inline">{t.viewOnlyDownloadOff}</span>
            </span>
          )}
        </div>
      </header>

      {/* Main Split Workspace: PDF Canvas Left + Collaboration Rail Right */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* PDF Canvas Viewport */}
        <section
          aria-label="PDF document canvas"
          className="flex-1 overflow-auto p-4 sm:p-8 flex flex-col items-center relative"
        >
          {/* Pin Mode Instruction Strip */}
          {toolMode === 'pin' && capabilities.canComment && (
            <div className="mb-4 px-4 py-2 bg-[#0F4C81] text-white text-xs font-medium rounded-lg shadow-xs">
              {t.clickCanvasToPin}
            </div>
          )}

          {loadingPdf ? (
            <div className="my-auto text-sm text-slate-600">{t.pdfLoading}</div>
          ) : renderError ? (
            <div className="my-auto bg-white border border-slate-200 rounded-xl p-6 text-sm text-red-700">
              {renderError}
            </div>
          ) : (
            <div
              ref={pageContainerRef}
              data-testid="pdf-page-surface"
              onClick={handleCanvasClick}
              className={`relative bg-white shadow-sm border border-slate-200 select-none ${
                !hasRenderedPage ? 'min-w-[320px] sm:min-w-[600px] min-h-[440px] sm:min-h-[760px]' : ''
              } ${toolMode === 'pin' ? 'cursor-crosshair' : 'cursor-default'}`}
            >
              <canvas
                ref={canvasRef}
                data-testid="pdf-canvas"
                data-rendered={hasRenderedPage ? 'true' : 'false'}
                className="block"
              />

              {renderingPage && !hasRenderedPage && (
                <div className="absolute inset-0 bg-white/85 flex items-center justify-center text-xs text-slate-500">
                  {t.pdfLoading}
                </div>
              )}

              {/* Existing Page Pins */}
              {hasRenderedPage &&
                pageAnnotations.map((ann, idx) => {
                  const isSelected = selectedAnnotationId === ann.id;
                  return (
                    <button
                      key={ann.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAnnotationId(ann.id);
                        setActiveTab('comments');
                      }}
                      aria-label={`Annotation ${idx + 1}: ${ann.content.slice(0, 40)}`}
                      style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 text-xs font-mono font-semibold flex items-center justify-center shadow-sm transition-transform ${
                        PIN_BG[ann.color]
                      } ${ann.status === 'resolved' ? 'opacity-55' : 'opacity-100'} ${
                        isSelected ? 'scale-125 ring-2 ring-slate-900/30 z-20' : 'hover:scale-110 z-10'
                      }`}
                    >
                      {formatLocalizedNumber(idx + 1, lang)}
                    </button>
                  );
                })}

              {/* Pending Draft Pin */}
              {draftPin && (
                <span
                  style={{ left: `${draftPin.x}%`, top: `${draftPin.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 text-xs font-bold flex items-center justify-center shadow-md z-30 ${PIN_BG[draftColor]}`}
                >
                  +
                </span>
              )}
            </div>
          )}
        </section>

        {/* Right Collaboration & Access Rail */}
        <aside className="w-full lg:w-[360px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col max-h-[46vh] lg:max-h-none">
          {/* Rail Tabs */}
          <div className="px-4 pt-3 pb-0 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div role="tablist" className="flex items-center gap-4">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'comments'}
                onClick={() => setActiveTab('comments')}
                className={`pb-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'comments'
                    ? 'border-[#0F4C81] text-[#0F4C81]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.tabComments} ({formatLocalizedNumber(annotations.length, lang)})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'access'}
                onClick={() => setActiveTab('access')}
                className={`pb-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'access'
                    ? 'border-[#0F4C81] text-[#0F4C81]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.tabAccessInfo}
              </button>
            </div>

            {capabilities.canComment && (
              <button
                type="button"
                onClick={() => setToolMode((m) => (m === 'pin' ? 'read' : 'pin'))}
                className="sm:hidden mb-2 px-2.5 py-1 text-xs font-medium text-[#0F4C81] bg-[#0F4C81]/10 rounded-md whitespace-nowrap"
              >
                {toolMode === 'pin' ? t.modeRead : t.modePinNote}
              </button>
            )}
          </div>

          {/* Real-Time Active Viewers Strip */}
          {presence.length > 0 && (
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
              <span className="font-medium text-slate-700 whitespace-nowrap">{t.activeNow}</span>
              <div className="truncate text-right">
                {presence.map((p, idx) => (
                  <span key={p.userId}>
                    {idx > 0 ? ', ' : ''}
                    <span className="font-medium text-slate-800">{p.displayName}</span>{' '}
                    <span className="text-slate-500 font-mono tabular-nums">
                      ({t.viewingPage} {formatLocalizedNumber(p.page, lang)})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Rail Scrollable Body */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'access' ? (
              <AccessControlPanel
                lang={lang}
                document={document}
                capabilities={capabilities}
                aclEntries={aclEntries}
                members={members}
                folders={folders}
                onUpdatePolicy={onUpdatePolicy}
                onUpsertAcl={onUpsertAcl}
                onRevokeAcl={onRevokeAcl}
              />
            ) : (
              <div className="p-4 space-y-4">
                {/* Inline New Pin Composer */}
                {draftPin && capabilities.canComment && (
                  <form
                    onSubmit={handlePostAnnotation}
                    className="p-3.5 bg-slate-50 border border-slate-300 rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-900">
                        {t.newAnnotationTitle} {formatLocalizedNumber(pageNumber, lang)}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {(['cobalt', 'amber', 'emerald', 'rose'] as AnnotationColor[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`${t.pinColor} ${c}`}
                            aria-pressed={draftColor === c}
                            onClick={() => setDraftColor(c)}
                            className={`w-4 h-4 rounded-full ${COLOR_DOT[c]} ${
                              draftColor === c ? 'ring-2 ring-offset-1 ring-slate-900' : 'opacity-65'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      autoFocus
                      maxLength={SCHEMA_LIMITS.MAX_ANNOTATION_LEN}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder={t.annotationPlaceholder}
                      aria-label={t.annotationPlaceholder}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] resize-none"
                    />

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDraftPin(null);
                          setDraftContent('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="submit"
                        disabled={postingNote || !draftContent.trim()}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg disabled:opacity-50"
                      >
                        {t.postNote}
                      </button>
                    </div>
                  </form>
                )}

                {/* Status Filter Segmented Control */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="Filter comments"
                    className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg"
                  >
                    {(['all', 'open', 'resolved'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={statusFilter === status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          statusFilter === status
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {status === 'all'
                          ? t.filterAll
                          : status === 'open'
                            ? t.filterOpen
                            : t.filterResolved}
                      </button>
                    ))}
                  </div>

                  {capabilities.canComment && !draftPin && (
                    <button
                      type="button"
                      onClick={() => setToolMode((m) => (m === 'pin' ? 'read' : 'pin'))}
                      className="text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap"
                    >
                      {toolMode === 'pin' ? t.cancel : `+ ${t.modePinNote}`}
                    </button>
                  )}
                </div>

                {/* Annotations List */}
                {filteredAnnotations.length === 0 ? (
                  <div className="py-10 text-center space-y-1.5">
                    <p className="text-sm font-medium text-slate-700">{t.noAnnotationsYet}</p>
                    <p className="text-xs text-slate-500 max-w-[260px] mx-auto">
                      {capabilities.canComment ? t.noAnnotationsHint : `${t.yourRoleLabel}: ${getRoleLabel(capabilities.effectiveRole, lang)}`}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {filteredAnnotations.map((ann) => {
                      const isSelected = selectedAnnotationId === ann.id;
                      const canDeleteThis =
                        ann.authorId === currentUserId || capabilities.canManageAccess;

                      return (
                        <li
                          key={ann.id}
                          className={`p-3.5 rounded-xl border transition-colors ${
                            isSelected
                              ? 'border-[#0F4C81] bg-[#0F4C81]/[0.03]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPageNumber(ann.page);
                                setSelectedAnnotationId(ann.id);
                              }}
                              className="text-left min-w-0"
                            >
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {ann.authorName}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                                <span
                                  className={`inline-block w-2 h-2 rounded-full ${COLOR_DOT[ann.color]}`}
                                  aria-hidden="true"
                                />
                                <span className="font-mono tabular-nums">
                                  {t.pageLabel} {formatLocalizedNumber(ann.page, lang)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{formatRelativeTime(ann.createdAt, lang)}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    ann.status === 'resolved'
                                      ? 'text-emerald-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                  }
                                >
                                  {ann.status === 'resolved' ? t.resolvedLabel : t.openLabel}
                                </span>
                              </p>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              {capabilities.canComment && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onToggleAnnotationStatus(
                                      ann.id,
                                      ann.status === 'open' ? 'resolved' : 'open',
                                    )
                                  }
                                  aria-label={
                                    ann.status === 'open' ? t.resolveThread : t.reopenThread
                                  }
                                  title={ann.status === 'open' ? t.resolveThread : t.reopenThread}
                                  className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  {ann.status === 'open' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              {canDeleteThis && (
                                <button
                                  type="button"
                                  onClick={() => void onDeleteAnnotation(ann.id)}
                                  aria-label={`${t.deleteNote} ${ann.authorName}`}
                                  title={t.deleteNote}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="mt-2 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {ann.content}
                          </p>

                          {/* Replies */}
                          {ann.replies.length > 0 && (
                            <ul className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                              {ann.replies.map((rep) => (
                                <li key={rep.id} className="text-xs">
                                  <span className="font-semibold text-slate-800">
                                    {rep.authorName}
                                  </span>{' '}
                                  <span className="text-[11px] text-slate-400">
                                    · {formatRelativeTime(rep.createdAt, lang)}
                                  </span>
                                  <p className="text-slate-700 mt-0.5 leading-snug">{rep.content}</p>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Inline Reply Form */}
                          {capabilities.canComment && (
                            <form
                              onSubmit={(e) => void handleReplySubmit(e, ann.id)}
                              className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                maxLength={SCHEMA_LIMITS.MAX_REPLY_LEN}
                                value={replyDrafts[ann.id] ?? ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [ann.id]: e.target.value,
                                  }))
                                }
                                placeholder={t.replyPlaceholder}
                                aria-label={t.replyPlaceholder}
                                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-[#0F4C81]"
                              />
                              <button
                                type="submit"
                                disabled={!(replyDrafts[ann.id] ?? '').trim()}
                                aria-label={t.sendReply}
                                className="p-1.5 text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-md disabled:opacity-40 shrink-0"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
