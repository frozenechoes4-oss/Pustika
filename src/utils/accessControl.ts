import type {
  AclEntry,
  DocumentCapabilities,
  EffectiveRole,
  FolderRecord,
  LibraryFilter,
  PdfDocumentRecord,
  SortOption,
} from '../types';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  MAX_FILE_SIZE_BYTES: 7_500_000, // 7.5 MB raw PDF (~10 MB base64 across <= 20 chunks)
  HARD_FIRESTORE_MAX_BYTES: 10_485_760,
  MAX_CHUNK_CHARS: 520_000, // ~390 KB raw bytes per Firestore doc (safely < 1 MB limit)
  MAX_CHUNKS: 25,
  MAX_TITLE_LEN: 160,
  MAX_DESC_LEN: 500,
  MAX_FOLDER_NAME_LEN: 80,
  MAX_FOLDER_DESC_LEN: 240,
  MAX_ANNOTATION_LEN: 1500,
  MAX_REPLY_LEN: 1200,
  MAX_TAGS: 8,
  MAX_SHARED_MEMBERS: 25,
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
  HANDLE_PATTERN: /^[a-z0-9_-]{2,48}$/,
} as const;

const ROLE_WEIGHT: Record<EffectiveRole, number> = {
  none: 0,
  viewer: 1,
  commenter: 2,
  editor: 3,
  manager: 4,
  owner: 5,
};

export function resolveEffectiveRole(
  doc: PdfDocumentRecord,
  userId: string | null,
  aclEntries: AclEntry[] = [],
  isAdmin = false,
): EffectiveRole {
  if (userId && (doc.ownerId === userId || isAdmin)) {
    return 'owner';
  }

  const acl = userId ? aclEntries.find((entry) => entry.memberUid === userId) : undefined;
  if (acl) {
    return acl.role;
  }

  if (userId && doc.visibility === 'members') {
    return doc.defaultMemberRole;
  }

  if (doc.visibility === 'public') {
    return 'viewer';
  }

  return 'none';
}

export function getDocumentCapabilities(
  doc: PdfDocumentRecord,
  userId: string | null,
  aclEntries: AclEntry[] = [],
  isAdmin = false,
): DocumentCapabilities {
  const effectiveRole = resolveEffectiveRole(doc, userId, aclEntries, isAdmin);
  const weight = ROLE_WEIGHT[effectiveRole];
  const acl = userId ? aclEntries.find((entry) => entry.memberUid === userId) : undefined;

  const canRead = weight >= ROLE_WEIGHT.viewer;
  const canComment = weight >= ROLE_WEIGHT.commenter;
  const canEditMetadata = weight >= ROLE_WEIGHT.editor;
  const canManageAccess = weight >= ROLE_WEIGHT.manager;
  const canDelete = effectiveRole === 'owner';

  const canDownload =
    canManageAccess || (canRead && (acl ? acl.canDownload : doc.allowDownload));
  const canPrint = canManageAccess || (canRead && doc.allowPrint);
  const canShare = canManageAccess || (canEditMetadata && doc.allowShare);

  return {
    effectiveRole,
    canRead,
    canComment,
    canEditMetadata,
    canManageAccess,
    canDelete,
    canDownload,
    canPrint,
    canShare,
  };
}

export interface FilterDocsOptions {
  filter: LibraryFilter;
  folderId: string | null;
  searchQuery: string;
  sortBy: SortOption;
  currentUserId: string | null;
  folders: FolderRecord[];
}

export function filterAndSortDocuments(
  docs: PdfDocumentRecord[],
  options: FilterDocsOptions,
): PdfDocumentRecord[] {
  const { filter, folderId, searchQuery, sortBy, currentUserId, folders } = options;
  const q = searchQuery.trim().toLowerCase();
  const folderMap = new Map(folders.map((f) => [f.id, f]));

  const filtered = docs.filter((doc) => {
    if (folderId && doc.folderId !== folderId) {
      return false;
    }

    switch (filter) {
      case 'members_free':
        if (doc.visibility !== 'members') return false;
        break;
      case 'my_uploads':
        if (!currentUserId || doc.ownerId !== currentUserId) return false;
        break;
      case 'shared_with_me':
        if (
          !currentUserId ||
          doc.ownerId === currentUserId ||
          (!doc.sharedMemberUids.includes(currentUserId) && doc.visibility !== 'members')
        ) {
          return false;
        }
        break;
      case 'private':
        if (doc.visibility !== 'private') return false;
        break;
      case 'all':
      default:
        break;
    }

    if (!q) return true;
    const folder = folderMap.get(doc.folderId);
    const haystack = [
      doc.title,
      doc.description ?? '',
      doc.fileName,
      doc.ownerName,
      folder?.name ?? '',
      folder?.nameBn ?? '',
      ...doc.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'title_asc':
        return a.title.localeCompare(b.title);
      case 'most_annotated':
        return b.annotationCount - a.annotationCount || b.updatedAt - a.updatedAt;
      case 'size_desc':
        return b.fileSize - a.fileSize;
      case 'newest':
      default:
        return b.updatedAt - a.updatedAt;
    }
  });
}

export function parseTagsInput(raw: string): string[] {
  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0 && tag.length <= 40)
    .slice(0, SCHEMA_LIMITS.MAX_TAGS);
}

export function sanitizeHandle(displayName: string, uid: string): string {
  const base = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  const suffix = uid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6) || 'member';
  const candidate = base.length >= 2 ? `${base}_${suffix}` : `member_${suffix}`;
  return candidate.slice(0, 48);
}

export function chunkBase64(base64: string, maxChars: number = SCHEMA_LIMITS.MAX_CHUNK_CHARS): string[] {
  if (!base64) return [];
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += maxChars) {
    chunks.push(base64.slice(i, i + maxChars));
  }
  return chunks;
}

export function assembleBase64(chunks: { index: number; data: string }[]): string {
  return [...chunks]
    .sort((a, b) => a.index - b.index)
    .map((c) => c.data)
    .join('');
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function validatePdfUploadInput(input: {
  title: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}): { valid: boolean; errorKey?: 'uploadErrorTitleRequired' | 'uploadErrorOnlyPdf' | 'uploadErrorTooLarge' } {
  if (!input.title.trim() || input.title.trim().length > SCHEMA_LIMITS.MAX_TITLE_LEN) {
    return { valid: false, errorKey: 'uploadErrorTitleRequired' };
  }
  const isPdfName = input.fileName.toLowerCase().endsWith('.pdf');
  const isPdfMime = input.mimeType === 'application/pdf' || input.mimeType === '';
  if (!isPdfName || !isPdfMime) {
    return { valid: false, errorKey: 'uploadErrorOnlyPdf' };
  }
  if (input.fileSize <= 0 || input.fileSize > SCHEMA_LIMITS.MAX_FILE_SIZE_BYTES) {
    return { valid: false, errorKey: 'uploadErrorTooLarge' };
  }
  return { valid: true };
}
