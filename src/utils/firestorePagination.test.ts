import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  chunkForWriteBatch,
  FIRESTORE_PAGE_SIZES,
  hasBlogPostChanged,
  isMissingIndexError,
  slicePaginatedPage,
} from './firestorePagination';

test('slicePaginatedPage slices limit(pageSize + 1) rows deterministically with accurate hasMore', () => {
  const exact = slicePaginatedPage([1, 2, 3], 3);
  assert.deepEqual(exact, { items: [1, 2, 3], hasMore: false });

  const overflow = slicePaginatedPage([1, 2, 3, 4], 3);
  assert.deepEqual(overflow, { items: [1, 2, 3], hasMore: true });

  const partial = slicePaginatedPage([1], 10);
  assert.deepEqual(partial, { items: [1], hasMore: false });
});

test('chunkForWriteBatch splits arrays safely below Firestore 500-op writeBatch cap', () => {
  const items = Array.from({ length: 10 }, (_, i) => i);
  const chunks = chunkForWriteBatch(items, 4);
  assert.deepEqual(chunks, [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9],
  ]);
  assert.deepEqual(chunkForWriteBatch([], 10), []);
  assert.ok(FIRESTORE_PAGE_SIZES.MAX_WRITE_BATCH_OPS <= 500);
});

test('isMissingIndexError identifies failed-precondition and composite index errors accurately', () => {
  assert.equal(isMissingIndexError({ code: 'failed-precondition', message: 'The query requires an index' }), true);
  assert.equal(isMissingIndexError(new Error('The query requires an index. You can create it here: ...')), true);
  assert.equal(isMissingIndexError({ code: 'permission-denied', message: 'Missing permissions' }), false);
  assert.equal(isMissingIndexError(null), false);
});

test('hasBlogPostChanged detects real mutations and skips whitespace-only no-op edits', () => {
  const base = {
    title: 'Shipping AI in Dhaka',
    author: 'Fahad Ibrahim',
    date: '2026-04-01',
    category: 'AI',
    content: 'Real engineering writeup.',
    status: 'published' as const,
    featured: true,
  };

  assert.equal(
    hasBlogPostChanged(base, { ...base, title: '  Shipping AI in Dhaka  ' }),
    false,
  );
  assert.equal(
    hasBlogPostChanged(base, { ...base, status: 'draft' }),
    true,
  );
  assert.equal(
    hasBlogPostChanged(base, { ...base, featured: false }),
    true,
  );
});

test('firestore.indexes.json covers blogPosts, leads, driveAttachments, projectBriefs, and conceptAssets', () => {
  const raw = readFileSync(resolve(process.cwd(), 'firestore.indexes.json'), 'utf8');
  const parsed = JSON.parse(raw) as {
    indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string; order: string }> }>;
  };

  const groups = new Set(parsed.indexes.map((idx) => idx.collectionGroup));
  assert.ok(groups.has('blogPosts'));
  assert.ok(groups.has('leads'));
  assert.ok(groups.has('driveAttachments'));
  assert.ok(groups.has('projectBriefs'));
  assert.ok(groups.has('conceptAssets'));

  const fbJson = JSON.parse(readFileSync(resolve(process.cwd(), 'firebase.json'), 'utf8')) as {
    firestore?: { rules?: string; indexes?: string };
  };
  assert.equal(fbJson.firestore?.indexes, 'firestore.indexes.json');
});
