import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { About } from './components/About';
import { AiRoiCalculator } from './components/AiRoiCalculator';
import { AssistantLauncher } from './components/assistant/AssistantLauncher';
import { BlogSection } from './components/BlogSection';
import { Contact } from './components/Contact';
import { Experience } from './components/experience/Experience';
import { measureSections } from './components/experience/useNarrativeTracking';
import { FaqSection } from './components/FaqSection';
import { ServicesDetailPage } from './components/FeatureGrid';
import { FirebaseProvider } from './components/FirebaseProvider';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HomeOverview } from './components/HomeOverview';
import { HowItWorksTimeline } from './components/HowItWorksTimeline';
import { LanguageProvider, useContent, useLang } from './components/LanguageProvider';
import { LivingFlow } from './components/LivingFlow';
import { MethodSection } from './components/MethodSection';
import { NarrativeRail } from './components/NarrativeRail';
import { NotFound } from './components/NotFound';
import { PricingSection } from './components/PricingSection';
import { Reveal } from './components/Reveal';
import { ShiftSection } from './components/ShiftSection';
import { StickyWhatsApp } from './components/StickyWhatsApp';
import { StudioAtmosphere } from './components/StudioAtmosphere';
import { WorkCaseDetail, WorkSection } from './components/WorkSection';
import { whatsappLink } from './content/types';
import { getPageTitle, parseRoute, type AppRoute, type ParsedRoute } from './utils/siteLogic';

const HASH_TO_ROUTE: Record<string, { route: AppRoute; scrollId?: string }> = {
  top: { route: '/' },
  method: { route: '/', scrollId: 'method' },
  shift: { route: '/', scrollId: 'shift' },
  flow: { route: '/', scrollId: 'flow' },
  how: { route: '/', scrollId: 'how' },
  'studio-overview': { route: '/', scrollId: 'studio-overview' },
  'roi-calculator': { route: '/', scrollId: 'roi-calculator' },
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
  const { lang } = useLang();
  const [location, setLocation] = useState<ParsedRoute>(() =>
    typeof window !== 'undefined'
      ? parseRoute(window.location.pathname)
      : { route: '/', workSlug: null },
  );

  const { route, workSlug } = location;

  useEffect(() => {
    document.title = getPageTitle(route, workSlug);
  }, [route, workSlug]);

  useEffect(() => {
    const onPopState = () => {
      setLocation(parseRoute(window.location.pathname));
      window.setTimeout(() => measureSections(), 60);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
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
      <Header currentRoute={route} onNavigate={navigate} />
      <StudioAtmosphere />
      {(route === '/' || route === '/approach') && (
        <NarrativeRail mode={route === '/' ? 'home' : 'approach'} />
      )}
      <Experience showIntro={route === '/'} />

      <main id="main" tabIndex={-1} className={isStandalone ? 'subpage-main' : undefined}>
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
                <HomeOverview onNavigate={navigate} />
              </Reveal>
              <Reveal>
                <AiRoiCalculator onNavigate={navigate} markerIndex="007" />
              </Reveal>
              <Reveal>
                <FaqSection onNavigate={navigate} markerIndex="008" />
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
              <ServicesDetailPage onNavigate={navigate} />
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
              {workSlug ? (
                <WorkCaseDetail slug={workSlug} onNavigate={navigate} />
              ) : (
                <WorkSection isPageHeading onNavigate={navigate} />
              )}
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
              <PricingSection isPageHeading />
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
              <BlogSection isPageHeading onNavigate={navigate} />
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
              <Contact isPageHeading />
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
              <About isPageHeading onNavigate={navigate} />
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
              <NotFound onNavigate={navigate} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />
      <StickyWhatsApp href={content.hero.whatsappLink} label={content.hero.primaryCta} />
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
    <MotionConfig reducedMotion="user">
      <FirebaseProvider>
        <LanguageProvider>
          <Shell />
        </LanguageProvider>
      </FirebaseProvider>
    </MotionConfig>
  );
}

export default App;
