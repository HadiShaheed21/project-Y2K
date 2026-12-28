import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const picker = readFileSync('src/ui/media/MediaPicker.tsx', 'utf8');
const actions = readFileSync('src/app/admin/cms-actions.ts', 'utf8');

test('media picker uses bounded pagination and batched previews', () => {
  assert.match(picker, /listRemoteMedia\('image', PAGE_SIZE/);
  assert.match(picker, /const PAGE_SIZE = 20/);
  assert.match(picker, /getRemoteMediaPreviews\(missing\)/);
  assert.doesNotMatch(picker, /Promise\.all\(rows\.map\(async/);
  assert.match(actions, /export async function getRemoteMediaPreviews/);
  assert.match(actions, /\.in\('id', assetIds\.slice\(0, 50\)\)/);
});
