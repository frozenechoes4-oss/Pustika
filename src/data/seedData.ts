import type {
  AclEntry,
  AnnotationRecord,
  FolderRecord,
  MemberEntry,
  PdfDocumentRecord,
  PresenceRecord,
  UserProfile,
} from '../types';
import { createStructuredPdfBytes } from '../utils/samplePdf';

export const DEMO_USER: UserProfile = {
  uid: 'demo_nadia_rahman',
  email: 'nadia.rahman@patro.app',
  displayName: 'Nadia Rahman',
  handle: 'nadia_rahman',
  preferredLang: 'en',
  isDemo: true,
};

export const SEED_MEMBERS: MemberEntry[] = [
  { uid: 'demo_nadia_rahman', displayName: 'Nadia Rahman', handle: 'nadia_rahman' },
  { uid: 'member_tanvir_ahmed', displayName: 'Tanvir Ahmed', handle: 'tanvir_ahmed' },
  { uid: 'member_farhana_karim', displayName: 'Farhana Karim', handle: 'farhana_karim' },
  { uid: 'member_rafiqul_islam', displayName: 'Dr. Rafiqul Islam', handle: 'rafiqul_islam' },
  { uid: 'member_sadia_chowdhury', displayName: 'Sadia Chowdhury', handle: 'sadia_chowdhury' },
];

const NOW = Date.now();
const HOUR = 3_600_000;
const DAY = 86_400_000;

export const SEED_FOLDERS: FolderRecord[] = [
  {
    id: 'folder_research',
    name: 'Research & Reports',
    nameBn: 'গবেষণা ও প্রতিবেদন',
    description: 'Open peer-reviewed briefs and field studies for registered members.',
    color: 'cobalt',
    ownerId: 'demo_nadia_rahman',
    visibility: 'members',
    createdAt: NOW - 12 * DAY,
    updatedAt: NOW - 2 * HOUR,
    isSeed: true,
  },
  {
    id: 'folder_engineering',
    name: 'System Architecture',
    nameBn: 'সিস্টেম আর্কিটেকচার',
    description: 'Technical specifications, API contracts, and security blueprints.',
    color: 'emerald',
    ownerId: 'member_tanvir_ahmed',
    visibility: 'members',
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 5 * HOUR,
    isSeed: true,
  },
  {
    id: 'folder_governance',
    name: 'Policies & Legal',
    nameBn: 'নীতিমালা ও আইনি নথি',
    description: 'Access governance, privacy compliance, and member guidelines.',
    color: 'amber',
    ownerId: 'demo_nadia_rahman',
    visibility: 'private',
    createdAt: NOW - 7 * DAY,
    updatedAt: NOW - 1 * DAY,
    isSeed: true,
  },
];

