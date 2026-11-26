import {
  FileText,
  Folder,
  FolderPlus,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Share2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  formatFileSize,
  formatLocalizedNumber,
  TRANSLATIONS,
} from '../i18n/translations';
import type {
  FolderColor,
  FolderRecord,
  Language,
  LibraryFilter,
  UserProfile,
} from '../types';

interface SidebarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  user: UserProfile;
  isFirebaseAuthenticated: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  activeFilter: LibraryFilter;
  selectedFolderId: string | null;
  onSelectFilter: (filter: LibraryFilter) => void;
  onSelectFolder: (folderId: string | null) => void;
  folders: FolderRecord[];
  folderDocCounts: Record<string, number>;
  totalDocsCount: number;
  totalStorageBytes: number;
  onOpenNewFolder: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const FOLDER_COLOR_SWATCH: Record<FolderColor, string> = {
  cobalt: 'bg-[#0F4C81]',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-600',
  slate: 'bg-slate-500',
  rose: 'bg-rose-600',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Sidebar({
  lang,
  onChangeLang,
  user,
  isFirebaseAuthenticated,
  onSignIn,
  onSignOut,
  activeFilter,
  selectedFolderId,
  onSelectFilter,
  onSelectFolder,
  folders,
  folderDocCounts,
  totalDocsCount,
  totalStorageBytes,
  onOpenNewFolder,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const t = TRANSLATIONS[lang];
  const storageCapBytes = 50 * 1024 * 1024;
  const storagePct = Math.min(100, Math.max(2, Math.round((totalStorageBytes / storageCapBytes) * 100)));

  const navItems: { id: LibraryFilter; label: string; icon: typeof FileText }[] = [
    { id: 'all', label: t.navAllDocs, icon: FileText },
    { id: 'members_free', label: t.navFreeMembers, icon: Users },
    { id: 'my_uploads', label: t.navMyUploads, icon: Upload },
    { id: 'shared_with_me', label: t.navSharedWithMe, icon: Share2 },
    { id: 'private', label: t.navPrivate, icon: Lock },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[264px]">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectFilter('all');
            onSelectFolder(null);
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#0F4C81] rounded-md"
        >
          <span className="w-7 h-7 rounded-md bg-[#0F4C81] text-white flex items-center justify-center text-sm font-bold tracking-tight shrink-0">
            {lang === 'bn' ? 'প' : 'P'}
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            {t.brandName}
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.closePanel}
          className="lg:hidden p-2 text-slate-500 hover:text-slate-900 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label={t.navLibrary}>
          <p className="px-2.5 mb-2 text-xs font-medium text-slate-500">{t.navLibrary}</p>
          <ul className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = selectedFolderId === null && activeFilter === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFilter(item.id);
                      onSelectFolder(null);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0F4C81]/10 text-[#0F4C81]'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Folders Tree */}
        <div>
          <div className="px-2.5 mb-2 flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">{t.navFolders}</p>
            <button
              type="button"
              onClick={() => {
                onOpenNewFolder();
                onCloseMobile();
              }}
              aria-label={t.newFolder}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:text-[#0B3A63] transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{t.newFolder}</span>
            </button>
          </div>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectFolder(null);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                  selectedFolderId === null && activeFilter === 'all'
                    ? 'text-slate-900 font-medium bg-slate-100/70'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Folder className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{t.allFolders}</span>
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {formatLocalizedNumber(totalDocsCount, lang)}
                </span>
              </button>
            </li>
            {folders.map((folder) => {
              const displayName = lang === 'bn' && folder.nameBn ? folder.nameBn : folder.name;
              const isSelected = selectedFolderId === folder.id;
              const count = folderDocCounts[folder.id] ?? 0;
              return (
                <li key={folder.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFolder(folder.id);
                      onSelectFilter('all');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                      isSelected
                        ? 'bg-[#0F4C81]/10 text-[#0F4C81] font-medium'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-xs shrink-0 ${FOLDER_COLOR_SWATCH[folder.color]}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{displayName}</span>
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {formatLocalizedNumber(count, lang)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Bottom Controls: Storage, Language Switch, Account */}
      <div className="border-t border-slate-200 p-4 space-y-4 shrink-0">
        {/* Storage summary */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">{t.storageTitle}</span>
            <span className="font-mono tabular-nums text-slate-600">
              {formatFileSize(totalStorageBytes, lang)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F4C81] rounded-full transition-transform duration-200"
              style={{ width: `${storagePct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-slate-500">{t.storageFreeNote}</p>
        </div>

        {/* Language Segmented Control */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            {t.languageLabel}
          </span>
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                lang === 'bn'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>

        {/* Account Section */}
        <div className="pt-3 border-t border-slate-200">
          {isFirebaseAuthenticated ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                    {getInitials(user.displayName)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{user.displayName}</p>
                  <p className="text-[11px] text-slate-500 truncate">@{user.handle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                aria-label={t.signOut}
                title={t.signOut}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 text-[#0F4C81]" />
              <span>{t.signInGoogle}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
