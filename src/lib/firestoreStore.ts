import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  deriveExcerpt,
  INITIAL_BLOG_POSTS,
  normalizeBlogPost,
  slugifyTitle,
  sortBlogPostsDesc,
  validateNewsletterEmail,
  type BlogPost,
  type BlogPostDraft,
} from '../utils/blogLogic';
import {
  buildAttachmentDocId,
  normalizeAttachmentNote,
  sanitizePickedDriveFile,
  type DriveAttachmentRecord,
  type PickedDriveFile,
} from '../utils/driveAttachments';
import {
  chunkForWriteBatch,
  FIRESTORE_PAGE_SIZES,
  isMissingIndexError,
  slicePaginatedPage,
} from '../utils/firestorePagination';
import {
  db,
  emailToSubscriberDocId,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  clampEstimatedBdt,
  normalizeBriefCategory,
  normalizeBriefStatus,
  normalizeBriefTier,
  type ProjectBriefDraftInput,
  type ProjectBriefStatus,
  type StoredProjectBrief,
} from '../utils/studioDashboard';

const VALID_CATEGORIES = new Set(['AI', 'Engineering', 'Company', 'Case Studies', 'Websites']);

function normalizeCategory(raw: string): string {
  const trimmed = raw.trim();
  return VALID_CATEGORIES.has(trimmed) ? trimmed : 'Engineering';
}

function formatTimestampIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) return value;
  return new Date().toISOString();
}

export interface StoredBlogPost extends BlogPost {
  status?: 'draft' | 'published';
  ownerId?: string;
}

export type FirestorePageCursor = QueryDocumentSnapshot;

export interface PaginatedBlogPostsResult {
  posts: StoredBlogPost[];
  fromFirestore: boolean;
  nextCursor: FirestorePageCursor | null;
  hasMore: boolean;
}

function mapBlogPostDoc(d: QueryDocumentSnapshot): StoredBlogPost {
  const data = d.data();
  const category = normalizeCategory(String(data.category ?? 'Engineering'));
  const base = normalizeBlogPost({
    id: d.id,
    slug: String(data.slug ?? slugifyTitle(String(data.title ?? d.id))),
    title: String(data.title ?? ''),
    author: String(data.author ?? 'Hope Theory Labs'),
    date: String(data.publishedDate ?? new Date().toISOString().slice(0, 10)),
    category,
    tag: category,
    featured: Boolean(data.featured),
    excerpt: String(data.excerpt ?? ''),
    content: String(data.content ?? ''),
    updatedAt: formatTimestampIso(data.updatedAt),
  });
  return {
    ...base,
    status: data.status === 'draft' ? 'draft' : 'published',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
  };
}

export async function fetchBlogPostsFromFirestore(
  includeDrafts: boolean,
  options: { pageSize?: number; cursor?: FirestorePageCursor | null } = {},
): Promise<PaginatedBlogPostsResult> {
  const path = 'blogPosts';
  const pageSize = Math.max(1, options.pageSize ?? FIRESTORE_PAGE_SIZES.BLOG_POSTS);
  const colRef = collection(db, path);

  try {
    const constraints: QueryConstraint[] = [];
    if (!includeDrafts) {
      constraints.push(where('status', '==', 'published'));
    }
    constraints.push(orderBy('publishedDate', 'desc'), orderBy(documentId(), 'desc'));
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(colRef, ...constraints));
    if (snap.empty) {
      return { posts: [], fromFirestore: true, nextCursor: null, hasMore: false };
    }

    const { items: pageDocs, hasMore } = slicePaginatedPage(snap.docs, pageSize);
    const mapped = pageDocs.map(mapBlogPostDoc);
    const nextCursor = hasMore ? (pageDocs[pageDocs.length - 1] ?? null) : null;

    return { posts: mapped, fromFirestore: true, nextCursor, hasMore };
  } catch (error) {
    if (isMissingIndexError(error) && !options.cursor) {
      console.warn(
        '[firestore] blogPosts composite index not yet deployed; falling back to bounded query:',
        error,
      );
      try {
        const fallbackQuery = includeDrafts
          ? query(colRef, limit(pageSize))
          : query(colRef, where('status', '==', 'published'), limit(pageSize));
        const fallbackSnap = await getDocs(fallbackQuery);
        if (fallbackSnap.empty) {
          return { posts: [], fromFirestore: true, nextCursor: null, hasMore: false };
        }
        return {
          posts: sortBlogPostsDesc(fallbackSnap.docs.map(mapBlogPostDoc)),
          fromFirestore: true,
          nextCursor: null,
          hasMore: false,
        };
      } catch (fallbackError) {
        console.warn('[firestore] fallback blogPosts read failed:', fallbackError);
      }
    } else {
      console.warn('[firestore] could not load blogPosts, using studio archive fallback:', error);
    }
    return { posts: [], fromFirestore: false, nextCursor: null, hasMore: false };
  }
}

