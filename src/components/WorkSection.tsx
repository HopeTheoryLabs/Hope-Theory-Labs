import { useMemo, useState, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import type { WorkCaseStudy } from '../content/types';
import {
  buildPhoneWhatsAppHref,
  buildPhoneWhatsAppMessage,
  countPhoneItems,
  incrementPhoneItem,
  type PhoneCart,
} from '../utils/siteLogic';
import { WORK_DIAGRAMS, type DiagramMeta } from '../utils/architectureDiagrams';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { handleCardGlowLeave, handleCardGlowMove } from '../utils/cardGlow';
import { useContent, useLang } from './LanguageProvider';
import { LightboxModal, type LightboxItem } from './LightboxModal';
import { SectionMarker } from './SectionMarker';
import { ShonchoyMiniDemo } from './ShonchoyMiniDemo';
import { WhatsAppCta } from './WhatsAppCta';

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
        title: `${item.title} — Live gameplay preview`,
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
  onInspect,
  isBn,
}: {
  diagram: DiagramMeta;
  onInspect: () => void;
  isBn: boolean;
}) {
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
      <div className="diagram-preview-foot">
        <span className="diagram-preview-code">{diagram.code}</span>
        <button type="button" className="diagram-inline-btn" onClick={onInspect}>
          {isBn ? 'ডায়াগ্রাম বড় করুন' : 'Expand diagram'} <span aria-hidden="true">⤢</span>
        </button>
      </div>
    </div>
  );
}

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

function PhoneDemo({
  storeName,
  items,
  cta,
  message,
  onInspectDiagram,
  isBn,
}: NonNullable<WorkCaseStudy['phoneDemo']> & {
  onInspectDiagram?: () => void;
  isBn: boolean;
}) {
  const [cart, setCart] = useState<PhoneCart>({});
  const totalCount = countPhoneItems(cart);
  const liveMessage = buildPhoneWhatsAppMessage(cart, message);
  const liveHref = buildPhoneWhatsAppHref(cart, message);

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
        {items.map((item) => {
          const qty = cart[item] ?? 0;
          return (
            <button
              type="button"
              className="phone-product-btn"
              key={item}
              aria-label={isBn ? `অর্ডারে ${item} যোগ করুন` : `Add ${item} to order`}
              onClick={() => setCart((prev) => incrementPhoneItem(prev, item))}
            >
              <span>{item}</span>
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
        <a className="phone-order-link" href={liveHref} target="_blank" rel="noopener noreferrer">
          {cta}
        </a>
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
  const { work } = useContent();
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
              onPointerMove={handleCardGlowMove}
              onPointerLeave={handleCardGlowLeave}
            >
              <div className="work-case-copy scene-copy">
                <motion.span
                  layoutId={`work-shared-beam-${item.slug}`}
                  className="work-shared-beam"
                  aria-hidden="true"
                />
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
                <ul className="work-deliverables">
                  {item.deliverables.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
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
                  isBn={isBn}
                  onInspect={() => setLightboxIndex(diagIdx)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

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
            <motion.span
              layoutId={`work-shared-beam-${item.slug}`}
              className="work-shared-beam is-detail"
              aria-hidden="true"
            />
            <div className="work-case-meta">
              <span className="work-case-status">{item.tag}</span>
              <span aria-hidden="true">·</span>
              <span className="work-case-discipline">{item.discipline}</span>
            </div>
            <h1 id="work-detail-heading" className="work-detail-heading">
              {item.title}
            </h1>
            <p className="work-detail-summary">{item.summary}</p>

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

            <h2 className="work-detail-subhead">
              {isBn ? 'যাচাইকৃত ডেলিভারেবল' : 'Verified deliverables'}
            </h2>
            <ul className="work-deliverables">
              {item.deliverables.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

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
              isBn={isBn}
              onInspect={() => setLightboxIndex(diagIdx)}
            />
          ) : null}
        </div>

        <div className="work-detail-more">
          <p className="eyebrow">{isBn ? 'স্টুডিওর আরও কাজ' : 'More from the studio'}</p>
          <ul className="home-work-grid work-more-grid" role="list">
            {others.map((other) => (
              <li key={other.slug}>
                <a
                  href={`/work/${other.slug}`}
                  className="home-work-card"
                  data-cursor="OPEN"
                  onPointerMove={handleCardGlowMove}
                  onPointerLeave={handleCardGlowLeave}
                  onClick={(e) => handleNav(`/work/${other.slug}`, e)}
                >
                  <div className="home-card-kicker">
                    <span className="home-card-status">{other.tag}</span>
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

      <LightboxModal
        items={gallery.items}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
