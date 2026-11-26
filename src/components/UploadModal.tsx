import React, { useRef, useState } from 'react';
import { FileCheck2, FilePlus2, Upload, X } from 'lucide-react';
import { formatFileSize, TRANSLATIONS } from '../i18n/translations';
import type {
  DefaultMemberRole,
  FolderRecord,
  Language,
  Visibility,
} from '../types';
import {
  parseTagsInput,
  SCHEMA_LIMITS,
  validatePdfUploadInput,
} from '../utils/accessControl';
import { createStructuredPdfBytes } from '../utils/samplePdf';
import { getPdfPageCount } from '../utils/pdfEngine';

interface UploadModalProps {
  lang: Language;
  folders: FolderRecord[];
  defaultFolderId: string;
  onClose: () => void;
  onUpload: (payload: {
    title: string;
    description: string;
    fileName: string;
    bytes: Uint8Array;
    pageCount: number;
    folderId: string;
    visibility: Visibility;
    defaultMemberRole: DefaultMemberRole;
    allowDownload: boolean;
    allowPrint: boolean;
    allowShare: boolean;
    tags: string[];
    onProgress: (pct: number) => void;
  }) => Promise<void>;
}

export function UploadModal({
  lang,
  folders,
  defaultFolderId,
  onClose,
  onUpload,
}: UploadModalProps) {
  const t = TRANSLATIONS[lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [folderId, setFolderId] = useState(defaultFolderId || 'general');
  const [tagsRaw, setTagsRaw] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('members');
  const [defaultMemberRole, setDefaultMemberRole] = useState<DefaultMemberRole>('commenter');
  const [allowDownload, setAllowDownload] = useState(true);
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowShare, setAllowShare] = useState(true);

  const [fileName, setFileName] = useState('');
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  const processSelectedFile = async (file: File) => {
    setError(null);
    const check = validatePdfUploadInput({
      title: title || file.name.replace(/\.pdf$/i, ''),
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    });
    if (!check.valid && check.errorKey) {
      setError(t[check.errorKey]);
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const pages = await getPdfPageCount(bytes);
      setFileBytes(bytes);
      setFileName(file.name);
      setPageCount(pages);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.pdf$/i, ''));
      }
    } catch {
      setError(t.uploadErrorOnlyPdf);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processSelectedFile(file);
  };

  const handleGenerateSamplePdf = () => {
    setError(null);
    const sampleTitle = title.trim() || (lang === 'bn' ? 'যৌথ প্রকল্প প্রস্তাবনা ২০২৬' : 'Collaborative Project Brief 2026');
    const bytes = createStructuredPdfBytes([
      {
        kicker: 'PATRO REGISTERED MEMBER UPLOAD',
        heading: sampleTitle.replace(/[^\x20-\x7E]/g, '') || 'Collaborative Project Brief 2026',
        subtitle: 'Uploaded to Shared Member Database with Granular Access Controls',
        sections: [
          {
            title: '1. Document Overview',
            lines: [
              'This PDF was created inside Patro and stored in chunked Firestore format',
              'so registered members can inspect pages, drop pinned annotations, and',
              'review updates together in real time.',
            ],
          },
          {
            title: '2. Collaboration Guidelines',
            lines: [
              'Switch to Pin Note mode in the viewer toolbar to attach feedback to any',
              'section of this document. Owners can adjust roles and download permissions',
              'at any time inside the Access & Info panel.',
            ],
          },
        ],
        footerNote: 'Patro Bilingual PDF Collaboration Platform',
      },
      {
        kicker: 'PATRO REGISTERED MEMBER UPLOAD · PAGE 2',
        heading: 'Review Sign-Off & Action Items',
        subtitle: 'Track Open Questions and Resolved Review Threads',
        sections: [
          {
            title: '3. Action Checklist',
            lines: [
              '- Verify access scope (All Members Free, Private Vault, or Public Link).',
              '- Assign Editor or Commenter roles to key reviewers.',
              '- Resolve all pinned page notes prior to publication.',
            ],
          },
        ],
        footerNote: 'Patro Bilingual PDF Collaboration Platform · Page 2',
      },
    ]);
    setFileBytes(bytes);
    setFileName('collaborative-brief-2026.pdf');
    setPageCount(2);
    if (!title.trim()) {
      setTitle(sampleTitle);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(t.uploadErrorTitleRequired);
      return;
    }
    if (!fileBytes || !fileName) {
      setError(t.uploadErrorNoFile);
      return;
    }

    const validation = validatePdfUploadInput({
      title,
      fileName,
      fileSize: fileBytes.byteLength,
      mimeType: 'application/pdf',
    });
    if (!validation.valid && validation.errorKey) {
      setError(t[validation.errorKey]);
      return;
    }

    setSubmitting(true);
    setProgress(10);
    try {
      await onUpload({
        title: title.trim(),
        description: description.trim(),
        fileName,
        bytes: fileBytes,
        pageCount,
        folderId,
        visibility,
        defaultMemberRole,
        allowDownload,
        allowPrint,
        allowShare,
        tags: parseTagsInput(tagsRaw),
        onProgress: setProgress,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorTitle);
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl my-auto overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="upload-modal-title" className="text-base font-semibold text-slate-900">
            {t.uploadModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closePanel}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* File Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border border-dashed rounded-xl p-5 text-center transition-colors ${
              isDragging
                ? 'border-[#0F4C81] bg-[#0F4C81]/5'
                : fileBytes
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-slate-300 bg-slate-50/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            {fileBytes ? (
              <div className="space-y-1">
                <FileCheck2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <p className="text-sm font-medium text-slate-900">
                  {t.uploadFileSelected}: {fileName}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-600">
                  {formatFileSize(fileBytes.byteLength, lang)} · {pageCount} {t.pagesUnit}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-800">{t.uploadDropPrompt}</p>
                <p className="text-xs text-slate-500">{t.uploadDropSub}</p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.uploadChooseFile}
              </button>
              <button
                type="button"
                onClick={handleGenerateSamplePdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#0F4C81] bg-[#0F4C81]/10 hover:bg-[#0F4C81]/15 rounded-lg transition-colors whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>{t.uploadUseSample}</span>
              </button>
            </div>
          </div>

          {/* Title & Folder */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="upload-title" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.docTitleLabel}
              </label>
              <input
                id="upload-title"
                type="text"
                maxLength={SCHEMA_LIMITS.MAX_TITLE_LEN}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Q4 Architecture Review / গবেষণা প্রতিবেদন"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
              />
            </div>

            <div>
              <label htmlFor="upload-folder" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.docFolderLabel}
              </label>
              <select
                id="upload-folder"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="general">{t.generalFolder}</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {lang === 'bn' && f.nameBn ? f.nameBn : f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="upload-tags" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.docTagsLabel}
              </label>
              <input
                id="upload-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder={t.docTagsPlaceholder}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="upload-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.docDescLabel}
              </label>
              <textarea
                id="upload-desc"
                rows={2}
                maxLength={SCHEMA_LIMITS.MAX_DESC_LEN}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] resize-none"
              />
            </div>
          </div>

          {/* Granular Access Policy */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <h3 className="text-xs font-semibold text-slate-900">{t.accessPolicyTitle}</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="upload-visibility" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.visibilityLabel}
                </label>
                <select
                  id="upload-visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as Visibility)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F4C81]"
                >
                  <option value="members">{t.visShortMembers}</option>
                  <option value="private">{t.visShortPrivate}</option>
                  <option value="public">{t.visShortPublic}</option>
                </select>
              </div>

              <div>
                <label htmlFor="upload-default-role" className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.defaultMemberRoleLabel}
                </label>
                <select
                  id="upload-default-role"
                  value={defaultMemberRole}
                  disabled={visibility !== 'members'}
                  onChange={(e) => setDefaultMemberRole(e.target.value as DefaultMemberRole)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="viewer">{t.roleViewer}</option>
                  <option value="commenter">{t.roleCommenter}</option>
                  <option value="editor">{t.roleEditor}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowDownload}
                  onChange={(e) => setAllowDownload(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
                />
                <span>{t.allowDownloadLabel}</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPrint}
                  onChange={(e) => setAllowPrint(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
                />
                <span>{t.allowPrintLabel}</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowShare}
                  onChange={(e) => setAllowShare(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
                />
                <span>{t.allowShareLabel}</span>
              </label>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              {error}
            </p>
          )}

          {submitting && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{t.uploadingChunks}</span>
                <span className="font-mono tabular-nums">{progress}%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F4C81] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg disabled:opacity-60 whitespace-nowrap"
            >
              {t.uploadSubmitBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
