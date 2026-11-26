import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assembleBase64,
  base64ToUint8Array,
  chunkBase64,
  filterAndSortDocuments,
  getDocumentCapabilities,
  parseTagsInput,
  resolveEffectiveRole,
  sanitizeHandle,
  uint8ArrayToBase64,
  validatePdfUploadInput,
} from './accessControl';
import { createStructuredPdfBytes } from './samplePdf';
import { formatFileSize, formatLocalizedNumber, toBanglaDigits } from '../i18n/translations';
import type { AclEntry, FolderRecord, PdfDocumentRecord } from '../types';

const baseDoc: PdfDocumentRecord = {
  id: 'doc-1',
  title: 'Architecture Review 2026',
  description: 'Distributed PDF collaboration system notes',
  fileName: 'architecture-review.pdf',
  fileSize: 256_000,
  pageCount: 3,
  chunkCount: 1,
  mimeType: 'application/pdf',
  folderId: 'engineering',
  ownerId: 'owner-1',
  ownerName: 'Nadia Rahman',
  visibility: 'members',
  defaultMemberRole: 'commenter',
  allowDownload: true,
  allowPrint: true,
  allowShare: false,
  tags: ['architecture', 'pdf'],
  sharedMemberUids: ['member-editor', 'member-viewer'],
  annotationCount: 4,
  createdAt: 1000,
  updatedAt: 2000,
};

const sampleAcls: AclEntry[] = [
  {
    memberUid: 'member-editor',
    memberName: 'Tanvir Ahmed',
    memberHandle: 'tanvir_a',
    role: 'editor',
    canDownload: true,
    grantedBy: 'owner-1',
    docOwnerId: 'owner-1',
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    memberUid: 'member-viewer',
    memberName: 'Farhana Karim',
    memberHandle: 'farhana_k',
    role: 'viewer',
    canDownload: false,
    grantedBy: 'owner-1',
    docOwnerId: 'owner-1',
    createdAt: 1000,
    updatedAt: 1000,
  },
];

test('granular access control resolves roles and capabilities accurately', () => {
  // Owner gets full control
  const ownerCaps = getDocumentCapabilities(baseDoc, 'owner-1', sampleAcls);
  assert.equal(ownerCaps.effectiveRole, 'owner');
  assert.equal(ownerCaps.canDelete, true);
  assert.equal(ownerCaps.canManageAccess, true);

  // Explicit ACL viewer override restricts download even when doc.allowDownload is true
  const viewerCaps = getDocumentCapabilities(baseDoc, 'member-viewer', sampleAcls);
  assert.equal(viewerCaps.effectiveRole, 'viewer');
  assert.equal(viewerCaps.canRead, true);
  assert.equal(viewerCaps.canComment, false);
  assert.equal(viewerCaps.canDownload, false);

  // Explicit editor can edit metadata & comment but cannot delete or manage access
  const editorCaps = getDocumentCapabilities(baseDoc, 'member-editor', sampleAcls);
  assert.equal(editorCaps.effectiveRole, 'editor');
  assert.equal(editorCaps.canEditMetadata, true);
  assert.equal(editorCaps.canComment, true);
  assert.equal(editorCaps.canManageAccess, false);
  assert.equal(editorCaps.canDelete, false);

  // General registered member inherits defaultMemberRole on 'members' visibility
  const generalMemberRole = resolveEffectiveRole(baseDoc, 'random-member', sampleAcls);
  assert.equal(generalMemberRole, 'commenter');

  // Private doc blocks non-invited registered members
  const privateDoc: PdfDocumentRecord = { ...baseDoc, visibility: 'private' };
  const blockedCaps = getDocumentCapabilities(privateDoc, 'random-member', sampleAcls);
  assert.equal(blockedCaps.effectiveRole, 'none');
  assert.equal(blockedCaps.canRead, false);

  // Public doc grants read-only viewer to guests
  const publicDoc: PdfDocumentRecord = { ...baseDoc, visibility: 'public', allowDownload: false };
  const guestCaps = getDocumentCapabilities(publicDoc, null, []);
  assert.equal(guestCaps.effectiveRole, 'viewer');
  assert.equal(guestCaps.canRead, true);
  assert.equal(guestCaps.canComment, false);
  assert.equal(guestCaps.canDownload, false);
});