export async function saveBlogPostToFirestore(params: {
  uid: string;
  draft: BlogPostDraft & { status?: 'draft' | 'published'; featured?: boolean };
  editingId: string | null;
}): Promise<StoredBlogPost> {
  const { uid, draft, editingId } = params;
  const title = draft.title.trim().slice(0, 140);
  const author = draft.author.trim().slice(0, 80);
  const publishedDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.date.trim())
    ? draft.date.trim()
    : new Date().toISOString().slice(0, 10);
  const category = normalizeCategory(draft.category);
  const content = draft.content.trim().slice(0, 20000);
  const excerpt = deriveExcerpt(content).slice(0, 300);
  const status: 'draft' | 'published' = draft.status === 'draft' ? 'draft' : 'published';
  const featured = Boolean(draft.featured);

  const rawSlug = slugifyTitle(title).slice(0, 140);
  const slug = rawSlug.length >= 3 ? rawSlug : `note-${Date.now().toString(36)}`;

  if (editingId) {
    const docPath = `blogPosts/${editingId}`;
    try {
      await updateDoc(doc(db, 'blogPosts', editingId), {
        title,
        slug,
        author,
        publishedDate,
        category,
        featured,
        excerpt,
        content,
        status,
        updatedAt: serverTimestamp(),
      });
      return {
        id: editingId,
        slug,
        title,
        author,
        date: publishedDate,
        category,
        tag: category,
        featured,
        excerpt,
        content,
        status,
        ownerId: uid,
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  const newId = `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const docPath = `blogPosts/${newId}`;
  try {
    await setDoc(doc(db, 'blogPosts', newId), {
      ownerId: uid,
      title,
      slug,
      author,
      publishedDate,
      category,
      featured,
      excerpt,
      content,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: newId,
      slug,
      title,
      author,
      date: publishedDate,
      category,
      tag: category,
      featured,
      excerpt,
      content,
      status,
      ownerId: uid,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteBlogPostFromFirestore(postId: string): Promise<void> {
  const docPath = `blogPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'blogPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function seedInitialBlogPostsToFirestore(uid: string): Promise<StoredBlogPost[]> {
  const path = 'blogPosts';
  try {
    const batch = writeBatch(db);
    const seeded: StoredBlogPost[] = [];
    for (const post of INITIAL_BLOG_POSTS.slice(0, 5)) {
      const category = normalizeCategory(post.category ?? post.tag ?? 'Engineering');
      const ref = doc(db, path, post.id);
      batch.set(ref, {
        ownerId: uid,
        title: post.title.slice(0, 140),
        slug: post.slug.slice(0, 160),
        author: post.author.slice(0, 80),
        publishedDate: post.date.slice(0, 10),
        category,
        featured: Boolean(post.featured),
        excerpt: post.excerpt.slice(0, 300),
        content: post.content.slice(0, 20000),
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      seeded.push({ ...post, category, tag: category, status: 'published', ownerId: uid });
    }
    await batch.commit();
    return sortBlogPostsDesc(seeded);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function subscribeNewsletterInFirestore(
  rawEmail: string,
  source: 'blog' | 'home' | 'footer' = 'blog',
): Promise<{ ok: boolean; alreadySubscribed: boolean; error?: string }> {
  const check = validateNewsletterEmail(rawEmail);
  if (!check.valid) {
    return { ok: false, alreadySubscribed: false, error: check.error };
  }

  const docId = emailToSubscriberDocId(check.email);
  const docPath = `newsletterSubscribers/${docId}`;

  try {
    await setDoc(doc(db, 'newsletterSubscribers', docId), {
      email: check.email.slice(0, 160),
      source,
      subscribedAt: serverTimestamp(),
    });
    return { ok: true, alreadySubscribed: false };
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    const msg = error instanceof Error ? error.message : String(error);
    // Because updates are strictly denied on newsletterSubscribers, attempting to re-create
    // the same deterministic email ID returns permission-denied when already subscribed.
    if (
      code === 'permission-denied' ||
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('Missing or insufficient permissions')
    ) {
      return { ok: true, alreadySubscribed: true };
    }
    console.error('[firestore] newsletter subscribe failed:', docPath, error);
    return {
      ok: false,
      alreadySubscribed: false,
      error: 'Could not save your subscription right now. Please try again shortly.',
    };
  }
}

export async function submitLeadToFirestore(lead: {
  name: string;
  contact: string;
  need: string;
  packageName?: string;
  lang: 'en' | 'bn';
}): Promise<boolean> {
  const name = lead.name.trim().slice(0, 80);
  const contact = lead.contact.trim().slice(0, 120);
  const need = lead.need.trim().slice(0, 600);
  if (!name || contact.length < 5 || need.length < 3) return false;

  const leadId = `lead-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const payload: Record<string, unknown> = {
    name,
    contact,
    need,
    lang: lead.lang === 'bn' ? 'bn' : 'en',
    createdAt: serverTimestamp(),
  };
  if (lead.packageName?.trim()) {
    payload.packageName = lead.packageName.trim().slice(0, 60);
  }

  try {
    await setDoc(doc(db, 'leads', leadId), payload);
    return true;
  } catch (error) {
    console.error('[firestore] lead submit failed:', error);
    return false;
  }
}

export interface StoredLead {
  id: string;
  name: string;
  contact: string;
  need: string;
  packageName?: string;
  lang: 'en' | 'bn';
  createdAt: string;
}

export interface PaginatedLeadsResult {
  leads: StoredLead[];
  nextCursor: FirestorePageCursor | null;
  hasMore: boolean;
}

function mapLeadDoc(d: QueryDocumentSnapshot): StoredLead {
  const data = d.data();
  return {
    id: d.id,
    name: String(data.name ?? ''),
    contact: String(data.contact ?? ''),
    need: String(data.need ?? ''),
    packageName: typeof data.packageName === 'string' ? data.packageName : undefined,
    lang: data.lang === 'bn' ? 'bn' : 'en',
    createdAt: formatTimestampIso(data.createdAt),
  };
}

export async function fetchLeadsFromFirestore(
  options: { pageSize?: number; cursor?: FirestorePageCursor | null } = {},
): Promise<PaginatedLeadsResult> {
  const path = 'leads';
  const pageSize = Math.max(1, options.pageSize ?? FIRESTORE_PAGE_SIZES.LEADS);
  const colRef = collection(db, path);

  try {
    const constraints: QueryConstraint[] = [
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
    ];
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(colRef, ...constraints));
    const { items: pageDocs, hasMore } = slicePaginatedPage(snap.docs, pageSize);
    return {
      leads: pageDocs.map(mapLeadDoc),
      nextCursor: hasMore ? (pageDocs[pageDocs.length - 1] ?? null) : null,
      hasMore,
    };
  } catch (error) {
    if (isMissingIndexError(error) && !options.cursor) {
      console.warn(
        '[firestore] leads composite index not yet deployed; falling back to bounded query:',
        error,
      );
      try {
        const fallbackSnap = await getDocs(query(colRef, limit(pageSize)));
        const items = fallbackSnap.docs
          .map(mapLeadDoc)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return { leads: items, nextCursor: null, hasMore: false };
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteLeadFromFirestore(leadId: string): Promise<void> {
  const docPath = `leads/${leadId}`;
  try {
    await deleteDoc(doc(db, 'leads', leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function fetchAdminCounts(): Promise<{
  subscribers: number;
  leads: number;
  submittedBriefs: number;
} | null> {
  try {
    const [subSnap, leadSnap, briefSnap] = await Promise.all([
      getCountFromServer(collection(db, 'newsletterSubscribers')),
      getCountFromServer(collection(db, 'leads')),
      getCountFromServer(
        query(
          collection(db, 'projectBriefs'),
          where('status', 'in', ['submitted', 'reviewing', 'approved']),
        ),
      ),
    ]);
    return {
      subscribers: subSnap.data().count,
      leads: leadSnap.data().count,
      submittedBriefs: briefSnap.data().count,
    };
  } catch {
    return null;
  }
}

export interface PaginatedProjectBriefsResult {
  briefs: StoredProjectBrief[];
  nextCursor: FirestorePageCursor | null;
  hasMore: boolean;
}

function mapProjectBriefDoc(d: QueryDocumentSnapshot): StoredProjectBrief {
  const data = d.data();
  return {
    id: d.id,
    ownerId: String(data.ownerId ?? ''),
    businessName: String(data.businessName ?? ''),
    contactChannel: String(data.contactChannel ?? ''),
    tier: normalizeBriefTier(String(data.tier ?? 'Pro')),
    serviceCategory: normalizeBriefCategory(String(data.serviceCategory ?? 'AI Integration')),
    requirements: String(data.requirements ?? ''),
    estimatedBdt: clampEstimatedBdt(Number(data.estimatedBdt ?? 0)),
    status: normalizeBriefStatus(String(data.status ?? 'submitted')),
    createdAt: formatTimestampIso(data.createdAt),
    updatedAt: formatTimestampIso(data.updatedAt),
  };
}

export async function fetchUserProjectBriefs(
  uid: string,
  options: { pageSize?: number; cursor?: FirestorePageCursor | null } = {},
): Promise<PaginatedProjectBriefsResult> {
  if (!uid) return { briefs: [], nextCursor: null, hasMore: false };
  const path = 'projectBriefs';
  const pageSize = Math.max(1, options.pageSize ?? 12);
  const colRef = collection(db, path);

  try {
    const constraints: QueryConstraint[] = [
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      orderBy(documentId(), 'desc'),
    ];
    if (options.cursor) constraints.push(startAfter(options.cursor));
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(colRef, ...constraints));
    const { items: pageDocs, hasMore } = slicePaginatedPage(snap.docs, pageSize);
    return {
      briefs: pageDocs.map(mapProjectBriefDoc),
      nextCursor: hasMore ? (pageDocs[pageDocs.length - 1] ?? null) : null,
      hasMore,
    };
  } catch (error) {
    if (isMissingIndexError(error) && !options.cursor) {
      try {
        const fallbackSnap = await getDocs(
          query(colRef, where('ownerId', '==', uid), limit(pageSize)),
        );
        const rows = fallbackSnap.docs
          .map(mapProjectBriefDoc)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return { briefs: rows, nextCursor: null, hasMore: false };
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminProjectBriefs(
  options: { pageSize?: number } = {},
): Promise<PaginatedProjectBriefsResult> {
  const path = 'projectBriefs';
  const pageSize = Math.max(1, options.pageSize ?? 20);
  const colRef = collection(db, path);

  try {
    const snap = await getDocs(
      query(
        colRef,
        where('status', 'in', ['submitted', 'reviewing', 'approved']),
        limit(pageSize),
      ),
    );
    const briefs = snap.docs
      .map(mapProjectBriefDoc)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { briefs, nextCursor: null, hasMore: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProjectBriefInFirestore(
  uid: string,
  draft: ProjectBriefDraftInput,
): Promise<StoredProjectBrief> {
  const briefId = `brief-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const docPath = `projectBriefs/${briefId}`;
  const nowIso = new Date().toISOString();
  const payload = {
    ownerId: uid,
    businessName: draft.businessName.trim().slice(0, 100),
    contactChannel: draft.contactChannel.trim().slice(0, 120),
    tier: normalizeBriefTier(draft.tier),
    serviceCategory: normalizeBriefCategory(draft.serviceCategory),
    requirements: draft.requirements.trim().slice(0, 1000),
    estimatedBdt: clampEstimatedBdt(draft.estimatedBdt),
    status: draft.status === 'draft' ? ('draft' as const) : ('submitted' as const),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'projectBriefs', briefId), payload);
    return {
      id: briefId,
      ownerId: uid,
      businessName: payload.businessName,
      contactChannel: payload.contactChannel,
      tier: payload.tier,
      serviceCategory: payload.serviceCategory,
      requirements: payload.requirements,
      estimatedBdt: payload.estimatedBdt,
      status: payload.status,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateProjectBriefAsOwner(
  briefId: string,
  draft: ProjectBriefDraftInput,
): Promise<void> {
  const docPath = `projectBriefs/${briefId}`;
  try {
    await updateDoc(doc(db, 'projectBriefs', briefId), {
      businessName: draft.businessName.trim().slice(0, 100),
      contactChannel: draft.contactChannel.trim().slice(0, 120),
      tier: normalizeBriefTier(draft.tier),
      serviceCategory: normalizeBriefCategory(draft.serviceCategory),
      requirements: draft.requirements.trim().slice(0, 1000),
      estimatedBdt: clampEstimatedBdt(draft.estimatedBdt),
      status: draft.status === 'draft' ? 'draft' : 'submitted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateProjectBriefStatusAsAdmin(
  briefId: string,
  status: Exclude<ProjectBriefStatus, 'draft'>,
): Promise<void> {
  const docPath = `projectBriefs/${briefId}`;
  try {
    await updateDoc(doc(db, 'projectBriefs', briefId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteProjectBriefFromFirestore(briefId: string): Promise<void> {
  const docPath = `projectBriefs/${briefId}`;
  try {
    await deleteDoc(doc(db, 'projectBriefs', briefId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export interface PaginatedDriveAttachmentsResult {
  attachments: DriveAttachmentRecord[];
  nextCursor: FirestorePageCursor | null;
  hasMore: boolean;
}

function mapDriveAttachmentDoc(d: QueryDocumentSnapshot, fallbackUid: string): DriveAttachmentRecord {
  const data = d.data();
  return {
    id: d.id,
    ownerId: String(data.ownerId ?? fallbackUid),
    driveFileId: String(data.driveFileId ?? ''),
    name: String(data.name ?? 'Drive file'),
    mimeType: String(data.mimeType ?? 'application/octet-stream'),
    url: typeof data.url === 'string' && data.url.startsWith('https://') ? data.url : '',
    sizeBytes:
      typeof data.sizeBytes === 'number' && Number.isFinite(data.sizeBytes) ? data.sizeBytes : 0,
    note: typeof data.note === 'string' ? data.note : '',
    createdAt: formatTimestampIso(data.createdAt),
    updatedAt: formatTimestampIso(data.updatedAt),
  };
}

export async function fetchUserDriveAttachments(
  uid: string,
  options: { pageSize?: number; cursor?: FirestorePageCursor | null } = {},
): Promise<PaginatedDriveAttachmentsResult> {
  if (!uid) return { attachments: [], nextCursor: null, hasMore: false };
  const path = 'driveAttachments';
  const pageSize = Math.max(1, options.pageSize ?? FIRESTORE_PAGE_SIZES.DRIVE_ATTACHMENTS);
  const colRef = collection(db, path);

  try {
    const constraints: QueryConstraint[] = [
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      orderBy(documentId(), 'desc'),
    ];
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(colRef, ...constraints));
    const { items: pageDocs, hasMore } = slicePaginatedPage(snap.docs, pageSize);
    return {
      attachments: pageDocs.map((d) => mapDriveAttachmentDoc(d, uid)),
      nextCursor: hasMore ? (pageDocs[pageDocs.length - 1] ?? null) : null,
      hasMore,
    };
  } catch (error) {
    if (isMissingIndexError(error) && !options.cursor) {
      console.warn(
        '[firestore] driveAttachments composite index not yet deployed; falling back to bounded query:',
        error,
      );
      try {
        const fallbackSnap = await getDocs(
          query(colRef, where('ownerId', '==', uid), limit(pageSize)),
        );
        const rows = fallbackSnap.docs
          .map((d) => mapDriveAttachmentDoc(d, uid))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return { attachments: rows, nextCursor: null, hasMore: false };
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveDriveAttachmentsToFirestore(
  uid: string,
  files: readonly PickedDriveFile[],
  existingDriveFileIds: ReadonlySet<string> = new Set(),
): Promise<DriveAttachmentRecord[]> {
  if (!uid || !files.length) return [];
  const path = 'driveAttachments';
  const nowIso = new Date().toISOString();

  const prepared: Array<{ docId: string; clean: PickedDriveFile }> = [];
  const seenInBatch = new Set<string>(existingDriveFileIds);

  for (const rawFile of files) {
    const clean = sanitizePickedDriveFile(rawFile);
    if (!clean || seenInBatch.has(clean.id)) continue;
    seenInBatch.add(clean.id);
    prepared.push({ docId: buildAttachmentDocId(uid, clean.id), clean });
  }

  if (!prepared.length) return [];

  const saved: DriveAttachmentRecord[] = [];
  const chunks = chunkForWriteBatch(prepared);

  try {
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const { docId, clean } of chunk) {
        batch.set(doc(db, path, docId), {
          ownerId: uid,
          driveFileId: clean.id,
          name: clean.name,
          mimeType: clean.mimeType,
          url: clean.url,
          sizeBytes: clean.sizeBytes,
          note: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      for (const { docId, clean } of chunk) {
        saved.push({
          id: docId,
          ownerId: uid,
          driveFileId: clean.id,
          name: clean.name,
          mimeType: clean.mimeType,
          url: clean.url,
          sizeBytes: clean.sizeBytes,
          note: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateDriveAttachmentNoteInFirestore(
  attachmentId: string,
  rawNote: string,
): Promise<string> {
  const note = normalizeAttachmentNote(rawNote);
  const docPath = `driveAttachments/${attachmentId}`;
  try {
    await updateDoc(doc(db, 'driveAttachments', attachmentId), {
      note,
      updatedAt: serverTimestamp(),
    });
    return note;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteDriveAttachmentFromFirestore(attachmentId: string): Promise<void> {
  const docPath = `driveAttachments/${attachmentId}`;
  try {
    await deleteDoc(doc(db, 'driveAttachments', attachmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