const PDF_BYTES_BY_ID: Record<string, Uint8Array> = {
  seed_doc_architecture: createStructuredPdfBytes([
    {
      kicker: 'PATRO ENGINEERING SPECIFICATION · DOC-2026-01',
      heading: 'Distributed PDF Collaboration Architecture',
      subtitle: 'Real-Time Chunked Storage & Granular Access Control Model',
      sections: [
        {
          title: '1. Executive Summary',
          lines: [
            'This specification outlines how Patro stores binary PDF files in Cloud Firestore',
            'using deterministic base64 chunking so registered members can upload, organize,',
            'and inspect documents without external storage paywalls.',
          ],
        },
        {
          title: '2. Granular Access Control Matrix',
          lines: [
            'Owner    : Full document control, deletion, ACL governance, and export settings.',
            'Manager  : Invite members, modify roles, adjust visibility and download locks.',
            'Editor   : Update title, folder taxonomy, tags, and resolve review threads.',
            'Commenter: Drop page-pinned annotations and reply in real-time discussions.',
            'Viewer   : Read-only access with optional download and print restrictions.',
          ],
        },
        {
          title: '3. Security Enforcement',
          lines: [
            'All subcollections enforce Master Gate parent verification via Firestore rules.',
            'PII such as member email addresses is strictly isolated in private user profiles.',
          ],
        },
      ],
      footerNote: 'Patro Open Member Specification · Confidential Review Draft',
    },
    {
      kicker: 'PATRO ENGINEERING SPECIFICATION · PAGE 2',
      heading: 'Real-Time Synchronization & Annotation Pins',
      subtitle: 'Coordinate-Normalized Anchors Across Desktop and Mobile Viewports',
      sections: [
        {
          title: '4. Normalized Pin Coordinates',
          lines: [
            'Each annotation stores percentage coordinates (x: 0-100, y: 0-100) relative to',
            'the rendered PDF page bounding box. This ensures pins stay aligned across',
            'all zoom levels (50% to 200%) and device pixel densities.',
          ],
        },
        {
          title: '5. Live Presence Heartbeats',
          lines: [
            'Active viewers publish lightweight presence records with current page index,',
            'enabling teams in Dhaka, Chittagong, and global offices to coordinate reviews',
            'synchronously without overwriting one another.',
          ],
        },
      ],
      footerNote: 'Patro Open Member Specification · Section 4-5',
    },
  ]),

  seed_doc_bangladesh_agri: createStructuredPdfBytes([
    {
      kicker: 'DHAKA AGRI-TECH CONSORTIUM · FIELD REPORT 2026',
      heading: 'Delta Climate-Resilient Harvest Analysis',
      subtitle: 'Bilingual Field Findings for Open Member Research Library',
      sections: [
        {
          title: '1. Study Scope (Khulna, Barishal & Sylhet)',
          lines: [
            'Over 420 smallholder cooperatives contributed seasonal moisture and salinity',
            'telemetry across 14 sub-districts during the 2025-2026 Aman and Boro cycles.',
            'All registered Patro members may freely read, annotate, and cite this PDF.',
          ],
        },
        {
          title: '2. Key Quantitative Outcomes',
          lines: [
            'Salt-tolerant rice yield gain : +18.4% compared to 2024 baseline plots.',
            'Irrigation water efficiency   : -22.0% groundwater extraction per hectare.',
            'Post-harvest grain retention  : 94.6% with community solar dryers.',
          ],
        },
        {
          title: '3. Collaborative Peer Review Notes',
          lines: [
            'Reviewers are invited to pin methodological questions on Section 2 and',
            'propose Bangla glossary clarifications before final ministry publication.',
          ],
        },
      ],
      footerNote: 'Open Access Member Archive · Shared under Creative Commons Attribution',
    },
    {
      kicker: 'DHAKA AGRI-TECH CONSORTIUM · METHODOLOGY',
      heading: 'Regional Soil & Rainfall Sampling Protocol',
      subtitle: 'Standardized Calibration Steps for Field Enumerators',
      sections: [
        {
          title: '4. Verification Checklist',
          lines: [
            'Every district report is cross-checked by two independent agronomists before',
            'being moved from Draft Review into the public Member Free Library folder.',
          ],
        },
        {
          title: '5. Next Quarter Milestones',
          lines: [
            'Q1 2026: Complete Bangla executive summary translation and stakeholder audit.',
            'Q2 2026: Publish open dataset appendix alongside signed PDF certificates.',
          ],
        },
      ],
      footerNote: 'Open Access Member Archive · Page 2',
    },
  ]),

  seed_doc_security_policy: createStructuredPdfBytes([
    {
      kicker: 'INTERNAL GOVERNANCE · ACCESS POLICY V2.4',
      heading: 'Member Data Privacy & Document Guardrails',
      subtitle: 'Strict PII Isolation & Controlled External Sharing Standard',
      sections: [
        {
          title: '1. Principle of Least Privilege',
          lines: [
            'Private vault PDFs remain hidden from directory queries unless an owner or',
            'delegated manager explicitly grants a registered member entry in the ACL.',
          ],
        },
        {
          title: '2. Download & Print Controls',
          lines: [
            'Sensitive legal contracts and board memos should keep Allow Download disabled.',
            'Viewers can inspect every page inside the secure canvas renderer while',
            'export buttons remain locked according to document policy.',
          ],
        },
      ],
      footerNote: 'Governance Vault · Restricted Internal Distribution',
    },
  ]),

  seed_doc_fellowship_guide: createStructuredPdfBytes([
    {
      kicker: 'OPEN EDUCATION ARCHIVE · 2026 EDITION',
      heading: 'University Research Fellowship Handbook',
      subtitle: 'Application Guidelines for Graduate Scholars (English & Bangla)',
      sections: [
        {
          title: '1. Eligibility & Free Access',
          lines: [
            'This handbook is stored permanently in the free member database so students',
            'and faculty across universities can annotate deadlines and share checklist tips.',
          ],
        },
        {
          title: '2. Submission Timeline',
          lines: [
            'Proposal Draft Submission : March 15, 2026',
            'Faculty Mentor Endorsement: April 02, 2026',
            'Final Committee Selection : May 10, 2026',
          ],
        },
      ],
      footerNote: 'Patro Academic Commons · Free for All Registered Members',
    },
  ]),
};

