import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AccessRole,
  AclEntry,
  AnnotationColor,
  AnnotationRecord,
  AnnotationReply,
  DefaultMemberRole,
  FolderColor,
  FolderRecord,
  Language,
  MemberEntry,
  PdfDocumentRecord,
  PresenceRecord,
  UserProfile,
  Visibility,
} from '../types';
import {
  assembleBase64,
  base64ToUint8Array,
  chunkBase64,
  sanitizeHandle,
  SCHEMA_LIMITS,
  uint8ArrayToBase64,
} from '../utils/accessControl';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return Date.now();
}

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function syncSignedInUserProfile(
  firebaseUser: User,
  preferredLang: Language,
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const displayName = (firebaseUser.displayName || 'Registered Member').slice(0, 100);
  const email = (firebaseUser.email || '').slice(0, 254);
  const handle = sanitizeHandle(displayName, uid);
  const photoURL = firebaseUser.photoURL ? firebaseUser.photoURL.slice(0, 512) : undefined;

  const userRef = doc(db, 'users', uid);
  const dirRef = doc(db, 'memberDirectory', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const privatePayload: Record<string, unknown> = {
        uid,
        email,
        displayName,
        handle,
        preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) privatePayload.photoURL = photoURL;

      const publicPayload: Record<string, unknown> = {
        uid,
        displayName,
        handle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) publicPayload.photoURL = photoURL;

      const batch = writeBatch(db);
      batch.set(userRef, privatePayload);
      batch.set(dirRef, publicPayload);
      await batch.commit();

      return { uid, email, displayName, handle, photoURL, preferredLang };
    }

    const existing = snap.data();
    const existingHandle = typeof existing.handle === 'string' ? existing.handle : handle;
    const existingLang: Language = existing.preferredLang === 'bn' ? 'bn' : 'en';

    // Ensure memberDirectory exists as well
    const dirSnap = await getDoc(dirRef);
    if (!dirSnap.exists()) {
      const publicPayload: Record<string, unknown> = {
        uid,
        displayName,
        handle: existingHandle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) publicPayload.photoURL = photoURL;
      await setDoc(dirRef, publicPayload);
    }

    return {
      uid,
      email: typeof existing.email === 'string' ? existing.email : email,
      displayName: typeof existing.displayName === 'string' ? existing.displayName : displayName,
      handle: existingHandle,
      photoURL: typeof existing.photoURL === 'string' ? existing.photoURL : photoURL,
      preferredLang: existingLang,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function saveUserLanguagePreference(uid: string, lang: Language): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferredLang: lang,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeMemberDirectory(
  onUpdate: (members: MemberEntry[]) => void,
): Unsubscribe {
  const path = 'memberDirectory';
  const q = query(collection(db, path), where('uid', '>=', ''));
  return onSnapshot(
    q,
    (snap) => {
      const items: MemberEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          displayName: String(data.displayName ?? 'Member'),
          handle: String(data.handle ?? d.id),
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
        };
      });
      onUpdate(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeFolders(
  uid: string,
  onUpdate: (folders: FolderRecord[]) => void,
): Unsubscribe {
  const path = 'folders';
  const mapSnap = (snap: { docs: { id: string; data: () => Record<string, unknown> }[] }) =>
    snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? 'Untitled'),
        nameBn: typeof data.nameBn === 'string' ? data.nameBn : undefined,
        description: typeof data.description === 'string' ? data.description : undefined,
        color: (data.color as FolderColor) ?? 'cobalt',
        ownerId: String(data.ownerId ?? ''),
        visibility: data.visibility === 'private' ? 'private' : 'members',
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
      } satisfies FolderRecord;
    });

  let memberFolders: FolderRecord[] = [];
  let ownFolders: FolderRecord[] = [];

  const emitMerged = () => {
    const merged = new Map<string, FolderRecord>();
    for (const f of [...memberFolders, ...ownFolders]) {
      merged.set(f.id, f);
    }
    onUpdate(Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name)));
  };

  const unsubMembers = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'members')),
    (snap) => {
      memberFolders = mapSnap(snap);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  const unsubOwn = onSnapshot(
    query(collection(db, path), where('ownerId', '==', uid)),
    (snap) => {
      ownFolders = mapSnap(snap);
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  return () => {
    unsubMembers();
    unsubOwn();
  };
}

export async function createFolderInFirestore(input: {
  name: string;
  nameBn?: string;
  description?: string;
  color: FolderColor;
  visibility: 'private' | 'members';
  ownerId: string;
}): Promise<string> {
  const folderId = makeSafeId('fld');
  const path = `folders/${folderId}`;
  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, SCHEMA_LIMITS.MAX_FOLDER_NAME_LEN),
    color: input.color,
    ownerId: input.ownerId,
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.nameBn?.trim()) {
    payload.nameBn = input.nameBn.trim().slice(0, SCHEMA_LIMITS.MAX_FOLDER_NAME_LEN);
  }
  if (input.description?.trim()) {
    payload.description = input.description.trim().slice(0, SCHEMA_LIMITS.MAX_FOLDER_DESC_LEN);
  }

  try {
    await setDoc(doc(db, 'folders', folderId), payload);
    return folderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapPdfDoc(id: string, data: Record<string, unknown>): PdfDocumentRecord {
  return {
    id,
    title: String(data.title ?? 'Untitled PDF'),
    description: typeof data.description === 'string' ? data.description : undefined,
    fileName: String(data.fileName ?? 'document.pdf'),
    fileSize: Number(data.fileSize ?? 0),
    pageCount: Number(data.pageCount ?? 1),
    chunkCount: Number(data.chunkCount ?? 1),
    mimeType: 'application/pdf',
    folderId: String(data.folderId ?? 'general'),
    ownerId: String(data.ownerId ?? ''),
    ownerName: String(data.ownerName ?? 'Member'),
    visibility: (data.visibility as Visibility) ?? 'members',
    defaultMemberRole: (data.defaultMemberRole as DefaultMemberRole) ?? 'viewer',
    allowDownload: Boolean(data.allowDownload),
    allowPrint: Boolean(data.allowPrint),
    allowShare: Boolean(data.allowShare),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    sharedMemberUids: Array.isArray(data.sharedMemberUids)
      ? data.sharedMemberUids.map(String)
      : [],
    annotationCount: Number(data.annotationCount ?? 0),
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

export function subscribeAccessibleDocuments(
  uid: string,
  onUpdate: (docs: PdfDocumentRecord[]) => void,
): Unsubscribe {
  const path = 'documents';
  let ownDocs: PdfDocumentRecord[] = [];
  let memberDocs: PdfDocumentRecord[] = [];
  let publicDocs: PdfDocumentRecord[] = [];
  let sharedDocs: PdfDocumentRecord[] = [];

  const emitMerged = () => {
    const map = new Map<string, PdfDocumentRecord>();
    for (const d of [...memberDocs, ...publicDocs, ...sharedDocs, ...ownDocs]) {
      map.set(d.id, d);
    }
    onUpdate(Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt));
  };

  const unsubOwn = onSnapshot(
    query(collection(db, path), where('ownerId', '==', uid)),
    (snap) => {
      ownDocs = snap.docs.map((d) => mapPdfDoc(d.id, d.data()));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  const unsubMembers = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'members')),
    (snap) => {
      memberDocs = snap.docs.map((d) => mapPdfDoc(d.id, d.data()));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  const unsubPublic = onSnapshot(
    query(collection(db, path), where('visibility', '==', 'public')),
    (snap) => {
      publicDocs = snap.docs.map((d) => mapPdfDoc(d.id, d.data()));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  const unsubShared = onSnapshot(
    query(collection(db, path), where('sharedMemberUids', 'array-contains', uid)),
    (snap) => {
      sharedDocs = snap.docs.map((d) => mapPdfDoc(d.id, d.data()));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );

  return () => {
    unsubOwn();
    unsubMembers();
    unsubPublic();
    unsubShared();
  };
}

export async function uploadPdfToFirestore(params: {
  title: string;
  description?: string;
  fileName: string;
  bytes: Uint8Array;
  pageCount: number;
  folderId: string;
  ownerId: string;
  ownerName: string;
  visibility: Visibility;
  defaultMemberRole: DefaultMemberRole;
  allowDownload: boolean;
  allowPrint: boolean;
  allowShare: boolean;
  tags: string[];
  onProgress?: (pct: number) => void;
}): Promise<string> {
  const docId = makeSafeId('pdf');
  const base64 = uint8ArrayToBase64(params.bytes);
  const chunks = chunkBase64(base64, SCHEMA_LIMITS.MAX_CHUNK_CHARS);

  if (chunks.length === 0 || chunks.length > SCHEMA_LIMITS.MAX_CHUNKS) {
    throw new Error('PDF exceeds chunk quota.');
  }

  const docRef = doc(db, 'documents', docId);
  const docPayload: Record<string, unknown> = {
    title: params.title.trim().slice(0, SCHEMA_LIMITS.MAX_TITLE_LEN),
    fileName: params.fileName.trim().slice(0, 180),
    fileSize: params.bytes.byteLength,
    pageCount: Math.max(1, Math.min(500, params.pageCount)),
    chunkCount: chunks.length,
    mimeType: 'application/pdf',
    folderId: params.folderId || 'general',
    ownerId: params.ownerId,
    ownerName: params.ownerName.slice(0, 100),
    visibility: params.visibility,
    defaultMemberRole: params.defaultMemberRole,
    allowDownload: params.allowDownload,
    allowPrint: params.allowPrint,
    allowShare: params.allowShare,
    tags: params.tags.slice(0, SCHEMA_LIMITS.MAX_TAGS),
    sharedMemberUids: [],
    annotationCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.description?.trim()) {
    docPayload.description = params.description.trim().slice(0, SCHEMA_LIMITS.MAX_DESC_LEN);
  }

  try {
    // Atomic creation of parent doc + first chunk
    const firstBatch = writeBatch(db);
    firstBatch.set(docRef, docPayload);
    firstBatch.set(doc(db, 'documents', docId, 'chunks', 'chunk_0'), {
      index: 0,
      data: chunks[0],
      docOwnerId: params.ownerId,
      docVisibility: params.visibility,
      docSharedUids: [],
      createdAt: serverTimestamp(),
    });
    await firstBatch.commit();
    params.onProgress?.(Math.round((1 / chunks.length) * 100));

    for (let i = 1; i < chunks.length; i++) {
      await setDoc(doc(db, 'documents', docId, 'chunks', `chunk_${i}`), {
        index: i,
        data: chunks[i],
        docOwnerId: params.ownerId,
        docVisibility: params.visibility,
        docSharedUids: [],
        createdAt: serverTimestamp(),
      });
      params.onProgress?.(Math.round(((i + 1) / chunks.length) * 100));
    }

    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `documents/${docId}`);
  }
}

export async function fetchPdfBytesFromFirestore(docRecord: PdfDocumentRecord): Promise<Uint8Array> {
  const path = `documents/${docRecord.id}/chunks`;
  try {
    const chunks: { index: number; data: string }[] = [];
    for (let i = 0; i < docRecord.chunkCount; i++) {
      const snap = await getDoc(doc(db, 'documents', docRecord.id, 'chunks', `chunk_${i}`));
      if (!snap.exists()) {
        throw new Error(`Missing PDF chunk ${i}`);
      }
      const data = snap.data();
      chunks.push({ index: Number(data.index ?? i), data: String(data.data ?? '') });
    }
    const base64 = assembleBase64(chunks);
    return base64ToUint8Array(base64);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateDocumentPolicyOrMetadata(
  docRecord: PdfDocumentRecord,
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
    sharedMemberUids: string[];
  }>,
): Promise<void> {
  const path = `documents/${docRecord.id}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) cleanPatch.title = patch.title.trim().slice(0, SCHEMA_LIMITS.MAX_TITLE_LEN);
  if (patch.description !== undefined)
    cleanPatch.description = patch.description.trim().slice(0, SCHEMA_LIMITS.MAX_DESC_LEN);
  if (patch.folderId !== undefined) cleanPatch.folderId = patch.folderId;
  if (patch.visibility !== undefined) cleanPatch.visibility = patch.visibility;
  if (patch.defaultMemberRole !== undefined) cleanPatch.defaultMemberRole = patch.defaultMemberRole;
  if (patch.allowDownload !== undefined) cleanPatch.allowDownload = patch.allowDownload;
  if (patch.allowPrint !== undefined) cleanPatch.allowPrint = patch.allowPrint;
  if (patch.allowShare !== undefined) cleanPatch.allowShare = patch.allowShare;
  if (patch.tags !== undefined) cleanPatch.tags = patch.tags.slice(0, SCHEMA_LIMITS.MAX_TAGS);
  if (patch.sharedMemberUids !== undefined)
    cleanPatch.sharedMemberUids = patch.sharedMemberUids.slice(0, SCHEMA_LIMITS.MAX_SHARED_MEMBERS);

  try {
    await updateDoc(doc(db, 'documents', docRecord.id), cleanPatch);

    // Sync chunk visibility metadata if visibility or shared members changed
    if (patch.visibility !== undefined || patch.sharedMemberUids !== undefined) {
      const nextVis = patch.visibility ?? docRecord.visibility;
      const nextShared = patch.sharedMemberUids ?? docRecord.sharedMemberUids;
      const batch = writeBatch(db);
      for (let i = 0; i < docRecord.chunkCount; i++) {
        batch.update(doc(db, 'documents', docRecord.id, 'chunks', `chunk_${i}`), {
          docVisibility: nextVis,
          docSharedUids: nextShared,
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePdfDocumentInFirestore(docRecord: PdfDocumentRecord): Promise<void> {
  const path = `documents/${docRecord.id}`;
  try {
    for (let i = 0; i < docRecord.chunkCount; i++) {
      await deleteDoc(doc(db, 'documents', docRecord.id, 'chunks', `chunk_${i}`)).catch(() => {});
    }
    await deleteDoc(doc(db, 'documents', docRecord.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeDocumentAcl(
  docRecord: PdfDocumentRecord,
  currentUid: string,
  onUpdate: (entries: AclEntry[]) => void,
): Unsubscribe {
  const path = `documents/${docRecord.id}/acl`;
  const isOwner = docRecord.ownerId === currentUid;
  const q = isOwner
    ? query(collection(db, path), where('docOwnerId', '==', docRecord.ownerId))
    : query(collection(db, path), where('memberUid', '==', currentUid));

  return onSnapshot(
    q,
    (snap) => {
      const entries: AclEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          memberUid: String(data.memberUid ?? d.id),
          memberName: String(data.memberName ?? 'Member'),
          memberHandle: String(data.memberHandle ?? d.id),
          role: (data.role as AccessRole) ?? 'viewer',
          canDownload: Boolean(data.canDownload),
          grantedBy: String(data.grantedBy ?? ''),
          docOwnerId: String(data.docOwnerId ?? docRecord.ownerId),
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      onUpdate(entries);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function upsertDocumentAcl(params: {
  docRecord: PdfDocumentRecord;
  member: MemberEntry;
  role: AccessRole;
  canDownload: boolean;
  grantedBy: string;
}): Promise<void> {
  const { docRecord, member, role, canDownload, grantedBy } = params;
  const aclPath = `documents/${docRecord.id}/acl/${member.uid}`;
  const aclRef = doc(db, 'documents', docRecord.id, 'acl', member.uid);

  try {
    const existing = await getDoc(aclRef);
    const nextShared = Array.from(
      new Set([...docRecord.sharedMemberUids, member.uid]),
    ).slice(0, SCHEMA_LIMITS.MAX_SHARED_MEMBERS);

    const batch = writeBatch(db);
    if (existing.exists()) {
      batch.update(aclRef, {
        role,
        canDownload,
        grantedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(aclRef, {
        memberUid: member.uid,
        memberName: member.displayName.slice(0, 100),
        memberHandle: member.handle.slice(0, 48),
        role,
        canDownload,
        grantedBy,
        docOwnerId: docRecord.ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'documents', docRecord.id), {
      sharedMemberUids: nextShared,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, aclPath);
  }
}

export async function revokeDocumentAcl(
  docRecord: PdfDocumentRecord,
  memberUid: string,
): Promise<void> {
  const aclPath = `documents/${docRecord.id}/acl/${memberUid}`;
  try {
    const nextShared = docRecord.sharedMemberUids.filter((id) => id !== memberUid);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'documents', docRecord.id, 'acl', memberUid));
    batch.update(doc(db, 'documents', docRecord.id), {
      sharedMemberUids: nextShared,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, aclPath);
  }
}

export function subscribeAnnotations(
  docRecord: PdfDocumentRecord,
  currentUid: string,
  onUpdate: (annotations: AnnotationRecord[]) => void,
): Unsubscribe {
  const path = `documents/${docRecord.id}/annotations`;
  let q;
  if (docRecord.visibility === 'members') {
    q = query(collection(db, path), where('docVisibility', '==', 'members'));
  } else if (docRecord.visibility === 'public') {
    q = query(collection(db, path), where('docVisibility', '==', 'public'));
  } else if (docRecord.ownerId === currentUid) {
    q = query(collection(db, path), where('docOwnerId', '==', docRecord.ownerId));
  } else {
    q = query(collection(db, path), where('docSharedUids', 'array-contains', currentUid));
  }

  return onSnapshot(
    q,
    async (snap) => {
      const items: AnnotationRecord[] = await Promise.all(
        snap.docs.map(async (d) => {
          const data = d.data();
          let replies: AnnotationReply[] = [];
          try {
            const replyPath = `${path}/${d.id}/replies`;
            const rq =
              docRecord.visibility === 'members'
                ? query(collection(db, replyPath), where('docVisibility', '==', 'members'))
                : docRecord.visibility === 'public'
                  ? query(collection(db, replyPath), where('docVisibility', '==', 'public'))
                  : docRecord.ownerId === currentUid
                    ? query(collection(db, replyPath), where('docOwnerId', '==', docRecord.ownerId))
                    : query(
                        collection(db, replyPath),
                        where('docSharedUids', 'array-contains', currentUid),
                      );
            const rSnap = await getDocs(rq);
            replies = rSnap.docs
              .map((rd) => {
                const rData = rd.data();
                return {
                  id: rd.id,
                  content: String(rData.content ?? ''),
                  authorId: String(rData.authorId ?? ''),
                  authorName: String(rData.authorName ?? 'Member'),
                  createdAt: toMillis(rData.createdAt),
                };
              })
              .sort((a, b) => a.createdAt - b.createdAt);
          } catch {
            replies = [];
          }

          return {
            id: d.id,
            docId: docRecord.id,
            page: Number(data.page ?? 1),
            x: Number(data.x ?? 50),
            y: Number(data.y ?? 50),
            content: String(data.content ?? ''),
            color: (data.color as AnnotationColor) ?? 'cobalt',
            status: data.status === 'resolved' ? 'resolved' : 'open',
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? 'Member'),
            createdAt: toMillis(data.createdAt),
            updatedAt: toMillis(data.updatedAt),
            replies,
          };
        }),
      );
      onUpdate(items.sort((a, b) => b.createdAt - a.createdAt));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function createAnnotationInFirestore(params: {
  docRecord: PdfDocumentRecord;
  page: number;
  x: number;
  y: number;
  content: string;
  color: AnnotationColor;
  authorId: string;
  authorName: string;
}): Promise<string> {
  const { docRecord } = params;
  const annId = makeSafeId('ann');
  const annPath = `documents/${docRecord.id}/annotations/${annId}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'documents', docRecord.id, 'annotations', annId), {
      page: params.page,
      x: Math.max(0, Math.min(100, Number(params.x.toFixed(2)))),
      y: Math.max(0, Math.min(100, Number(params.y.toFixed(2)))),
      content: params.content.trim().slice(0, SCHEMA_LIMITS.MAX_ANNOTATION_LEN),
      color: params.color,
      status: 'open',
      authorId: params.authorId,
      authorName: params.authorName.slice(0, 100),
      docOwnerId: docRecord.ownerId,
      docVisibility: docRecord.visibility,
      docSharedUids: docRecord.sharedMemberUids,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'documents', docRecord.id), {
      annotationCount: docRecord.annotationCount + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return annId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, annPath);
  }
}

export async function toggleAnnotationStatusInFirestore(
  docId: string,
  annotationId: string,
  nextStatus: 'open' | 'resolved',
): Promise<void> {
  const path = `documents/${docId}/annotations/${annotationId}`;
  try {
    await updateDoc(doc(db, 'documents', docId, 'annotations', annotationId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnnotationInFirestore(
  docRecord: PdfDocumentRecord,
  annotationId: string,
): Promise<void> {
  const path = `documents/${docRecord.id}/annotations/${annotationId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'documents', docRecord.id, 'annotations', annotationId));
    batch.update(doc(db, 'documents', docRecord.id), {
      annotationCount: Math.max(0, docRecord.annotationCount - 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addAnnotationReplyInFirestore(params: {
  docRecord: PdfDocumentRecord;
  annotationId: string;
  content: string;
  authorId: string;
  authorName: string;
}): Promise<void> {
  const { docRecord, annotationId } = params;
  const replyId = makeSafeId('rep');
  const path = `documents/${docRecord.id}/annotations/${annotationId}/replies/${replyId}`;

  try {
    await setDoc(doc(db, 'documents', docRecord.id, 'annotations', annotationId, 'replies', replyId), {
      content: params.content.trim().slice(0, SCHEMA_LIMITS.MAX_REPLY_LEN),
      authorId: params.authorId,
      authorName: params.authorName.slice(0, 100),
      docOwnerId: docRecord.ownerId,
      docVisibility: docRecord.visibility,
      docSharedUids: docRecord.sharedMemberUids,
      createdAt: serverTimestamp(),
    });
    // Touch parent annotation updatedAt so real-time subscribers refresh replies
    await updateDoc(doc(db, 'documents', docRecord.id, 'annotations', annotationId), {
      status: 'open',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribePresence(
  docRecord: PdfDocumentRecord,
  currentUid: string,
  onUpdate: (items: PresenceRecord[]) => void,
): Unsubscribe {
  const path = `documents/${docRecord.id}/presence`;
  const q =
    docRecord.visibility === 'members'
      ? query(collection(db, path), where('docVisibility', '==', 'members'))
      : docRecord.visibility === 'public'
        ? query(collection(db, path), where('docVisibility', '==', 'public'))
        : docRecord.ownerId === currentUid
          ? query(collection(db, path), where('docOwnerId', '==', docRecord.ownerId))
          : query(collection(db, path), where('docSharedUids', 'array-contains', currentUid));

  return onSnapshot(
    q,
    (snap) => {
      const cutoff = Date.now() - 5 * 60_000;
      const list: PresenceRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            userId: String(data.userId ?? d.id),
            displayName: String(data.displayName ?? 'Member'),
            page: Number(data.page ?? 1),
            color: (data.color as AnnotationColor) ?? 'cobalt',
            lastActiveAt: toMillis(data.lastActiveAt),
          };
        })
        .filter((p) => p.lastActiveAt >= cutoff);
      onUpdate(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function publishPresenceHeartbeat(params: {
  docRecord: PdfDocumentRecord;
  userId: string;
  displayName: string;
  page: number;
  color: AnnotationColor;
}): Promise<void> {
  const { docRecord, userId } = params;
  const ref = doc(db, 'documents', docRecord.id, 'presence', userId);
  const path = `documents/${docRecord.id}/presence/${userId}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        page: params.page,
        displayName: params.displayName.slice(0, 100),
        color: params.color,
        lastActiveAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        displayName: params.displayName.slice(0, 100),
        page: params.page,
        color: params.color,
        docOwnerId: docRecord.ownerId,
        docVisibility: docRecord.visibility,
        docSharedUids: docRecord.sharedMemberUids,
        lastActiveAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearPresence(docId: string, userId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'documents', docId, 'presence', userId));
  } catch {
    // Non-fatal cleanup
  }
}

// Re-export orderBy to keep imports clean if needed later
export { orderBy };
