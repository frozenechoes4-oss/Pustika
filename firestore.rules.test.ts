import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'),
);

test('firestore.rules enforces rules_version 2 and default-deny safety net', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2'/);
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('all collections in firebase-blueprint.json have explicit match blocks', () => {
  const requiredPaths = [
    'match /users/{userId}',
    'match /memberDirectory/{userId}',
    'match /folders/{folderId}',
    'match /documents/{docId}',
    'match /chunks/{chunkId}',
    'match /acl/{memberUid}',
    'match /annotations/{annotationId}',
    'match /replies/{replyId}',
    'match /presence/{userId}',
  ];
  for (const segment of requiredPaths) {
    assert.ok(rulesSource.includes(segment), `Missing rule block for ${segment}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, 9);
});

test('Dirty Dozen #1 & #2: PII isolation on /users and zero PII in /memberDirectory', () => {
  // /users/{userId} must only allow owner or admin get
  assert.match(
    rulesSource,
    /match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && isSignedIn\(\) && \(request\.auth\.uid == userId \|\| isAdmin\(\)\);/,
  );
  // memberDirectory schema must not include email
  const memberProps = Object.keys(blueprint.entities.MemberDirectoryEntry.properties);
  assert.ok(!memberProps.includes('email'));
  assert.ok(!memberProps.includes('phone'));
  assert.ok(!memberProps.includes('address'));
});

test('Dirty Dozen #3, #4, #5: Identity integrity, email verification, and anti-update-gap', () => {
  assert.match(rulesSource, /function isVerified\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;\s*\}/);
  assert.match(rulesSource, /incoming\(\)\.ownerId == request\.auth\.uid/);
  assert.match(rulesSource, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesSource, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #6, #7, #8: Path ID validation and bounded arrays', () => {
  assert.match(rulesSource, /function isValidId\(id\)/);
  assert.match(rulesSource, /isBoundedStringList\(data\.tags, 8\)/);
  assert.match(rulesSource, /isBoundedStringList\(data\.sharedMemberUids, 25\)/);
});

test('Dirty Dozen #9, #10, #11, #12: Master Gate subcollection roles and atomic parent checks', () => {
  assert.match(rulesSource, /canCommentOnParentDoc\(docId\)/);
  assert.match(rulesSource, /canManageParentDoc\(docId\)/);
  assert.match(rulesSource, /isParentOwnerOrAdmin\(docId\) \|\| isAtomicParentOwner\(docId\)/);
  // Ensure no allow list rule invokes get() or exists()
  const listLines = rulesSource
    .split('\n')
    .filter((line) => line.includes('allow list:'));
  assert.ok(listLines.length >= 6);
  for (const line of listLines) {
    assert.ok(!line.includes('get('), `allow list must not use get(): ${line}`);
    assert.ok(!line.includes('exists('), `allow list must not use exists(): ${line}`);
    assert.ok(!line.includes('isAdmin('), `allow list must not use isAdmin() (which calls exists): ${line}`);
  }
});
