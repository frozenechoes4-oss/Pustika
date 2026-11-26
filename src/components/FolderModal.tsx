import React, { useState } from 'react';
import { X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { FolderColor, Language } from '../types';
import { SCHEMA_LIMITS } from '../utils/accessControl';

interface FolderModalProps {
  lang: Language;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    nameBn: string;
    description: string;
    color: FolderColor;
    visibility: 'private' | 'members';
  }) => Promise<void>;
}

const COLOR_OPTIONS: { id: FolderColor; className: string; label: string }[] = [
  { id: 'cobalt', className: 'bg-[#0F4C81]', label: 'Cobalt' },
  { id: 'emerald', className: 'bg-emerald-600', label: 'Emerald' },
  { id: 'amber', className: 'bg-amber-600', label: 'Amber' },
  { id: 'slate', className: 'bg-slate-600', label: 'Slate' },
  { id: 'rose', className: 'bg-rose-600', label: 'Rose' },
];

export function FolderModal({ lang, onClose, onCreate }: FolderModalProps) {
  const t = TRANSLATIONS[lang];
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<FolderColor>('cobalt');
  const [visibility, setVisibility] = useState<'private' | 'members'>('members');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError(t.folderNameRequired);
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        nameBn: nameBn.trim(),
        description: description.trim(),
        color,
        visibility,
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
      aria-labelledby="folder-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="folder-modal-title" className="text-base font-semibold text-slate-900">
            {t.folderModalTitle}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="folder-name-en" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.folderNameEn}
            </label>
            <input
              id="folder-name-en"
              type="text"
              maxLength={SCHEMA_LIMITS.MAX_FOLDER_NAME_LEN}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Academic Papers"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <label htmlFor="folder-name-bn" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.folderNameBn}
            </label>
            <input
              id="folder-name-bn"
              type="text"
              maxLength={SCHEMA_LIMITS.MAX_FOLDER_NAME_LEN}
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              placeholder="একাডেমিক গবেষণাপত্র"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <label htmlFor="folder-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.folderDesc}
            </label>
            <input
              id="folder-desc"
              type="text"
              maxLength={SCHEMA_LIMITS.MAX_FOLDER_DESC_LEN}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">{t.folderColor}</span>
              <div className="flex items-center gap-2">
                {COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.label}
                    aria-pressed={color === opt.id}
                    onClick={() => setColor(opt.id)}
                    className={`w-6 h-6 rounded-md ${opt.className} transition-transform ${
                      color === opt.id ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="folder-scope" className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.folderScope}
              </label>
              <select
                id="folder-scope"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'private' | 'members')}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="members">{t.folderScopeMembers}</option>
                <option value="private">{t.folderScopePrivate}</option>
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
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
              {t.createFolderBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
