import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enables rules_version 2 and global deny-all safety net', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
});

test('firestore.rules enforces verified email and strict ID validation', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rulesText, /function\s+isValidId\(id\)/);
  assert.match(rulesText, /function\s+isOwner\(uid\)/);
});

test('firestore.rules denies collection listing on /users and /shared', () => {
  assert.ok(rulesText.includes('allow list: if false;'));
  assert.match(rulesText, /match\s*\/users\/\{uid\}[\s\S]*?allow\s+list:\s*if\s+false;/);
  assert.match(rulesText, /match\s*\/shared\/\{shareId\}[\s\S]*?allow\s+list:\s*if\s+false;/);
});

test('firestore.rules protects createdAt immutability and validates timestamps', () => {
  assert.match(rulesText, /createdAt\s*==\s*request\.time/);
  assert.match(rulesText, /createdAt\s*==\s*existing\(\)\.createdAt/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
  assert.ok(
    rulesText.includes('exists(/databases/$(database)/documents/users/$(uid)/projects/$(projectId))')
  );
});
