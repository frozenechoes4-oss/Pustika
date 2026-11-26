import type { AccessRole, DefaultMemberRole, EffectiveRole, Language, Visibility } from '../types';

export interface Translations {
  brandName: string;
  navLibrary: string;
  navAllDocs: string;
  navFreeMembers: string;
  navMyUploads: string;
  navSharedWithMe: string;
  navPrivate: string;
  navFolders: string;
  newFolder: string;
  allFolders: string;
  generalFolder: string;
  storageTitle: string;
  storageFreeNote: string;
  languageLabel: string;
  signInGoogle: string;
  signOut: string;
  memberAccount: string;
  previewModeBanner: string;
  previewModeAction: string;
  cloudSyncedNote: string;
  uploadPdf: string;
  searchPlaceholder: string;
  sortLabel: string;
  sortNewest: string;
  sortTitle: string;
  sortAnnotated: string;
  sortSize: string;
  viewTable: string;
  viewGrid: string;
  metricTotalPdfs: string;
  metricFreeLibrary: string;
  metricAnnotations: string;
  metricCollaborators: string;
  colDocument: string;
  colFolder: string;
  colAccess: string;
  colSizePages: string;
  colUpdated: string;
  colActions: string;
  openDoc: string;
  manageAccess: string;
  downloadPdf: string;
  deleteDoc: string;
  confirmDeleteTitle: string;
  confirmDeleteBody: string;
  cancel: string;
  confirmDelete: string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyClearFilters: string;
  documentSingular: string;
  documentPlural: string;
  pageUnitSingular: string;
  pagesUnit: string;
  commentsShort: string;
  pageLabel: string;
  ofLabel: string;
  backToLibrary: string;
  modeRead: string;
  modePinNote: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  printPdf: string;
  tabComments: string;
  tabAccessInfo: string;
  activeNow: string;
  viewingPage: string;
  clickCanvasToPin: string;
  filterOpen: string;
  filterResolved: string;
  filterAll: string;
  noAnnotationsYet: string;
  noAnnotationsHint: string;
  newAnnotationTitle: string;
  annotationPlaceholder: string;
  pinColor: string;
  postNote: string;
  replyPlaceholder: string;
  sendReply: string;
  resolveThread: string;
  reopenThread: string;
  resolvedLabel: string;
  openLabel: string;
  deleteNote: string;
  accessPolicyTitle: string;
  visibilityLabel: string;
  visMembersTitle: string;
  visMembersDesc: string;
  visPrivateTitle: string;
  visPrivateDesc: string;
  visPublicTitle: string;
  visPublicDesc: string;
  defaultMemberRoleLabel: string;
  granularPermissionsTitle: string;
  allowDownloadLabel: string;
  allowPrintLabel: string;
  allowShareLabel: string;
  collaboratorsTitle: string;
  addCollaboratorLabel: string;
  selectMemberPlaceholder: string;
  grantAccessBtn: string;
  revokeAccess: string;
  noCollaboratorsYet: string;
  copyShareLink: string;
  linkCopied: string;
  docMetadataTitle: string;
  docTitleLabel: string;
  docDescLabel: string;
  docFolderLabel: string;
  docTagsLabel: string;
  docTagsPlaceholder: string;
  saveChanges: string;
  savedNotice: string;
  readOnlyNotice: string;
  downloadBlockedNotice: string;
  uploadModalTitle: string;
  uploadDropPrompt: string;
  uploadDropSub: string;
  uploadChooseFile: string;
  uploadUseSample: string;
  uploadSampleReady: string;
  uploadFileSelected: string;
  uploadErrorOnlyPdf: string;
  uploadErrorTooLarge: string;
  uploadErrorNoFile: string;
  uploadErrorTitleRequired: string;
  uploadSubmitBtn: string;
  uploadingChunks: string;
  folderModalTitle: string;
  folderNameEn: string;
  folderNameBn: string;
  folderDesc: string;
  folderColor: string;
  folderScope: string;
  folderScopeMembers: string;
  folderScopePrivate: string;
  createFolderBtn: string;
  folderNameRequired: string;
  roleOwner: string;
  roleManager: string;
  roleEditor: string;
  roleCommenter: string;
  roleViewer: string;
  roleNone: string;
  visShortMembers: string;
  visShortPrivate: string;
  visShortPublic: string;
  justNow: string;
  minsAgo: string;
  hoursAgo: string;
  daysAgo: string;
  menuToggle: string;
  closePanel: string;
  yourRoleLabel: string;
  canDownloadShort: string;
  viewOnlyDownloadOff: string;
  errorTitle: string;
  errorReload: string;
  pdfLoading: string;
  pdfRenderError: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandName: 'Patro',
    navLibrary: 'Library',
    navAllDocs: 'All Documents',
    navFreeMembers: 'Free Member Library',
    navMyUploads: 'My Uploads',
    navSharedWithMe: 'Shared with Me',
    navPrivate: 'Private Vault',
    navFolders: 'Folders',
    newFolder: 'New Folder',
    allFolders: 'All Folders',
    generalFolder: 'General Archive',
    storageTitle: 'Database Storage',
    storageFreeNote: 'Free Firestore tier for all registered members',
    languageLabel: 'Language',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    memberAccount: 'Registered Member',
    previewModeBanner: 'Interactive Preview — Sign in with Google to save & collaborate live on Firestore.',
    previewModeAction: 'Sign in',
    cloudSyncedNote: 'Connected to Cloud Firestore',
    uploadPdf: 'Upload PDF',
    searchPlaceholder: 'Search PDFs, folders, tags, or authors...',
    sortLabel: 'Sort',
    sortNewest: 'Newest first',
    sortTitle: 'Title A–Z',
    sortAnnotated: 'Most annotated',
    sortSize: 'Largest size',
    viewTable: 'Table view',
    viewGrid: 'Grid view',
    metricTotalPdfs: 'Total PDFs',
    metricFreeLibrary: 'Free for Members',
    metricAnnotations: 'Live Annotations',
    metricCollaborators: 'Registered Members',
    colDocument: 'Document',
    colFolder: 'Folder',
    colAccess: 'Access Policy',
    colSizePages: 'Size & Pages',
    colUpdated: 'Updated',
    colActions: 'Actions',
    openDoc: 'Open',
    manageAccess: 'Access',
    downloadPdf: 'Download',
    deleteDoc: 'Delete',
    confirmDeleteTitle: 'Delete PDF document?',
    confirmDeleteBody: 'This removes the PDF binary chunks, annotations, and access controls permanently.',
    cancel: 'Cancel',
    confirmDelete: 'Delete permanently',
    emptyTitle: 'No matching PDF documents',
    emptySubtitle: 'Upload a PDF to share securely with your workspace, or adjust your active filters.',
    emptyClearFilters: 'Clear filters',
    documentSingular: 'document',
    documentPlural: 'documents',
    pageUnitSingular: 'page',
    pagesUnit: 'pages',
    commentsShort: 'comments',
    pageLabel: 'Page',
    ofLabel: 'of',
    backToLibrary: 'Library',
    modeRead: 'Read',
    modePinNote: 'Pin Note',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomFit: 'Reset zoom',
    printPdf: 'Print',
    tabComments: 'Comments',
    tabAccessInfo: 'Access & Info',
    activeNow: 'Active now',
    viewingPage: 'on p.',
    clickCanvasToPin: 'Click anywhere on the PDF page to drop a collaborative note pin.',
    filterOpen: 'Open',
    filterResolved: 'Resolved',
    filterAll: 'All',
    noAnnotationsYet: 'No annotations on this document yet',
    noAnnotationsHint: 'Switch to Pin Note mode and click the page to start a real-time discussion.',
    newAnnotationTitle: 'New pin on page',
    annotationPlaceholder: 'Write a review comment, correction, or question...',
    pinColor: 'Pin color',
    postNote: 'Post note',
    replyPlaceholder: 'Write a reply...',
    sendReply: 'Reply',
    resolveThread: 'Resolve',
    reopenThread: 'Reopen',
    resolvedLabel: 'Resolved',
    openLabel: 'Open',
    deleteNote: 'Delete note',
    accessPolicyTitle: 'Granular Access Controls',
    visibilityLabel: 'Document Visibility',
    visMembersTitle: 'All Registered Members (Free)',
    visMembersDesc: 'Available free in the shared member database with the default role below.',
    visPrivateTitle: 'Private (Invite Only)',
    visPrivateDesc: 'Accessible only to you and collaborators explicitly added below.',
    visPublicTitle: 'Public Read-Only Link',
    visPublicDesc: 'Anyone with the link can view; registered members follow ACL permissions.',
    defaultMemberRoleLabel: 'Default Role for Registered Members',
    granularPermissionsTitle: 'Document Guardrails',
    allowDownloadLabel: 'Allow viewers to download PDF',
    allowPrintLabel: 'Allow viewers to print PDF',
    allowShareLabel: 'Allow editors to share link',
    collaboratorsTitle: 'Member Access Overrides',
    addCollaboratorLabel: 'Grant individual member role',
    selectMemberPlaceholder: 'Select a registered member...',
    grantAccessBtn: 'Grant',
    revokeAccess: 'Revoke',
    noCollaboratorsYet: 'No individual overrides configured yet.',
    copyShareLink: 'Copy share link',
    linkCopied: 'Link copied',
    docMetadataTitle: 'Document Details',
    docTitleLabel: 'Document Title',
    docDescLabel: 'Summary / Notes',
    docFolderLabel: 'Folder',
    docTagsLabel: 'Tags (comma separated)',
    docTagsPlaceholder: 'policy, research, 2026',
    saveChanges: 'Save changes',
    savedNotice: 'Saved',
    readOnlyNotice: 'You have read-only access to this document.',
    downloadBlockedNotice: 'Download is restricted by the document owner.',
    uploadModalTitle: 'Upload PDF to Secure Database',
    uploadDropPrompt: 'Drop a PDF file here, or click to browse',
    uploadDropSub: 'Stored in chunked Firestore database · Max 7.5 MB per PDF',
    uploadChooseFile: 'Browse PDF',
    uploadUseSample: 'Generate quick sample PDF',
    uploadSampleReady: 'Generated valid 2-page PDF ready to upload',
    uploadFileSelected: 'Selected file',
    uploadErrorOnlyPdf: 'Please choose a valid .pdf file.',
    uploadErrorTooLarge: 'PDF exceeds the 7.5 MB free database chunk limit.',
    uploadErrorNoFile: 'Please select a PDF file or generate a sample PDF first.',
    uploadErrorTitleRequired: 'Please enter a document title.',
    uploadSubmitBtn: 'Upload & Share PDF',
    uploadingChunks: 'Uploading encrypted chunks...',
    folderModalTitle: 'Create Organization Folder',
    folderNameEn: 'Folder Name (English)',
    folderNameBn: 'Folder Name (Bangla — optional)',
    folderDesc: 'Short Description',
    folderColor: 'Folder Accent',
    folderScope: 'Folder Visibility',
    folderScopeMembers: 'Shared with all members',
    folderScopePrivate: 'Private to me',
    createFolderBtn: 'Create Folder',
    folderNameRequired: 'Please enter a folder name.',
    roleOwner: 'Owner',
    roleManager: 'Manager',
    roleEditor: 'Editor',
    roleCommenter: 'Commenter',
    roleViewer: 'Viewer',
    roleNone: 'No Access',
    visShortMembers: 'All Members (Free)',
    visShortPrivate: 'Private',
    visShortPublic: 'Public Link',
    justNow: 'Just now',
    minsAgo: 'm ago',
    hoursAgo: 'h ago',
    daysAgo: 'd ago',
    menuToggle: 'Toggle navigation menu',
    closePanel: 'Close panel',
    yourRoleLabel: 'Your role',
    canDownloadShort: 'Download',
    viewOnlyDownloadOff: 'View only',
    errorTitle: 'Something went wrong',
    errorReload: 'Reload workspace',
    pdfLoading: 'Rendering PDF pages...',
    pdfRenderError: 'Unable to render this PDF file.',
  },
  bn: {
    brandName: 'পত্র',
    navLibrary: 'লাইব্রেরি',
    navAllDocs: 'সকল নথি',
    navFreeMembers: 'সদস্যদের ফ্রি লাইব্রেরি',
    navMyUploads: 'আমার আপলোড',
    navSharedWithMe: 'আমার সাথে শেয়ার করা',
    navPrivate: 'ব্যক্তিগত সংরক্ষণ',
    navFolders: 'ফোল্ডারসমূহ',
    newFolder: 'নতুন ফোল্ডার',
    allFolders: 'সকল ফোল্ডার',
    generalFolder: 'সাধারণ আর্কাইভ',
    storageTitle: 'ডাটাবেস স্টোরেজ',
    storageFreeNote: 'সকল নিবন্ধিত সদস্যদের জন্য বিনামূল্যে ফায়ারস্টোর ডাটাবেস',
    languageLabel: 'ভাষা',
    signInGoogle: 'গুগল দিয়ে সাইন ইন',
    signOut: 'সাইন আউট',
    memberAccount: 'নিবন্ধিত সদস্য',
    previewModeBanner: 'ইন্টারঅ্যাক্টিভ প্রিভিউ — লাইভ ফায়ারস্টোরে সংরক্ষণ ও সহযোগিতার জন্য গুগল দিয়ে সাইন ইন করুন।',
    previewModeAction: 'সাইন ইন',
    cloudSyncedNote: 'ক্লাউড ফায়ারস্টোরে সংযুক্ত',
    uploadPdf: 'পিডিএফ আপলোড',
    searchPlaceholder: 'পিডিএফ, ফোল্ডার, ট্যাগ বা লেখক খুঁজুন...',
    sortLabel: 'সাজান',
    sortNewest: 'নতুন আগে',
    sortTitle: 'শিরোনাম অনুযায়ী',
    sortAnnotated: 'বেশি মন্তব্যযুক্ত',
    sortSize: 'বড় ফাইল আগে',
    viewTable: 'টেবিল ভিউ',
    viewGrid: 'গ্রিড ভিউ',
    metricTotalPdfs: 'মোট পিডিএফ',
    metricFreeLibrary: 'সদস্যদের জন্য ফ্রি',
    metricAnnotations: 'সক্রিয় মন্তব্য',
    metricCollaborators: 'নিবন্ধিত সদস্য',
    colDocument: 'নথি',
    colFolder: 'ফোল্ডার',
    colAccess: 'অ্যাক্সেস নীতি',
    colSizePages: 'আকার ও পৃষ্ঠা',
    colUpdated: 'হালনাগাদ',
    colActions: 'কার্যক্রম',
    openDoc: 'খুলুন',
    manageAccess: 'অ্যাক্সেস',
    downloadPdf: 'ডাউনলোড',
    deleteDoc: 'মুছুন',
    confirmDeleteTitle: 'পিডিএফ নথি মুছে ফেলবেন?',
    confirmDeleteBody: 'এটি পিডিএফ ডেটা, সকল মন্তব্য এবং অ্যাক্সেস অনুমতি স্থায়ীভাবে মুছে ফেলবে।',
    cancel: 'বাতিল',
    confirmDelete: 'স্থায়ীভাবে মুছুন',
    emptyTitle: 'কোনো পিডিএফ নথি পাওয়া যায়নি',
    emptySubtitle: 'সুরক্ষিতভাবে শেয়ার করতে নতুন পিডিএফ আপলোড করুন অথবা ফিল্টার পরিবর্তন করুন।',
    emptyClearFilters: 'ফিল্টার মুছুন',
    documentSingular: 'টি নথি',
    documentPlural: 'টি নথি',
    pageUnitSingular: 'পৃষ্ঠা',
    pagesUnit: 'পৃষ্ঠা',
    commentsShort: 'মন্তব্য',
    pageLabel: 'পৃষ্ঠা',
    ofLabel: 'এর মধ্যে',
    backToLibrary: 'লাইব্রেরি',
    modeRead: 'পড়ুন',
    modePinNote: 'নোট পিন করুন',
    zoomIn: 'বড় করুন',
    zoomOut: 'ছোট করুন',
    zoomFit: 'স্বাভাবিক মাপ',
    printPdf: 'প্রিন্ট',
    tabComments: 'মন্তব্য ও নোট',
    tabAccessInfo: 'অ্যাক্সেস ও তথ্য',
    activeNow: 'এখন সক্রিয়',
    viewingPage: 'পৃষ্ঠা',
    clickCanvasToPin: 'মন্তব্য পিন যোগ করতে পিডিএফ পৃষ্ঠার যেকোনো স্থানে ক্লিক করুন।',
    filterOpen: 'খোলা',
    filterResolved: 'সমাধানকৃত',
    filterAll: 'সকল',
    noAnnotationsYet: 'এই নথিতে এখনো কোনো মন্তব্য নেই',
    noAnnotationsHint: 'নোট পিন মোড চালু করে পৃষ্ঠায় ক্লিক করুন এবং রিয়েল-টাইম আলোচনা শুরু করুন।',
    newAnnotationTitle: 'নতুন পিন — পৃষ্ঠা',
    annotationPlaceholder: 'পর্যালোচনা মন্তব্য, সংশোধনী বা প্রশ্ন লিখুন...',
    pinColor: 'পিনের রং',
    postNote: 'নোট যুক্ত করুন',
    replyPlaceholder: 'উত্তর লিখুন...',
    sendReply: 'পাঠান',
    resolveThread: 'সমাধান করুন',
    reopenThread: 'পুনরায় খুলুন',
    resolvedLabel: 'সমাধানকৃত',
    openLabel: 'খোলা',
    deleteNote: 'নোট মুছুন',
    accessPolicyTitle: 'সূক্ষ্ম অ্যাক্সেস নিয়ন্ত্রণ',
    visibilityLabel: 'নথির দৃশ্যমানতা',
    visMembersTitle: 'সকল নিবন্ধিত সদস্য (বিনামূল্যে)',
    visMembersDesc: 'নিচের নির্ধারিত ভূমিকাসহ সকল নিবন্ধিত সদস্যদের জন্য ফ্রি ডাটাবেসে উন্মুক্ত।',
    visPrivateTitle: 'ব্যক্তিগত (শুধুমাত্র আমন্ত্রিত)',
    visPrivateDesc: 'কেবল আপনি এবং নিচে যুক্ত সহযোগীরাই এই নথি দেখতে পারবেন।',
    visPublicTitle: 'পাবলিক রিড-অনলি লিংক',
    visPublicDesc: 'লিংক থাকলে যে কেউ পড়তে পারবেন; সদস্যরা অনুমোদিত ভূমিকা পাবেন।',
    defaultMemberRoleLabel: 'নিবন্ধিত সদস্যদের ডিফল্ট ভূমিকা',
    granularPermissionsTitle: 'নিরাপত্তা নিয়ন্ত্রণ',
    allowDownloadLabel: 'দর্শকদের পিডিএফ ডাউনলোডের অনুমতি দিন',
    allowPrintLabel: 'দর্শকদের প্রিন্ট করার অনুমতি দিন',
    allowShareLabel: 'সম্পাদকদের লিংক শেয়ারের অনুমতি দিন',
    collaboratorsTitle: 'ব্যক্তিগত সদস্য অ্যাক্সেস',
    addCollaboratorLabel: 'নির্দিষ্ট সদস্যকে ভূমিকা দিন',
    selectMemberPlaceholder: 'নিবন্ধিত সদস্য নির্বাচন করুন...',
    grantAccessBtn: 'অনুমতি দিন',
    revokeAccess: 'প্রত্যাহার',
    noCollaboratorsYet: 'এখনো কোনো ব্যক্তিগত অনুমতি যুক্ত করা হয়নি।',
    copyShareLink: 'শেয়ার লিংক কপি করুন',
    linkCopied: 'লিংক কপি হয়েছে',
    docMetadataTitle: 'নথির বিবরণ',
    docTitleLabel: 'নথির শিরোনাম',
    docDescLabel: 'সংক্ষিপ্ত বিবরণ',
    docFolderLabel: 'ফোল্ডার',
    docTagsLabel: 'ট্যাগ (কমা দিয়ে আলাদা করুন)',
    docTagsPlaceholder: 'নীতিমালা, গবেষণা, ২০২৬',
    saveChanges: 'পরিবর্তন সংরক্ষণ',
    savedNotice: 'সংরক্ষিত হয়েছে',
    readOnlyNotice: 'এই নথিতে আপনার শুধুমাত্র পড়ার অনুমতি আছে।',
    downloadBlockedNotice: 'নথির মালিক ডাউনলোড সীমাবদ্ধ করেছেন।',
    uploadModalTitle: 'সুরক্ষিত ডাটাবেসে পিডিএফ আপলোড',
    uploadDropPrompt: 'পিডিএফ ফাইল এখানে ড্রপ করুন অথবা ব্রাউজ করুন',
    uploadDropSub: 'খণ্ডিত ফায়ারস্টোর ডাটাবেসে সংরক্ষিত · সর্বোচ্চ ৭.৫ মেগাবাইট',
    uploadChooseFile: 'পিডিএফ বাছুন',
    uploadUseSample: 'দ্রুত নমুনা পিডিএফ তৈরি করুন',
    uploadSampleReady: 'আপলোডের জন্য ২ পৃষ্ঠার বৈধ পিডিএফ প্রস্তুত',
    uploadFileSelected: 'নির্বাচিত ফাইল',
    uploadErrorOnlyPdf: 'অনুগ্রহ করে একটি বৈধ .pdf ফাইল নির্বাচন করুন।',
    uploadErrorTooLarge: 'ফাইলটি ৭.৫ মেগাবাইট ফ্রি ডাটাবেস সীমা অতিক্রম করেছে।',
    uploadErrorNoFile: 'অনুগ্রহ করে একটি পিডিএফ ফাইল বাছুন বা নমুনা পিডিএফ তৈরি করুন।',
    uploadErrorTitleRequired: 'অনুগ্রহ করে নথির শিরোনাম লিখুন।',
    uploadSubmitBtn: 'পিডিএফ আপলোড ও শেয়ার করুন',
    uploadingChunks: 'নিরাপদ খণ্ড আপলোড হচ্ছে...',
    folderModalTitle: 'নতুন ফোল্ডার তৈরি করুন',
    folderNameEn: 'ফোল্ডারের নাম (ইংরেজি)',
    folderNameBn: 'ফোল্ডারের নাম (বাংলা — ঐচ্ছিক)',
    folderDesc: 'সংক্ষিপ্ত বিবরণ',
    folderColor: 'ফোল্ডারের রং',
    folderScope: 'ফোল্ডারের দৃশ্যমানতা',
    folderScopeMembers: 'সকল সদস্যের সাথে শেয়ারকৃত',
    folderScopePrivate: 'শুধুমাত্র আমার জন্য ব্যক্তিগত',
    createFolderBtn: 'ফোল্ডার তৈরি করুন',
    folderNameRequired: 'অনুগ্রহ করে ফোল্ডারের নাম লিখুন।',
    roleOwner: 'মালিক',
    roleManager: 'ব্যবস্থাপক',
    roleEditor: 'সম্পাদক',
    roleCommenter: 'মন্তব্যকারী',
    roleViewer: 'দর্শক',
    roleNone: 'অনুমতি নেই',
    visShortMembers: 'সকল সদস্য (ফ্রি)',
    visShortPrivate: 'ব্যক্তিগত',
    visShortPublic: 'পাবলিক লিংক',
    justNow: 'এইমাত্র',
    minsAgo: 'মি. আগে',
    hoursAgo: 'ঘণ্টা আগে',
    daysAgo: 'দিন আগে',
    menuToggle: 'নেভিগেশন মেনু খুলুন',
    closePanel: 'প্যানেল বন্ধ করুন',
    yourRoleLabel: 'আপনার ভূমিকা',
    canDownloadShort: 'ডাউনলোড',
    viewOnlyDownloadOff: 'শুধু দেখা',
    errorTitle: 'একটি ত্রুটি ঘটেছে',
    errorReload: 'রিলোড করুন',
    pdfLoading: 'পিডিএফ পৃষ্ঠা লোড হচ্ছে...',
    pdfRenderError: 'এই পিডিএফ ফাইলটি প্রদর্শন করা যায়নি।',
  },
};

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

