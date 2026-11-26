import { useState } from 'react';
import {
  Download,
  FileText,
  LayoutGrid,
  List,
  Menu,
  MessageSquare,
  Search,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatFileSize,
  formatLocalizedNumber,
  formatRelativeTime,
  getRoleLabel,
  getVisibilityLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import type {
  AclEntry,
  FolderRecord,
  Language,
  LibraryFilter,
  PdfDocumentRecord,
  SortOption,
  ViewMode,
} from '../types';
import { getDocumentCapabilities } from '../utils/accessControl';

interface LibraryViewProps {
  lang: Language;
  documents: PdfDocumentRecord[];
  allDocumentsCount: number;
  freeMemberDocsCount: number;
  totalAnnotationsCount: number;
  membersCount: number;
  folders: FolderRecord[];
  selectedFolderId: string | null;
  activeFilter: LibraryFilter;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  currentUserId: string;
  isFirebaseAuthenticated: boolean;
  onSignIn: () => void;
  aclByDocId: Record<string, AclEntry[]>;
  onOpenDocument: (doc: PdfDocumentRecord, initialTab?: 'comments' | 'access') => void;
  onDownloadDocument: (doc: PdfDocumentRecord) => void;
  onDeleteDocument: (doc: PdfDocumentRecord) => Promise<void>;
  onOpenUploadModal: () => void;
  onClearFilters: () => void;
  onOpenMobileMenu: () => void;
  isLoading: boolean;
}

export function LibraryView({
  lang,
  documents,
  allDocumentsCount,
  freeMemberDocsCount,
  totalAnnotationsCount,
  membersCount,
  folders,
  selectedFolderId,
  activeFilter,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  currentUserId,
  isFirebaseAuthenticated,
  onSignIn,
  aclByDocId,
  onOpenDocument,
  onDownloadDocument,
  onDeleteDocument,
  onOpenUploadModal,
  onClearFilters,
  onOpenMobileMenu,
  isLoading,
}: LibraryViewProps) {
  const t = TRANSLATIONS[lang];
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<PdfDocumentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const folderMap = new Map(folders.map((f) => [f.id, f]));
  const selectedFolder = selectedFolderId ? folderMap.get(selectedFolderId) : undefined;

  const getFolderDisplayName = (folderId: string): string => {
    if (folderId === 'general') return t.generalFolder;
    const f = folderMap.get(folderId);
    if (!f) return t.generalFolder;
    return lang === 'bn' && f.nameBn ? f.nameBn : f.name;
  };

  const activeSectionTitle = (() => {
    if (selectedFolder) {
      return lang === 'bn' && selectedFolder.nameBn ? selectedFolder.nameBn : selectedFolder.name;
    }
    switch (activeFilter) {
      case 'members_free':
        return t.navFreeMembers;
      case 'my_uploads':
        return t.navMyUploads;
      case 'shared_with_me':
        return t.navSharedWithMe;
      case 'private':
        return t.navPrivate;
      default:
        return t.navAllDocs;
    }
  })();

  const handleConfirmDelete = async () => {
    if (!confirmDeleteDoc) return;
    setDeleting(true);
    try {
      await onDeleteDocument(confirmDeleteDoc);
      setConfirmDeleteDoc(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-slate-50">
      {/* Workspace Top Bar (SaaS Contract: Breadcrumbs left, Search + Primary CTA right) */}
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={t.menuToggle}
            className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-500 hidden sm:inline whitespace-nowrap">{t.navLibrary}</span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
            <h1 className="font-semibold text-slate-900 truncate">{activeSectionTitle}</h1>
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative hidden md:block w-64 lg:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0F4C81] transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{t.uploadPdf}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1280px] w-full mx-auto space-y-6">
        {/* Preview Mode / Cloud Status Notice (only when not yet signed in with Google) */}
        {!isFirebaseAuthenticated && (
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-700">{t.previewModeBanner}</p>
            <button
              type="button"
              onClick={onSignIn}
              className="text-sm font-semibold text-[#0F4C81] hover:text-[#0B3A63] whitespace-nowrap self-start sm:self-auto"
            >
              {t.signInGoogle}
            </button>
          </div>
        )}

        {/* Mobile Search Bar */}
        <div className="md:hidden relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C81]"
          />
        </div>

        {/* 4-Metric Horizontal Summary Strip (Clean single surface with hairline dividers, no nested cards) */}
        <section
          aria-label="Workspace overview"
          className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{t.metricTotalPdfs}</p>
            <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {formatLocalizedNumber(allDocumentsCount, lang)}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{t.metricFreeLibrary}</p>
            <p className="mt-1.5 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
              {formatLocalizedNumber(freeMemberDocsCount, lang)}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{t.metricAnnotations}</p>
            <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {formatLocalizedNumber(totalAnnotationsCount, lang)}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{t.metricCollaborators}</p>
            <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {formatLocalizedNumber(membersCount, lang)}
            </p>
          </div>
        </section>

        {/* Toolbar: Result count + Sort + View Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-900 font-mono">
              {formatLocalizedNumber(documents.length, lang)}
            </span>
            {lang === 'bn' ? '' : ' '}
            <span>{documents.length === 1 ? t.documentSingular : t.documentPlural}</span>
            {searchQuery.trim() && (
              <>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="text-[#0F4C81] hover:underline font-medium"
                >
                  {t.emptyClearFilters}
                </button>
              </>
            )}
          </p>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="whitespace-nowrap">{t.sortLabel}</span>
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="newest">{t.sortNewest}</option>
                <option value="title_asc">{t.sortTitle}</option>
                <option value="most_annotated">{t.sortAnnotated}</option>
                <option value="size_desc">{t.sortSize}</option>
              </select>
            </label>

            <div
              role="group"
              aria-label="View layout"
              className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-lg"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                aria-label={t.viewTable}
                aria-pressed={viewMode === 'table'}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('grid')}
                aria-label={t.viewGrid}
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-56 bg-slate-200 rounded" />
                  <div className="h-3 w-36 bg-slate-100 rounded" />
                </div>
                <div className="h-4 w-24 bg-slate-100 rounded hidden sm:block" />
                <div className="h-4 w-20 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : documents.length === 0 ? (
          /* Empty State */
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-16 text-center">
            <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">{t.emptyTitle}</h2>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{t.emptySubtitle}</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg transition-colors whitespace-nowrap"
              >
                {t.uploadPdf}
              </button>
              {(searchQuery || selectedFolderId || activeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t.emptyClearFilters}
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'table' ? (
          /* High-Density Accessible Table View (Desktop) + Stacked Compact List (Mobile < md) */
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Mobile Stacked Rows */}
            <ul className="md:hidden divide-y divide-slate-100">
              {documents.map((doc) => {
                const caps = getDocumentCapabilities(
                  doc,
                  currentUserId,
                  aclByDocId[doc.id] ?? [],
                );
                const visColor =
                  doc.visibility === 'members'
                    ? 'text-emerald-700'
                    : doc.visibility === 'private'
                      ? 'text-amber-700'
                      : 'text-[#0F4C81]';
                const pageWord = doc.pageCount === 1 ? t.pageUnitSingular : t.pagesUnit;

                return (
                  <li key={doc.id} className="p-4 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <FileText
                        className="w-4 h-4 text-[#0F4C81] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc, 'comments')}
                          className="font-semibold text-sm text-slate-900 hover:text-[#0F4C81] text-left line-clamp-2"
                        >
                          {doc.title}
                        </button>
                        <p className="mt-1 text-xs text-slate-500">
                          {doc.ownerName} · {formatLocalizedNumber(doc.pageCount, lang)} {pageWord} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatFileSize(doc.fileSize, lang)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="text-xs min-w-0 truncate">
                        <span className={`font-medium ${visColor}`}>
                          {getVisibilityLabel(doc.visibility, lang)}
                        </span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-500">{getRoleLabel(caps.effectiveRole, lang)}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc, 'comments')}
                          aria-label={`${t.openDoc} ${doc.title}`}
                          className="px-2.5 py-1 text-xs font-medium text-[#0F4C81] bg-[#0F4C81]/10 rounded-md whitespace-nowrap"
                        >
                          {t.openDoc}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc, 'access')}
                          aria-label={`${t.manageAccess} ${doc.title}`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop High-Density Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-5 pr-4">{t.colDocument}</th>
                    <th className="py-3 px-4">{t.colFolder}</th>
                    <th className="py-3 px-4">{t.colAccess}</th>
                    <th className="py-3 px-4 text-right">{t.colSizePages}</th>
                    <th className="py-3 px-4 text-right hidden lg:table-cell">{t.colUpdated}</th>
                    <th className="py-3 pl-4 pr-5 text-right">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {documents.map((doc) => {
                    const caps = getDocumentCapabilities(
                      doc,
                      currentUserId,
                      aclByDocId[doc.id] ?? [],
                    );
                    const visColor =
                      doc.visibility === 'members'
                        ? 'text-emerald-700'
                        : doc.visibility === 'private'
                          ? 'text-amber-700'
                          : 'text-[#0F4C81]';
                    const pageWord = doc.pageCount === 1 ? t.pageUnitSingular : t.pagesUnit;

                    return (
                      <tr
                        key={doc.id}
                        className="hover:bg-slate-50/90 transition-colors group"
                      >
                        <td className="py-3.5 pl-5 pr-4 max-w-[340px]">
                          <div className="flex items-start gap-3">
                            <FileText
                              className="w-4 h-4 text-[#0F4C81] mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenDocument(doc, 'comments')}
                                className="font-semibold text-slate-900 hover:text-[#0F4C81] text-left truncate block max-w-full focus-visible:outline-2 focus-visible:outline-[#0F4C81] rounded-xs"
                              >
                                {doc.title}
                              </button>
                              <p className="mt-0.5 text-xs text-slate-500 truncate">
                                <span>{doc.ownerName}</span>
                                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatLocalizedNumber(doc.annotationCount, lang)} {t.commentsShort}
                                </span>
                                {doc.tags.length > 0 && (
                                  <>
                                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                                    <span>{doc.tags.slice(0, 2).join(' / ')}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {getFolderDisplayName(doc.folderId)}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className={`text-xs font-medium ${visColor}`}>
                            {getVisibilityLabel(doc.visibility, lang)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {getRoleLabel(caps.effectiveRole, lang)}
                            <span className="mx-1 text-slate-300" aria-hidden="true">·</span>
                            {caps.canDownload ? t.canDownloadShort : t.viewOnlyDownloadOff}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          <div>{formatFileSize(doc.fileSize, lang)}</div>
                          <div className="text-[11px] text-slate-400">
                            {formatLocalizedNumber(doc.pageCount, lang)} {pageWord}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right text-xs text-slate-500 tabular-nums hidden lg:table-cell whitespace-nowrap">
                          {formatRelativeTime(doc.updatedAt, lang)}
                        </td>

                        <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc, 'comments')}
                              aria-label={`${t.openDoc} ${doc.title}`}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#0F4C81] hover:bg-[#0F4C81]/10 rounded-md transition-colors whitespace-nowrap"
                            >
                              {t.openDoc}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc, 'access')}
                              aria-label={`${t.manageAccess} ${doc.title}`}
                              title={t.manageAccess}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Shield className="w-4 h-4" />
                            </button>
                            {caps.canDownload && (
                              <button
                                type="button"
                                onClick={() => onDownloadDocument(doc)}
                                aria-label={`${t.downloadPdf} ${doc.title}`}
                                title={t.downloadPdf}
                                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            )}
                            {caps.canDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDoc(doc)}
                                aria-label={`${t.deleteDoc} ${doc.title}`}
                                title={t.deleteDoc}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Clean Grid View (Single-elevation flat cards, zero pill sandwiches) */
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {documents.map((doc) => {
              const caps = getDocumentCapabilities(
                doc,
                currentUserId,
                aclByDocId[doc.id] ?? [],
              );
              const visColor =
                doc.visibility === 'members'
                  ? 'text-emerald-700'
                  : doc.visibility === 'private'
                    ? 'text-amber-700'
                    : 'text-[#0F4C81]';

              return (
                <article
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 truncate">
                      <span>{getFolderDisplayName(doc.folderId)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${visColor}`}>
                        {getVisibilityLabel(doc.visibility, lang)}
                      </span>
                    </p>
                    <h2 className="mt-2 text-base font-semibold text-slate-900 leading-snug line-clamp-2">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(doc, 'comments')}
                        className="text-left hover:text-[#0F4C81] transition-colors"
                      >
                        {doc.title}
                      </button>
                    </h2>
                    {doc.description && (
                      <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {doc.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate">{doc.ownerName}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatLocalizedNumber(doc.pageCount, lang)} {t.pagesUnit} · {formatFileSize(doc.fileSize, lang)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {formatLocalizedNumber(doc.annotationCount, lang)}
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="font-sans">{getRoleLabel(caps.effectiveRole, lang)}</span>
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc, 'comments')}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-md transition-colors whitespace-nowrap"
                        >
                          {t.openDoc}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDocument(doc, 'access')}
                          aria-label={`${t.manageAccess} ${doc.title}`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {confirmDeleteDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <h2 id="delete-dialog-title" className="text-base font-semibold text-slate-900">
              {t.confirmDeleteTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-medium text-slate-900">{confirmDeleteDoc.title}</span> —{' '}
              {t.confirmDeleteBody}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteDoc(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60"
              >
                {t.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
