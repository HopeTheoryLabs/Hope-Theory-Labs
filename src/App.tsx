import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react';
import { AiRoiCalculator } from './components/AiRoiCalculator';
import { AiWorkflowSandbox } from './components/AiWorkflowSandbox';
import { AssistantLauncher } from './components/assistant/AssistantLauncher';
import { BriefContextProvider } from './components/BriefContextProvider';
import { CurrencyProvider, useCurrency } from './components/CurrencyProvider';
import { Experience } from './components/experience/Experience';
import { measureSections } from './components/experience/useNarrativeTracking';
import { FaqSection } from './components/FaqSection';
import { FirebaseProvider } from './components/FirebaseProvider';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HomeOverview } from './components/HomeOverview';
import { HowItWorksTimeline } from './components/HowItWorksTimeline';
import { LanguageProvider, useContent, useLang } from './components/LanguageProvider';
import { LivingFlow } from './components/LivingFlow';
import { MagneticCursor } from './components/MagneticCursor';
import { MethodSection } from './components/MethodSection';
import { NarrativeRail } from './components/NarrativeRail';
import { Reveal } from './components/Reveal';
import { ShiftSection } from './components/ShiftSection';
import { StickyWhatsApp } from './components/StickyWhatsApp';
import { StudioAtmosphere } from './components/StudioAtmosphere';
import { whatsappLink } from './content/types';
import { shouldTriggerPaletteShortcut } from './utils/commandPalette';
import { getPageTitle, parseRoute, type AppRoute, type ParsedRoute } from './utils/siteLogic';
import { installGlobalUiAudio, toggleUiAudioMuted } from './utils/uiAudio';

const loadAbout = () => import('./components/About');
const loadBlog = () => import('./components/BlogSection');
const loadCommandPalette = () => import('./components/CommandPalette');
const loadContact = () => import('./components/Contact');
const loadServices = () => import('./components/FeatureGrid');
const loadPricing = () => import('./components/PricingSection');
const loadScopeBuilder = () => import('./components/ProjectScopeBuilder');
const loadWork = () => import('./components/WorkSection');
const loadNotFound = () => import('./components/NotFound');

const About = lazy(() => loadAbout().then((m) => ({ default: m.About })));
const BlogSection = lazy(() => loadBlog().then((m) => ({ default: m.BlogSection })));
const CommandPalette = lazy(() =>
  loadCommandPalette().then((m) => ({ default: m.CommandPalette })),
);
const Contact = lazy(() => loadContact().then((m) => ({ default: m.Contact })));
const ServicesDetailPage = lazy(() =>
  loadServices().then((m) => ({ default: m.ServicesDetailPage })),
);
const PricingSection = lazy(() => loadPricing().then((m) => ({ default: m.PricingSection })));
const ProjectScopeBuilder = lazy(() =>
  loadScopeBuilder().then((m) => ({ default: m.ProjectScopeBuilder })),
);
const WorkSection = lazy(() => loadWork().then((m) => ({ default: m.WorkSection })));
const WorkCaseDetail = lazy(() => loadWork().then((m) => ({ default: m.WorkCaseDetail })));
const NotFound = lazy(() => loadNotFound().then((m) => ({ default: m.NotFound })));

const ROUTE_PREFETCHERS: Partial<Record<AppRoute, () => Promise<unknown>>> = {
  '/about': loadAbout,
  '/blog': loadBlog,
  '/contact': loadContact,
  '/services': loadServices,
  '/pricing': () => Promise.all([loadPricing(), loadScopeBuilder()]),
  '/work': loadWork,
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
  method: { route: '/approach', scrollId: 'method' },
  shift: { route: '/approach', scrollId: 'shift' },
  flow: { route: '/', scrollId: 'flow' },
  how: { route: '/', scrollId: 'how' },
  'studio-overview': { route: '/', scrollId: 'studio-overview' },
  'dhaka-studio-proof': { route: '/', scrollId: 'dhaka-studio-proof' },
  'workflow-sandbox': { route: '/', scrollId: 'workflow-sandbox' },
  'roi-calculator': { route: '/', scrollId: 'roi-calculator' },
  'scope-builder': { route: '/pricing', scrollId: 'scope-builder' },
  faq: { route: '/', scrollId: 'faq' },
  services: { route: '/services' },
  work: { route: '/work' },
  pricing: { route: '/pricing' },
  blog: { route: '/blog' },
  about: { route: '/about' },
  contact: { route: '/contact' },
};

