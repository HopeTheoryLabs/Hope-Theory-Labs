import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BLOG_CATEGORIES,
  countMarkdownWords,
  deriveExcerpt,
  filterBlogPosts,
  formatReadTimeLabel,
  getAvailableCategories,
  getFeaturedOrLatestPosts,
  getPostCategory,
  INITIAL_BLOG_POSTS,
  normalizeBlogPost,
  parseMarkdownBlocks,
  slugifyTitle,
  sortBlogPostsDesc,
  validateBlogPostInput,
  type BlogPost,
  type BlogPostDraft,
  type InlineSegment,
} from '../utils/blogLogic';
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
            <pre key={idx} className="blog-code-block">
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

const EMPTY_DRAFT = (): BlogPostDraft => ({
  title: '',
  author: 'Fahad Ibrahim',
  date: new Date().toISOString().slice(0, 10),
  category: 'Engineering',
  content: '',
});

export function BlogSection({ onNavigate, isPageHeading = false }: BlogSectionProps) {
  const [posts, setPosts] = useState<BlogPost[]>(() => sortBlogPostsDesc(INITIAL_BLOG_POSTS));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(INITIAL_BLOG_POSTS[0]?.id ?? '');

  const [manageMode, setManageMode] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'write' | 'preview'>('write');
  const [draft, setDraft] = useState<BlogPostDraft>(EMPTY_DRAFT);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof BlogPostDraft, string>>>({});
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch('/api/posts');
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const data = (await response.json()) as { posts?: BlogPost[] };
      if (Array.isArray(data.posts)) {
        const sorted = sortBlogPostsDesc(data.posts.map((p) => normalizeBlogPost(p)));
        setPosts(sorted);
        setSelectedId((prev) => (sorted.some((p) => p.id === prev) ? prev : sorted[0]?.id ?? ''));
      }
    } catch {
      setLoadError('Showing local studio archive while server sync is unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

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

  const selectFeaturedPost = (post: BlogPost) => {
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
    setEditingId(null);
    setDraft(EMPTY_DRAFT());
    setFormErrors({});
    setPreviewTab('write');
    setEditorOpen(true);
    setManageMode(true);
    setStatusMessage(null);
  };

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setDraft({
      title: post.title,
      author: post.author,
      date: post.date,
      category: getPostCategory(post),
      content: post.content,
    });
    setFormErrors({});
    setPreviewTab('write');
    setEditorOpen(true);
    setManageMode(true);
    setStatusMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateBlogPostInput(draft);
    setFormErrors(check.errors);
    if (!check.valid) return;

    setSaving(true);
    setStatusMessage(null);

    try {
      const endpoint = editingId ? `/api/posts/${encodeURIComponent(editingId)}` : '/api/posts';
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as {
          errors?: Partial<Record<keyof BlogPostDraft, string>>;
        };
        if (errBody.errors) {
          setFormErrors(errBody.errors);
          setSaving(false);
          return;
        }
        throw new Error('Save failed');
      }

      const data = (await response.json()) as { post: BlogPost };
      const saved = normalizeBlogPost(data.post);
      setPosts((prev) =>
        sortBlogPostsDesc(
          editingId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev],
        ),
      );
      setSelectedId(saved.id);
      setActiveCategory('All');
      setSearchQuery('');
      setEditorOpen(false);
      setEditingId(null);
      setStatusMessage(editingId ? `Updated "${saved.title}".` : `Published "${saved.title}".`);
    } catch {
      const localId = editingId ?? `post-${Date.now().toString(36)}`;
      const category = draft.category.trim() || 'Engineering';
      const fallbackPost: BlogPost = {
        id: localId,
        slug: slugifyTitle(draft.title),
        title: draft.title.trim(),
        author: draft.author.trim(),
        date: draft.date.trim(),
        category,
        tag: category,
        excerpt: deriveExcerpt(draft.content),
        content: draft.content.trim(),
        updatedAt: new Date().toISOString(),
      };
      setPosts((prev) =>
        sortBlogPostsDesc(
          editingId ? prev.map((p) => (p.id === localId ? fallbackPost : p)) : [fallbackPost, ...prev],
        ),
      );
      setSelectedId(fallbackPost.id);
      setEditorOpen(false);
      setEditingId(null);
      setStatusMessage(`Saved "${fallbackPost.title}" locally.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: BlogPost) => {
    setConfirmDeleteId(null);
    setStatusMessage(null);
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}`, {
        method: 'DELETE',
      });
      if (!response.ok && response.status !== 404) {
        throw new Error('Delete failed');
      }
    } catch {
      // Remove from local state even if network unavailable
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
            <p className="eyebrow">Journal &amp; Notes</p>
            {isPageHeading ? (
              <h1 id="blog-heading">Writing from the studio.</h1>
            ) : (
              <h2 id="blog-heading">Writing from the studio.</h2>
            )}
            <p className="blog-intro">
              Practical field notes on AI workflows, legacy systems integration, transparent pricing,
              and mobile commerce in Dhaka.
            </p>
          </div>
          <div className="blog-head-actions">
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
          </div>
        </div>

        {featuredPosts.length > 0 && (
          <div className="blog-carousel-section" aria-label="Featured and latest posts">
            <div className="blog-carousel-head">
              <div className="blog-carousel-heading">
                <span className="blog-carousel-kicker">Featured &amp; Latest</span>
                <span className="blog-carousel-sub">{featuredPosts.length} highlighted notes</span>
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
                    <span className="blog-carousel-date">{post.date} · Read note ›</span>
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
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={activeCategory === category}
                  className={`blog-tag-btn${activeCategory === category ? ' is-active' : ''}`}
                  onClick={() => setActiveCategory(category)}
                >
                  <span>{category}</span>
                  <span className="blog-tag-count">{count}</span>
                </button>
              );
            })}
          </div>
          <label className="blog-search-wrap">
            <span className="sr-only">Search blog posts</span>
            <input
              type="search"
              className="blog-search-input"
              placeholder="Search notes…"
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
        {loadError && (
          <p className="blog-status is-muted" role="status">
            {loadError}
          </p>
        )}

        {editorOpen && (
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
                  Write Markdown
                </button>
                <button
                  type="button"
                  aria-pressed={previewTab === 'preview'}
                  className={previewTab === 'preview' ? 'is-active' : undefined}
                  onClick={() => setPreviewTab('preview')}
                >
                  Live Preview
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
                  <p className="blog-preview-empty">Nothing to preview yet — switch to Write Markdown to draft.</p>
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
              <p className="blog-empty">Loading studio notes…</p>
            ) : filteredPosts.length === 0 ? (
              <p className="blog-empty">No articles match that filter yet.</p>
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
                        <span className="blog-pill">{categoryLabel}</span>
                        <span>{post.date}</span>
                        <span className="blog-read-time">{readTimeLabel}</span>
                      </div>
                      <h3 className="blog-card-title">{post.title}</h3>
                      <p className="blog-card-excerpt">{post.excerpt}</p>
                      <p className="blog-card-author">By {post.author}</p>
                    </button>

                    {manageMode && (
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
          </div>

          <article
            ref={readerRef}
            className="blog-reader"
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
                    Written by {activePost.author} · {countMarkdownWords(activePost.content)} words
                  </p>
                </header>
                <MarkdownArticle markdown={activePost.content} onNavigate={onNavigate} />
                {manageMode && (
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
              <p className="blog-empty">Select or create a post to read it here.</p>
            )}
          </article>
        </div>

        <NewsletterSignup />
      </div>
    </section>
  );
}