export function getSeedPdfBytes(docId: string): Uint8Array | null {
  return PDF_BYTES_BY_ID[docId] ?? null;
}

export const SEED_DOCUMENTS: PdfDocumentRecord[] = [
  {
    id: 'seed_doc_architecture',
    title: 'Distributed PDF Collaboration Architecture',
    description: 'Technical blueprint covering chunked Firestore storage and 5-tier access controls.',
    fileName: 'patro-architecture-2026.pdf',
    fileSize: PDF_BYTES_BY_ID.seed_doc_architecture.byteLength,
    pageCount: 2,
    chunkCount: 1,
    mimeType: 'application/pdf',
    folderId: 'folder_engineering',
    ownerId: 'demo_nadia_rahman',
    ownerName: 'Nadia Rahman',
    visibility: 'members',
    defaultMemberRole: 'commenter',
    allowDownload: true,
    allowPrint: true,
    allowShare: true,
    tags: ['architecture', 'firestore', 'security'],
    sharedMemberUids: ['member_tanvir_ahmed', 'member_farhana_karim'],
    annotationCount: 2,
    createdAt: NOW - 5 * DAY,
    updatedAt: NOW - 45 * 60_000,
    isSeed: true,
  },
  {
    id: 'seed_doc_bangladesh_agri',
    title: 'ডেল্টা জলবায়ু-সহনশীল ফসল বিশ্লেষণ ২০২৬ (Delta Harvest Report)',
    description: 'খুলনা, বরিশাল ও সিলেট অঞ্চলের মাঠ পর্যায়ের ফসল ও লবণাক্ততা গবেষণা প্রতিবেদন।',
    fileName: 'delta-harvest-report-2026.pdf',
    fileSize: PDF_BYTES_BY_ID.seed_doc_bangladesh_agri.byteLength,
    pageCount: 2,
    chunkCount: 1,
    mimeType: 'application/pdf',
    folderId: 'folder_research',
    ownerId: 'member_rafiqul_islam',
    ownerName: 'Dr. Rafiqul Islam',
    visibility: 'members',
    defaultMemberRole: 'commenter',
    allowDownload: true,
    allowPrint: true,
    allowShare: true,
    tags: ['বাংলাদেশ', 'গবেষণা', 'agriculture'],
    sharedMemberUids: ['demo_nadia_rahman', 'member_sadia_chowdhury'],
    annotationCount: 2,
    createdAt: NOW - 3 * DAY,
    updatedAt: NOW - 3 * HOUR,
    isSeed: true,
  },
  {
    id: 'seed_doc_security_policy',
    title: 'Member Data Privacy & Document Guardrails Policy',
    description: 'Strict access governance for private legal drafts and download-restricted memos.',
    fileName: 'privacy-guardrails-v2.4.pdf',
    fileSize: PDF_BYTES_BY_ID.seed_doc_security_policy.byteLength,
    pageCount: 1,
    chunkCount: 1,
    mimeType: 'application/pdf',
    folderId: 'folder_governance',
    ownerId: 'demo_nadia_rahman',
    ownerName: 'Nadia Rahman',
    visibility: 'private',
    defaultMemberRole: 'viewer',
    allowDownload: false,
    allowPrint: false,
    allowShare: false,
    tags: ['legal', 'privacy', 'rbac'],
    sharedMemberUids: ['member_farhana_karim'],
    annotationCount: 1,
    createdAt: NOW - 2 * DAY,
    updatedAt: NOW - 8 * HOUR,
    isSeed: true,
  },
  {
    id: 'seed_doc_fellowship_guide',
    title: 'বিশ্ববিদ্যালয় গবেষণা ফেলোশিপ নির্দেশিকা (Fellowship Handbook)',
    description: 'স্নাতকোত্তর গবেষকদের জন্য আবেদন প্রক্রিয়া, সময়সূচী ও নির্দেশিকা।',
    fileName: 'fellowship-handbook-2026.pdf',
    fileSize: PDF_BYTES_BY_ID.seed_doc_fellowship_guide.byteLength,
    pageCount: 1,
    chunkCount: 1,
    mimeType: 'application/pdf',
    folderId: 'folder_research',
    ownerId: 'member_sadia_chowdhury',
    ownerName: 'Sadia Chowdhury',
    visibility: 'public',
    defaultMemberRole: 'viewer',
    allowDownload: true,
    allowPrint: true,
    allowShare: true,
    tags: ['education', 'ফেলোশিপ', 'guide'],
    sharedMemberUids: ['demo_nadia_rahman'],
    annotationCount: 0,
    createdAt: NOW - 6 * DAY,
    updatedAt: NOW - 1 * DAY,
    isSeed: true,
  },
];

