import { firebaseEnabled } from './lib/cloudSettings';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AssistantLauncher } from './components/assistant/AssistantLauncher';
import { CurrencyProvider } from './components/CurrencyProvider';
import { isConstrainedDevice, readOverride } from './components/experience/quality';
import { measureSections } from './components/experience/useNarrativeTracking';
import { FaqSection } from './components/FaqSection';
import { FirebaseProvider } from './components/FirebaseProvider';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { RetailOrder } from './components/RetailOrder';
import { Hero } from './components/Hero';
import { HomeOverview } from './components/HomeOverview';
import { HowItWorksTimeline } from './components/HowItWorksTimeline';
import { LanguageProvider, useContent, useLang } from './components/LanguageProvider';
import { LivingFlow } from './components/LivingFlow';
import { MethodSection } from './components/MethodSection';
import { NarrativeRail } from './components/NarrativeRail';
import { Reveal } from './components/Reveal';
import { ShiftSection } from './components/ShiftSection';
import { StickyWhatsApp } from './components/StickyWhatsApp';
import { StudioAtmosphere } from './components/StudioAtmosphere';
import { whatsappLink } from './content/types';
import { getPageTitle, parseRoute, type AppRoute, type ParsedRoute } from './utils/siteLogic';

const loadAbout = () => import('./components/About');
const loadBlog = () => import('./components/BlogSection');
const loadContact = () => import('./components/Contact');
const loadExperience = () => import('./components/experience/Experience');
const loadServices = () => import('./components/FeatureGrid');
const loadPricing = () => import('./components/PricingSection');
const loadWork = () => import('./components/WorkSection');
const loadVerba = () => import('./components/VerbaPage');
const loadStudio = () => import('./components/StudioDashboard');
const loadNotFound = () => import('./components/NotFound');

const About = lazy(() => loadAbout().then((m) => ({ default: m.About })));
const BlogSection = lazy(() => loadBlog().then((m) => ({ default: m.BlogSection })));
const Contact = lazy(() => loadContact().then((m) => ({ default: m.Contact })));
const Experience = lazy(() => loadExperience().then((m) => ({ default: m.Experience })));
const ServicesDetailPage = lazy(() =>
  loadServices().then((m) => ({ default: m.ServicesDetailPage })),
);
const PricingSection = lazy(() => loadPricing().then((m) => ({ default: m.PricingSection })));
const WorkSection = lazy(() => loadWork().then((m) => ({ default: m.WorkSection })));
const WorkCaseDetail = lazy(() => loadWork().then((m) => ({ default: m.WorkCaseDetail })));
const VerbaPage = lazy(() => loadVerba().then((m) => ({ default: m.VerbaPage })));
const StudioDashboard = lazy(() => loadStudio().then((m) => ({ default: m.StudioDashboard })));
const NotFound = lazy(() => loadNotFound().then((m) => ({ default: m.NotFound })));

const ROUTE_PREFETCHERS: Partial<Record<AppRoute, () => Promise<unknown>>> = {
  '/about': loadAbout,
  '/blog': loadBlog,
  '/contact': loadContact,
  '/services': loadServices,
  '/pricing': loadPricing,
  '/work': loadWork,
  '/verba': loadVerba,
};

const prefetchedRoutes = new Set<AppRoute>();

function prefetchRoute(href: string) {
  if (!href || href.startsWith('#') || href.startsWith('/#')) return;
  const parsed = parseRoute(href);
  if (prefetchedRoutes.has(parsed.route)) return;
  const loader = ROUTE_PREFETCHERS[parsed.route];
  if (!loader) return;
  prefetchedRoutes.add(parsed.route);
  void loader().catch(() => {
    prefetchedRoutes.delete(parsed.route);
  });
}

function RouteFallback() {
  return <div className="route-loading-spacer" aria-hidden="true" />;
}

const HASH_TO_ROUTE: Record<string, { route: AppRoute; scrollId?: string }> = {
  top: { route: '/' },
  method: { route: '/', scrollId: 'method' },
  shift: { route: '/', scrollId: 'shift' },
  flow: { route: '/', scrollId: 'flow' },
  how: { route: '/', scrollId: 'how' },
  'studio-overview': { route: '/', scrollId: 'studio-overview' },
  'dhaka-studio-proof': { route: '/', scrollId: 'dhaka-studio-proof' },
  faq: { route: '/', scrollId: 'faq' },
  services: { route: '/services' },
  work: { route: '/work' },
  verba: { route: '/verba' },
  pricing: { route: '/pricing' },
  blog: { route: '/blog' },
  about: { route: '/about' },
  contact: { route: '/contact' },
  studio: { route: '/studio' },
};

function canRunWebGLExperience(): boolean {
  if (typeof window === 'undefined') return false;
  const override = readOverride();
  if (override === 'fallback') return false;
  if (override) return true;
  return !isConstrainedDevice();
}

