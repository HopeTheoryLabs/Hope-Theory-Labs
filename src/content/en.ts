import type { SiteContent } from './types';
import { whatsappFor, whatsappLink, whatsappProjectLink } from './types';

export const en: SiteContent = {
  header: {
    wordmark: 'Hope Theory Labs',
    homeHref: '/',
    nav: [
      { label: 'Services', href: '/services' },
      { label: 'Approach', href: '/approach' },
      { label: 'Work', href: '/work' },
      { label: 'Verba', href: '/verba' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Journal', href: '/blog' },
    ],
    cta: { label: 'Discuss a project', href: '/contact' },
    aboutLink: { label: 'About', href: '/about' },
    whatsapp: 'WhatsApp',
    menu: 'Menu',
    skip: 'Skip to content',
    language: 'Site language',
    banglaEnabled: true,
  },
  hero: {
    eyebrow: "AI-first studio · Dhaka, Bangladesh",
    heading: 'Find where AI pays off. / Then we build it with you.',
    tagline: "AI and software engineering for everyday operations",
    subheading:
      "We build software that connects the tools your team uses. Start with one task, like turning a customer message into an order your staff can check before packing.",
    primaryCta: "Ask for a 15-minute conversation",
    whatsappLink: whatsappFor('a 15-minute introductory conversation'),
    secondaryCta: 'Explore our work',
    secondaryHref: '/work',
    coreDescription:
      'An animated intelligence core connects websites, CRM, databases, files, apps, APIs, systems and people.',
    coreNodes: ['Productivity', 'CRM', 'Databases', 'Files', 'Apps', 'APIs', 'Systems', 'People'],
    coreNodeDetails: [
      'Calendars, docs, tasks and notes, in one place.',
      'Customer history, deals and follow-ups, in one record.',
      'Your tables and spreadsheets, kept in sync.',
      'Contracts, invoices and documents, searchable.',
      'The tools your team uses every day.',
      'Live connections to your suppliers and services.',
      'Accounting, inventory and day-to-day operations.',
      'Your team, with the right access and context.',
    ],
    coreCaption: 'Connected intelligence · Hope Theory Labs',
  },
  story: {
    methodEyebrow: 'Stage I · Optional',
    methodHeading: 'A digital foundation.',
    methodText:
      'Some businesses start here: a clean site, tidy records and systems that represent them properly. If you already have that, skip ahead. It is one path, not a ticket you must buy first.',
    shiftEyebrow: 'Stage II',
    shiftHeading: 'The shift to intelligence.',
    shiftText:
      'Connected systems, then intelligent workflows: one record across email, chat, spreadsheets and the tools you already run, with AI working inside them and your team approving what matters. We start wherever the problem is.',
    shiftCta: 'See what we engineer',
    flowEyebrow: 'The living platform',
    flowHeading: 'Everything you run, in one living flow.',
    flowText:
      'Eight kinds of source feed one connected record. Signals travel from each source into the core, and answers travel back out to the people and tools that need them.',
    flowHint: 'Select a source to trace its connection.',
    flowItems: [
      { title: 'Connect', text: 'Your data sources' },
      { title: 'Automate', text: 'Your workflows' },
      { title: 'Scale', text: 'Your growth' },
    ],
  },
  howItWorks: {
    eyebrow: 'How we work',
    heading: 'Five steps, in plain order.',
    steps: [
      {
        label: 'Discover',
        description:
          'We sit with your team and map the workflow: where information lives, where work stalls, and what a better outcome looks like.',
      },
      {
        label: 'Scope',
        description:
          'We agree what to build first, what it should change and what is out of scope, in writing, before the build starts.',
      },
      {
        label: 'Prototype',
        description:
          'We build a working version against your real tools and data, so you can judge it in use instead of on slides.',
      },
      {
        label: 'Deploy',
        description:
          'We integrate it with your systems, put it into production with your team approving what matters, and hand over how it works.',
      },
      {
        label: 'Improve',
        description:
          'We watch how it is used, fix what needs fixing, and improve it under a written scope if you want ongoing support.',
      },
    ],
  },
  services: {
    eyebrow: 'What we engineer',
    heading: 'Six ways we work with you.',
    intro:
      'We design, build and integrate software for startups, growing businesses and larger organisations. Forward-deployed engineering, custom web and mobile products, AI integration and enterprise systems can each stand on their own. An AI Audit is optional when the right starting point is unclear; ongoing engineering support is scoped separately.',
    pillars: [
      {
        slug: 'forward-deployed-engineering',
        lane: 'lead',
        title: 'Forward-deployed engineering (FDE)',
        summary:
          'We work alongside the people running the process, from discovery and workflow mapping through build, testing, integration and handoff.',
        problem:
          'The problem is inside how your team works, and a brief sent to an outside agency would miss most of it.',
        outputs: [
          'Workflow map and written scope',
          'Working proof of value on your real tools',
          'Integration, production deployment and handoff',
        ],
        fit: 'Teams with a specific operational problem who want builders in the room, not advice alone.',
        engagement:
          'Scoped per project. Time on site depends on the project; it is not a full-time resident team.',
      },
      {
        slug: 'custom-software',
        lane: 'lead',
        title: 'Custom software, web and mobile',
        summary:
          'Web apps, mobile apps, portals, APIs, internal tools and websites, built to fit how you run.',
        problem: "Off-the-shelf software doesn't fit, or the tool you have has outgrown the business.",
        outputs: [
          'Web and mobile applications',
          'Customer portals, e-commerce and SaaS products',
          'APIs and internal tools',
        ],
        fit: 'Startups, small businesses and growing companies that need software built for their process.',
        engagement: 'Fixed-scope projects or milestone-based builds.',
      },
      {
        slug: 'ai-integration',
        lane: 'lead',
        title: 'AI integration and automation',
        summary:
          'LLM applications, answers grounded in your own documents, agents and document workflows, with human approval built in.',
        problem:
          "Your team repeats manual work across documents, inboxes and tools, and generic chatbots don't know your business.",
        outputs: [
          'LLM applications and assistants grounded in your own material',
          'Agents and document workflows with human approval steps',
          'Evaluations and controls, so you can see what the system does',
        ],
        fit: 'Teams with repetitive, document-heavy or knowledge-heavy work.',
        engagement: 'Scoped after discovery. No published fee.',
      },
      {
        slug: 'enterprise-systems-data',
        lane: 'lead',
        title: 'Enterprise systems and data',
        summary:
          'Integrations between the tools you already run, CRM and ERP interfaces, data pipelines and dashboards.',
        problem:
          'Data sits in disconnected systems, so reports are manual and nobody trusts one version of the numbers.',
        outputs: [
          'Integrations between existing and legacy tools',
          'CRM and ERP interfaces',
          'Data pipelines and dashboards',
          'One workflow modernised at a time',
        ],
        fit: 'Growing companies and larger organisations with several systems that don’t talk to each other.',
        engagement: 'Discovery first, then a scoped build.',
      },
      {
        slug: 'ai-audit',
        lane: 'supporting',
        title: 'AI Audit',
        summary:
          'Discovery with your team, a review of your workflows and data, and a written roadmap of the practical AI opportunities, ranked.',
        problem:
          "AI could probably help, but it isn't clear which workflow to start with, what it would take, or whether your data is ready.",
        outputs: [
          'Discovery sessions with your team',
          'Workflow and data review',
          'Prioritised AI opportunities with rough effort and cost',
          'A written roadmap',
        ],
        fit: 'Teams that want a straight answer on where AI is worth the effort before they commit to building anything.',
        engagement: 'Optional standalone discovery. Fees are agreed after a short call and quoted per scope.',
      },
      {
        slug: 'managed-engineering',
        lane: 'supporting',
        title: 'Managed engineering',
        summary:
          'Monitoring, maintenance and steady improvement of software in production, under a written scope.',
        problem: 'Software is live, but nobody owns keeping it healthy and improving it.',
        outputs: ['Monitoring and maintenance', 'Fixes and iterative improvements', 'A written support scope'],
        fit: 'Teams running software we built, or software we have reviewed first.',
        engagement: 'A scoped support agreement. Not unlimited 24/7 support.',
      },
    ],
    labels: {
      problem: 'The problem',
      outputs: 'What we deliver',
      fit: 'Who it fits',
      engagement: 'How we engage',
    },
    laneLabels: {
      lead: 'Core engineering',
      supporting: 'Additional engagement',
    },
    detailsCta: { label: 'Explore our services', href: '/services' },
    customNote:
      'AI Audits and bespoke engineering are quoted per scope after discovery. Website packages are a separate fixed-price offer.',
    whatsappCta: 'Discuss your project',
    whatsappLink: whatsappProjectLink,
    packages: {
      label: 'Separate offer · Available now',
      title: 'Standard website packages',
      description:
        "Mobile websites with WhatsApp ordering. Starter ৳10,000, Counter ৳25,000 and Showroom ৳45,000.",
      note: 'A website is not required before any other work. It is a separate offer for businesses that need one.',
      cta: { label: 'See website packages', href: '/pricing' },
    },
  },
  whatYouGet: {
    heading: 'What you get',
    items: ['Fast on mobile', 'Orders straight to your WhatsApp', 'Cash on delivery', 'Easy to update'],
  },
  speedSlider: {
    label: 'Illustrative only',
    before: 'Before',
    after: 'After',
    aria: 'Compare page load speed — before and after',
  },
  pricing: {
    eyebrow: 'Services & Pricing',
    heading: 'Engineering scoped to your needs.',
    intro:
      'Forward-deployed engineering, custom software, AI integrations and enterprise systems are quoted per scope. An AI Audit is available separately when you want help choosing where to begin.',
    packagesHeading: 'Fixed-price website packages in taka.',
    packagesIntro: 'A separate, supporting offer. No monthly fee from us. Domain and hosting stay in your name.',
    customNote: 'All bespoke AI and software engineering work is quoted per scope after discovery.',
    tiers: [
      {
        name: 'Starter',
        subtitle: 'One-page website',
        price: '৳10,000',
        features: [
          'One mobile-first page: your offer, photos, location, call and WhatsApp buttons',
          'Simple build, set up on your domain',
        ],
        delivery: "About 5 days · 15 days support",
        forWho: 'For a shop, clinic, or service business that just needs to be found online.',
        cta: 'Ask about Starter',
        whatsappLink: whatsappFor('the Starter website (৳10,000)'),
      },
      {
        name: 'Counter',
        subtitle: 'Mobile shop',
        price: '৳25,000',
        badge: 'Most popular',
        features: [
          'Mobile shop with your product catalog',
          'Orders straight to your WhatsApp',
          'Cash on delivery',
          'Easy to update yourself',
        ],
        delivery: "About 2 weeks · 30 days support",
        forWho: 'For Facebook and Instagram sellers ready for a real storefront.',
        cta: 'Ask about Counter',
        whatsappLink: whatsappFor('the Counter mobile shop (৳25,000)'),
      },
      {
        name: 'Showroom',
        subtitle: 'Full store with admin',
        price: '৳45,000',
        features: [
          'Everything in Counter',
          'WooCommerce admin: products, stock, orders, coupons',
          'bKash/Nagad payments and courier setup (Pathao/Steadfast/RedX)',
          'SEO setup (titles, sitemap, Search Console)',
          'AI chat assistant that answers product questions',
        ],
        delivery: "About 3–4 weeks · 60 days support",
        forWho: 'For growing shops with a large catalog and steady orders.',
        cta: 'Ask about Showroom',
        whatsappLink: whatsappFor('the Showroom store (৳45,000)'),
      },
    ],
    scopeNote:
      "These prices cover website packages only. We quote AI and custom software after discussing the scope.",
    payment: 'Payment: 50% deposit, 25% at design approval, 25% before launch.',
    addOnsHeading: 'Add-ons',
    addOns: [
      { label: 'Domain and hosting, set up at cost, in your name', price: 'At cost' },
      { label: 'Monthly care (updates, backups, fixes)', price: 'Ask us' },
    ],
    aiHeading: 'Bespoke engineering & AI engagements',
    aiCards: [
      {
        title: 'Forward-deployed engineering',
        tag: 'Work alongside your team',
        price: 'Quoted per scope',
        description:
          'Engineers work with your operators to understand the workflow, build and test the right tool, connect it to existing systems and hand it over.',
        cta: 'Discuss FDE',
        whatsappLink: whatsappFor('forward-deployed engineering'),
      },
      {
        title: 'Custom software, web & mobile',
        tag: 'Build your product',
        price: 'Quoted per scope',
        description:
          'Custom applications, customer portals, commerce, APIs and internal tools designed around your requirements.',
        cta: 'Discuss custom software',
        whatsappLink: whatsappFor('custom software, web or mobile'),
      },
      {
        title: 'AI integration & automation',
        tag: 'Connect useful AI',
        price: 'Quoted per scope',
        description:
          'Document workflows, AI assistants, agents and integrations that fit your operations, with human checks where decisions matter.',
        cta: 'Discuss AI integration',
        whatsappLink: whatsappFor('AI integration and automation'),
      },
      {
        title: 'Enterprise systems & data',
        tag: 'Connect your systems',
        price: 'Quoted per scope',
        description:
          'Integrate existing tools, data flows, dashboards and operational systems without requiring a full rebuild.',
        cta: 'Discuss systems & data',
        whatsappLink: whatsappFor('enterprise systems and data'),
      },
      {
        title: 'AI Audit',
        tag: 'Optional discovery',
        price: 'Quoted per scope',
        description:
          'A standalone workflow and data review with a written, ranked roadmap when you want to identify the most practical opportunities before building.',
        cta: 'Ask about the AI Audit',
        whatsappLink: whatsappFor('an AI Audit'),
      },
    ],
  },
  work: {
    eyebrow: 'Work',
    heading: 'Explore our work.',
    intro:
      "Explore Verba (our live voice interpreter), a sample retail workflow, a storefront concept, a browser game and this website.",
    honestyNote: "Examples illustrate shipped engineering and design decisions. They do not represent customer endorsements.",
    cases: [
      {
        slug: 'verba',
        title: 'Verba',
        tag: 'Shipped',
        discipline: 'Live voice AI · Hospitality',
        summary:
          'Live two-way voice interpreter built by Hope Theory Labs for hotels, guesthouses, tour operators, and international teams — spoken translations, live captions, Face-to-Face Counter Mode, and offline phrasebooks across 19 languages.',
        problem:
          'Typing into phone translators stalls front-desk check-ins and tours, while noisy lobbies and spotty Wi-Fi break fragile consumer apps.',
        demonstrates:
          'End-to-end production AI audio engineering: browser WebAudio DSP noise-gating, stateless HMAC-SHA256 WebSocket tickets, per-user Firestore rules, 171 automated CI checks, and hospitality-ready Face-to-Face and offline workflows.',
        deliverables: [
          'Two-way spoken interpretation and live captions across 19 languages with 5 UI locales (EN, BN, ES, JA, AR RTL)',
          'Face-to-Face Counter Mode, Full-Screen Show Card, and Polite/Casual register controls for hospitality teams',
          '9 offline phrasebook packs (67 everyday expressions) with service-worker caching for low-signal tours',
          'Hardened security proxy (Firebase RS256 auth, single-use WS tickets, rate limits, CSP/HSTS) live at verba-htl.vercel.app',
        ],
        link: { href: 'https://verba-htl.vercel.app/', label: 'Explore Verba live' },
        secondaryLink: { href: 'https://github.com/HopeTheoryLabs/Verba-', label: 'View source on GitHub' },
      },
      {
        slug: 'shonchoy',
        title: 'Shonchoy (সঞ্চয়)',
        tag: "Sample demo only",
        discipline: 'Retail operations',
        summary:
          'Bangla-first billing, stock and customer dues for small shops. A Hope Theory Labs product tested with sample data. Not live for shops yet.',
        problem:
          'When a shop tracks sales, stock and dues in separate notebooks, closing the day means checking several records by hand.',
        demonstrates:
          "Try a sale with sample records and compare the cash received with the outstanding balance. Do not enter real shop data.",
        deliverables: [
          'Cash checkout and receipts without collecting customer details for a walk-in sale',
          'Stock counts, customer dues and a record of partial payments',
          'A Bangladesh-time day-end report that separates sales from money received',
        ],
      },
      {
        slug: 'rollers-republic',
        title: 'Rollers Republic',
        tag: 'Concept',
        discipline: 'Website',
        summary:
          "A mobile storefront concept for browsing items and preparing an order in WhatsApp.",
        problem:
          'The catalogue lives in social posts and DMs, so ordering depends on someone answering the phone.',
        demonstrates:
          "A design exercise using sample orders. No client relationship is implied.",
        deliverables: [
          'Mobile catalog and add-to-cart flow',
          'Prefilled WhatsApp order message',
          'Cash on delivery checkout path',
        ],
        link: { href: 'https://rollers-republic-pitch.vercel.app', label: 'View the concept' },
        phoneDemo: {
          storeName: 'Rollers Republic',
          items: ['RAW Classic papers', "Juicy Jay's Melon", 'Rizla filter tips'],
          cta: 'Order on WhatsApp',
          message: "Hi! I'd like to order: 1 × RAW Classic papers. Cash on delivery.",
        },
      },
      {
        slug: 'emberfall',
        title: 'EMBERFALL',
        tag: "Studio game",
        discipline: 'Browser game',
        summary:
          'Free arcade space shooter in the browser — canvas, procedural art and audio, installable PWA with offline play after the first visit.',
        problem: 'A studio that sells engineering work needs shipped software to point at, not a slide.',
        demonstrates:
          'End-to-end delivery of a browser game: gameplay, procedural art and audio, installable PWA. It is a studio game, not an enterprise AI deployment.',
        deliverables: [
          'Vanilla JavaScript on HTML5 canvas (no framework or bundler)',
          'Multiple modes, ships, and accessibility options (touch, gamepad, reduced motion)',
          'Optional pilot accounts and leaderboards; guest scores stay on device',
        ],
        link: { href: 'https://emberfall-game-two.vercel.app/', label: 'Play EMBERFALL' },
        secondaryLink: { href: 'https://github.com/FahadIbrahim93/emberfall', label: 'View source on GitHub' },
        gamePreview: {
          imageSrc: '/work/emberfall-hero.png',
          imageAlt:
            'EMBERFALL Wave 05 boss fight: the shielded player ship fires at the Dreadnought amid incoming projectiles.',
          playHref: 'https://emberfall-game-two.vercel.app/',
          playLabel: 'Play EMBERFALL',
        },
      },
      {
        slug: 'hope-theory-labs-site',
        title: 'Hope Theory Labs',
        tag: "Remake in review",
        discipline: 'Website',
        summary:
          'This studio website — multi-page navigation, WebGL intelligence core with accessible fallbacks, markdown journal, and server-side handlers for chat and enquiries.',
        problem:
          "The studio's own site has to demonstrate the work it sells, on the devices buyers actually use.",
        demonstrates:
          'The site includes accessible fallbacks, a WebGL scene on capable desktops, reduced-motion support, and transparent case-study labelling.',
        deliverables: [
          'Dedicated multi-page architecture with visual storytelling on the home route',
          'WhatsApp-first contact, interactive milestone estimator, and markdown studio journal',
          'WebGL intelligence core with SVG fallback and reduced-motion support',
        ],
      },
    ],
  },
  about: {
    eyebrow: 'About',
    heading: 'Engineering close to the work.',
    text: "Hope Theory Labs is an AI-first studio in Dhaka. We design software, build integrations and help teams decide where human review matters.",
    principles: [
      {
        title: 'Builders in the room',
        detail: 'You talk directly to the engineers who map your workflow, write the code, and deploy it into production.',
      },
      {
        title: "Agree on access",
        detail: "Define who controls the domain, repository and hosting in the project agreement.",
      },
      {
        title: 'Human approval in AI workflows',
        detail: 'Automations draft, extract, and route work—while your team keeps final approval over money and customers.',
      },
    ],
    founder: { name: 'Hope Theory Labs', role: 'AI and software engineering' },
  },
  contact: {
    eyebrow: 'Contact',
    heading: 'Begin the conversation.',
    note: "Request a 15-minute conversation. Describe one task. Leave out customer names, prices, passwords and private records.",
    nameLabel: 'Your name',
    typeLabel: 'What kind of work?',
    typeOptions: [
      'Verba voice interpreter demo ($10 Starter Pack)',
      'Forward-deployed engineering',
      'Custom software, web or mobile',
      'AI integration or automation',
      'Enterprise systems or data',
      'AI Audit',
      'A website package',
      'Not sure yet',
    ],
    needLabel: 'What should it achieve?',
    timeframeLabel: 'When do you want to start?',
    timeframeOptions: ['As soon as possible', 'In 1–3 months', 'In 3–6 months', 'Still exploring'],
    submit: 'Send on WhatsApp',
    phone: 'WhatsApp 01718463471',
    phoneHref: whatsappLink,
    email: 'hopetheorylabs@gmail.com',
    whatsappCta: 'Message us on WhatsApp',
  },
  assistant: {
    title: 'Hope Theory assistant',
    open: 'Open the Hope Theory assistant',
    close: 'Close the assistant',
    intro:
      "Hi — I'm the Hope Theory assistant. Ask about our engineering services, how discovery works, or the published website packages.",
    inputLabel: 'Your message',
    placeholder: 'Type your question',
    send: 'Send',
    sending: 'Sending…',
    privacy:
      'Chat questions may be processed by AI providers. When you save an enquiry, we use your name, contact details and request to follow up. To request deletion, email hopetheorylabs@gmail.com.',
    handoff: "I don't have that answer. Message us on WhatsApp and we'll reply there.",
    handoffCta: 'Message us on WhatsApp',
    error: "That didn't go through. Try again, or message us on WhatsApp.",
    rateLimited: "You've sent a few messages already. Give it a few minutes, or message us on WhatsApp.",
    tooLong: 'That message is too long. Keep it under 1,000 characters.',
    chips: [
      'What is forward-deployed engineering?',
      'What does an AI Audit cover?',
      'Compare website packages',
      'Prepare an enquiry',
    ],
    booking: 'Book a call',
    enquiry: {
      name: "What's your name?",
      contact: 'Best WhatsApp number or email?',
      need: 'What do you need help with?',
      summary: 'Your enquiry',
      sendWhatsApp: 'Send on WhatsApp',
      email: 'Email',
      save: 'Save my enquiry',
      saving: 'Saving…',
      saved: "Enquiry accepted. You can also follow up on WhatsApp.",
      saveFailed: "Couldn't confirm delivery just now. Send it on WhatsApp instead.",
      required: 'Please fill this in.',
      emailSubject: 'Website enquiry — Hope Theory Labs',
      back: 'Back to chat',
    },
  },
  footer: {
    social: {
      label: 'X',
      href: 'https://x.com/HopeTheoryLabs',
      aria: 'Hope Theory Labs on X (opens in a new tab)',
    },
    text: "© Hope Theory Labs · Dhaka, Bangladesh",
    ticker: ['Email', 'CRM', 'Billing', 'Docs', 'Chat', 'Storefront', 'Support'],
    navLabel: 'Site',
    nav: [
      { label: 'Services', href: '/services' },
      { label: 'Approach', href: '/approach' },
      { label: 'Work', href: '/work' },
      { label: 'Verba', href: '/verba' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Journal', href: '/blog' },
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  studio: {
    introWordmark: 'Hope Theory Labs',
    introCue: 'Calibrating intelligence core',
    railLabel: 'Signal',
  },
  faq: {
    eyebrow: 'Common questions',
    heading: 'Pricing, timelines, and what you actually receive.',
    intro:
      'Straight answers on how we scope work, how long builds take, and what your team owns at handoff.',
    categories: {
      all: 'All questions',
      pricing: 'Pricing',
      timelines: 'Timelines',
      deliverables: 'Deliverables',
    },
    items: [
      {
        id: 'custom-pricing',
        category: 'pricing',
        question: 'How are forward-deployed engineering, AI integration, and custom builds priced?',
        answer:
          'Custom work is quoted per scope after a short discovery conversation, broken into written milestones with clear acceptance criteria. There are no hidden day rates or unapproved overruns — you know the exact deliverables before any work starts.',
      },
      {
        id: 'website-packages-payment',
        category: 'pricing',
        question: 'What do fixed-price website packages cost and how are payments split?',
        answer:
          "Website packages cost ৳10,000, ৳25,000 or ৳45,000. Website payments are 50% to start, 25% on design approval and 25% before launch.",
      },
      {
        id: 'audit-or-site-required',
        category: 'pricing',
        question: 'Do we have to buy an AI Audit or website before starting custom software?',
        answer:
          'No. Forward-deployed engineering, custom web and mobile builds, AI integrations, and enterprise data systems can each stand on their own. An AI Audit is optional when you want practical opportunities ranked before committing to a full build.',
      },
      {
        id: 'typical-timelines',
        category: 'timelines',
        question: 'How quickly can you ship a website or first working prototype?',
        answer:
          "The website package estimates assume your content is ready. For custom work we agree a timeline after reviewing your requirements.",
      },
      {
        id: 'audit-timeline',
        category: 'timelines',
        question: 'How long does an optional AI Audit take?',
        answer:
          "Timing depends on the workflows, information available and people involved. We agree a schedule before starting.",
      },
      {
        id: 'communication-cadence',
        category: 'timelines',
        question: 'How do we track progress during an active build?',
        answer:
          'You get direct WhatsApp and email access to the engineer building your system, plus regular staging links and milestone reviews against the written scope — never layers of account managers.',
      },
      {
        id: 'ownership-and-keys',
        category: 'deliverables',
        question: 'Who owns the source code, domain, cloud accounts, and API keys?',
        answer:
          "Record ownership, licences and account access in the signed scope. Keep credentials in your own secure accounts.",
      },
      {
        id: 'ai-human-approval',
        category: 'deliverables',
        question: 'How do you keep AI workflows reliable and safe in production?',
        answer:
          'We ground answers in your own verified documents and records, log decisions for inspection, and build mandatory human-in-the-loop approval steps before high-impact actions — such as invoices, customer replies, or ERP updates — ever go live.',
      },
      {
        id: 'post-launch-support',
        category: 'deliverables',
        question: 'What happens after launch if we need ongoing support or upgrades?',
        answer:
          'Every project ships with clean documentation and team handoff so you can operate independently. If you want ongoing monitoring, fixes, and steady improvements, Managed Engineering is available under a separate written monthly scope.',
      },
    ],
    footnote: 'Have a specific operational question or scope in mind?',
  },
};

export default en;