export function formatLocalizedNumber(value: number, lang: Language): string {
  const formatted = value.toLocaleString('en-US');
  return lang === 'bn' ? toBanglaDigits(formatted) : formatted;
}

export function formatFileSize(bytes: number, lang: Language): string {
  if (bytes < 1024) {
    const num = lang === 'bn' ? toBanglaDigits(bytes) : String(bytes);
    return lang === 'bn' ? `${num} বাইট` : `${num} B`;
  }
  if (bytes < 1024 * 1024) {
    const kb = (bytes / 1024).toFixed(1);
    const num = lang === 'bn' ? toBanglaDigits(kb) : kb;
    return lang === 'bn' ? `${num} কেবি` : `${num} KB`;
  }
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  const num = lang === 'bn' ? toBanglaDigits(mb) : mb;
  return lang === 'bn' ? `${num} এমবি` : `${num} MB`;
}

export function formatRelativeTime(timestampMs: number, lang: Language, nowMs = Date.now()): string {
  const t = TRANSLATIONS[lang];
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return t.justNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    const n = lang === 'bn' ? toBanglaDigits(diffMin) : String(diffMin);
    return `${n} ${t.minsAgo}`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    const n = lang === 'bn' ? toBanglaDigits(diffHours) : String(diffHours);
    return `${n} ${t.hoursAgo}`;
  }
  const diffDays = Math.floor(diffHours / 24);
  const n = lang === 'bn' ? toBanglaDigits(diffDays) : String(diffDays);
  return `${n} ${t.daysAgo}`;
}

export function getRoleLabel(role: EffectiveRole | AccessRole | DefaultMemberRole, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (role) {
    case 'owner':
      return t.roleOwner;
    case 'manager':
      return t.roleManager;
    case 'editor':
      return t.roleEditor;
    case 'commenter':
      return t.roleCommenter;
    case 'viewer':
      return t.roleViewer;
    default:
      return t.roleNone;
  }
}

export function getVisibilityLabel(visibility: Visibility, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (visibility) {
    case 'members':
      return t.visShortMembers;
    case 'private':
      return t.visShortPrivate;
    case 'public':
      return t.visShortPublic;
  }
}
