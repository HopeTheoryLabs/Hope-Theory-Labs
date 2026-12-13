import type { SiteContent } from './types';
import { en } from './en';

export const bn: SiteContent = {
  ...en,
  header: {
    ...en.header,
    nav: en.header.nav.map((item) => ({ ...item })),
    cta: { ...en.header.cta },
    aboutLink: { ...en.header.aboutLink },
  },
  hero: {
    ...en.hero,
    coreNodes: [...en.hero.coreNodes],
    coreNodeDetails: [...en.hero.coreNodeDetails],
  },
  story: {
    ...en.story,
    flowItems: en.story.flowItems.map((item) => ({ ...item })),
  },
  howItWorks: {
    ...en.howItWorks,
    steps: en.howItWorks.steps.map((item) => ({ ...item })),
  },
  services: {
    ...en.services,
    pillars: en.services.pillars.map((pillar) => ({ ...pillar, outputs: [...pillar.outputs] })),
    labels: { ...en.services.labels },
    laneLabels: { ...en.services.laneLabels },
    detailsCta: { ...en.services.detailsCta },
    packages: { ...en.services.packages, cta: { ...en.services.packages.cta } },
  },
  pricing: {
    ...en.pricing,
    tiers: en.pricing.tiers.map((tier) => ({ ...tier, features: [...tier.features] })),
    addOns: en.pricing.addOns.map((item) => ({ ...item })),
    aiCards: en.pricing.aiCards.map((card) => ({ ...card })),
  },
  about: {
    ...en.about,
    principles: en.about.principles.map((p) => ({ ...p })),
    founder: { ...en.about.founder },
  },
  work: {
    ...en.work,
    cases: en.work.cases.map((c) => ({
      ...c,
      deliverables: [...c.deliverables],
      link: c.link ? { ...c.link } : undefined,
      secondaryLink: c.secondaryLink ? { ...c.secondaryLink } : undefined,
      gamePreview: c.gamePreview ? { ...c.gamePreview } : undefined,
      phoneDemo: c.phoneDemo
        ? { ...c.phoneDemo, items: [...c.phoneDemo.items] }
        : undefined,
    })),
  },
  contact: {
    ...en.contact,
    typeOptions: [...en.contact.typeOptions],
    timeframeOptions: [...en.contact.timeframeOptions],
  },
  footer: {
    ...en.footer,
    social: { ...en.footer.social },
    ticker: [...en.footer.ticker],
    nav: en.footer.nav.map((item) => ({ ...item })),
  },
  studio: { ...en.studio },
  faq: {
    ...en.faq,
    categories: { ...en.faq.categories },
    items: en.faq.items.map((item) => ({ ...item })),
  },
};

export default bn;