function Shell() {
  const content = useContent();
  const { lang } = useLang();
  const [location, setLocation] = useState<ParsedRoute>(() =>
    typeof window !== 'undefined'
      ? parseRoute(window.location.pathname)
      : { route: '/', workSlug: null },
  );
  const [experienceCapable] = useState<boolean>(() => canRunWebGLExperience());

  const { route, workSlug } = location;
  const isAmbientExperience = route !== '/' && route !== '/approach';
  const showExperience = experienceCapable && route !== '/studio';

  useEffect(() => {
    document.title = getPageTitle(route, workSlug);
  }, [route, workSlug]);

  // Enforce noindex on /studio (and /404) on client-side navigation as well as static/server HTML
  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (route === '/studio' || route === '/404') {
      const contentValue = route === '/studio' ? 'noindex, nofollow' : 'noindex, follow';
      if (existing) {
        existing.setAttribute('content', contentValue);
      } else {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'robots');
        meta.setAttribute('content', contentValue);
        meta.dataset.managedRobots = 'true';
        document.head.appendChild(meta);
      }
    } else if (existing?.dataset.managedRobots === 'true') {
      existing.remove();
    }
  }, [route]);

  // Reset fallback experience attributes whenever Experience is not mounted on the active route
  useEffect(() => {
    if (!showExperience) {
      document.documentElement.dataset.experience = 'fallback';
      document.documentElement.classList.add('nogl');
    }
  }, [showExperience]);

  useEffect(() => {
    let timer = 0;
    const onPopState = () => {
      setLocation(parseRoute(window.location.pathname));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => measureSections(), 60);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      if (href.startsWith('#') || href.startsWith('/#')) {
        const targetId = href.replace(/^\/?#/, '');
        const mapped = HASH_TO_ROUTE[targetId];
        if (mapped) {
          if (route !== mapped.route || workSlug !== null) {
            window.history.pushState(null, '', mapped.route);
            setLocation({ route: mapped.route, workSlug: null });
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            if (mapped.scrollId) {
              window.setTimeout(() => {
                document.getElementById(mapped.scrollId!)?.scrollIntoView({ behavior: 'smooth' });
                measureSections();
              }, 90);
            } else {
              window.setTimeout(() => measureSections(), 80);
            }
          } else if (mapped.scrollId) {
            document.getElementById(mapped.scrollId)?.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          return;
        }
      }

      const [cleanPath, hashPart] = href.split('#');
      const next = parseRoute(cleanPath || '/');
      const nextPath = next.workSlug ? `/work/${next.workSlug}` : next.route;

      if (next.route === route && next.workSlug === workSlug) {
        if (hashPart) {
          document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      window.history.pushState(null, '', hashPart ? `${nextPath}#${hashPart}` : nextPath);
      setLocation(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      window.setTimeout(() => {
        if (hashPart) {
          document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
        }
        measureSections();
      }, 90);
    },
    [route, workSlug],
  );

  const isStandalone = route !== '/';
  const pageKey = workSlug ? `work-${workSlug}` : route;

  return (
    <div data-lang={lang} className={`site-shell${isStandalone ? ' standalone-route' : ''}`}>
      <a href="#main" className="skip-link">
        {content.header.skip}
      </a>
      <Header
        currentRoute={route}
        onNavigate={navigate}
        onPrefetch={prefetchRoute}
      />
      <StudioAtmosphere showAmbientStars={route !== '/studio'} />
      {(route === '/' || route === '/approach') && (
        <NarrativeRail mode={route === '/' ? 'home' : 'approach'} />
      )}
      {showExperience && (
        <Suspense fallback={null}>
          <Experience ambient={isAmbientExperience} />
        </Suspense>
      )}

      <main id="main" tabIndex={-1} className={isStandalone ? 'subpage-main' : undefined}>
        {route === '/' && (
          <div key="home" className="home-narrative route-panel">
            <Hero onNavigate={navigate} />
            <RetailOrder />
            <Reveal>
              <MethodSection />
            </Reveal>
            <Reveal>
              <ShiftSection onNavigate={navigate} />
            </Reveal>
            <Reveal>
              <LivingFlow />
            </Reveal>
            <Reveal>
              <HowItWorksTimeline />
            </Reveal>
            <Reveal>
              <HomeOverview onNavigate={navigate} onPrefetch={prefetchRoute} />
            </Reveal>
            <Reveal>
              <FaqSection onNavigate={navigate} markerIndex="007" />
            </Reveal>
          </div>
        )}

        {route === '/approach' && (
          <div key="approach" className="route-panel">
            <MethodSection isPageHeading />
            <Reveal>
              <ShiftSection onNavigate={navigate} />
            </Reveal>
            <Reveal>
              <LivingFlow />
            </Reveal>
            <Reveal>
              <HowItWorksTimeline />
            </Reveal>
            <section
              className="approach-paper-wrap"
              aria-label={lang === 'bn' ? 'আর্কিটেকচারাল প্রতিশ্রুতি' : 'Architectural commitments'}
            >
              <div className="subpage-paper-band approach-paper-band" data-surface="paper">
                <div className="subpage-paper-inner">
                  <div className="subpage-paper-head">
                    <div>
                      <p className="eyebrow">
                        {lang === 'bn'
                          ? 'হ্যান্ডওভার ও মালিকানার মানদণ্ড'
                          : 'Handoff & Ownership Standards'}
                      </p>
                      <h2>
                        {lang === 'bn'
                          ? 'আমরা যা তৈরি করি, তা আপনার নিজস্ব সিস্টেম হিসেবেই স্থায়ী হয়।'
                          : 'Systems engineered to stay legible long after sprint zero.'}
                      </h2>
                    </div>
                    <div className="subpage-paper-actions">
                      <a
                        href="/contact"
                        className="primary-cta"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/contact');
                        }}
                      >
                        {lang === 'bn' ? 'প্রজেক্ট নিয়ে কথা বলুন' : 'Discuss a system'}
                      </a>
                      <a
                        href="/services"
                        className="paper-link"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/services');
                        }}
                      >
                        {lang === 'bn' ? 'সেবাসমূহ দেখুন' : 'Explore services'}{' '}
                        <span aria-hidden="true">›</span>
                      </a>
                    </div>
                  </div>
                  <dl className="subpage-paper-ledger">
                    <div>
                      <dt>
                        {lang === 'bn'
                          ? '০১ · হিউম্যান-ইন-দ্য-লুপ গেট'
                          : '01 · Human-in-the-Loop Gates'}
                      </dt>
                      <dd>
                        {lang === 'bn'
                          ? 'অর্থ ও গ্রাহকের বিষয়ে কে অনুমোদন দেবেন তা ঠিক করুন।'
                          : 'Choose who approves actions involving payments or customer messages.'}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {lang === 'bn'
                          ? '০২ · আপনার নিজস্ব রিপো ও ক্লাউড'
                          : '02 · Account access'}
                      </dt>
                      <dd>
                        {lang === 'bn'
                          ? 'চুক্তিতে কোড ও ক্লাউডের অ্যাক্সেস নির্দিষ্ট করুন।'
                          : 'Specify who controls the source code and cloud accounts in writing.'}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        {lang === 'bn'
                          ? '০৩ · কাজ যাচাই'
                          : '03 · Review sessions'}
                      </dt>
                      <dd>
                        {lang === 'bn'
                          ? 'ব্যবহারকারীর সঙ্গে নমুনা রেকর্ড দিয়ে কাজ যাচাই করুন।'
                          : 'Try a representative task with the people who will use the software.'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>
          </div>
        )}

        {route === '/services' && (
          <div key="services" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <ServicesDetailPage onNavigate={navigate} />
            </Suspense>
          </div>
        )}

        {route === '/work' && (
          <div key={pageKey} className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              {workSlug ? (
                <WorkCaseDetail slug={workSlug} onNavigate={navigate} />
              ) : (
                <WorkSection isPageHeading onNavigate={navigate} />
              )}
            </Suspense>
          </div>
        )}

        {route === '/verba' && (
          <div key="verba" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <VerbaPage onNavigate={navigate} />
            </Suspense>
          </div>
        )}

        {route === '/pricing' && (
          <div key="pricing" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <PricingSection isPageHeading />
            </Suspense>
            <FaqSection onNavigate={navigate} markerIndex="faq" />
          </div>
        )}

        {route === '/blog' && (
          <div key="blog" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <BlogSection isPageHeading onNavigate={navigate} />
            </Suspense>
          </div>
        )}

        {route === '/contact' && (
          <div key="contact" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <Contact isPageHeading />
            </Suspense>
          </div>
        )}

        {route === '/about' && (
          <div key="about" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <About isPageHeading onNavigate={navigate} />
            </Suspense>
          </div>
        )}

        {route === '/studio' && (
          <div key="studio" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
               {firebaseEnabled ? <StudioDashboard onNavigate={navigate} /> :
                <div className="section-shell"><h1>Studio access is disabled for this build.</h1><a href="/">Home</a></div>}
            </Suspense>
          </div>
        )}

        {route === '/404' && (
          <div key="not-found" className="route-panel">
            <Suspense fallback={<RouteFallback />}>
              <NotFound onNavigate={navigate} />
            </Suspense>
          </div>
        )}
      </main>

      <Footer onNavigate={navigate} onPrefetch={prefetchRoute} />
      <StickyWhatsApp
        href={content.hero.whatsappLink}
        label={content.hero.primaryCta}
        lang={lang}
        currentRoute={route}
      />
      <AssistantLauncher
        copy={content.assistant}
        whatsapp={whatsappLink}
        email={content.contact.email}
        calcomUrl={import.meta.env.VITE_CALCOM_URL?.trim() || undefined}
      />
    </div>
  );
}

export function App() {
  return (
    <FirebaseProvider>
      <LanguageProvider>
        <CurrencyProvider>
          <Shell />
        </CurrencyProvider>
      </LanguageProvider>
    </FirebaseProvider>
  );
}

export default App;