function Shell() {
  const content = useContent();
  const { lang, setLang } = useLang();
  const { toggleCurrency } = useCurrency();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  const [location, setLocation] = useState<ParsedRoute>(() =>
    typeof window !== 'undefined'
      ? parseRoute(window.location.pathname)
      : { route: '/', workSlug: null },
  );

  const { route, workSlug } = location;

  const openPalette = useCallback(() => {
    setPaletteMounted(true);
    setPaletteOpen(true);
  }, []);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        shouldTriggerPaletteShortcut({
          key: e.key,
          metaKey: e.metaKey,
          ctrlKey: e.ctrlKey,
          altKey: e.altKey,
          targetTag: target?.tagName,
          isContentEditable: Boolean(target?.isContentEditable),
        })
      ) {
        e.preventDefault();
        setPaletteMounted(true);
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  useEffect(() => installGlobalUiAudio(), []);

  useEffect(() => {
    document.title = getPageTitle(route, workSlug);
  }, [route, workSlug]);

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
        onOpenPalette={openPalette}
      />
      <StudioAtmosphere />
      <MagneticCursor />
      {(route === '/' || route === '/approach') && (
        <NarrativeRail mode={route === '/' ? 'home' : 'approach'} />
      )}
      <Experience />

      <main id="main" tabIndex={-1} className={isStandalone ? 'subpage-main' : undefined}>
        <LayoutGroup>
          <AnimatePresence mode="wait">
            {route === '/' && (
              <motion.div
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="home-narrative"
              >
                <Hero onNavigate={navigate} />
                <Reveal>
                  <HomeOverview onNavigate={navigate} onPrefetch={prefetchRoute} />
                </Reveal>
                <Reveal>
                  <LivingFlow />
                </Reveal>
                <Reveal>
                  <HowItWorksTimeline />
                </Reveal>
                <Reveal>
                  <AiWorkflowSandbox onNavigate={navigate} markerIndex="005" />
                </Reveal>
                <Reveal>
                  <AiRoiCalculator onNavigate={navigate} markerIndex="006" />
                </Reveal>
                <Reveal>
                  <FaqSection onNavigate={navigate} markerIndex="007" />
                </Reveal>
              </motion.div>
            )}

            {route === '/approach' && (
              <motion.div
                key="approach"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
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
              </motion.div>
            )}

            {route === '/services' && (
              <motion.div
                key="services"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <Suspense fallback={<RouteFallback />}>
                  <ServicesDetailPage onNavigate={navigate} />
                </Suspense>
                <AiWorkflowSandbox onNavigate={navigate} markerIndex="sandbox" />
                <AiRoiCalculator onNavigate={navigate} markerIndex="roi" />
              </motion.div>
            )}

          {route === '/work' && (
            <motion.div
              key={pageKey}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                {workSlug ? (
                  <WorkCaseDetail slug={workSlug} onNavigate={navigate} />
                ) : (
                  <WorkSection isPageHeading onNavigate={navigate} />
                )}
              </Suspense>
            </motion.div>
          )}

          {route === '/pricing' && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                <PricingSection isPageHeading />
                <ProjectScopeBuilder onNavigate={navigate} markerIndex="scope" />
              </Suspense>
              <AiRoiCalculator onNavigate={navigate} markerIndex="roi" />
              <FaqSection onNavigate={navigate} markerIndex="faq" />
            </motion.div>
          )}

          {route === '/blog' && (
            <motion.div
              key="blog"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                <BlogSection isPageHeading onNavigate={navigate} />
              </Suspense>
            </motion.div>
          )}

          {route === '/contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                <Contact isPageHeading />
              </Suspense>
            </motion.div>
          )}

          {route === '/about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                <About isPageHeading onNavigate={navigate} />
              </Suspense>
            </motion.div>
          )}

          {route === '/404' && (
            <motion.div
              key="not-found"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteFallback />}>
                <NotFound onNavigate={navigate} />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
        </LayoutGroup>
      </main>

      <Footer onNavigate={navigate} onPrefetch={prefetchRoute} onOpenPalette={openPalette} />
      <StickyWhatsApp href={content.hero.whatsappLink} label={content.hero.primaryCta} lang={lang} />
      <AssistantLauncher
        copy={content.assistant}
        whatsapp={whatsappLink}
        email={content.contact.email}
        calcomUrl={import.meta.env.VITE_CALCOM_URL?.trim() || undefined}
      />
      {paletteMounted && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            onNavigate={navigate}
            onToggleLanguage={() => setLang(lang === 'en' ? 'bn' : 'en')}
            onToggleCurrency={toggleCurrency}
            onToggleSound={() => toggleUiAudioMuted()}
          />
        </Suspense>
      )}
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FirebaseProvider>
        <LanguageProvider>
          <CurrencyProvider>
            <BriefContextProvider>
              <Shell />
            </BriefContextProvider>
          </CurrencyProvider>
        </LanguageProvider>
      </FirebaseProvider>
    </MotionConfig>
  );
}

export default App;
