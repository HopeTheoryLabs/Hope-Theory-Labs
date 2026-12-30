import { useMemo, useState, type MouseEvent } from 'react';
import type { WorkCaseStudy } from '../content/types';
import {
  buildPhoneWhatsAppMessage,
  countPhoneItems,
  incrementPhoneItem,
  type PhoneCart,
} from '../utils/siteLogic';
import { WORK_DIAGRAMS, type DiagramMeta } from '../utils/architectureDiagrams';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { useContent, useLang } from './LanguageProvider';
import { LightboxModal, type LightboxItem } from './LightboxModal';
import { SectionMarker } from './SectionMarker';
import { ShonchoyMiniDemo } from './ShonchoyMiniDemo';
import { WhatsAppCta } from './WhatsAppCta';
import { WorkPerspectiveSwitcher } from './WorkPerspectiveSwitcher';

function buildWorkGalleryItems(cases: WorkCaseStudy[]): {
  items: LightboxItem[];
  indexByKey: Record<string, number>;
} {
  const items: LightboxItem[] = [];
  const indexByKey: Record<string, number> = {};

  for (const item of cases) {
    if (item.gamePreview) {
      indexByKey[`shot:${item.slug}`] = items.length;
      items.push({
        id: `shot-${item.slug}`,
        kind: 'image',
        code: `${item.tag.toUpperCase()} · SCREENSHOT`,
        badge: item.discipline,
        title: `${item.title} — Gameplay preview`,
        caption: item.summary,
        specs: item.deliverables.slice(0, 3),
        src: item.gamePreview.imageSrc,
        alt: item.gamePreview.imageAlt,
        diagramId: WORK_DIAGRAMS[item.slug]?.id,
        externalHref: item.gamePreview.playHref,
        externalLabel: item.gamePreview.playLabel,
      });
    }

    const diagram = WORK_DIAGRAMS[item.slug];
    if (diagram) {
      indexByKey[`diagram:${item.slug}`] = items.length;
      items.push({
        id: `diagram-${item.slug}`,
        kind: 'diagram',
        code: diagram.code,
        badge: `${item.tag} · ${diagram.label}`,
        title: diagram.title,
        caption: diagram.caption,
        specs: diagram.specs,
        diagramId: diagram.id,
        externalHref: item.link?.href,
        externalLabel: item.link?.label,
      });
    }
  }

  return { items, indexByKey };
}