export const SEED_ACLS: Record<string, AclEntry[]> = {
  seed_doc_architecture: [
    {
      memberUid: 'member_tanvir_ahmed',
      memberName: 'Tanvir Ahmed',
      memberHandle: 'tanvir_ahmed',
      role: 'editor',
      canDownload: true,
      grantedBy: 'demo_nadia_rahman',
      docOwnerId: 'demo_nadia_rahman',
      createdAt: NOW - 4 * DAY,
      updatedAt: NOW - 4 * DAY,
    },
    {
      memberUid: 'member_farhana_karim',
      memberName: 'Farhana Karim',
      memberHandle: 'farhana_karim',
      role: 'manager',
      canDownload: true,
      grantedBy: 'demo_nadia_rahman',
      docOwnerId: 'demo_nadia_rahman',
      createdAt: NOW - 3 * DAY,
      updatedAt: NOW - 2 * DAY,
    },
  ],
  seed_doc_bangladesh_agri: [
    {
      memberUid: 'demo_nadia_rahman',
      memberName: 'Nadia Rahman',
      memberHandle: 'nadia_rahman',
      role: 'editor',
      canDownload: true,
      grantedBy: 'member_rafiqul_islam',
      docOwnerId: 'member_rafiqul_islam',
      createdAt: NOW - 2 * DAY,
      updatedAt: NOW - 2 * DAY,
    },
  ],
  seed_doc_security_policy: [
    {
      memberUid: 'member_farhana_karim',
      memberName: 'Farhana Karim',
      memberHandle: 'farhana_karim',
      role: 'viewer',
      canDownload: false,
      grantedBy: 'demo_nadia_rahman',
      docOwnerId: 'demo_nadia_rahman',
      createdAt: NOW - 2 * DAY,
      updatedAt: NOW - 2 * DAY,
    },
  ],
};

