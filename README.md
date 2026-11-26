# Patro (পত্র) — Bilingual PDF Sharing & Real-Time Collaboration Platform

Patro (**পত্র**) is a bilingual (**English & বাংলা**) web application where registered members can securely upload, organize, and collaborate on PDF documents in real time with granular access controls, backed by **Cloud Firestore** chunked storage and **Firebase Authentication**.

## Core Features / মূল বৈশিষ্ট্যসমূহ

- **Free Shared Member Database (বিনামূল্যে ফায়ারস্টোর ডাটাবেস)**: Uploaded PDFs (up to 7.5 MB per document) are safely split into base64 binary chunks inside Cloud Firestore so all registered members can access shared documents without external storage paywalls.
- **Granular Access Controls (সূক্ষ্ম অ্যাক্সেস নিয়ন্ত্রণ)**:
  - Visibility scopes: **All Registered Members (Free)**, **Private Vault (Invite Only)**, and **Public Read-Only Link**.
  - 5-tier role matrix: **Owner**, **Manager**, **Editor**, **Commenter**, and **Viewer**.
  - Per-document guardrails: **Allow Download**, **Allow Print**, and **Allow Re-sharing**, plus individual member ACL overrides.
- **Real-Time Collaboration (রিয়েল-টাইম সহযোগিতা)**:
  - In-browser `pdfjs-dist` canvas rendering with zoom and page navigation.
  - Coordinate-pinned annotations directly on PDF pages with live replies, resolve/reopen threads, and active collaborator presence.
- **Full English & Bangla Support (ইংরেজি ও বাংলা ভাষা)**:
  - Instant UI language toggle (`EN | বাংলা`) including localized Bengali numerals (`০১২৩৪৫৬৭৮৯`), folder names, access roles, and file sizes.

## Development & Tests

```bash
npm install
npm run dev
npm run build
npx --yes tsx --test src/utils/core.test.ts firestore.rules.test.ts
npx eslint firestore.rules
```

## Pushing to GitHub

To upload this codebase to your own GitHub repository:

```bash
git init
git add .
git commit -m "Initial commit: Patro bilingual PDF sharing platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
