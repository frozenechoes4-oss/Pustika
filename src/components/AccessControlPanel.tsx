import React, { useEffect, useState } from 'react';
import { Check, Copy, Trash2, UserPlus } from 'lucide-react';
import { getRoleLabel, TRANSLATIONS } from '../i18n/translations';
import type {
  AccessRole,
  AclEntry,
  DefaultMemberRole,
  DocumentCapabilities,
  FolderRecord,
  Language,
  MemberEntry,
  PdfDocumentRecord,
  Visibility,
} from '../types';
import { parseTagsInput, SCHEMA_LIMITS } from '../utils/accessControl';

interface AccessControlPanelProps {
  lang: Language;
  document: PdfDocumentRecord;
  capabilities: DocumentCapabilities;
  aclEntries: AclEntry[];
  members: MemberEntry[];
  folders: FolderRecord[];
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

export function AccessControlPanel({
  lang,
  document,
  capabilities,
  aclEntries,
  members,
  folders,
  onUpdatePolicy,
  onUpsertAcl,
  onRevokeAcl,
}: AccessControlPanelProps) {
  const t = TRANSLATIONS[lang];

  const [selectedMemberUid, setSelectedMemberUid] = useState('');
  const [newRole, setNewRole] = useState<AccessRole>('commenter');
  const [newCanDownload, setNewCanDownload] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  // Editable metadata fields
  const [title, setTitle] = useState(document.title);
  const [description, setDescription] = useState(document.description ?? '');
  const [folderId, setFolderId] = useState(document.folderId);
  const [tagsRaw, setTagsRaw] = useState(document.tags.join(', '));

  useEffect(() => {
    setTitle(document.title);
    setDescription(document.description ?? '');
    setFolderId(document.folderId);
    setTagsRaw(document.tags.join(', '));
  }, [document.id, document.title, document.description, document.folderId, document.tags]);

  const availableMembers = members.filter(
    (m) =>
      m.uid !== document.ownerId && !aclEntries.some((entry) => entry.memberUid === m.uid),
  );

  const handleCopyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?doc=${encodeURIComponent(document.id)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleGrantMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = members.find((m) => m.uid === selectedMemberUid);
    if (!target) return;
    await onUpsertAcl(target, newRole, newCanDownload);
    setSelectedMemberUid('');
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSavingMeta(true);
    try {
      await onUpdatePolicy({
        title: title.trim(),
        description: description.trim(),
        folderId,
        tags: parseTagsInput(tagsRaw),
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSavingMeta(false);
    }
  };

  const visibilityOptions: { id: Visibility; title: string; desc: string }[] = [
    { id: 'members', title: t.visMembersTitle, desc: t.visMembersDesc },
    { id: 'private', title: t.visPrivateTitle, desc: t.visPrivateDesc },
    { id: 'public', title: t.visPublicTitle, desc: t.visPublicDesc },
  ];

  return (
    <div className="p-4 space-y-6 text-sm">
      {/* Role & Share Link Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">{t.yourRoleLabel}</p>
          <p className="font-semibold text-slate-900">
            {getRoleLabel(capabilities.effectiveRole, lang)}
          </p>
        </div>

        {capabilities.canShare && (
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F4C81] bg-[#0F4C81]/10 hover:bg-[#0F4C81]/15 rounded-lg transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.linkCopied : t.copyShareLink}</span>
          </button>
        )}
      </div>

      {/* Visibility & Default Member Role */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-900">{t.visibilityLabel}</h3>
        <div className="space-y-2">
          {visibilityOptions.map((opt) => {
            const active = document.visibility === opt.id;
            return (
              <label
                key={opt.id}
                className={`block p-3 rounded-lg border transition-colors ${
                  active
                    ? 'border-[#0F4C81] bg-[#0F4C81]/[0.04]'
                    : 'border-slate-200 bg-white'
                } ${capabilities.canManageAccess ? 'cursor-pointer hover:border-slate-300' : 'opacity-80'}`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="doc-visibility"
                    value={opt.id}
                    checked={active}
                    disabled={!capabilities.canManageAccess}
                    onChange={() => void onUpdatePolicy({ visibility: opt.id })}
                    className="mt-0.5 text-[#0F4C81] focus:ring-[#0F4C81]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">{opt.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.desc}</p>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {document.visibility === 'members' && (
          <div className="pt-1">
            <label
              htmlFor="panel-default-member-role"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {t.defaultMemberRoleLabel}
            </label>
            <select
              id="panel-default-member-role"
              value={document.defaultMemberRole}
              disabled={!capabilities.canManageAccess}
              onChange={(e) =>
                void onUpdatePolicy({
                  defaultMemberRole: e.target.value as DefaultMemberRole,
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-100"
            >
              <option value="viewer">{t.roleViewer}</option>
              <option value="commenter">{t.roleCommenter}</option>
              <option value="editor">{t.roleEditor}</option>
            </select>
          </div>
        )}
      </section>

      {/* Granular Guardrails */}
      <section className="pt-4 border-t border-slate-200 space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-900">{t.granularPermissionsTitle}</h3>
        <label className="flex items-center justify-between gap-2 text-xs text-slate-700">
          <span>{t.allowDownloadLabel}</span>
          <input
            type="checkbox"
            checked={document.allowDownload}
            disabled={!capabilities.canManageAccess}
            onChange={(e) => void onUpdatePolicy({ allowDownload: e.target.checked })}
            className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs text-slate-700">
          <span>{t.allowPrintLabel}</span>
          <input
            type="checkbox"
            checked={document.allowPrint}
            disabled={!capabilities.canManageAccess}
            onChange={(e) => void onUpdatePolicy({ allowPrint: e.target.checked })}
            className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs text-slate-700">
          <span>{t.allowShareLabel}</span>
          <input
            type="checkbox"
            checked={document.allowShare}
            disabled={!capabilities.canManageAccess}
            onChange={(e) => void onUpdatePolicy({ allowShare: e.target.checked })}
            className="rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
          />
        </label>
      </section>

      {/* Per-Member ACL Overrides */}
      <section className="pt-4 border-t border-slate-200 space-y-3">
        <h3 className="text-xs font-semibold text-slate-900">{t.collaboratorsTitle}</h3>

        {capabilities.canManageAccess && availableMembers.length > 0 && (
          <form onSubmit={handleGrantMember} className="space-y-2">
            <label htmlFor="acl-member-select" className="block text-[11px] text-slate-500">
              {t.addCollaboratorLabel}
            </label>
            <select
              id="acl-member-select"
              value={selectedMemberUid}
              onChange={(e) => setSelectedMemberUid(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
            >
              <option value="">{t.selectMemberPlaceholder}</option>
              {availableMembers.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.displayName} (@{m.handle})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                aria-label="Member role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AccessRole)}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="viewer">{t.roleViewer}</option>
                <option value="commenter">{t.roleCommenter}</option>
                <option value="editor">{t.roleEditor}</option>
                <option value="manager">{t.roleManager}</option>
              </select>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={newCanDownload}
                  onChange={(e) => setNewCanDownload(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F4C81]"
                />
                <span>{t.canDownloadShort}</span>
              </label>

              <button
                type="submit"
                disabled={!selectedMemberUid}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{t.grantAccessBtn}</span>
              </button>
            </div>
          </form>
        )}

        {aclEntries.length === 0 ? (
          <p className="text-xs text-slate-500">{t.noCollaboratorsYet}</p>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {aclEntries.map((entry) => (
              <li key={entry.memberUid} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 truncate">{entry.memberName}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    @{entry.memberHandle} ·{' '}
                    {entry.canDownload ? t.canDownloadShort : t.viewOnlyDownloadOff}
                  </p>
                </div>

                {capabilities.canManageAccess ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      aria-label={`${entry.memberName} role`}
                      value={entry.role}
                      onChange={(e) =>
                        void onUpsertAcl(
                          {
                            uid: entry.memberUid,
                            displayName: entry.memberName,
                            handle: entry.memberHandle,
                          },
                          e.target.value as AccessRole,
                          entry.canDownload,
                        )
                      }
                      className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0F4C81]"
                    >
                      <option value="viewer">{t.roleViewer}</option>
                      <option value="commenter">{t.roleCommenter}</option>
                      <option value="editor">{t.roleEditor}</option>
                      <option value="manager">{t.roleManager}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void onRevokeAcl(entry.memberUid)}
                      aria-label={`${t.revokeAccess} ${entry.memberName}`}
                      title={t.revokeAccess}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-600 shrink-0">
                    {getRoleLabel(entry.role, lang)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Document Details / Organization Metadata */}
      <section className="pt-4 border-t border-slate-200 space-y-3">
        <h3 className="text-xs font-semibold text-slate-900">{t.docMetadataTitle}</h3>
        <form onSubmit={handleSaveMetadata} className="space-y-3">
          <div>
            <label htmlFor="meta-title" className="block text-[11px] text-slate-500 mb-1">
              {t.docTitleLabel}
            </label>
            <input
              id="meta-title"
              type="text"
              maxLength={SCHEMA_LIMITS.MAX_TITLE_LEN}
              disabled={!capabilities.canEditMetadata}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="meta-folder" className="block text-[11px] text-slate-500 mb-1">
              {t.docFolderLabel}
            </label>
            <select
              id="meta-folder"
              disabled={!capabilities.canEditMetadata}
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-50"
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
            <label htmlFor="meta-desc" className="block text-[11px] text-slate-500 mb-1">
              {t.docDescLabel}
            </label>
            <textarea
              id="meta-desc"
              rows={2}
              maxLength={SCHEMA_LIMITS.MAX_DESC_LEN}
              disabled={!capabilities.canEditMetadata}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-50 resize-none"
            />
          </div>

          <div>
            <label htmlFor="meta-tags" className="block text-[11px] text-slate-500 mb-1">
              {t.docTagsLabel}
            </label>
            <input
              id="meta-tags"
              type="text"
              disabled={!capabilities.canEditMetadata}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder={t.docTagsPlaceholder}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81] disabled:bg-slate-50"
            />
          </div>

          {capabilities.canEditMetadata ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-emerald-700 font-medium">
                {savedFlag ? t.savedNotice : ''}
              </span>
              <button
                type="submit"
                disabled={savingMeta}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F4C81] hover:bg-[#0B3A63] rounded-lg disabled:opacity-60 whitespace-nowrap"
              >
                {t.saveChanges}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">{t.readOnlyNotice}</p>
          )}
        </form>
      </section>
    </div>
  );
}