function DiagramPreviewCard({
  diagram,
  slug,
  onInspect,
  isBn,
}: {
  diagram: DiagramMeta;
  slug?: string;
  onInspect: () => void;
  isBn: boolean;
}) {
  const [surfaceMode, setSurfaceMode] = useState<'obsidian' | 'paper'>('obsidian');
  const [scriptMode, setScriptMode] = useState<'en' | 'bn'>(isBn ? 'bn' : 'en');
  const [glTier, setGlTier] = useState<'high' | 'mid' | 'low'>('high');

  const isStudioSite = slug === 'hope-theory-labs-site';
  const tierSpec =
    glTier === 'high'
      ? { particles: 'Dense', budget: 'Detail' }
      : glTier === 'mid'
        ? { particles: 'Medium', budget: 'Balance' }
        : { particles: 'Sparse', budget: 'Simplicity' };

  return (
    <div className="diagram-preview-card">
      <button
        type="button"
        className="diagram-preview-trigger"
        onClick={onInspect}
        aria-label={
          isBn ? `লাইটবক্সে ${diagram.title} দেখুন` : `Inspect ${diagram.title} in lightbox`
        }
      >
        <div className="diagram-preview-frame">
          <ArchitectureDiagram id={diagram.id} className="diagram-preview-svg" />
          <span className="preview-expand-chip" aria-hidden="true">
            {isBn ? 'ব্লুপ্রিন্ট দেখুন ⤢' : 'Inspect blueprint ⤢'}
          </span>
        </div>
      </button>

      {isStudioSite && (
        <div
          className={`case-inspector-bench${surfaceMode === 'paper' ? ' is-paper-preview' : ''}`}
          data-surface={surfaceMode === 'paper' ? 'paper' : 'obsidian'}
          aria-label={isBn ? 'সারফেস ও টাইপোগ্রাফি ইন্সপেক্টর' : 'Surface and typography craft inspector'}
        >
          <div className="case-inspector-head">
            <span className="case-inspector-kicker">
              {isBn ? 'লাইভ ক্র্যাফট ইন্সপেক্টর' : 'Interactive craft inspector'}
            </span>
            <div className="case-inspector-controls">
              <button
                type="button"
                className={surfaceMode === 'obsidian' ? 'is-active' : undefined}
                onClick={() => setSurfaceMode('obsidian')}
              >
                #07090C
              </button>
              <button
                type="button"
                className={surfaceMode === 'paper' ? 'is-active' : undefined}
                onClick={() => setSurfaceMode('paper')}
              >
                #F8F6F1
              </button>
              <button
                type="button"
                className={scriptMode === 'en' ? 'is-active' : undefined}
                onClick={() => setScriptMode('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={scriptMode === 'bn' ? 'is-active' : undefined}
                onClick={() => setScriptMode('bn')}
              >
                বাংলা
              </button>
            </div>
          </div>

          <p className="case-inspector-specimen">
            {scriptMode === 'bn'
              ? 'যুক্তাক্ষর-সুরক্ষিত বাংলা টাইপোগ্রাফি (Hind Siliguri · 0em tracking)'
              : 'Editorial contrast specimen — Newsreader & Instrument Sans'}
          </p>

          <div className="case-inspector-tier-row">
            <span>{isBn ? 'নমুনা প্রিসেট' : 'Illustrative preset'}</span>
            <div className="case-inspector-controls">
              {(['high', 'mid', 'low'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={glTier === tier ? 'is-active' : undefined}
                  onClick={() => setGlTier(tier)}
                >
                  {tier.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <dl className="case-inspector-metrics">
            <div>
              <dt>{isBn ? 'থিম' : 'Theme'}</dt>
              <dd>{surfaceMode}</dd>
            </div>
            <div>
              <dt>{isBn ? 'পার্টিকেল' : 'Particles'}</dt>
              <dd>{tierSpec.particles}</dd>
            </div>
            <div>
              <dt>{isBn ? 'অগ্রাধিকার' : 'Priority'}</dt>
              <dd>{tierSpec.budget}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="diagram-preview-foot">
        <span className="diagram-preview-code">{diagram.code}</span>
        <button type="button" className="diagram-inline-btn" onClick={onInspect}>
          {isBn ? 'ডায়াগ্রাম বড় করুন' : 'Expand diagram'} <span aria-hidden="true">⤢</span>
        </button>
      </div>
    </div>
  );
}

const EMBERFALL_WAVES = {
  scout: {
    labelEn: 'Wave 01 · Scout',
    labelBn: 'ওয়েভ ০১ · স্কাউট',
    enemies: 'Scouts',
    pace: 'Steady',
    audio: 'Light',
    footprint: 'Scout simulation',
  },
  dreadnought: {
    labelEn: 'Wave 05 · Dreadnought',
    labelBn: 'ওয়েভ ০৫ · ড্রেডনট',
    enemies: 'Fleet',
    pace: 'Rising',
    audio: 'Layered',
    footprint: 'Fleet simulation',
  },
  boss: {
    labelEn: 'Boss Swarm',
    labelBn: 'বস সোয়ার্ম',
    enemies: 'Swarm',
    pace: 'Fast',
    audio: 'Dense',
    footprint: 'Boss simulation',
  },
} as const;

function GamePreview({
  imageSrc,
  imageAlt,
  playHref,
  playLabel,
  onInspectScreenshot,
  onInspectDiagram,
  isBn,
}: NonNullable<WorkCaseStudy['gamePreview']> & {
  onInspectScreenshot?: () => void;
  onInspectDiagram?: () => void;
  isBn: boolean;
}) {
  const [imgBroken, setImgBroken] = useState(false);
  const [waveKey, setWaveKey] = useState<keyof typeof EMBERFALL_WAVES>('dreadnought');
  const activeWave = EMBERFALL_WAVES[waveKey];

  return (
    <div className="game-preview" role="group" aria-label={imageAlt}>
      <button
        type="button"
        className="game-preview-trigger"
        onClick={onInspectScreenshot}
        aria-label={
          isBn ? `সম্পূর্ণ স্ক্রিনশট দেখুন: ${imageAlt}` : `Open full screenshot preview: ${imageAlt}`
        }
      >
        <div className="game-preview-bezel">
          {!imgBroken ? (
            <picture>
              {imageSrc.startsWith('/work/') && imageSrc.endsWith('.png') && (
                <>
                  <source
                    srcSet={imageSrc.replace(/\.png$/i, '.avif')}
                    type="image/avif"
                  />
                  <source
                    srcSet={imageSrc.replace(/\.png$/i, '.webp')}
                    type="image/webp"
                  />
                </>
              )}
              <img
                className="game-preview-shot"
                src={imageSrc}
                alt={imageAlt}
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
              />
            </picture>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center rounded border border-[#2a323d] bg-[#07090c] p-4 text-center">
              <span className="font-mono text-xs tracking-[0.2em] text-[#b8892f]">EMBERFALL</span>
              <span className="mt-1 text-xs text-[#a3acb8]">HTML5 Canvas Arcade Shooter</span>
            </div>
          )}
          <div className="game-preview-scan" aria-hidden="true" />
          <span className="preview-expand-chip" aria-hidden="true">
            {isBn ? 'প্রিভিউ বড় করুন ⤢' : 'Expand preview ⤢'}
          </span>
        </div>
      </button>

      <div className="case-inspector-bench" aria-label="EMBERFALL illustrative game scenarios">
        <div className="case-inspector-head">
          <span className="case-inspector-kicker">
            {isBn ? 'নমুনা পরিস্থিতি' : 'Sample scenarios · illustrative only'}
          </span>
          <div className="case-inspector-controls">
            {(Object.keys(EMBERFALL_WAVES) as Array<keyof typeof EMBERFALL_WAVES>).map((key) => (
              <button
                key={key}
                type="button"
                className={waveKey === key ? 'is-active' : undefined}
                onClick={() => setWaveKey(key)}
              >
                {isBn ? EMBERFALL_WAVES[key].labelBn : EMBERFALL_WAVES[key].labelEn}
              </button>
            ))}
          </div>
        </div>
        <dl className="case-inspector-metrics">
          <div>
            <dt>{isBn ? 'এনটিটি পুল' : 'Entity pool'}</dt>
            <dd>{activeWave.enemies}</dd>
          </div>
          <div>
            <dt>{isBn ? 'গতি' : 'Pace'}</dt>
            <dd>{activeWave.pace}</dd>
          </div>
          <div>
            <dt>{isBn ? 'সিন্থ অডিও' : 'Synth audio'}</dt>
            <dd>{activeWave.audio}</dd>
          </div>
        </dl>
      </div>

      <div className="game-preview-actions">
        <a
          className="game-preview-cta"
          data-cursor="PLAY"
          href={playHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          {playLabel} <span aria-hidden="true">›</span>
        </a>
        {onInspectDiagram && (
          <button type="button" className="diagram-inline-btn" onClick={onInspectDiagram}>
            {isBn ? 'ইঞ্জিন ব্লুপ্রিন্ট' : 'Engine blueprint'} <span aria-hidden="true">⤢</span>
          </button>
        )}
      </div>
    </div>
  );
}

const PHONE_ITEM_PRICES: readonly number[] = [180, 120, 450, 290, 350];

function PhoneDemo({
  storeName,
  items,
  message,
  onInspectDiagram,
  isBn,
}: NonNullable<WorkCaseStudy['phoneDemo']> & {
  onInspectDiagram?: () => void;
  isBn: boolean;
}) {
  const [cart, setCart] = useState<PhoneCart>({});
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'outside'>('dhaka');
  const totalCount = countPhoneItems(cart);
  const deliveryFee = deliveryZone === 'dhaka' ? 70 : 130;

  const subtotalBdt = items.reduce((sum, item, idx) => {
    const qty = cart[item] ?? 0;
    const price = PHONE_ITEM_PRICES[idx % PHONE_ITEM_PRICES.length];
    return sum + qty * price;
  }, 0);
  const grandTotalBdt = subtotalBdt > 0 ? subtotalBdt + deliveryFee : 0;

  const baseMessage = buildPhoneWhatsAppMessage(cart, message);
  const zoneLabel = deliveryZone === 'dhaka' ? 'Inside Dhaka (৳70)' : 'Outside Dhaka (৳130)';
  const liveMessage =
    totalCount > 0
      ? `${baseMessage} Delivery: ${zoneLabel}. COD Total: ৳${grandTotalBdt.toLocaleString('en-US')}.`
      : baseMessage;


  return (
    <div className="phone-demo-stack">
      <div
        className="phone-mockup"
        aria-label={`Interactive phone mockup for ${storeName}: ${items.join(', ')}`}
      >
        <div className="phone-top">
          <span>09:41</span>
          <span>● ● ▰</span>
        </div>
        <div className="phone-store-name">
          {storeName} <span>{isBn ? 'শপ' : 'SHOP'}</span>
        </div>
        <div className="phone-zone-bar" role="group" aria-label={isBn ? 'ডেলিভারি জোন' : 'Delivery zone'}>
          <button
            type="button"
            className={deliveryZone === 'dhaka' ? 'is-active' : undefined}
            onClick={() => setDeliveryZone('dhaka')}
          >
            {isBn ? 'ঢাকা ৳৭০' : 'Dhaka ৳70'}
          </button>
          <button
            type="button"
            className={deliveryZone === 'outside' ? 'is-active' : undefined}
            onClick={() => setDeliveryZone('outside')}
          >
            {isBn ? 'বাইরে ৳১৩০' : 'Outside ৳130'}
          </button>
        </div>
        {items.map((item, idx) => {
          const qty = cart[item] ?? 0;
          const unitPrice = PHONE_ITEM_PRICES[idx % PHONE_ITEM_PRICES.length];
          return (
            <button
              type="button"
              className="phone-product-btn"
              key={item}
              aria-label={isBn ? `অর্ডারে ${item} যোগ করুন` : `Add ${item} to order`}
              onClick={() => setCart((prev) => incrementPhoneItem(prev, item))}
            >
              <span>
                {item} <em className="phone-unit-price">৳{unitPrice}</em>
              </span>
              <b>
                {qty > 0
                  ? isBn
                    ? `${qty} × যোগ করা`
                    : `${qty} × ADDED`
                  : isBn
                    ? '+ যোগ করুন'
                    : '+ ADD'}
              </b>
            </button>
          );
        })}
        {totalCount > 0 && (
          <div className="phone-cod-summary">
            <span>
              {isBn ? 'মোট (ক্যাশ অন ডেলিভারি):' : 'COD Total:'}
            </span>
            <strong>৳{grandTotalBdt.toLocaleString('en-US')}</strong>
          </div>
        )}
        <div className="phone-message-live" aria-live="polite">
          {liveMessage}
        </div>
        <div className="phone-message-hint">
          <span>
            {totalCount > 0
              ? isBn
                ? `${totalCount}টি আইটেম নির্বাচিত`
                : `${totalCount} item(s) selected`
              : isBn
                ? 'কার্ট পরীক্ষা করতে আইটেম ট্যাপ করুন'
                : 'Tap items to test cart'}
          </span>
          {totalCount > 0 && (
            <button type="button" className="phone-reset-btn" onClick={() => setCart({})}>
              {isBn ? 'মুছুন' : 'Clear'}
            </button>
          )}
        </div>
        <p className="phone-order-link">
          {isBn ? 'নমুনা দাম ও ডেলিভারি খরচ। অর্ডার পাঠানো হবে না।' : 'Sample prices and fees. No order is sent.'}
        </p>
        <div className="phone-home" aria-hidden="true" />
      </div>
      {onInspectDiagram && (
        <button type="button" className="diagram-inline-btn phone-blueprint-btn" onClick={onInspectDiagram}>
          {isBn ? 'আর্কিটেকচার ডায়াগ্রাম দেখুন' : 'Inspect architecture diagram'}{' '}
          <span aria-hidden="true">⤢</span>
        </button>
      )}
    </div>
  );
}

interface WorkSectionProps {
  isPageHeading?: boolean;
  onNavigate?: (href: string) => void;
}

export function WorkSection({ isPageHeading = false, onNavigate }: WorkSectionProps) {
  const { work, hero } = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const Heading = isPageHeading ? 'h1' : 'h2';
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const gallery = useMemo(() => buildWorkGalleryItems(work.cases), [work.cases]);

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="work"
      className="work-section work-section-proof border-b border-paper/10"
      aria-labelledby="work-heading"
    >
      <SectionMarker index={isPageHeading ? 'work' : '007'} />
      <div className="work-proof-intro scene-copy">
        <p className="eyebrow">{work.eyebrow}</p>
        <Heading id="work-heading">{work.heading}</Heading>
        <p>{work.intro}</p>
        <p className="work-honesty-note">{work.honestyNote}</p>
      </div>
      <ol className="work-case-list">
        {work.cases.map((item) => {
          const diagram = WORK_DIAGRAMS[item.slug];
          const shotIdx = gallery.indexByKey[`shot:${item.slug}`];
          const diagIdx = gallery.indexByKey[`diagram:${item.slug}`];

          return (
            <li
              key={item.slug}
              className="work-case"
              id={`work-${item.slug}`}
            >
              <div className="work-case-copy scene-copy">
                <span className="work-shared-beam" aria-hidden="true" />
                <div className="work-case-meta">
                  <span className="work-case-status">{item.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="work-case-discipline">{item.discipline}</span>
                </div>
                <h3 className="work-case-title">
                  <a
                    href={`/work/${item.slug}`}
                    className="work-case-title-link"
                    data-cursor="OPEN"
                    onClick={(e) => handleNav(`/work/${item.slug}`, e)}
                  >
                    {item.title}
                  </a>
                </h3>
                <p>{item.summary}</p>
                <WorkPerspectiveSwitcher
                  slug={item.slug}
                  lang={lang}
                  idPrefix="work-list-lens"
                />
                <p className="work-case-links">
                  {item.link && (
                    <>
                      <a
                        className="text-link"
                        href={item.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {item.link.label} <span aria-hidden="true">›</span>
                      </a>
                      <span className="work-link-sep" aria-hidden="true">
                        {' '}
                        ·{' '}
                      </span>
                    </>
                  )}
                  {item.secondaryLink && (
                    <>
                      <a
                        className="text-link"
                        href={item.secondaryLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {item.secondaryLink.label} <span aria-hidden="true">›</span>
                      </a>
                      <span className="work-link-sep" aria-hidden="true">
                        {' '}
                        ·{' '}
                      </span>
                    </>
                  )}
                  <a
                    className="text-link"
                    href={`/work/${item.slug}`}
                    data-cursor="OPEN"
                    onClick={(e) => handleNav(`/work/${item.slug}`, e)}
                  >
                    {isBn ? 'কেস পেজ খুলুন' : 'Open case page'} <span aria-hidden="true">›</span>
                  </a>
                </p>
              </div>
              {item.gamePreview ? (
                <GamePreview
                  {...item.gamePreview}
                  isBn={isBn}
                  onInspectScreenshot={
                    shotIdx !== undefined ? () => setLightboxIndex(shotIdx) : undefined
                  }
                  onInspectDiagram={
                    diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
                  }
                />
              ) : item.phoneDemo ? (
                <PhoneDemo
                  {...item.phoneDemo}
                  isBn={isBn}
                  onInspectDiagram={
                    diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
                  }
                />
              ) : item.slug === 'shonchoy' ? (
                <ShonchoyMiniDemo
                  isBn={isBn}
                  onInspectDiagram={
                    diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
                  }
                />
              ) : diagram && diagIdx !== undefined ? (
                <DiagramPreviewCard
                  diagram={diagram}
                  slug={item.slug}
                  isBn={isBn}
                  onInspect={() => setLightboxIndex(diagIdx)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* Warm Editorial Paper Proof Ledger Band */}
      <div className="subpage-paper-band work-paper-band" data-surface="paper">
        <div className="subpage-paper-inner">
          <div className="subpage-paper-head">
            <div>
              <p className="eyebrow">
                {isBn ? 'উদাহরণ' : 'Project examples'}
              </p>
              <h2>
                {isBn
                  ? 'প্রতিটি উদাহরণের উদ্দেশ্য দেখুন।'
                  : 'What each example shows.'}
              </h2>
            </div>
            <div className="subpage-paper-actions">
              <WhatsAppCta href={hero.whatsappLink} size="sm">
                {isBn ? 'অনুরূপ সিস্টেম নিয়ে কথা বলুন' : 'Scope a similar system'}
              </WhatsAppCta>
              {onNavigate && (
                <a
                  href="/pricing"
                  className="paper-link"
                  onClick={(e) => handleNav('/pricing', e)}
                >
                  {isBn ? 'মূল্যতালিকা ও প্যাকেজ দেখুন' : 'View pricing & packages'}{' '}
                  <span aria-hidden="true">›</span>
                </a>
              )}
            </div>
          </div>
          <p>{work.honestyNote}</p>
        </div>
      </div>

      <LightboxModal
        items={gallery.items}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}

export function WorkCaseDetail({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (href: string) => void;
}) {
  const { work, hero } = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const item = work.cases.find((c) => c.slug === slug) ?? work.cases[0];
  const others = work.cases.filter((c) => c.slug !== item.slug);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const gallery = useMemo(() => buildWorkGalleryItems([item]), [item]);
  const diagram = WORK_DIAGRAMS[item.slug];
  const shotIdx = gallery.indexByKey[`shot:${item.slug}`];
  const diagIdx = gallery.indexByKey[`diagram:${item.slug}`];

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id={`work-${item.slug}`}
      className="work-section work-case-detail-page border-b border-paper/10"
      aria-labelledby="work-detail-heading"
    >
      <SectionMarker index={`work / ${item.slug}`} />
      <div className="work-detail-inner scene-copy">
        <a href="/work" className="text-link work-back-link" onClick={(e) => handleNav('/work', e)}>
          <span aria-hidden="true">‹</span> {isBn ? 'সব কাজে ফিরে যান' : 'Back to all work'}
        </a>

        <div className="work-detail-layout">
          <div className="work-case-copy">
            <span className="work-shared-beam is-detail" aria-hidden="true" />
            <div className="work-case-meta">
              <span className="work-case-status">{item.tag}</span>
              <span aria-hidden="true">·</span>
              <span className="work-case-discipline">{item.discipline}</span>
            </div>
            <h1 id="work-detail-heading" className="work-detail-heading">
              {item.title}
            </h1>
            <p className="work-detail-summary">{item.summary}</p>

            <WorkPerspectiveSwitcher
              slug={item.slug}
              lang={lang}
              idPrefix="work-detail-lens"
            />

            <dl className="work-case-facts">
              <div>
                <dt>{isBn ? 'সমস্যা' : 'The problem'}</dt>
                <dd>{item.problem}</dd>
              </div>
              <div>
                <dt>{isBn ? 'এটি যা প্রমাণ করে' : 'What it demonstrates'}</dt>
                <dd>{item.demonstrates}</dd>
              </div>
            </dl>

            <div className="work-detail-actions">
              {item.link && (
                <a
                  className="primary-cta"
                  href={item.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.link.label}
                </a>
              )}
              {item.slug === 'verba' && (
                <a
                  className="text-link"
                  href="/verba"
                  onClick={(e) => handleNav('/verba', e)}
                >
                  {isBn ? 'হসপিটালিটি লঞ্চ পেজ দেখুন' : 'Hospitality launch page'}{' '}
                  <span aria-hidden="true">›</span>
                </a>
              )}
              {item.secondaryLink && (
                <a
                  className="text-link"
                  href={item.secondaryLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.secondaryLink.label} <span aria-hidden="true">›</span>
                </a>
              )}
              <WhatsAppCta href={hero.whatsappLink} size="sm">
                {isBn ? 'অনুরূপ প্রজেক্ট নিয়ে কথা বলুন' : 'Discuss a similar build'}
              </WhatsAppCta>
            </div>
          </div>

          {item.gamePreview ? (
            <GamePreview
              {...item.gamePreview}
              isBn={isBn}
              onInspectScreenshot={
                shotIdx !== undefined ? () => setLightboxIndex(shotIdx) : undefined
              }
              onInspectDiagram={
                diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
              }
            />
          ) : item.phoneDemo ? (
            <PhoneDemo
              {...item.phoneDemo}
              isBn={isBn}
              onInspectDiagram={
                diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
              }
            />
          ) : item.slug === 'shonchoy' ? (
            <ShonchoyMiniDemo
              isBn={isBn}
              onInspectDiagram={
                diagIdx !== undefined ? () => setLightboxIndex(diagIdx) : undefined
              }
            />
          ) : diagram && diagIdx !== undefined ? (
            <DiagramPreviewCard
              diagram={diagram}
              slug={item.slug}
              isBn={isBn}
              onInspect={() => setLightboxIndex(diagIdx)}
            />
          ) : null}
        </div>
      </div>

      {/* Warm Editorial Paper Deliverables & More Studio Work Band */}
      <div className="subpage-paper-band work-detail-paper-band" data-surface="paper">
        <div className="subpage-paper-inner">
          <div className="work-paper-deliverables">
            <div>
              <p className="eyebrow">
                {isBn ? 'ফিচার' : 'Features'}
              </p>
              <h2>{item.title}</h2>
            </div>
            <ul className="work-paper-check-list" role="list">
              {item.deliverables.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="work-detail-more">
            <p className="eyebrow">{isBn ? 'স্টুডিওর আরও কাজ' : 'More from the studio'}</p>
            <ul className="work-paper-more-grid" role="list">
              {others.map((other) => (
                <li key={other.slug}>
                  <a
                    href={`/work/${other.slug}`}
                    className="work-paper-more-card"
                    data-cursor="OPEN"
                    onClick={(e) => handleNav(`/work/${other.slug}`, e)}
                  >
                    <div className="artifact-card-meta">
                      <span className="artifact-card-tag">{other.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{other.discipline}</span>
                    </div>
                    <h3>{other.title}</h3>
                    <p>{other.summary}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <LightboxModal
        items={gallery.items}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