test('chunkBase64 and binary round-trip preserves exact PDF bytes', () => {
  const pdfBytes = createStructuredPdfBytes([
    {
      kicker: 'Patro Test',
      heading: 'Page One',
      subtitle: 'Unit test verification',
      sections: [{ title: 'Section A', lines: ['Line 1', 'Line 2'] }],
      footerNote: 'Footer',
    },
    {
      kicker: 'Patro Test',
      heading: 'Page Two',
      subtitle: 'Second page check',
      sections: [{ title: 'Section B', lines: ['Line 3'] }],
      footerNote: 'Footer',
    },
  ]);

  const textPreview = new TextDecoder().decode(pdfBytes);
  assert.ok(textPreview.startsWith('%PDF-1.4'));
  assert.ok(textPreview.includes('/Count 2'));
  assert.ok(textPreview.trim().endsWith('%%EOF'));

  const b64 = uint8ArrayToBase64(pdfBytes);
  const chunks = chunkBase64(b64, 500);
  assert.ok(chunks.length >= 2);

  // Scramble order before reassembling to verify index sorting
  const scrambled = chunks
    .map((data, index) => ({ index, data }))
    .reverse();
  const reassembled = assembleBase64(scrambled);
  const restored = base64ToUint8Array(reassembled);
  assert.deepEqual(restored, pdfBytes);
});

test('filterAndSortDocuments supports folders, visibility filters, search, and sort', () => {
  const folders: FolderRecord[] = [
    {
      id: 'engineering',
      name: 'Engineering',
      nameBn: 'প্রকৌশল',
      color: 'cobalt',
      ownerId: 'owner-1',
      visibility: 'members',
      createdAt: 1,
      updatedAt: 1,
    },
  ];

  const doc2: PdfDocumentRecord = {
    ...baseDoc,
    id: 'doc-2',
    title: 'Annual Research Brief',
    folderId: 'general',
    visibility: 'private',
    ownerId: 'owner-2',
    annotationCount: 12,
    updatedAt: 5000,
  };

  const all = [baseDoc, doc2];
  assert.equal(
    filterAndSortDocuments(all, {
      filter: 'members_free',
      folderId: null,
      searchQuery: '',
      sortBy: 'newest',
      currentUserId: 'owner-1',
      folders,
    }).length,
    1,
  );

  // Search by Bangla folder name matches doc in that folder
  const bnMatch = filterAndSortDocuments(all, {
    filter: 'all',
    folderId: null,
    searchQuery: 'প্রকৌশল',
    sortBy: 'newest',
    currentUserId: 'owner-1',
    folders,
  });
  assert.equal(bnMatch.length, 1);
  assert.equal(bnMatch[0].id, 'doc-1');

  // Sort by most annotated puts doc-2 first
  const sorted = filterAndSortDocuments(all, {
    filter: 'all',
    folderId: null,
    searchQuery: '',
    sortBy: 'most_annotated',
    currentUserId: 'owner-1',
    folders,
  });
  assert.equal(sorted[0].id, 'doc-2');
});

test('upload validation, tags, handles, and Bangla localization helpers work correctly', () => {
  assert.equal(
    validatePdfUploadInput({
      title: 'Policy.pdf',
      fileName: 'policy.pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
    }).valid,
    true,
  );

  assert.equal(
    validatePdfUploadInput({
      title: 'Bad',
      fileName: 'notes.docx',
      fileSize: 1024,
      mimeType: 'application/msword',
    }).errorKey,
    'uploadErrorOnlyPdf',
  );

  assert.equal(
    validatePdfUploadInput({
      title: 'Huge',
      fileName: 'huge.pdf',
      fileSize: 9_000_000,
      mimeType: 'application/pdf',
    }).errorKey,
    'uploadErrorTooLarge',
  );

  assert.equal(parseTagsInput('a, b, c, d, e, f, g, h, i, j').length, 8);
  assert.match(sanitizeHandle('Dr. Nadia Rahman!', 'UID998877'), /^[a-z0-9_-]{2,48}$/);

  assert.equal(toBanglaDigits('2026'), '২০২৬');
  assert.equal(formatLocalizedNumber(1240, 'bn'), '১,২৪০');
  assert.equal(formatFileSize(1024 * 1024 * 1.5, 'en'), '1.50 MB');
  assert.equal(formatFileSize(1024 * 1024 * 1.5, 'bn'), '১.৫০ এমবি');
});
