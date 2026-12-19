export const FIRESTORE_PAGE_SIZES = {
  BLOG_POSTS: 12,
  LEADS: 15,
  DRIVE_ATTACHMENTS: 10,
  MAX_WRITE_BATCH_OPS: 450,
} as const;

export interface PaginatedSlice<T> {
  items: T[];
  hasMore: boolean;
}

/**
 * Slices a `limit(pageSize + 1)` Firestore snapshot result into the exact requested
 * page and a deterministic `hasMore` flag without issuing an extra count query.
 */
export function slicePaginatedPage<T>(
  fetched: readonly T[],
  pageSize: number,
): PaginatedSlice<T> {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const hasMore = fetched.length > safeSize;
  return {
    items: hasMore ? fetched.slice(0, safeSize) : [...fetched],
    hasMore,
  };
}

/**
 * Splits write items into chunks safely below Firestore's 500-operation `writeBatch` limit.
 */
export function chunkForWriteBatch<T>(
  items: readonly T[],
  maxBatchSize: number = FIRESTORE_PAGE_SIZES.MAX_WRITE_BATCH_OPS,
): T[][] {
  const safeMax = Math.max(1, Math.min(500, Math.floor(maxBatchSize)));
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += safeMax) {
    chunks.push(items.slice(i, i + safeMax));
  }
  return chunks;
}

/**
 * Detects Firestore missing/building composite index errors so paginated queries
 * can fall back to a bounded unindexed read instead of breaking the UI.
 */
export function isMissingIndexError(error: unknown): boolean {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code ?? '')
    : '';
  const message = error instanceof Error ? error.message : String(error ?? '');
  const lower = message.toLowerCase();
  return (
    code === 'failed-precondition' ||
    lower.includes('requires an index') ||
    lower.includes('create_composite')
  );
}

export interface ComparableBlogFields {
  title: string;
  author: string;
  date: string;
  category: string;
  content: string;
  status: 'draft' | 'published';
  featured: boolean;
}

/**
 * Returns true only when at least one persisted blog post field changed,
 * preventing redundant full-document Firestore writes on no-op edits.
 */
export function hasBlogPostChanged(
  existing: ComparableBlogFields,
  next: ComparableBlogFields,
): boolean {
  return (
    existing.title.trim() !== next.title.trim() ||
    existing.author.trim() !== next.author.trim() ||
    existing.date.trim() !== next.date.trim() ||
    existing.category.trim() !== next.category.trim() ||
    existing.content.trim() !== next.content.trim() ||
    existing.status !== next.status ||
    Boolean(existing.featured) !== Boolean(next.featured)
  );
}
