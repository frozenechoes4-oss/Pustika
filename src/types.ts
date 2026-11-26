export type Language = 'en' | 'bn';

export type Visibility = 'private' | 'members' | 'public';

export type DefaultMemberRole = 'viewer' | 'commenter' | 'editor';

export type AccessRole = 'viewer' | 'commenter' | 'editor' | 'manager';

export type EffectiveRole = 'owner' | AccessRole | 'none';

export type FolderColor = 'cobalt' | 'emerald' | 'amber' | 'slate' | 'rose';

export type AnnotationColor = 'cobalt' | 'amber' | 'emerald' | 'rose';

export type AnnotationStatus = 'open' | 'resolved';

export type LibraryFilter = 'all' | 'members_free' | 'my_uploads' | 'shared_with_me' | 'private';

export type SortOption = 'newest' | 'title_asc' | 'most_annotated' | 'size_desc';

export type ViewMode = 'table' | 'grid';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  handle: string;
  photoURL?: string;
  preferredLang: Language;
  isDemo?: boolean;
}

export interface MemberEntry {
  uid: string;
  displayName: string;
  handle: string;
  photoURL?: string;
}

export interface FolderRecord {
  id: string;
  name: string;
  nameBn?: string;
  description?: string;
  color: FolderColor;
  ownerId: string;
  visibility: 'private' | 'members';
  createdAt: number;
  updatedAt: number;
  isSeed?: boolean;
}

export interface PdfDocumentRecord {
  id: string;
  title: string;
  description?: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  chunkCount: number;
  mimeType: 'application/pdf';
  folderId: string;
  ownerId: string;
  ownerName: string;
  visibility: Visibility;
  defaultMemberRole: DefaultMemberRole;
  allowDownload: boolean;
  allowPrint: boolean;
  allowShare: boolean;
  tags: string[];
  sharedMemberUids: string[];
  annotationCount: number;
  createdAt: number;
  updatedAt: number;
  isSeed?: boolean;
}

export interface AclEntry {
  memberUid: string;
  memberName: string;
  memberHandle: string;
  role: AccessRole;
  canDownload: boolean;
  grantedBy: string;
  docOwnerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface AnnotationReply {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: number;
}

export interface AnnotationRecord {
  id: string;
  docId: string;
  page: number;
  x: number;
  y: number;
  content: string;
  color: AnnotationColor;
  status: AnnotationStatus;
  authorId: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
  replies: AnnotationReply[];
}

export interface PresenceRecord {
  userId: string;
  displayName: string;
  page: number;
  color: AnnotationColor;
  lastActiveAt: number;
}

export interface DocumentCapabilities {
  effectiveRole: EffectiveRole;
  canRead: boolean;
  canComment: boolean;
  canEditMetadata: boolean;
  canManageAccess: boolean;
  canDelete: boolean;
  canDownload: boolean;
  canPrint: boolean;
  canShare: boolean;
}
