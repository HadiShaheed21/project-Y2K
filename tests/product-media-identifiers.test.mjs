import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const mapper = fs.readFileSync('src/lib/supabase/cms/mappers.ts', 'utf8');
const editor = fs.readFileSync('src/app/admin/page.tsx', 'utf8');

test('CMS mapper keeps asset UUIDs separate from signed display URLs', () => {
  assert.match(mapper, /const mediaAssetIds = media\.map\(\(item\) => item\.media_asset_id\)/);
  assert.match(mapper, /const mediaIds = mediaAssetIds\.map\(\(assetId\) => productMediaUrl/);
  assert.match(mapper, /mediaAssetIds,/);
});

test('admin gallery mutations use asset IDs while rendering signed URLs', () => {
  assert.match(editor, /const ids = draft\.mediaAssetIds \|\| draft\.mediaIds/);
  assert.match(editor, /removeRemoteProductMedia\(draft\.id, id\)/);
  assert.match(editor, /setRemoteProductPrimary\(draft\.id, id\)/);
  assert.match(editor, /reorderRemoteProductMedia\(draft\.id, next\)/);
  assert.match(editor, /urls\[index\]/);
});
