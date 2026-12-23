import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  createProjectBriefInFirestore,
  deleteLeadFromFirestore,
  deleteProjectBriefFromFirestore,
  fetchAdminCounts,
  fetchAdminProjectBriefs,
  fetchLeadsFromFirestore,
  fetchUserProjectBriefs,
  updateProjectBriefAsOwner,
  updateProjectBriefStatusAsAdmin,
  type FirestorePageCursor,
  type StoredLead,
} from '../lib/firestoreStore';
import { formatMoney } from '../utils/currency';
import {
  ADMIN_REVIEW_STATUSES,
  buildLeadReplyLink,
  filterDashboardLeads,
  filterProjectBriefs,
  getBriefStatusMeta,
  PROJECT_BRIEF_CATEGORIES,
  PROJECT_BRIEF_TIERS,
  validateProjectBriefDraft,
  type ProjectBriefDraftInput,
  type ProjectBriefStatus,
  type StoredProjectBrief,
} from '../utils/studioDashboard';
import { useBriefContext } from './BriefContextProvider';
import { useCurrency } from './CurrencyProvider';
import { useFirebaseAuth } from './FirebaseProvider';
import { useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

interface StudioDashboardProps {
  onNavigate?: (href: string) => void;
}

const EMPTY_BRIEF = (email?: string | null): ProjectBriefDraftInput => ({
  businessName: '',
  contactChannel: email?.trim() || '',
  tier: 'Pro',
  serviceCategory: 'AI Integration',
  requirements: '',
  estimatedBdt: 180000,
  status: 'submitted',
});

export function StudioDashboard({ onNavigate }: StudioDashboardProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { currency } = useCurrency();
  const { briefContext, attachedCount } = useBriefContext();
  const {
    user,
    authReady,
    isAdmin,
    signingIn,
    authError,
    activateFirebaseAuth,
    signInClient,
    signOutUser,
    clearAuthError,
  } = useFirebaseAuth();

  useEffect(() => {
    activateFirebaseAuth();
  }, [activateFirebaseAuth]);

  type StudioTab = 'leads' | 'queue' | 'my-briefs';
  const [selectedTab, setSelectedTab] = useState<StudioTab | null>(null);
  const activeTab: StudioTab =
    selectedTab && (isAdmin || selectedTab === 'my-briefs')
      ? selectedTab
      : isAdmin
        ? 'leads'
        : 'my-briefs';
  const setActiveTab = (tab: StudioTab) => setSelectedTab(tab);

  // Admin counts & leads
  const [counts, setCounts] = useState<{
    subscribers: number;
    leads: number;
    submittedBriefs: number;
  } | null>(null);
  const [leads, setLeads] = useState<StoredLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsCursor, setLeadsCursor] = useState<FirestorePageCursor | null>(null);
  const [hasMoreLeads, setHasMoreLeads] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);
  const [leadSearch, setLeadSearch] = useState('');
  const [leadLangFilter, setLeadLangFilter] = useState<'all' | 'en' | 'bn'>('all');

  // Admin review queue
  const [adminBriefs, setAdminBriefs] = useState<StoredProjectBrief[]>([]);
  const [adminBriefsLoading, setAdminBriefsLoading] = useState(false);
  const [briefSearch, setBriefSearch] = useState('');
  const [briefStatusFilter, setBriefStatusFilter] = useState<'all' | ProjectBriefStatus>('all');
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Client / Owner briefs
  const [myBriefs, setMyBriefs] = useState<StoredProjectBrief[]>([]);
  const [myBriefsLoading, setMyBriefsLoading] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingBriefId, setEditingBriefId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectBriefDraftInput>(() => EMPTY_BRIEF(user?.email));
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof ProjectBriefDraftInput, string>>
  >({});
  const [savingBrief, setSavingBrief] = useState(false);
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    kind: 'lead' | 'brief';
    id: string;
  } | null>(null);

  const loadAdminWorkspace = useCallback(async () => {
    if (!isAdmin) return;
    setLeadsLoading(true);
    setAdminBriefsLoading(true);
    try {
      const [countsRes, leadsRes, briefsRes] = await Promise.all([
        fetchAdminCounts(),
        fetchLeadsFromFirestore({ pageSize: 15 }),
        fetchAdminProjectBriefs({ pageSize: 25 }),
      ]);
      if (countsRes) setCounts(countsRes);
      setLeads(leadsRes.leads);
      setLeadsCursor(leadsRes.nextCursor);
      setHasMoreLeads(leadsRes.hasMore);
      setAdminBriefs(briefsRes.briefs);
    } catch {
      setBanner({
        tone: 'err',
        text: isBn
          ? 'Firestore থেকে স্টুডিও ইনবক্স লোড করা যায়নি।'
          : 'Could not load Studio leads & briefs from Firestore.',
      });
    } finally {
      setLeadsLoading(false);
      setAdminBriefsLoading(false);
    }
  }, [isAdmin, isBn]);

  const loadMyBriefs = useCallback(async () => {
    if (!user?.uid) return;
    setMyBriefsLoading(true);
    try {
      const res = await fetchUserProjectBriefs(user.uid, { pageSize: 15 });
      setMyBriefs(res.briefs);
    } catch {
      setBanner({
        tone: 'err',
        text: isBn
          ? 'আপনার সংরক্ষিত ব্রিফগুলো লোড করা যায়নি।'
          : 'Could not load your saved project briefs.',
      });
    } finally {
      setMyBriefsLoading(false);
    }
  }, [user, isBn]);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      void loadMyBriefs();
      if (isAdmin) {
        void loadAdminWorkspace();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isAdmin, loadMyBriefs, loadAdminWorkspace]);

  const handleLoadMoreLeads = async () => {
    if (!isAdmin || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const page = await fetchLeadsFromFirestore({ pageSize: 15, cursor: leadsCursor });
      setLeads((prev) => {
        const seen = new Set(prev.map((l) => l.id));
        return [...prev, ...page.leads.filter((l) => !seen.has(l.id))];
      });
      setLeadsCursor(page.nextCursor);
      setHasMoreLeads(page.hasMore);
    } catch {
      setBanner({
        tone: 'err',
        text: isBn ? 'আরও লিড লোড করা যায়নি।' : 'Could not load more leads right now.',
      });
    } finally {
      setLoadingMoreLeads(false);
    }
  };

  const handleArchiveLead = async (leadId: string) => {
    if (!isAdmin) return;
    setPendingConfirm(null);
    try {
      await deleteLeadFromFirestore(leadId);
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      setCounts((prev) => (prev ? { ...prev, leads: Math.max(0, prev.leads - 1) } : prev));
      setBanner({
        tone: 'ok',
        text: isBn ? 'লিডটি আর্কাইভ করা হয়েছে।' : 'Lead archived from inbox.',
      });
    } catch {
      setBanner({
        tone: 'err',
        text: isBn ? 'লিড আর্কাইভ করা যায়নি।' : 'Could not archive lead.',
      });
    }
  };

  const handleAdminStatusChange = async (
    brief: StoredProjectBrief,
    nextStatus: Exclude<ProjectBriefStatus, 'draft'>,
  ) => {
    if (!isAdmin || brief.status === nextStatus) return;
    setUpdatingStatusId(brief.id);
    try {
      await updateProjectBriefStatusAsAdmin(brief.id, nextStatus);
      setAdminBriefs((prev) =>
        prev.map((b) =>
          b.id === brief.id ? { ...b, status: nextStatus, updatedAt: new Date().toISOString() } : b,
        ),
      );
      setMyBriefs((prev) =>
        prev.map((b) =>
          b.id === brief.id ? { ...b, status: nextStatus, updatedAt: new Date().toISOString() } : b,
        ),
      );
      setBanner({
        tone: 'ok',
        text: isBn
          ? `"${brief.businessName}"-এর স্ট্যাটাস আপডেট হয়েছে।`
          : `Updated "${brief.businessName}" to ${nextStatus}.`,
      });
    } catch {
      setBanner({
        tone: 'err',
        text: isBn ? 'ব্রিফ স্ট্যাটাস আপডেট করা যায়নি।' : 'Could not update brief status.',
      });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const openNewBrief = (prefillFromContext = false) => {
    setEditingBriefId(null);
    const base = EMPTY_BRIEF(user?.email);
    if (prefillFromContext && attachedCount > 0) {
      const notes: string[] = [];
      if (briefContext.roi) {
        notes.push(
          `AI ROI (${briefContext.roi.presetLabel}, ${briefContext.roi.teamSize} people): ~${briefContext.roi.annualHoursSaved.toLocaleString('en-US')} hrs/yr reclaimed.`,
        );
      }
      if (briefContext.scope) {
        notes.push(
          `Scope: ${briefContext.scope.trackLabel} (${briefContext.scope.totalWeeks} wks, modules: ${briefContext.scope.modules.join(', ')}).`,
        );
        base.estimatedBdt = Math.round(
          (briefContext.scope.minBdt + briefContext.scope.maxBdt) / 2,
        );
        base.tier = base.estimatedBdt >= 250000 ? 'Enterprise' : 'Pro';
      }
      if (briefContext.sandbox) {
        notes.push(
          `Workflow Sandbox: ${briefContext.sandbox.scenarioLabel} (${briefContext.sandbox.decision}).`,
        );
      }
      base.requirements = notes.join(' ').slice(0, 1000);
    }
    setDraft(base);
    setFormErrors({});
    setComposerOpen(true);
    setActiveTab('my-briefs');
  };

  const openEditBrief = (brief: StoredProjectBrief) => {
    if (brief.status === 'approved') return;
    setEditingBriefId(brief.id);
    setDraft({
      businessName: brief.businessName,
      contactChannel: brief.contactChannel,
      tier: brief.tier,
      serviceCategory: brief.serviceCategory,
      requirements: brief.requirements,
      estimatedBdt: brief.estimatedBdt,
      status: brief.status === 'draft' ? 'draft' : 'submitted',
    });
    setFormErrors({});
    setComposerOpen(true);
  };

  const handleSaveBrief = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.uid || savingBrief) return;
    const check = validateProjectBriefDraft(draft, lang);
    setFormErrors(check.errors);
    if (!check.valid) return;

    setSavingBrief(true);
    setBanner(null);
    try {
      if (editingBriefId) {
        await updateProjectBriefAsOwner(editingBriefId, check.sanitized);
        setMyBriefs((prev) =>
          prev.map((item) =>
            item.id === editingBriefId
              ? { ...item, ...check.sanitized, updatedAt: new Date().toISOString() }
              : item,
          ),
        );
        setBanner({
          tone: 'ok',
          text: isBn ? 'প্রজেক্ট ব্রিফ আপডেট হয়েছে।' : 'Project brief updated in Firestore.',
        });
      } else {
        const created = await createProjectBriefInFirestore(user.uid, check.sanitized);
        setMyBriefs((prev) => [created, ...prev]);
        setBanner({
          tone: 'ok',
          text: isBn
            ? 'নতুন প্রজেক্ট ব্রিফ সংরক্ষিত হয়েছে।'
            : 'Project brief saved to your Studio workspace.',
        });
      }
      setComposerOpen(false);
      setEditingBriefId(null);
      if (isAdmin) void loadAdminWorkspace();
    } catch {
      setBanner({
        tone: 'err',
        text: isBn
          ? 'প্রজেক্ট ব্রিফ সংরক্ষণ করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।'
          : 'Could not save brief to Firestore. Check your inputs and try again.',
      });
    } finally {
      setSavingBrief(false);
    }
  };

  const handleDeleteBrief = async (briefId: string) => {
    setPendingConfirm(null);
    try {
      await deleteProjectBriefFromFirestore(briefId);
      setMyBriefs((prev) => prev.filter((b) => b.id !== briefId));
      setAdminBriefs((prev) => prev.filter((b) => b.id !== briefId));
      setBanner({
        tone: 'ok',
        text: isBn ? 'প্রজেক্ট ব্রিফ মুছে ফেলা হয়েছে।' : 'Project brief removed.',
      });
    } catch {
      setBanner({
        tone: 'err',
        text: isBn ? 'প্রজেক্ট ব্রিফ মুছে ফেলা যায়নি।' : 'Could not delete project brief.',
      });
    }
  };

  const visibleLeads = useMemo(
    () => filterDashboardLeads(leads, leadSearch, leadLangFilter),
    [leads, leadSearch, leadLangFilter],
  );

  const visibleAdminBriefs = useMemo(
    () => filterProjectBriefs(adminBriefs, briefSearch, briefStatusFilter),
    [adminBriefs, briefSearch, briefStatusFilter],
  );

  const visibleMyBriefs = useMemo(
    () => filterProjectBriefs(myBriefs, briefSearch, briefStatusFilter),
    [myBriefs, briefSearch, briefStatusFilter],
  );

  const totalMyEstimate = useMemo(
    () => myBriefs.reduce((acc, item) => acc + item.estimatedBdt, 0),
    [myBriefs],
  );

  return (
    <section
      id="studio-dashboard"
      className="studio-dash-section border-b border-paper/10"
      aria-labelledby="studio-dash-heading"
    >
      <SectionMarker index="studio" />
      <div className="studio-dash-inner">
        <header className="studio-dash-head">
          <div>
            <p className="eyebrow">
              {isBn ? 'স্টুডিও ওয়ার্কস্পেস · ঢাকা' : 'Studio Workspace · Dhaka'}
            </p>
            <h1 id="studio-dash-heading">
              {isBn
                ? 'লিডস ইনবক্স ও প্রজেক্ট ব্রিফ ড্যাশবোর্ড।'
                : 'Leads & Executive Briefs Workspace.'}
            </h1>
            <p className="studio-dash-intro">
              {isBn
                ? 'Google অ্যাকাউন্ট দিয়ে সাইন-ইন করে আপনার এক্সিকিউটিভ প্রজেক্ট ব্রিফ তৈরি, সংরক্ষণ ও ট্র্যাক করুন। স্টুডিও অ্যাডমিনরা সরাসরি লিডস ও ক্লায়েন্ট ব্রিফ রিভিউ কিউ পরিচালনা করতে পারবেন।'
                : 'Sign in with Google to draft, submit, and track scoped engineering briefs in Cloud Firestore. Authorized studio operators also access the live client leads inbox and review queue.'}
            </p>
          </div>
          {user && (
            <div className="studio-dash-account">
              <div className="studio-dash-identity">
                <span className="studio-dash-role">
                  {isAdmin
                    ? isBn
                      ? 'স্টুডিও অ্যাডমিন'
                      : 'Studio Admin'
                    : isBn
                      ? 'ক্লায়েন্ট ওয়ার্কস্পেস'
                      : 'Client Workspace'}
                </span>
                <strong>{user.email}</strong>
              </div>
              <button
                type="button"
                className="studio-btn-ghost"
                onClick={() => void signOutUser()}
              >
                {isBn ? 'সাইন আউট' : 'Sign out'}
              </button>
            </div>
          )}
        </header>

        {authError && (
          <p className="studio-banner is-err" role="alert">
            {authError}
          </p>
        )}

        {!user ? (
          <div className="studio-auth-grid">
            <div className="studio-auth-briefing">
              <h2>
                {isBn
                  ? 'ক্লায়েন্ট ও স্টুডিও ইঞ্জিনিয়ারদের জন্য একক সুরক্ষিত ডেস্ক'
                  : 'One verified desk for client briefs and studio delivery'}
              </h2>
              <dl className="studio-auth-specs">
                <div>
                  <dt>{isBn ? '০১ · ক্লায়েন্ট ব্রিফ' : '01 · Client Briefs'}</dt>
                  <dd>
                    {isBn
                      ? 'AI ROI ক্যালকুলেটর ও স্কোপ বিল্ডার থেকে তৈরি এক্সিকিউটিভ ব্রিফ সরাসরি সংরক্ষণ ও স্ট্যাটাস (Draft → Submitted → Reviewing → Approved) দেখুন।'
                      : 'Persist modeled ROI & Scope executive briefs to your private Google account and follow review milestones from Draft through Approved.'}
                  </dd>
                </div>
                <div>
                  <dt>{isBn ? '০২ · স্টুডিও লিডস ইনবক্স' : '02 · Studio Leads Inbox'}</dt>
                  <dd>
                    {isBn
                      ? 'অ্যাডমিন অ্যাকাউন্টে ওয়েবসাইটের সব এনকোয়ারি, WhatsApp/ইমেইল কুইক-রিপ্লাই এবং ক্লায়েন্ট ব্রিফ রিভিউ কিউ রিয়েল-টাইমে পাওয়া যাবে।'
                      : 'Authorized studio engineers view paginated inbound leads, one-click WhatsApp & email reply actions, and the active brief approval queue.'}
                  </dd>
                </div>
                <div>
                  <dt>{isBn ? '০৩ · ডেটা নিরাপত্তা' : '03 · Strict Firestore Isolation'}</dt>
                  <dd>
                    {isBn
                      ? 'প্রতিটি ক্লায়েন্ট কেবল নিজের ব্রিফ দেখতে ও সম্পাদনা করতে পারেন; খসড়া ব্রিফ অ্যাডমিনের কাছেও প্রদর্শিত হয় না।'
                      : 'Every record is enforced at the database layer: clients only access their own briefs, and private drafts never appear in the studio review queue.'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="studio-auth-paper-card" data-surface="paper">
              <p className="eyebrow">
                {isBn ? 'নিরাপদ প্রবেশ · Firebase Auth' : 'Verified Sign-In · Firebase Auth'}
              </p>
              <h3>
                {isBn ? 'আপনার স্টুডিও ওয়ার্কস্পেস খুলুন' : 'Open your Studio Workspace'}
              </h3>
              <p>
                {isBn
                  ? 'এক ক্লিকে Google দিয়ে প্রবেশ করুন। কোনো আলাদা পাসওয়ার্ড বা দীর্ঘ সাইনআপ প্রয়োজন নেই।'
                  : 'Continue with your Google account to manage saved briefs or review incoming Dhaka studio leads.'}
              </p>
              <button
                type="button"
                className="primary-cta studio-google-btn"
                disabled={signingIn}
                onClick={() => {
                  clearAuthError();
                  void signInClient();
                }}
              >
                {signingIn
                  ? isBn
                    ? 'সাইন-ইন হচ্ছে…'
                    : 'Signing in with Google…'
                  : isBn
                    ? 'Google দিয়ে সাইন-ইন করুন'
                    : 'Continue with Google'}
              </button>
              <div className="studio-auth-links">
                {onNavigate && (
                  <>
                    <button
                      type="button"
                      className="paper-quiet-link"
                      onClick={() => onNavigate('/#roi-calculator')}
                    >
                      {isBn ? 'AI ROI ক্যালকুলেটর ›' : 'AI ROI Calculator ›'}
                    </button>
                    <button
                      type="button"
                      className="paper-quiet-link"
                      onClick={() => onNavigate('/pricing#scope-builder')}
                    >
                      {isBn ? 'স্কোপ ও টাইমলাইন বিল্ডার ›' : 'Scope Builder ›'}
                    </button>
                    <button
                      type="button"
                      className="paper-quiet-link"
                      onClick={() => onNavigate('/contact')}
                    >
                      {isBn ? 'কনট্যাক্ট ফর্ম ›' : 'Contact Form ›'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="studio-workspace-body">
            {/* Single-Elevation Tabular KPI Strip */}
            <dl className="studio-kpi-strip">
              {isAdmin ? (
                <>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'মোট ক্লায়েন্ট লিডস' : 'Inbound Leads'}</dt>
                    <dd>{counts ? counts.leads : leads.length}</dd>
                  </div>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'জমা দেওয়া ব্রিফ' : 'Submitted Briefs'}</dt>
                    <dd>{counts ? counts.submittedBriefs : adminBriefs.length}</dd>
                  </div>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'জার্নাল সাবস্ক্রাইবার' : 'Journal Subscribers'}</dt>
                    <dd>{counts ? counts.subscribers : '—'}</dd>
                  </div>
                </>
              ) : (
                <>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'সংরক্ষিত ব্রিফ' : 'Saved Briefs'}</dt>
                    <dd>{myBriefs.length}</dd>
                  </div>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'সক্রিয় / জমা দেওয়া' : 'Active / Submitted'}</dt>
                    <dd>{myBriefs.filter((b) => b.status !== 'draft').length}</dd>
                  </div>
                  <div className="studio-kpi-cell">
                    <dt>{isBn ? 'মোট আনুমানিক স্কোপ' : 'Modeled Scope Total'}</dt>
                    <dd>{formatMoney(totalMyEstimate, currency, { roundUsdTo: 50 })}</dd>
                  </div>
                </>
              )}
            </dl>

            {banner && (
              <div
                className={`studio-banner ${banner.tone === 'err' ? 'is-err' : 'is-ok'}`}
                role="status"
                aria-live="polite"
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  className="studio-banner-dismiss"
                  aria-label={isBn ? 'বার্তা বন্ধ করুন' : 'Dismiss notice'}
                  onClick={() => setBanner(null)}
                >
                  ×
                </button>
              </div>
            )}

            {/* Workspace Toolbar */}
            <div className="studio-toolbar">
              <div className="studio-tabs" role="tablist" aria-label="Studio workspace views">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'leads'}
                      className={`studio-tab-btn${activeTab === 'leads' ? ' is-active' : ''}`}
                      onClick={() => setActiveTab('leads')}
                    >
                      {isBn ? 'লিডস ইনবক্স' : 'Leads Inbox'} ({leads.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'queue'}
                      className={`studio-tab-btn${activeTab === 'queue' ? ' is-active' : ''}`}
                      onClick={() => setActiveTab('queue')}
                    >
                      {isBn ? 'ব্রিফ রিভিউ কিউ' : 'Brief Review Queue'} ({adminBriefs.length})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'my-briefs'}
                  className={`studio-tab-btn${activeTab === 'my-briefs' ? ' is-active' : ''}`}
                  onClick={() => setActiveTab('my-briefs')}
                >
                  {isBn ? 'আমার প্রজেক্ট ব্রিফ' : 'My Project Briefs'} ({myBriefs.length})
                </button>
              </div>

              <div className="studio-toolbar-actions">
                {attachedCount > 0 && (
                  <button
                    type="button"
                    className="studio-btn-accent"
                    onClick={() => openNewBrief(true)}
                  >
                    {isBn ? '+ ROI/স্কোপ থেকে ব্রিফ' : '+ Prefill from ROI / Scope'}
                  </button>
                )}
                <button
                  type="button"
                  className="studio-btn-primary"
                  onClick={() => openNewBrief(false)}
                >
                  {isBn ? '+ নতুন ব্রিফ লিখুন' : '+ New Project Brief'}
                </button>
                {isAdmin && onNavigate && (
                  <button
                    type="button"
                    className="studio-btn-ghost"
                    onClick={() => onNavigate('/blog')}
                  >
                    {isBn ? 'জার্নাল সিএমএস ›' : 'Journal CMS ›'}
                  </button>
                )}
              </div>
            </div>

            {/* Brief Composer Drawer */}
            {composerOpen && (
              <form
                className="studio-composer"
                aria-label={editingBriefId ? 'Edit project brief' : 'Create project brief'}
                onSubmit={handleSaveBrief}
                noValidate
              >
                <div className="studio-composer-head">
                  <h2>
                    {editingBriefId
                      ? isBn
                        ? 'প্রজেক্ট ব্রিফ সম্পাদনা করুন'
                        : 'Edit project brief'
                      : isBn
                        ? 'নতুন এক্সিকিউটিভ প্রজেক্ট ব্রিফ'
                        : 'Compose project brief'}
                  </h2>
                  <button
                    type="button"
                    className="studio-btn-ghost"
                    onClick={() => {
                      setComposerOpen(false);
                      setEditingBriefId(null);
                    }}
                  >
                    {isBn ? 'বাতিল ×' : 'Cancel ×'}
                  </button>
                </div>

                <div className="studio-composer-grid">
                  <label className="studio-field">
                    <span>{isBn ? 'প্রতিষ্ঠান বা প্রজেক্টের নাম' : 'Business or team name'}</span>
                    <input
                      type="text"
                      maxLength={100}
                      value={draft.businessName}
                      onChange={(e) => setDraft((d) => ({ ...d, businessName: e.target.value }))}
                      placeholder={isBn ? 'যেমন: Apex Operations Dhaka' : 'e.g. Apex Operations Dhaka'}
                    />
                    {formErrors.businessName && (
                      <small className="studio-field-err">{formErrors.businessName}</small>
                    )}
                  </label>

                  <label className="studio-field">
                    <span>{isBn ? 'WhatsApp বা ইমেইল' : 'WhatsApp or email'}</span>
                    <input
                      type="text"
                      maxLength={120}
                      value={draft.contactChannel}
                      onChange={(e) => setDraft((d) => ({ ...d, contactChannel: e.target.value }))}
                      placeholder="+88017... / team@company.com"
                    />
                    {formErrors.contactChannel && (
                      <small className="studio-field-err">{formErrors.contactChannel}</small>
                    )}
                  </label>

                  <label className="studio-field">
                    <span>{isBn ? 'সার্ভিস ক্যাটাগরি' : 'Service track'}</span>
                    <select
                      value={draft.serviceCategory}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          serviceCategory: e.target.value as ProjectBriefDraftInput['serviceCategory'],
                        }))
                      }
                    >
                      {PROJECT_BRIEF_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="studio-field">
                    <span>{isBn ? 'এনগেজমেন্ট টায়ার' : 'Engagement tier'}</span>
                    <select
                      value={draft.tier}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          tier: e.target.value as ProjectBriefDraftInput['tier'],
                        }))
                      }
                    >
                      {PROJECT_BRIEF_TIERS.map((tier) => (
                        <option key={tier} value={tier}>
                          {tier}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="studio-field">
                    <span>{isBn ? 'আনুমানিক বাজেট (৳ BDT)' : 'Estimated scope (৳ BDT)'}</span>
                    <input
                      type="number"
                      min={0}
                      max={5000000}
                      step={5000}
                      value={draft.estimatedBdt}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, estimatedBdt: Number(e.target.value) || 0 }))
                      }
                    />
                  </label>

                  <label className="studio-field">
                    <span>{isBn ? 'অবস্থা' : 'Submission state'}</span>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          status: e.target.value === 'draft' ? 'draft' : 'submitted',
                        }))
                      }
                    >
                      <option value="submitted">
                        {isBn ? 'স্টুডিও রিভিউতে জমা দিন (Submitted)' : 'Submit for studio review'}
                      </option>
                      <option value="draft">
                        {isBn ? 'ব্যক্তিগত খসড়া (Draft)' : 'Save as private draft'}
                      </option>
                    </select>
                  </label>
                </div>

                <label className="studio-field studio-field-full">
                  <span>{isBn ? 'প্রজেক্টের লক্ষ্য, সিস্টেম ও সময়সীমা' : 'Scope, workflows & target timeline'}</span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={draft.requirements}
                    onChange={(e) => setDraft((d) => ({ ...d, requirements: e.target.value }))}
                    placeholder={
                      isBn
                        ? 'আপনি কোন সমস্যা সমাধান করতে চান, কোন টুল বা ডেটাবেস যুক্ত হবে এবং কবে লাইভ হতে চান...'
                        : 'Describe the manual workflows, existing systems, and target launch window...'
                    }
                  />
                  {formErrors.requirements && (
                    <small className="studio-field-err">{formErrors.requirements}</small>
                  )}
                </label>

                <div className="studio-composer-actions">
                  <button type="submit" className="studio-btn-primary" disabled={savingBrief}>
                    {savingBrief
                      ? isBn
                        ? 'সংরক্ষণ হচ্ছে…'
                        : 'Saving…'
                      : editingBriefId
                        ? isBn
                          ? 'পরিবর্তন সংরক্ষণ করুন'
                          : 'Save changes'
                        : isBn
                          ? 'Firestore-এ সংরক্ষণ করুন'
                          : 'Save brief to Firestore'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 1: ADMIN LEADS INBOX */}
            {isAdmin && activeTab === 'leads' && (
              <div className="studio-panel">
                <div className="studio-filter-bar">
                  <input
                    type="search"
                    className="studio-search"
                    placeholder={isBn ? 'নাম, কনট্যাক্ট বা প্রজেক্ট খুঁজুন…' : 'Search leads by name, contact, or need…'}
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                  />
                  <div
                    className="studio-seg-filter"
                    role="group"
                    aria-label={isBn ? 'ভাষা ফিল্টার' : 'Language filter'}
                  >
                    {(['all', 'en', 'bn'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={leadLangFilter === code}
                        className={leadLangFilter === code ? 'is-active' : undefined}
                        onClick={() => setLeadLangFilter(code)}
                      >
                        {code === 'all' ? (isBn ? 'সব' : 'ALL') : code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="studio-btn-ghost"
                    disabled={leadsLoading}
                    onClick={() => void loadAdminWorkspace()}
                  >
                    {leadsLoading
                      ? isBn
                        ? 'রিফ্রেশ হচ্ছে…'
                        : 'Refreshing…'
                      : isBn
                        ? 'রিফ্রেশ'
                        : 'Refresh'}
                  </button>
                </div>

                {leadsLoading && leads.length === 0 ? (
                  <p className="studio-empty">
                    {isBn
                      ? 'Firestore থেকে ক্লায়েন্ট লিড লোড হচ্ছে…'
                      : 'Loading client leads from Firestore…'}
                  </p>
                ) : visibleLeads.length === 0 ? (
                  <p className="studio-empty">
                    {leads.length === 0
                      ? isBn
                        ? 'এখনো কোনো ক্লায়েন্ট লিড জমা পড়েনি। /contact ও অ্যাসিস্ট্যান্ট থেকে আসা এনকোয়ারি এখানে দেখা যাবে।'
                        : 'No inbound leads collected yet. Enquiries from /contact and the site assistant appear here.'
                      : isBn
                        ? 'আপনার ফিল্টারের সাথে কোনো লিড মেলেনি।'
                        : 'No leads match your current filter.'}
                  </p>
                ) : (
                  <ul className="studio-record-list" role="list">
                    {visibleLeads.map((lead) => {
                      const reply = buildLeadReplyLink(lead.contact);
                      const isConfirming =
                        pendingConfirm?.kind === 'lead' && pendingConfirm.id === lead.id;
                      return (
                        <li key={lead.id} className="studio-record-row">
                          <div className="studio-record-main">
                            <div className="studio-record-meta">
                              <strong>{lead.name}</strong>
                              <span aria-hidden="true">·</span>
                              <span className="studio-mono">{lead.contact}</span>
                              {lead.packageName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="studio-meta-accent">{lead.packageName}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="studio-mono">{lead.lang.toUpperCase()}</span>
                            </div>
                            <p className="studio-record-body">{lead.need}</p>
                            <time className="studio-record-time" dateTime={lead.createdAt}>
                              {lead.createdAt.slice(0, 16).replace('T', ' ')} UTC
                            </time>
                          </div>
                          <div className="studio-record-actions">
                            {reply && (
                              <a
                                className="studio-btn-ghost"
                                href={reply.href}
                                target={reply.kind === 'email' ? undefined : '_blank'}
                                rel={reply.kind === 'email' ? undefined : 'noopener noreferrer'}
                              >
                                {reply.kind === 'email'
                                  ? isBn
                                    ? 'ইমেইল ›'
                                    : 'Email ›'
                                  : 'WhatsApp ›'}
                              </a>
                            )}
                            {isConfirming ? (
                              <>
                                <button
                                  type="button"
                                  className="studio-btn-danger is-confirm"
                                  onClick={() => void handleArchiveLead(lead.id)}
                                >
                                  {isBn ? 'নিশ্চিত আর্কাইভ' : 'Confirm archive'}
                                </button>
                                <button
                                  type="button"
                                  className="studio-btn-ghost"
                                  onClick={() => setPendingConfirm(null)}
                                >
                                  {isBn ? 'বাতিল' : 'Cancel'}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="studio-btn-danger"
                                onClick={() => setPendingConfirm({ kind: 'lead', id: lead.id })}
                              >
                                {isBn ? 'আর্কাইভ' : 'Archive'}
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {hasMoreLeads && (
                  <div className="studio-load-more">
                    <button
                      type="button"
                      className="studio-btn-ghost"
                      disabled={loadingMoreLeads}
                      onClick={() => void handleLoadMoreLeads()}
                    >
                      {loadingMoreLeads
                        ? isBn
                          ? 'আরও লিড লোড হচ্ছে…'
                          : 'Loading more leads…'
                        : isBn
                          ? 'আরও লিড দেখুন'
                          : 'Load more leads'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ADMIN BRIEF REVIEW QUEUE */}
            {isAdmin && activeTab === 'queue' && (
              <div className="studio-panel">
                <div className="studio-filter-bar">
                  <input
                    type="search"
                    className="studio-search"
                    placeholder={
                      isBn
                        ? 'প্রতিষ্ঠান, ক্যাটাগরি বা বিবরণ দিয়ে ব্রিফ খুঁজুন…'
                        : 'Filter submitted briefs by company, category, or requirement…'
                    }
                    value={briefSearch}
                    onChange={(e) => setBriefSearch(e.target.value)}
                  />
                  <div
                    className="studio-seg-filter"
                    role="group"
                    aria-label={isBn ? 'স্ট্যাটাস ফিল্টার' : 'Status filter'}
                  >
                    {(['all', ...ADMIN_REVIEW_STATUSES] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={briefStatusFilter === st}
                        className={briefStatusFilter === st ? 'is-active' : undefined}
                        onClick={() => setBriefStatusFilter(st)}
                      >
                        {st === 'all'
                          ? isBn
                            ? 'সব'
                            : 'All'
                          : getBriefStatusMeta(st, lang).label}
                      </button>
                    ))}
                  </div>
                </div>

                {adminBriefsLoading && adminBriefs.length === 0 ? (
                  <p className="studio-empty">
                    {isBn ? 'জমা দেওয়া ব্রিফ লোড হচ্ছে…' : 'Loading submitted client briefs…'}
                  </p>
                ) : visibleAdminBriefs.length === 0 ? (
                  <p className="studio-empty">
                    {isBn
                      ? 'রিভিউ কিউতে এখনো কোনো জমা দেওয়া ব্রিফ নেই। ক্লায়েন্ট খসড়া ব্রিফ জমা না দেওয়া পর্যন্ত ব্যক্তিগত থাকে।'
                      : 'No submitted briefs in the review queue yet. Client drafts remain private until submitted.'}
                  </p>
                ) : (
                  <ul className="studio-record-list" role="list">
                    {visibleAdminBriefs.map((brief) => {
                      const statusMeta = getBriefStatusMeta(brief.status, lang);
                      const reply = buildLeadReplyLink(brief.contactChannel);
                      return (
                        <li key={brief.id} className="studio-record-row">
                          <div className="studio-record-main">
                            <div className="studio-record-meta">
                              <strong>{brief.businessName}</strong>
                              <span aria-hidden="true">·</span>
                              <span>{brief.serviceCategory}</span>
                              <span aria-hidden="true">·</span>
                              <span className="studio-mono">{brief.tier}</span>
                              <span aria-hidden="true">·</span>
                              <span className="studio-meta-accent studio-mono">
                                {formatMoney(brief.estimatedBdt, currency, { roundUsdTo: 50 })}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={`studio-status-tag tone-${statusMeta.tone}`}>
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="studio-record-body">{brief.requirements}</p>
                            <div className="studio-record-foot-meta">
                              <span className="studio-mono">{brief.contactChannel}</span>
                              <span aria-hidden="true">·</span>
                              <time dateTime={brief.updatedAt}>
                                {isBn ? 'আপডেট ' : 'Updated '}
                                {brief.updatedAt.slice(0, 16).replace('T', ' ')} UTC
                              </time>
                            </div>
                          </div>
                          <div className="studio-record-actions">
                            <label className="studio-status-select-wrap">
                              <span className="sr-only">
                                {isBn ? 'ব্রিফের স্ট্যাটাস পরিবর্তন করুন' : 'Update brief status'}
                              </span>
                              <select
                                value={brief.status}
                                disabled={updatingStatusId === brief.id}
                                onChange={(e) =>
                                  void handleAdminStatusChange(
                                    brief,
                                    e.target.value as Exclude<ProjectBriefStatus, 'draft'>,
                                  )
                                }
                              >
                                {ADMIN_REVIEW_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {getBriefStatusMeta(st, lang).label}
                                  </option>
                                ))}
                              </select>
                            </label>
                            {reply && (
                              <a
                                className="studio-btn-ghost"
                                href={reply.href}
                                target={reply.kind === 'email' ? undefined : '_blank'}
                                rel={reply.kind === 'email' ? undefined : 'noopener noreferrer'}
                              >
                                {reply.kind === 'email'
                                  ? isBn
                                    ? 'ইমেইল ›'
                                    : 'Email ›'
                                  : 'WhatsApp ›'}
                              </a>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* TAB 3: MY PROJECT BRIEFS (CLIENT & ADMIN OWN BRIEFS) */}
            {activeTab === 'my-briefs' && (
              <div className="studio-panel">
                {myBriefsLoading && myBriefs.length === 0 ? (
                  <p className="studio-empty">
                    {isBn ? 'আপনার ব্রিফ লোড হচ্ছে…' : 'Loading your project briefs…'}
                  </p>
                ) : visibleMyBriefs.length === 0 ? (
                  <div className="studio-empty-state">
                    <p>
                      {isBn
                        ? 'এখনো কোনো প্রজেক্ট ব্রিফ সংরক্ষিত নেই। নতুন ব্রিফ লিখুন অথবা AI ROI ক্যালকুলেটর থেকে এক্সিকিউটিভ ব্রিফ সেভ করুন।'
                        : 'No saved project briefs yet. Compose a scoped brief or generate one from the AI ROI Calculator or Scope Builder.'}
                    </p>
                    <button
                      type="button"
                      className="studio-btn-primary"
                      onClick={() => openNewBrief(attachedCount > 0)}
                    >
                      {isBn ? '+ প্রথম প্রজেক্ট ব্রিফ তৈরি করুন' : '+ Create first project brief'}
                    </button>
                  </div>
                ) : (
                  <ul className="studio-record-list" role="list">
                    {visibleMyBriefs.map((brief) => {
                      const statusMeta = getBriefStatusMeta(brief.status, lang);
                      return (
                        <li key={brief.id} className="studio-record-row">
                          <div className="studio-record-main">
                            <div className="studio-record-meta">
                              <strong>{brief.businessName}</strong>
                              <span aria-hidden="true">·</span>
                              <span>{brief.serviceCategory}</span>
                              <span aria-hidden="true">·</span>
                              <span className="studio-mono">{brief.tier}</span>
                              <span aria-hidden="true">·</span>
                              <span className="studio-meta-accent studio-mono">
                                {formatMoney(brief.estimatedBdt, currency, { roundUsdTo: 50 })}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={`studio-status-tag tone-${statusMeta.tone}`}>
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="studio-record-body">{brief.requirements}</p>
                            <div className="studio-record-foot-meta">
                              <span className="studio-mono">{brief.contactChannel}</span>
                              <span aria-hidden="true">·</span>
                              <time dateTime={brief.updatedAt}>
                                {brief.updatedAt.slice(0, 16).replace('T', ' ')} UTC
                              </time>
                            </div>
                          </div>
                          <div className="studio-record-actions">
                            {brief.status !== 'approved' && (
                              <button
                                type="button"
                                className="studio-btn-ghost"
                                onClick={() => openEditBrief(brief)}
                              >
                                {isBn ? 'সম্পাদনা' : 'Edit'}
                              </button>
                            )}
                            {pendingConfirm?.kind === 'brief' && pendingConfirm.id === brief.id ? (
                              <>
                                <button
                                  type="button"
                                  className="studio-btn-danger is-confirm"
                                  onClick={() => void handleDeleteBrief(brief.id)}
                                >
                                  {isBn ? 'নিশ্চিত মুছুন' : 'Confirm delete'}
                                </button>
                                <button
                                  type="button"
                                  className="studio-btn-ghost"
                                  onClick={() => setPendingConfirm(null)}
                                >
                                  {isBn ? 'বাতিল' : 'Cancel'}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="studio-btn-danger"
                                onClick={() => setPendingConfirm({ kind: 'brief', id: brief.id })}
                              >
                                {isBn ? 'মুছুন' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