export const SEED_ANNOTATIONS: Record<string, AnnotationRecord[]> = {
  seed_doc_architecture: [
    {
      id: 'ann_arch_1',
      docId: 'seed_doc_architecture',
      page: 1,
      x: 72,
      y: 34,
      content: 'Chunk size of 520 KB base64 leaves generous safety margin under the 1 MB Firestore document ceiling.',
      color: 'cobalt',
      status: 'open',
      authorId: 'member_tanvir_ahmed',
      authorName: 'Tanvir Ahmed',
      createdAt: NOW - 2 * HOUR,
      updatedAt: NOW - 1 * HOUR,
      replies: [
        {
          id: 'rep_1',
          content: 'Agreed — we also validate chunkCount <= 25 in both client helpers and Firestore rules.',
          authorId: 'demo_nadia_rahman',
          authorName: 'Nadia Rahman',
          createdAt: NOW - 45 * 60_000,
        },
      ],
    },
    {
      id: 'ann_arch_2',
      docId: 'seed_doc_architecture',
      page: 2,
      x: 58,
      y: 28,
      content: 'Normalized percentage pins look crisp on both 1440px desktop and 390px mobile screens.',
      color: 'emerald',
      status: 'resolved',
      authorId: 'member_farhana_karim',
      authorName: 'Farhana Karim',
      createdAt: NOW - 6 * HOUR,
      updatedAt: NOW - 5 * HOUR,
      replies: [],
    },
  ],
  seed_doc_bangladesh_agri: [
    {
      id: 'ann_agri_1',
      docId: 'seed_doc_bangladesh_agri',
      page: 1,
      x: 68,
      y: 44,
      content: 'খুলনা ও বরিশালের লবণাক্ততা সহনশীল ধানের ফলাফল (+১৮.৪%) চূড়ান্ত সারসংক্ষেপে হাইলাইট করা উচিত।',
      color: 'amber',
      status: 'open',
      authorId: 'member_sadia_chowdhury',
      authorName: 'Sadia Chowdhury',
      createdAt: NOW - 4 * HOUR,
      updatedAt: NOW - 4 * HOUR,
      replies: [],
    },
    {
      id: 'ann_agri_2',
      docId: 'seed_doc_bangladesh_agri',
      page: 2,
      x: 42,
      y: 36,
      content: 'Q1 Bangla executive summary translation draft is ready for peer review.',
      color: 'cobalt',
      status: 'open',
      authorId: 'demo_nadia_rahman',
      authorName: 'Nadia Rahman',
      createdAt: NOW - 3 * HOUR,
      updatedAt: NOW - 3 * HOUR,
      replies: [],
    },
  ],
  seed_doc_security_policy: [
    {
      id: 'ann_sec_1',
      docId: 'seed_doc_security_policy',
      page: 1,
      x: 65,
      y: 41,
      content: 'Confirmed: viewers see the lock notice and download button is disabled when Allow Download is off.',
      color: 'rose',
      status: 'open',
      authorId: 'demo_nadia_rahman',
      authorName: 'Nadia Rahman',
      createdAt: NOW - 8 * HOUR,
      updatedAt: NOW - 8 * HOUR,
      replies: [],
    },
  ],
};

export const SEED_PRESENCE: Record<string, PresenceRecord[]> = {
  seed_doc_architecture: [
    {
      userId: 'member_tanvir_ahmed',
      displayName: 'Tanvir Ahmed',
      page: 1,
      color: 'emerald',
      lastActiveAt: NOW - 20_000,
    },
  ],
  seed_doc_bangladesh_agri: [
    {
      userId: 'member_rafiqul_islam',
      displayName: 'Dr. Rafiqul Islam',
      page: 1,
      color: 'cobalt',
      lastActiveAt: NOW - 35_000,
    },
  ],
};
