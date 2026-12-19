import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getGeometricTabTransition } from '../utils/tabMotion';
import {
  deleteBlogPostFromFirestore,
  deleteLeadFromFirestore,
  fetchAdminCounts,
  fetchBlogPostsFromFirestore,
  fetchLeadsFromFirestore,
  saveBlogPostToFirestore,
  seedInitialBlogPostsToFirestore,
  type FirestorePageCursor,
  type StoredBlogPost,
  type StoredLead,
} from '../lib/firestoreStore';
import { hasBlogPostChanged } from '../utils/firestorePagination';
import {
  BLOG_CATEGORIES,
  countMarkdownWords,
  filterBlogPosts,
  formatReadTimeLabel,
  getAvailableCategories,
  getFeaturedOrLatestPosts,
  getPostCategory,
  INITIAL_BLOG_POSTS,
  parseMarkdownBlocks,
  sortBlogPostsDesc,
  validateBlogPostInput,
  type BlogPostDraft,
  type InlineSegment,
} from '../utils/blogLogic';
import { useFirebaseAuth } from './FirebaseProvider';
import { useLang } from './LanguageProvider';
import { NewsletterSignup } from './NewsletterSignup';
import { SectionMarker } from './SectionMarker';

interface BlogSectionProps {
  onNavigate?: (href: string) => void;
  isPageHeading?: boolean;
}

function renderInlineSegments(
  segments: InlineSegment[],
  onNavigate?: (href: string) => void,
) {
  return segments.map((seg, idx) => {
    switch (seg.type) {
      case 'strong':
        return <strong key={idx}>{seg.value}</strong>;
      case 'em':
        return <em key={idx}>{seg.value}</em>;
      case 'code':
        return (
          <code key={idx} className="blog-inline-code">
            {seg.value}
          </code>
        );
      case 'link': {
        const isInternal = seg.href.startsWith('/') || seg.href.startsWith('#');
        return (
          <a
            key={idx}
            href={seg.href}
            className="blog-md-link"
            target={isInternal ? undefined : '_blank'}
            rel={isInternal ? undefined : 'noopener noreferrer'}
            onClick={(e) => {
              if (isInternal && onNavigate) {
                e.preventDefault();
                onNavigate(seg.href);
              }
            }}
          >
            {seg.label}
          </a>
        );
      }
      default:
        return <Fragment key={idx}>{seg.value}</Fragment>;
    }
  });
}

export function MarkdownArticle({
  markdown,
  onNavigate,
}: {
  markdown: string;
  onNavigate?: (href: string) => void;
}) {
  const blocks = useMemo(() => parseMarkdownBlocks(markdown), [markdown]);

  return (
    <div className="blog-markdown">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return <h2 key={idx}>{renderInlineSegments(block.segments, onNavigate)}</h2>;
          }
          if (block.level === 2) {
            return <h3 key={idx}>{renderInlineSegments(block.segments, onNavigate)}</h3>;
          }
          return <h4 key={idx}>{renderInlineSegments(block.segments, onNavigate)}</h4>;
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote key={idx}>
              <p>{renderInlineSegments(block.segments, onNavigate)}</p>
            </blockquote>
          );
        }
        if (block.type === 'code') {
          return (
            <pre key={idx} className="blog-code-block" tabIndex={0}>
              <code>{block.code}</code>
            </pre>
          );
        }
        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag key={idx}>
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineSegments(item, onNavigate)}</li>
              ))}
            </ListTag>
          );
        }
        if (block.type === 'hr') {
          return <hr key={idx} />;
        }
        return <p key={idx}>{renderInlineSegments(block.segments, onNavigate)}</p>;
      })}
    </div>
  );
}

interface AdminPostDraft extends BlogPostDraft {
  status: 'draft' | 'published';
  featured: boolean;
}

const EMPTY_DRAFT = (): AdminPostDraft => ({
  title: '',
  author: 'Fahad Ibrahim',
  date: new Date().toISOString().slice(0, 10),
  category: 'Engineering',
  content: '',
  status: 'published',
  featured: false,
});

