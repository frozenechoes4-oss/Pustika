import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  DEMO_USER,
  getSeedPdfBytes,
  SEED_ACLS,
  SEED_ANNOTATIONS,
  SEED_DOCUMENTS,
  SEED_FOLDERS,
  SEED_MEMBERS,
  SEED_PRESENCE,
} from './data/seedData';
import {
  addAnnotationReplyInFirestore,
  clearPresence,
  createAnnotationInFirestore,
  createFolderInFirestore,
  deleteAnnotationInFirestore,
  deletePdfDocumentInFirestore,
  fetchPdfBytesFromFirestore,
  publishPresenceHeartbeat,
  revokeDocumentAcl,
  saveUserLanguagePreference,
  subscribeAccessibleDocuments,
  subscribeAnnotations,
  subscribeDocumentAcl,
  subscribeFolders,
  subscribeMemberDirectory,
  subscribePresence,
  syncSignedInUserProfile,
  toggleAnnotationStatusInFirestore,
  updateDocumentPolicyOrMetadata,
  uploadPdfToFirestore,
  upsertDocumentAcl,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FolderModal } from './components/FolderModal';
import { LibraryView } from './components/LibraryView';
import { PdfViewerWorkspace } from './components/PdfViewerWorkspace';
import { Sidebar } from './components/Sidebar';
import { UploadModal } from './components/UploadModal';
import type {
  AccessRole,
  AclEntry,
  AnnotationColor,
  AnnotationRecord,
  DefaultMemberRole,
  FolderColor,
  FolderRecord,
  Language,
  LibraryFilter,
  MemberEntry,
  PdfDocumentRecord,
  PresenceRecord,
  SortOption,
  UserProfile,
  ViewMode,
  Visibility,
} from './types';
import { filterAndSortDocuments, getDocumentCapabilities } from './utils/accessControl';

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem('patro_lang');
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'en';
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [user, setUser] = useState<UserProfile>(DEMO_USER);
  const [isFirebaseAuthenticated, setIsFirebaseAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  // Cloud Firestore live collections
  const [cloudFolders, setCloudFolders] = useState<FolderRecord[]>([]);
  const [cloudDocs, setCloudDocs] = useState<PdfDocumentRecord[]>([]);
  const [cloudMembers, setCloudMembers] = useState<MemberEntry[]>([]);

  // Local / preview interactive collections (seed docs + local preview uploads)
  const [localFolders, setLocalFolders] = useState<FolderRecord[]>(SEED_FOLDERS);
  const [localDocs, setLocalDocs] = useState<PdfDocumentRecord[]>(SEED_DOCUMENTS);
  const [localAcls, setLocalAcls] = useState<Record<string, AclEntry[]>>(SEED_ACLS);
  const [localAnnotations, setLocalAnnotations] =
    useState<Record<string, AnnotationRecord[]>>(SEED_ANNOTATIONS);
  const [localPresence] = useState<Record<string, PresenceRecord[]>>(SEED_PRESENCE);
  const localPdfBufferCache = useRef<Record<string, Uint8Array>>({});

  // Live per-open-document Firestore state
  const [activeDocId, setActiveDocId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('doc');
  });
  const [viewerInitialTab, setViewerInitialTab] = useState<'comments' | 'access'>('comments');
  const [activeCloudAcl, setActiveCloudAcl] = useState<AclEntry[]>([]);
  const [activeCloudAnnotations, setActiveCloudAnnotations] = useState<AnnotationRecord[]>([]);
  const [activeCloudPresence, setActiveCloudPresence] = useState<PresenceRecord[]>([]);
  const [activePdfBytes, setActivePdfBytes] = useState<Uint8Array | null>(null);
  const [loadingPdfBytes, setLoadingPdfBytes] = useState(false);

  // Library UI state
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync <html lang="..."> and localStorage whenever language changes
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('patro_lang', lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && fbUser.emailVerified) {
        try {
          const profile = await syncSignedInUserProfile(fbUser, lang);
          setUser(profile);
          setIsFirebaseAuthenticated(true);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setUser(DEMO_USER);
        setIsFirebaseAuthenticated(false);
        setCloudDocs([]);
        setCloudFolders([]);
        setCloudMembers([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firestore workspace-level real-time subscriptions (only when authenticated)
  useEffect(() => {
    if (!authReady || !isFirebaseAuthenticated) return;
    const unsubFolders = subscribeFolders(user.uid, setCloudFolders);
    const unsubDocs = subscribeAccessibleDocuments(user.uid, setCloudDocs);
    const unsubMembers = subscribeMemberDirectory(setCloudMembers);
    return () => {
      unsubFolders();
      unsubDocs();
      unsubMembers();
    };
  }, [authReady, isFirebaseAuthenticated, user.uid]);

  // Combined workspace view (cloud docs take precedence; seed library remains browseable)
  const folders = useMemo(() => {
    const map = new Map<string, FolderRecord>();
    for (const f of localFolders) map.set(f.id, f);
    for (const f of cloudFolders) map.set(f.id, f);
    return Array.from(map.values());
  }, [localFolders, cloudFolders]);

  const allDocuments = useMemo(() => {
    const map = new Map<string, PdfDocumentRecord>();
    for (const d of localDocs) map.set(d.id, d);
    for (const d of cloudDocs) map.set(d.id, d);
    return Array.from(map.values());
  }, [localDocs, cloudDocs]);

  const members = useMemo(() => {
    const map = new Map<string, MemberEntry>();
    for (const m of SEED_MEMBERS) map.set(m.uid, m);
    for (const m of cloudMembers) map.set(m.uid, m);
    return Array.from(map.values());
  }, [cloudMembers]);

  const activeDocument = useMemo(
    () => (activeDocId ? allDocuments.find((d) => d.id === activeDocId) ?? null : null),
    [activeDocId, allDocuments],
  );

  const isActiveDocCloud = Boolean(activeDocument && !activeDocument.isSeed && isFirebaseAuthenticated);

  // Per-document real-time subscriptions when viewing a cloud document
  useEffect(() => {
    if (!activeDocument || !isActiveDocCloud) {
      setActiveCloudAcl([]);
      setActiveCloudAnnotations([]);
      setActiveCloudPresence([]);
      return;
    }
    const unsubAcl = subscribeDocumentAcl(activeDocument, user.uid, setActiveCloudAcl);
    const unsubAnn = subscribeAnnotations(activeDocument, user.uid, setActiveCloudAnnotations);
    const unsubPres = subscribePresence(activeDocument, user.uid, setActiveCloudPresence);
    return () => {
      unsubAcl();
      unsubAnn();
      unsubPres();
      void clearPresence(activeDocument.id, user.uid);
    };
  }, [activeDocument?.id, isActiveDocCloud, user.uid]);

  // Load binary PDF bytes when opening a document
  useEffect(() => {
    if (!activeDocument) {
      setActivePdfBytes(null);
      return;
    }

    const docSnapshot = activeDocument;
    let cancelled = false;
    const loadBytes = async () => {
      const cached =
        localPdfBufferCache.current[docSnapshot.id] ?? getSeedPdfBytes(docSnapshot.id);
      if (cached) {
        setActivePdfBytes(cached);
        setLoadingPdfBytes(false);
        return;
      }

      if (isActiveDocCloud) {
        setLoadingPdfBytes(true);
        try {
          const bytes = await fetchPdfBytesFromFirestore(docSnapshot);
          if (!cancelled) {
            localPdfBufferCache.current[docSnapshot.id] = bytes;
            setActivePdfBytes(bytes);
          }
        } catch (err) {
          console.error('Failed to fetch PDF chunks:', err);
        } finally {
          if (!cancelled) setLoadingPdfBytes(false);
        }
      }
    };

    void loadBytes();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDocument?.id, isActiveDocCloud]);

  // Derived library stats & filtered list
  const visibleDocuments = useMemo(
    () =>
      filterAndSortDocuments(allDocuments, {
        filter: activeFilter,
        folderId: selectedFolderId,
        searchQuery,
        sortBy,
        currentUserId: user.uid,
        folders,
      }),
    [allDocuments, activeFilter, selectedFolderId, searchQuery, sortBy, user.uid, folders],
  );

  const folderDocCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of allDocuments) {
      counts[d.folderId] = (counts[d.folderId] ?? 0) + 1;
    }
    return counts;
  }, [allDocuments]);

  const totalStorageBytes = useMemo(
    () => allDocuments.reduce((sum, d) => sum + d.fileSize, 0),
    [allDocuments],
  );

  const freeMemberDocsCount = useMemo(
    () => allDocuments.filter((d) => d.visibility === 'members').length,
    [allDocuments],
  );

  const totalAnnotationsCount = useMemo(
    () => allDocuments.reduce((sum, d) => sum + d.annotationCount, 0),
    [allDocuments],
  );

  // Handlers
  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    if (isFirebaseAuthenticated) {
      void saveUserLanguagePreference(user.uid, nextLang).catch(() => {});
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in canceled or failed:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveDocId(null);
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  const handleOpenDocument = (docRecord: PdfDocumentRecord, tab: 'comments' | 'access' = 'comments') => {
    setViewerInitialTab(tab);
    setActiveDocId(docRecord.id);
    const url = new URL(window.location.href);
    url.searchParams.set('doc', docRecord.id);
    window.history.replaceState({}, '', url.toString());
  };

  const handleCloseDocument = () => {
    setActiveDocId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('doc');
    window.history.replaceState({}, '', url.toString());
  };

  const handleDownloadDocument = async (docRecord: PdfDocumentRecord) => {
    let bytes =
      localPdfBufferCache.current[docRecord.id] ?? getSeedPdfBytes(docRecord.id);
    if (!bytes && !docRecord.isSeed && isFirebaseAuthenticated) {
      bytes = await fetchPdfBytesFromFirestore(docRecord);
      localPdfBufferCache.current[docRecord.id] = bytes;
    }
    if (!bytes) return;

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = docRecord.fileName || `${docRecord.title}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const handleCreateFolder = async (input: {
    name: string;
    nameBn: string;
    description: string;
    color: FolderColor;
    visibility: 'private' | 'members';
  }) => {
    if (isFirebaseAuthenticated) {
      const id = await createFolderInFirestore({
        ...input,
        ownerId: user.uid,
      });
      setSelectedFolderId(id);
      return;
    }

    const now = Date.now();
    const id = `fld_local_${now.toString(36)}`;
    const newFolder: FolderRecord = {
      id,
      name: input.name,
      nameBn: input.nameBn || undefined,
      description: input.description || undefined,
      color: input.color,
      ownerId: user.uid,
      visibility: input.visibility,
      createdAt: now,
      updatedAt: now,
      isSeed: true,
    };
    setLocalFolders((prev) => [...prev, newFolder]);
    setSelectedFolderId(id);
  };

  const handleUploadPdf = async (payload: {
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
  }) => {
    // Ensure target folder exists in Firestore if signed in
    const targetFolder = folders.find((f) => f.id === payload.folderId);
    const resolvedFolderId =
      isFirebaseAuthenticated && targetFolder?.isSeed ? 'general' : payload.folderId;

    if (isFirebaseAuthenticated) {
      const newId = await uploadPdfToFirestore({
        title: payload.title,
        description: payload.description,
        fileName: payload.fileName,
        bytes: payload.bytes,
        pageCount: payload.pageCount,
        folderId: resolvedFolderId,
        ownerId: user.uid,
        ownerName: user.displayName,
        visibility: payload.visibility,
        defaultMemberRole: payload.defaultMemberRole,
        allowDownload: payload.allowDownload,
        allowPrint: payload.allowPrint,
        allowShare: payload.allowShare,
        tags: payload.tags,
        onProgress: payload.onProgress,
      });
      localPdfBufferCache.current[newId] = payload.bytes;
      return;
    }

    // Preview mode local upload
    const now = Date.now();
    const id = `pdf_local_${now.toString(36)}`;
    localPdfBufferCache.current[id] = payload.bytes;
    const newDoc: PdfDocumentRecord = {
      id,
      title: payload.title,
      description: payload.description || undefined,
      fileName: payload.fileName,
      fileSize: payload.bytes.byteLength,
      pageCount: payload.pageCount,
      chunkCount: 1,
      mimeType: 'application/pdf',
      folderId: payload.folderId || 'general',
      ownerId: user.uid,
      ownerName: user.displayName,
      visibility: payload.visibility,
      defaultMemberRole: payload.defaultMemberRole,
      allowDownload: payload.allowDownload,
      allowPrint: payload.allowPrint,
      allowShare: payload.allowShare,
      tags: payload.tags,
      sharedMemberUids: [],
      annotationCount: 0,
      createdAt: now,
      updatedAt: now,
      isSeed: true,
    };
    payload.onProgress(100);
    setLocalDocs((prev) => [newDoc, ...prev]);
  };

  const handleDeleteDocument = async (docRecord: PdfDocumentRecord) => {
    if (!docRecord.isSeed && isFirebaseAuthenticated) {
      await deletePdfDocumentInFirestore(docRecord);
    } else {
      setLocalDocs((prev) => prev.filter((d) => d.id !== docRecord.id));
    }
    if (activeDocId === docRecord.id) {
      handleCloseDocument();
    }
  };

  const handlePageChange = useCallback(
    (page: number) => {
      if (!activeDocument || !isActiveDocCloud) return;
      void publishPresenceHeartbeat({
        docRecord: activeDocument,
        userId: user.uid,
        displayName: user.displayName,
        page,
        color: 'cobalt',
      }).catch(() => {});
    },
    [activeDocument, isActiveDocCloud, user.uid, user.displayName],
  );

  const handleCreateAnnotation = async (input: {
    page: number;
    x: number;
    y: number;
    content: string;
    color: AnnotationColor;
  }) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await createAnnotationInFirestore({
        docRecord: activeDocument,
        ...input,
        authorId: user.uid,
        authorName: user.displayName,
      });
      return;
    }

    const now = Date.now();
    const newAnn: AnnotationRecord = {
      id: `ann_local_${now.toString(36)}`,
      docId: activeDocument.id,
      ...input,
      status: 'open',
      authorId: user.uid,
      authorName: user.displayName,
      createdAt: now,
      updatedAt: now,
      replies: [],
    };
    setLocalAnnotations((prev) => ({
      ...prev,
      [activeDocument.id]: [newAnn, ...(prev[activeDocument.id] ?? [])],
    }));
    setLocalDocs((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? { ...d, annotationCount: d.annotationCount + 1, updatedAt: now }
          : d,
      ),
    );
  };

  const handleToggleAnnotationStatus = async (
    annotationId: string,
    nextStatus: 'open' | 'resolved',
  ) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await toggleAnnotationStatusInFirestore(activeDocument.id, annotationId, nextStatus);
      return;
    }

    setLocalAnnotations((prev) => ({
      ...prev,
      [activeDocument.id]: (prev[activeDocument.id] ?? []).map((a) =>
        a.id === annotationId ? { ...a, status: nextStatus, updatedAt: Date.now() } : a,
      ),
    }));
  };

  const handleDeleteAnnotation = async (annotationId: string) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await deleteAnnotationInFirestore(activeDocument, annotationId);
      return;
    }

    setLocalAnnotations((prev) => ({
      ...prev,
      [activeDocument.id]: (prev[activeDocument.id] ?? []).filter((a) => a.id !== annotationId),
    }));
    setLocalDocs((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? { ...d, annotationCount: Math.max(0, d.annotationCount - 1) }
          : d,
      ),
    );
  };

  const handleAddReply = async (annotationId: string, content: string) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await addAnnotationReplyInFirestore({
        docRecord: activeDocument,
        annotationId,
        content,
        authorId: user.uid,
        authorName: user.displayName,
      });
      return;
    }

    const now = Date.now();
    setLocalAnnotations((prev) => ({
      ...prev,
      [activeDocument.id]: (prev[activeDocument.id] ?? []).map((a) =>
        a.id === annotationId
          ? {
              ...a,
              replies: [
                ...a.replies,
                {
                  id: `rep_${now.toString(36)}`,
                  content,
                  authorId: user.uid,
                  authorName: user.displayName,
                  createdAt: now,
                },
              ],
            }
          : a,
      ),
    }));
  };

  const handleUpdatePolicy = async (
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
  ) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await updateDocumentPolicyOrMetadata(activeDocument, patch);
      return;
    }

    setLocalDocs((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id ? { ...d, ...patch, updatedAt: Date.now() } : d,
      ),
    );
  };

  const handleUpsertAcl = async (member: MemberEntry, role: AccessRole, canDownload: boolean) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await upsertDocumentAcl({
        docRecord: activeDocument,
        member,
        role,
        canDownload,
        grantedBy: user.uid,
      });
      return;
    }

    const now = Date.now();
    setLocalAcls((prev) => {
      const existing = prev[activeDocument.id] ?? [];
      const others = existing.filter((e) => e.memberUid !== member.uid);
      const nextEntry: AclEntry = {
        memberUid: member.uid,
        memberName: member.displayName,
        memberHandle: member.handle,
        role,
        canDownload,
        grantedBy: user.uid,
        docOwnerId: activeDocument.ownerId,
        createdAt: now,
        updatedAt: now,
      };
      return { ...prev, [activeDocument.id]: [...others, nextEntry] };
    });
    setLocalDocs((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? {
              ...d,
              sharedMemberUids: Array.from(new Set([...d.sharedMemberUids, member.uid])),
              updatedAt: now,
            }
          : d,
      ),
    );
  };

  const handleRevokeAcl = async (memberUid: string) => {
    if (!activeDocument) return;
    if (isActiveDocCloud) {
      await revokeDocumentAcl(activeDocument, memberUid);
      return;
    }

    setLocalAcls((prev) => ({
      ...prev,
      [activeDocument.id]: (prev[activeDocument.id] ?? []).filter(
        (e) => e.memberUid !== memberUid,
      ),
    }));
    setLocalDocs((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? {
              ...d,
              sharedMemberUids: d.sharedMemberUids.filter((id) => id !== memberUid),
              updatedAt: Date.now(),
            }
          : d,
      ),
    );
  };

  const activeAcls = activeDocument
    ? isActiveDocCloud
      ? activeCloudAcl
      : localAcls[activeDocument.id] ?? []
    : [];

  const activeAnnotations = activeDocument
    ? isActiveDocCloud
      ? activeCloudAnnotations
      : localAnnotations[activeDocument.id] ?? []
    : [];

  const activePresence = activeDocument
    ? isActiveDocCloud
      ? activeCloudPresence
      : localPresence[activeDocument.id] ?? []
    : [];

  const activeCapabilities = activeDocument
    ? getDocumentCapabilities(activeDocument, user.uid, activeAcls)
    : null;

  return (
    <ErrorBoundary lang={lang}>
      <div className="min-h-screen flex bg-slate-50 text-slate-900">
        {!activeDocument && (
          <Sidebar
            lang={lang}
            onChangeLang={handleChangeLang}
            user={user}
            isFirebaseAuthenticated={isFirebaseAuthenticated}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            activeFilter={activeFilter}
            selectedFolderId={selectedFolderId}
            onSelectFilter={setActiveFilter}
            onSelectFolder={setSelectedFolderId}
            folders={folders}
            folderDocCounts={folderDocCounts}
            totalDocsCount={allDocuments.length}
            totalStorageBytes={totalStorageBytes}
            onOpenNewFolder={() => setShowFolderModal(true)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        )}

        {activeDocument && activeCapabilities ? (
          <PdfViewerWorkspace
            lang={lang}
            document={activeDocument}
            pdfBytes={activePdfBytes}
            loadingPdf={loadingPdfBytes}
            capabilities={activeCapabilities}
            currentUserId={user.uid}
            aclEntries={activeAcls}
            members={members}
            folders={folders}
            annotations={activeAnnotations}
            presence={activePresence}
            initialTab={viewerInitialTab}
            onBack={handleCloseDocument}
            onDownload={() => void handleDownloadDocument(activeDocument)}
            onPageChange={handlePageChange}
            onCreateAnnotation={handleCreateAnnotation}
            onToggleAnnotationStatus={handleToggleAnnotationStatus}
            onDeleteAnnotation={handleDeleteAnnotation}
            onAddReply={handleAddReply}
            onUpdatePolicy={handleUpdatePolicy}
            onUpsertAcl={handleUpsertAcl}
            onRevokeAcl={handleRevokeAcl}
          />
        ) : (
          <LibraryView
            lang={lang}
            documents={visibleDocuments}
            allDocumentsCount={allDocuments.length}
            freeMemberDocsCount={freeMemberDocsCount}
            totalAnnotationsCount={totalAnnotationsCount}
            membersCount={members.length}
            folders={folders}
            selectedFolderId={selectedFolderId}
            activeFilter={activeFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            currentUserId={user.uid}
            isFirebaseAuthenticated={isFirebaseAuthenticated}
            onSignIn={handleSignIn}
            aclByDocId={localAcls}
            onOpenDocument={handleOpenDocument}
            onDownloadDocument={(docRecord) => void handleDownloadDocument(docRecord)}
            onDeleteDocument={handleDeleteDocument}
            onOpenUploadModal={() => setShowUploadModal(true)}
            onClearFilters={() => {
              setSearchQuery('');
              setSelectedFolderId(null);
              setActiveFilter('all');
            }}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            isLoading={!authReady}
          />
        )}

        {showUploadModal && (
          <UploadModal
            lang={lang}
            folders={folders}
            defaultFolderId={selectedFolderId ?? 'general'}
            onClose={() => setShowUploadModal(false)}
            onUpload={handleUploadPdf}
          />
        )}

        {showFolderModal && (
          <FolderModal
            lang={lang}
            onClose={() => setShowFolderModal(false)}
            onCreate={handleCreateFolder}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
