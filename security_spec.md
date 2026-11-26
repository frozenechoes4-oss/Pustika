# Security Specification — Patro PDF Sharing & Real-Time Collaboration

## 1. Data Invariants

1. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}` and are readable only by `request.auth.uid == userId` or a verified admin. `/memberDirectory/{userId}` never stores PII (`email`, `phone`, `address`).
2. **Verified Identity**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `authorId`, `uid`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
4. **Master Gate on Subcollections**: Every single-document access to `/chunks`, `/acl`, `/annotations`, `/replies`, and `/presence` reads the parent `/documents/{docId}` via `get()` to verify live document existence and access policy.
5. **Granular Role Enforcement**:
   - `viewer`: Can read document, chunks, annotations, replies, and update own presence. Cannot create annotations or edit metadata.
   - `commenter`: Viewer permissions + can create annotations/replies and resolve/delete own annotations.
   - `editor`: Commenter permissions + can update document title, description, folderId, and tags. Cannot change ownership, visibility, or ACLs.
   - `manager` / `owner`: Full control over ACLs and access flags; only `owner` (or admin) can delete the document or alter core binary fields (`fileName`, `fileSize`, `chunkCount`).
6. **Zero Blanket List Queries**: Every `allow list` validates `resource.data` directly without `get()`/`exists()` calls to prevent scraping and read-cost amplification.
7. **Strict Key & Size Enforcement**: Every entity uses `hasAll()` + `hasOnly()` on create and `affectedKeys().hasOnly()` on update, with `.size()` guards on all strings and bounded arrays (`tags.size() <= 8`, `sharedMemberUids.size() <= 25`).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Path | Attack Vector | Malicious Payload / Context | Expected |
|---|-------------|---------------|-----------------------------|----------|
| 1 | `/users/victimUid` | PII Blanket Read | Non-owner authenticated user calls `get` on another user's `/users/{uid}` | `PERMISSION_DENIED` |
| 2 | `/memberDirectory/userA` | Shadow PII Injection | Create with extra `email: "leak@example.com"` or `role: "admin"` | `PERMISSION_DENIED` |
| 3 | `/documents/doc1` | Identity Spoofing | Create document with `ownerId: "victimUid"` while signed in as `attackerUid` | `PERMISSION_DENIED` |
| 4 | `/documents/doc1` | Unverified Admin Spoof | Admin email with `email_verified: false` attempts write | `PERMISSION_DENIED` |
| 5 | `/documents/doc1` | Ghost Field / Shadow Update | Owner updates doc with `{ title: "Ok", isVerified: true, updatedAt: now }` | `PERMISSION_DENIED` |
| 6 | `/documents/doc1` | Privilege Escalation by Editor | Editor attempts to change `visibility: "public"` or `ownerId` | `PERMISSION_DENIED` |
| 7 | `/documents/doc1` | Resource Poisoning (ID) | Create document with 150-char invalid ID containing `$` / spaces | `PERMISSION_DENIED` |
| 8 | `/documents/doc1` | Unbounded Array DoW | Create document with `tags` containing 20 strings or `sharedMemberUids` with 50 UIDs | `PERMISSION_DENIED` |
| 9 | `/documents/doc1/annotations/ann1` | Viewer Comment Bypass | User with `viewer` role tries to create annotation | `PERMISSION_DENIED` |
| 10 | `/documents/doc1/annotations/ann1` | Value Poisoning on Update | Author updates `status: "hacked"` or 5000-char `content` | `PERMISSION_DENIED` |
| 11 | `/documents/doc1/chunks/0` | Orphaned Chunk Injection | User creates chunk for non-existent parent `docId` | `PERMISSION_DENIED` |
| 12 | `/documents/doc1/acl/userB` | Self-Promotion via ACL | Viewer tries to write `/documents/doc1/acl/{ownUid}` with `role: "manager"` | `PERMISSION_DENIED` |