export function BlogSection({ onNavigate, isPageHeading = false }: BlogSectionProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion();
  const tabTransition = getGeometricTabTransition(prefersReduced);
  const {
    user,
    authReady,
    isAdmin,
    signingIn,
    authError,
    activateFirebaseAuth,
    signInAdmin,
    signOutAdmin,
    clearAuthError,
  } = useFirebaseAuth();

  useEffect(() => {
    activateFirebaseAuth();
  }, [activateFirebaseAuth]);

  const [posts, setPosts] = useState<StoredBlogPost[]>(() =>
    sortBlogPostsDesc(INITIAL_BLOG_POSTS.map((p) => ({ ...p, status: 'published' as const }))),
  );
  const [firestoreHasPosts, setFirestoreHasPosts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(INITIAL_BLOG_POSTS[0]?.id ?? '');

  const [manageMode, setManageMode] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'write' | 'preview'>('write');
  const [draft, setDraft] = useState<AdminPostDraft>(EMPTY_DRAFT);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof BlogPostDraft, string>>>({});
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adminCounts, setAdminCounts] = useState<{ subscribers: number; leads: number } | null>(null);
  const [leadsOpen, setLeadsOpen] = useState(false);
  const [leads, setLeads] = useState<StoredLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsCursor, setLeadsCursor] = useState<FirestorePageCursor | null>(null);
  const [hasMoreLeads, setHasMoreLeads] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);

  const [postsCursor, setPostsCursor] = useState<FirestorePageCursor | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);

  const loadLeads = useCallback(async () => {
    if (!isAdmin) return;
    setLeadsLoading(true);
    try {
      const page = await fetchLeadsFromFirestore();
      setLeads(page.leads);
      setLeadsCursor(page.nextCursor);
      setHasMoreLeads(page.hasMore);
    } catch {
      setStatusMessage('Could not load saved client leads from Firestore.');
    } finally {
      setLeadsLoading(false);
    }
  }, [isAdmin]);

  const loadMoreLeads = useCallback(async () => {
    if (!isAdmin || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const page = await fetchLeadsFromFirestore({ cursor: leadsCursor });
      setLeads((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const uniqueNext = page.leads.filter((item) => !seen.has(item.id));
        return [...prev, ...uniqueNext];
      });
      setLeadsCursor(page.nextCursor);
      setHasMoreLeads(page.hasMore);
    } catch {
      setStatusMessage('Could not load additional client leads from Firestore.');
    } finally {
      setLoadingMoreLeads(false);
    }
  }, [isAdmin, leadsCursor, loadingMoreLeads]);

  const handleDeleteLead = async (leadId: string) => {
    if (!isAdmin) return;
    try {
      await deleteLeadFromFirestore(leadId);
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      setAdminCounts((prev) => (prev ? { ...prev, leads: Math.max(0, prev.leads - 1) } : prev));
    } catch {
      setStatusMessage('Could not archive client lead.');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    void fetchBlogPostsFromFirestore(isAdmin).then((result) => {
      if (!active) return;
      if (result.fromFirestore && result.posts.length > 0) {
        setPosts(result.posts);
        setFirestoreHasPosts(true);
        setPostsCursor(result.nextCursor);
        setHasMorePosts(result.hasMore);
        setSelectedId((prev) =>
          result.posts.some((p) => p.id === prev) ? prev : result.posts[0]?.id ?? '',
        );
      } else {
        const archive = sortBlogPostsDesc(
          INITIAL_BLOG_POSTS.map((p) => ({ ...p, status: 'published' as const })),
        );
        setPosts(archive);
        setFirestoreHasPosts(false);
        setPostsCursor(null);
        setHasMorePosts(false);
        setSelectedId((prev) => (archive.some((p) => p.id === prev) ? prev : archive[0]?.id ?? ''));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin]);

  const loadMorePosts = useCallback(async () => {
    if (!postsCursor || loadingMorePosts) return;
    setLoadingMorePosts(true);
    try {
      const result = await fetchBlogPostsFromFirestore(isAdmin, { cursor: postsCursor });
      if (result.fromFirestore && result.posts.length > 0) {
        setPosts((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const uniqueNext = result.posts.filter((item) => !seen.has(item.id));
          return [...prev, ...uniqueNext];
        });
      }
      setPostsCursor(result.nextCursor);
      setHasMorePosts(result.hasMore);
    } finally {
      setLoadingMorePosts(false);
    }
  }, [isAdmin, postsCursor, loadingMorePosts]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    void fetchAdminCounts().then((counts) => {
      if (active && counts) setAdminCounts(counts);
    });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const readerRef = useRef<HTMLElement | null>(null);

  const categories = useMemo(() => getAvailableCategories(posts), [posts]);
  const featuredPosts = useMemo(() => getFeaturedOrLatestPosts(posts, 5), [posts]);

  const scrollCarousel = (direction: -1 | 1) => {
    const node = carouselRef.current;
    if (!node) return;
    const distance = Math.max(280, Math.round(node.clientWidth * 0.72));
    node.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  const selectFeaturedPost = (post: StoredBlogPost) => {
    setActiveCategory('All');
    setSearchQuery('');
    setSelectedId(post.id);
    readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: posts.length };
    for (const post of posts) {
      const cat = getPostCategory(post);
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [posts]);

  const filteredPosts = useMemo(
    () => filterBlogPosts(posts, searchQuery, activeCategory),
    [posts, searchQuery, activeCategory],
  );

  const activePost = useMemo(() => {
    return (
      filteredPosts.find((p) => p.id === selectedId) ??
      filteredPosts[0] ??
      posts.find((p) => p.id === selectedId) ??
      posts[0] ??
      null
    );
  }, [filteredPosts, posts, selectedId]);

  const openCreate = () => {
    if (!isAdmin) return;
    setEditingId(null);
    setDraft(EMPTY_DRAFT());
    setFormErrors({});
    setPreviewTab('write');
    setEditorOpen(true);
    setManageMode(true);
    setStatusMessage(null);
  };

  const openEdit = (post: StoredBlogPost) => {
    if (!isAdmin) return;
    setEditingId(post.id);
    setDraft({
      title: post.title,
      author: post.author,
      date: post.date,
      category: getPostCategory(post),
      content: post.content,
      status: post.status === 'draft' ? 'draft' : 'published',
      featured: Boolean(post.featured),
    });
    setFormErrors({});
    setPreviewTab('write');
    setEditorOpen(true);
    setManageMode(true);
    setStatusMessage(null);
  };

  const handleSeedArchive = async () => {
    if (!isAdmin || !user || seeding) return;
    setSeeding(true);
    setStatusMessage(null);
    try {
      const seeded = await seedInitialBlogPostsToFirestore(user.uid);
      setPosts(seeded);
      setFirestoreHasPosts(true);
      setSelectedId(seeded[0]?.id ?? '');
      setStatusMessage('Published the 5 studio archive notes into Cloud Firestore.');
    } catch {
      setStatusMessage('Could not seed posts to Firestore. Please verify admin sign-in.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !user) return;
    const check = validateBlogPostInput(draft);
    setFormErrors(check.errors);
    if (!check.valid) return;

    if (firestoreHasPosts && editingId) {
      const existingPost = posts.find((p) => p.id === editingId);
      if (
        existingPost &&
        !hasBlogPostChanged(
          {
            title: existingPost.title,
            author: existingPost.author,
            date: existingPost.date,
            category: getPostCategory(existingPost),
            content: existingPost.content,
            status: existingPost.status === 'draft' ? 'draft' : 'published',
            featured: Boolean(existingPost.featured),
          },
          draft,
        )
      ) {
        setEditorOpen(false);
        setEditingId(null);
        setStatusMessage('No changes detected — skipped write.');
        return;
      }
    }

    setSaving(true);
    setStatusMessage(null);

    try {
      const saved = await saveBlogPostToFirestore({
        uid: user.uid,
        draft,
        editingId: firestoreHasPosts ? editingId : null,
      });

      setPosts((prev) =>
        sortBlogPostsDesc(
          firestoreHasPosts && editingId
            ? prev.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev.filter((p) => p.id !== saved.id)],
        ),
      );
      setFirestoreHasPosts(true);
      setSelectedId(saved.id);
      setActiveCategory('All');
      setSearchQuery('');
      setEditorOpen(false);
      setEditingId(null);
      setStatusMessage(
        editingId ? `Updated "${saved.title}" in Firestore.` : `Published "${saved.title}" to Firestore.`,
      );
    } catch {
      setStatusMessage('Could not save article to Firestore. Check your admin permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: StoredBlogPost) => {
    if (!isAdmin) return;
    setConfirmDeleteId(null);
    setStatusMessage(null);
    try {
      if (firestoreHasPosts) {
        await deleteBlogPostFromFirestore(post.id);
      }
      setPosts((prev) => {
        const remaining = prev.filter((p) => p.id !== post.id);
        if (selectedId === post.id) {
          setSelectedId(remaining[0]?.id ?? '');
        }
        return remaining;
      });
      if (editingId === post.id) {
        setEditorOpen(false);
        setEditingId(null);
      }
      setStatusMessage(`Removed "${post.title}".`);
    } catch {
      setStatusMessage('Could not delete article from Firestore.');
    }
  };

  return (
    <section
      id="blog"
      className="blog-section border-b border-paper/10"
      aria-labelledby="blog-heading"
    >
      <SectionMarker index={isPageHeading ? 'journal' : '007B'} />
      <div className="blog-inner">
        <div className="blog-head">
          <div className="blog-head-copy">
            <p className="eyebrow">{isBn ? 'জার্নাল ও নোটস' : 'Journal & Notes'}</p>
            {isPageHeading ? (
              <h1 id="blog-heading">
                {isBn ? 'স্টুডিওর বাস্তব ইঞ্জিনিয়ারিং লেখা।' : 'Writing from the studio.'}
              </h1>
            ) : (
              <h2 id="blog-heading">
                {isBn ? 'স্টুডিওর বাস্তব ইঞ্জিনিয়ারিং লেখা।' : 'Writing from the studio.'}
              </h2>
            )}
            <p className="blog-intro">
              {isBn
                ? 'ঢাকায় AI ওয়ার্কফ্লো, লিগ্যাসি সিস্টেম ইন্টিগ্রেশন, স্বচ্ছ প্রাইসিং এবং মোবাইল কমার্স নিয়ে আমাদের বাস্তব কাজের অভিজ্ঞতা ও মাঠপর্যায়ের নোটস।'
                : 'Practical field notes on AI workflows, legacy systems integration, transparent pricing, and mobile commerce in Dhaka.'}
            </p>
          </div>
          <div className="blog-head-actions">
            {isAdmin ? (
              <>
                {!firestoreHasPosts && (
                  <button
                    type="button"
                    className="blog-manage-btn"
                    onClick={() => void handleSeedArchive()}
                    disabled={seeding}
                  >
                    {seeding ? 'Syncing…' : 'Sync 5 starter notes'}
                  </button>
                )}
                <button
                  type="button"
                  className={`blog-manage-btn${manageMode ? ' is-active' : ''}`}
                  aria-pressed={manageMode}
                  onClick={() => setManageMode((v) => !v)}
                >
                  {manageMode ? 'Done managing' : 'Manage posts'}
                </button>
                <button type="button" className="blog-new-btn" onClick={openCreate}>
                  + New post
                </button>
                <button
                  type="button"
                  className="blog-admin-signout"
                  onClick={() => {
                    setManageMode(false);
                    setEditorOpen(false);
                    setEditingId(null);
                    setAdminCounts(null);
                    setLeadsOpen(false);
                    setLeads([]);
                    void signOutAdmin();
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                className="blog-admin-signin"
                onClick={() => {
                  clearAuthError();
                  void signInAdmin();
                }}
                disabled={signingIn}
              >
                {signingIn
                  ? isBn
                    ? 'সাইন-ইন হচ্ছে…'
                    : 'Signing in…'
                  : isBn
                    ? 'স্টুডিও অ্যাডমিন'
                    : 'Studio admin'}
              </button>
            )}
          </div>
        </div>

        {isAdmin && (
          <div className="blog-admin-bar" role="status">
            <span>
              Signed in as <strong>{user?.email}</strong>
            </span>
            <div className="blog-admin-bar-actions">
              {adminCounts && (
                <span>
                  {adminCounts.subscribers} subscribers · {adminCounts.leads} leads
                </span>
              )}
              <button
                type="button"
                className="blog-admin-signout"
                aria-expanded={leadsOpen}
                onClick={() => {
                  const next = !leadsOpen;
                  setLeadsOpen(next);
                  if (next) void loadLeads();
                }}
              >
                {leadsOpen
                  ? 'Hide client leads'
                  : `View client leads${adminCounts ? ` (${adminCounts.leads})` : ''}`}
              </button>
              {onNavigate && (
                <button
                  type="button"
                  className="blog-admin-signout"
                  onClick={() => onNavigate('/studio')}
                >
                  Open Studio Desk ›
                </button>
              )}
            </div>
          </div>
        )}

        {isAdmin && leadsOpen && (
          <section className="admin-leads-panel" aria-label="Collected client leads">
            <div className="admin-leads-head">
              <h3>Client leads inbox</h3>
              <button
                type="button"
                className="blog-admin-signout"
                onClick={() => void loadLeads()}
                disabled={leadsLoading}
              >
                {leadsLoading ? 'Refreshing…' : 'Refresh'}
              </button>
            </div>
            {leadsLoading && leads.length === 0 ? (
              <p className="blog-empty">Loading client leads from Firestore…</p>
            ) : leads.length === 0 ? (
              <p className="blog-empty">No client leads saved yet.</p>
            ) : (
              <ul className="admin-leads-list">
                {leads.map((lead) => {
                  const isEmail = lead.contact.includes('@');
                  const digits = lead.contact.replace(/[^\d]/g, '');
                  const replyHref = isEmail
                    ? `mailto:${lead.contact}?subject=${encodeURIComponent('Hope Theory Labs — following up on your enquiry')}`
                    : digits.length >= 7
                      ? `https://wa.me/${digits.startsWith('0') ? `88${digits}` : digits}`
                      : undefined;
                  return (
                    <li key={lead.id} className="admin-lead-card">
                      <div className="admin-lead-meta">
                        <strong>{lead.name}</strong>
                        <span>{lead.contact}</span>
                        {lead.packageName && <span className="blog-pill">{lead.packageName}</span>}
                        <span className="blog-read-time">{lead.lang.toUpperCase()}</span>
                      </div>
                      <p className="admin-lead-need">{lead.need}</p>
                      <div className="admin-lead-actions">
                        <time dateTime={lead.createdAt}>
                          {lead.createdAt.slice(0, 16).replace('T', ' ')} UTC
                        </time>
                        <div className="admin-lead-btns">
                          {replyHref && (
                            <a
                              className="blog-crud-edit"
                              href={replyHref}
                              target={isEmail ? undefined : '_blank'}
                              rel={isEmail ? undefined : 'noopener noreferrer'}
                            >
                              {isEmail ? 'Reply via Email' : 'Reply on WhatsApp'}
                            </a>
                          )}
                          <button
                            type="button"
                            className="blog-crud-delete"
                            onClick={() => void handleDeleteLead(lead.id)}
                          >
                            Archive
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {hasMoreLeads && (
              <div className="firestore-load-more-wrap">
                <button
                  type="button"
                  className="blog-admin-signout"
                  disabled={loadingMoreLeads}
                  onClick={() => void loadMoreLeads()}
                >
                  {loadingMoreLeads ? 'Loading more leads…' : 'Load more leads'}
                </button>
              </div>
            )}
          </section>
        )}

        {authError && (
          <p className="blog-status is-error" role="alert">
            {authError}
          </p>
        )}

        {featuredPosts.length > 0 && (
          <div className="blog-carousel-section" aria-label="Featured and latest posts">
            <div className="blog-carousel-head">
              <div className="blog-carousel-heading">
                <span className="blog-carousel-kicker">
                  {isBn ? 'নির্বাচিত ও সাম্প্রতিক' : 'Featured & Latest'}
                </span>
                <span className="blog-carousel-sub">
                  {isBn
                    ? `${featuredPosts.length}টি বাছাইকৃত লেখা`
                    : `${featuredPosts.length} highlighted notes`}
                </span>
              </div>
              <div className="blog-carousel-nav">
                <button
                  type="button"
                  className="blog-carousel-arrow"
                  aria-label="Scroll previous featured posts"
                  onClick={() => scrollCarousel(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="blog-carousel-arrow"
                  aria-label="Scroll next featured posts"
                  onClick={() => scrollCarousel(1)}
                >
                  ›
                </button>
              </div>
            </div>
            <div
              ref={carouselRef}
              className="blog-carousel-track"
              role="list"
              aria-label="Featured blog posts carousel"
            >
              {featuredPosts.map((post) => {
                const isSelected = activePost?.id === post.id;
                const cat = getPostCategory(post);
                return (
                  <button
                    key={post.id}
                    type="button"
                    role="listitem"
                    className={`blog-carousel-card${isSelected ? ' is-selected' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => selectFeaturedPost(post)}
                  >
                    <div className="blog-card-meta">
                      <span className="blog-pill">{post.featured ? `Featured · ${cat}` : cat}</span>
                      <span className="blog-read-time">{formatReadTimeLabel(post.content)}</span>
                    </div>
                    <h3 className="blog-carousel-title">{post.title}</h3>
                    <p className="blog-carousel-excerpt">{post.excerpt}</p>
                    <span className="blog-carousel-date">
                      {post.date} · {isBn ? 'পড়ুন ›' : 'Read note ›'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="blog-controls">
          <div className="blog-tags" role="group" aria-label="Filter posts by category">
            {categories.map((category) => {
              const count = categoryCounts[category] ?? 0;
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  className={`blog-tag-btn${isSelected ? ' is-active' : ''}`}
                  onClick={() => setActiveCategory(category)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="geo-blog-category-indicator"
                      className="geo-tab-frame"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">
                    <span>{category}</span>
                    <span className="blog-tag-count">{count}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <label className="blog-search-wrap">
            <span className="sr-only">{isBn ? 'লেখা খুঁজুন' : 'Search blog posts'}</span>
            <input
              type="search"
              className="blog-search-input"
              placeholder={isBn ? 'নোট খুঁজুন…' : 'Search notes…'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>
        </div>

        {statusMessage && (
          <p className="blog-status" role="status">
            {statusMessage}
          </p>
        )}

        {isAdmin && editorOpen && (
          <form
            className="blog-editor"
            aria-label={editingId ? 'Edit blog post' : 'Create blog post'}
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="blog-editor-head">
              <h3>{editingId ? 'Edit article' : 'Publish new article'}</h3>
              <div className="blog-editor-tabs" role="group" aria-label="Editor view mode">
                <button
                  type="button"
                  aria-pressed={previewTab === 'write'}
                  className={previewTab === 'write' ? 'is-active' : undefined}
                  onClick={() => setPreviewTab('write')}
                >
                  {previewTab === 'write' && (
                    <motion.span
                      layoutId="geo-blog-editor-plate"
                      className="geo-tab-plate"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">Write Markdown</span>
                </button>
                <button
                  type="button"
                  aria-pressed={previewTab === 'preview'}
                  className={previewTab === 'preview' ? 'is-active' : undefined}
                  onClick={() => setPreviewTab('preview')}
                >
                  {previewTab === 'preview' && (
                    <motion.span
                      layoutId="geo-blog-editor-plate"
                      className="geo-tab-plate"
                      aria-hidden="true"
                      transition={tabTransition}
                    />
                  )}
                  <span className="geo-tab-label">Live Preview</span>
                </button>
              </div>
            </div>

            <div className="blog-editor-fields">
              <label className="blog-field blog-field-title">
                <span>Title</span>
                <input
                  type="text"
                  name="post-title"
                  placeholder="e.g. Launching cash-on-delivery catalogs in Mirpur"
                  value={draft.title}
                  maxLength={140}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                />
                {formErrors.title && (
                  <small className="blog-field-error" role="alert">
                    {formErrors.title}
                  </small>
                )}
              </label>

              <label className="blog-field">
                <span>Author</span>
                <input
                  type="text"
                  name="post-author"
                  value={draft.author}
                  maxLength={80}
                  onChange={(e) => setDraft((d) => ({ ...d, author: e.target.value }))}
                />
                {formErrors.author && (
                  <small className="blog-field-error" role="alert">
                    {formErrors.author}
                  </small>
                )}
              </label>

              <label className="blog-field">
                <span>Date</span>
                <input
                  type="date"
                  name="post-date"
                  value={draft.date}
                  onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                />
                {formErrors.date && (
                  <small className="blog-field-error" role="alert">
                    {formErrors.date}
                  </small>
                )}
              </label>

              <label className="blog-field">
                <span>Category</span>
                <select
                  name="post-category"
                  value={draft.category}
                  onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                >
                  {BLOG_CATEGORIES.filter((c) => c !== 'All').map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <small className="blog-field-error" role="alert">
                    {formErrors.category}
                  </small>
                )}
              </label>

              <label className="blog-field">
                <span>Visibility</span>
                <select
                  name="post-status"
                  value={draft.status}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      status: e.target.value === 'draft' ? 'draft' : 'published',
                    }))
                  }
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft (admin only)</option>
                </select>
              </label>

              <label className="blog-field blog-field-check">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
                />
                <span>Highlight in Featured carousel</span>
              </label>
            </div>

            {previewTab === 'write' ? (
              <label className="blog-field blog-field-content">
                <span className="blog-content-label-row">
                  <span>Markdown content (## Headings, - Lists, **Bold**, `Code`, &gt; Quote)</span>
                  <span className="blog-draft-stats">
                    {countMarkdownWords(draft.content)} words · {formatReadTimeLabel(draft.content)}
                  </span>
                </span>
                <textarea
                  name="post-content"
                  rows={8}
                  maxLength={20000}
                  placeholder="## Start writing in markdown..."
                  value={draft.content}
                  onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                />
                {formErrors.content && (
                  <small className="blog-field-error" role="alert">
                    {formErrors.content}
                  </small>
                )}
              </label>
            ) : (
              <div className="blog-preview-box">
                <p className="blog-preview-label">
                  Rendered Markdown Preview · {formatReadTimeLabel(draft.content)}
                </p>
                {draft.content.trim() ? (
                  <MarkdownArticle markdown={draft.content} onNavigate={onNavigate} />
                ) : (
                  <p className="blog-preview-empty">
                    Nothing to preview yet — switch to Write Markdown to draft.
                  </p>
                )}
              </div>
            )}

            <div className="blog-editor-actions">
              <button type="submit" className="blog-save-btn" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Publish post'}
              </button>
              <button
                type="button"
                className="blog-cancel-btn"
                onClick={() => {
                  setEditorOpen(false);
                  setEditingId(null);
                  setFormErrors({});
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="blog-workspace">
          <div className="blog-list" role="list" aria-label="Published studio posts">
            {loading && posts.length === 0 ? (
              <p className="blog-empty">{isBn ? 'নোট লোড হচ্ছে…' : 'Loading studio notes…'}</p>
            ) : filteredPosts.length === 0 ? (
              <p className="blog-empty">
                {isBn ? 'এই ফিল্টারে কোনো লেখা পাওয়া যায়নি।' : 'No articles match that filter yet.'}
              </p>
            ) : (
              filteredPosts.map((post) => {
                const isSelected = activePost?.id === post.id;
                const categoryLabel = getPostCategory(post);
                const readTimeLabel = formatReadTimeLabel(post.content);
                return (
                  <article
                    key={post.id}
                    role="listitem"
                    className={`blog-card${isSelected ? ' is-selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="blog-card-select"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => setSelectedId(post.id)}
                    >
                      <div className="blog-card-meta">
                        <span className="blog-pill">
                          {post.status === 'draft' ? `Draft · ${categoryLabel}` : categoryLabel}
                        </span>
                        <span>{post.date}</span>
                        <span className="blog-read-time">{readTimeLabel}</span>
                      </div>
                      <h3 className="blog-card-title">{post.title}</h3>
                      <p className="blog-card-excerpt">{post.excerpt}</p>
                      <p className="blog-card-author">
                        {isBn ? `লেখক: ${post.author}` : `By ${post.author}`}
                      </p>
                    </button>

                    {isAdmin && manageMode && (
                      <div className="blog-card-crud">
                        <button
                          type="button"
                          className="blog-crud-edit"
                          onClick={() => openEdit(post)}
                        >
                          Edit
                        </button>
                        {confirmDeleteId === post.id ? (
                          <>
                            <button
                              type="button"
                              className="blog-crud-confirm"
                              onClick={() => void handleDelete(post)}
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              className="blog-crud-cancel"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Keep
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="blog-crud-delete"
                            onClick={() => setConfirmDeleteId(post.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
            {hasMorePosts && (
              <div className="firestore-load-more-wrap">
                <button
                  type="button"
                  className="blog-manage-btn"
                  disabled={loadingMorePosts}
                  onClick={() => void loadMorePosts()}
                >
                  {loadingMorePosts
                    ? isBn
                      ? 'আরও নোট লোড হচ্ছে…'
                      : 'Loading more notes…'
                    : isBn
                      ? 'আরও নোট দেখুন'
                      : 'Load more notes'}
                </button>
              </div>
            )}
          </div>

          <article
            ref={readerRef}
            className="blog-reader blog-reader-paper"
            data-surface="paper"
            aria-live="polite"
            aria-label="Selected article"
          >
            {activePost ? (
              <>
                <header className="blog-reader-head">
                  <div className="blog-card-meta">
                    <span className="blog-pill">{getPostCategory(activePost)}</span>
                    <span>{activePost.date}</span>
                    <span className="blog-read-time">{formatReadTimeLabel(activePost.content)}</span>
                  </div>
                  <h3>{activePost.title}</h3>
                  <p className="blog-reader-byline">
                    {isBn
                      ? `লেখক: ${activePost.author} · ${countMarkdownWords(activePost.content)} শব্দ`
                      : `Written by ${activePost.author} · ${countMarkdownWords(activePost.content)} words`}
                  </p>
                </header>
                <MarkdownArticle markdown={activePost.content} onNavigate={onNavigate} />
                {isAdmin && manageMode && (
                  <footer className="blog-reader-actions">
                    <button
                      type="button"
                      className="blog-crud-edit"
                      onClick={() => openEdit(activePost)}
                    >
                      Edit this article
                    </button>
                  </footer>
                )}
              </>
            ) : (
              <p className="blog-empty">
                {isBn ? 'পড়তে বাম পাশ থেকে একটি নোট নির্বাচন করুন।' : 'Select a post to read it here.'}
              </p>
            )}
          </article>
        </div>

        <NewsletterSignup />
      </div>
    </section>
  );
}
