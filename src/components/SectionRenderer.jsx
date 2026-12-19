import React from 'react';
import { MapPin } from 'lucide-react';

/**
 * Normalize CMS button/social URLs so external links entered without `https://`
 * (e.g. `honeybook.com/book`, `www.example.com`, `/example.com`) always open
 * directly instead of resolving relative to this website's path.
 */
export function normalizeCtaUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('#')) return trimmed;
  if (/^(https?:\/\/|mailto:|tel:|sms:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return `mailto:${trimmed}`;
  // Strip accidental leading slash on domain names like `/example.com/...`
  if (/^\/([a-z0-9-]+\.)+[a-z]{2,}(\/|$|\?|#)/i.test(trimmed)) {
    return `https://${trimmed.slice(1)}`;
  }
  if (trimmed.startsWith('/')) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Reusable editable CTA link button.
 * Supports internal #anchors (smooth scroll), mailto:, tel:, and external URLs.
 */
export function CmsCtaButton({
  label,
  url,
  newTab = false,
  styleType = 'primary',
  className = '',
  fullWidth = false
}) {
  if (!label || !label.trim()) return null;
  const href = normalizeCtaUrl(url);
  const isHash = href.startsWith('#') && href.length > 1;
  const btnClass = styleType === 'secondary' ? 'btn-secondary-luxury' : 'btn-primary-luxury';

  const handleClick = (e) => {
    if (isHash) {
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <a
      href={href}
      target={newTab && !isHash ? '_blank' : undefined}
      rel={newTab && !isHash ? 'noopener noreferrer' : undefined}
      onClick={handleClick}
      className={`${btnClass} ${className}`.trim()}
      style={fullWidth ? { width: '100%', textAlign: 'center' } : undefined}
    >
      {label}
    </a>
  );
}

function ResponsivePicture({ desktop, mobile, alt, className = '', loading }) {
  const src = desktop || mobile;
  if (!src) return null;
  return (
    <picture>
      {mobile && mobile !== desktop && (
        <source media="(max-width: 768px)" srcSet={mobile} />
      )}
      <img
        src={src}
        alt={alt || ''}
        className={className}
        loading={loading}
      />
    </picture>
  );
}

function renderMultiline(text) {
  if (!text) return null;
  const lines = String(text).split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {line}
      {i < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

function normalizeParagraphs(content) {
  if (Array.isArray(content?.paragraphs)) {
    return content.paragraphs.filter((p) => typeof p === 'string' && p.trim().length > 0);
  }
  return [];
}

/**
 * Renders any CMS section in Rachna's editorial design with full 4-orientation support:
 *   - 'image-left'   -> Image on left, text on right (2-column split)
 *   - 'image-right'  -> Text on left, image on right (2-column split)
 *   - 'image-top'    -> Image on top, text below (stacked)
 *   - 'image-bottom' -> Text on top, image below (stacked)
 */
export default function SectionRenderer({ section }) {
  if (!section || section.is_visible === false) return null;

  const {
    id,
    section_type: sectionType,
    orientation = 'image-left',
    background_style: bgStyle = 'cream',
    content = {}
  } = section;

  const anchorId = content.anchor_id || id;
  const bgClass = `cms-bg-${bgStyle || 'cream'}`;
  const layoutClass = `cms-layout-${orientation || 'image-left'}`;
  const hasImage = Boolean(content.image_desktop || content.image_mobile);
  const paragraphs = normalizeParagraphs(content);
  const showCta = Boolean(content.cta_visible && content.cta_label);

  // -------------------------------------------------------------------------
  // 1. HERO SECTION (supports all 4 orientations)
  // -------------------------------------------------------------------------
  if (sectionType === 'hero') {
    const heroHeader = (
      <div className="hero-top-header">
        {content.year_tag && <span className="hero-year-tag">{content.year_tag}</span>}
        <div className="hero-title-wrapper">
          <span className="hero-heading-line" aria-hidden="true"></span>
          <h1 className="hero-main-title">{renderMultiline(content.heading)}</h1>
          <span className="hero-heading-line" aria-hidden="true"></span>
        </div>
      </div>
    );

    const heroMedia = hasImage ? (
      <div className="hero-image-wrapper cms-media-slot">
        <ResponsivePicture
          desktop={content.image_desktop}
          mobile={content.image_mobile}
          alt={content.image_alt || content.heading}
          className="hero-image"
        />
        {content.image_caption && (
          <div className="cms-image-caption-bar">{content.image_caption}</div>
        )}
      </div>
    ) : null;

    const heroCopy = (
      <div className="hero-content cms-text-slot">
        {content.days_tag && <span className="hero-days-tag">{content.days_tag}</span>}
        {(content.dates_headline || content.dates_subheadline) && (
          <h2 className="hero-dates-headline">
            {renderMultiline(content.dates_headline)}
            {content.dates_subheadline && (
              <>
                <br />
                <span style={{ fontSize: '0.82em', fontWeight: 500, letterSpacing: '0.03em' }}>
                  {content.dates_subheadline}
                </span>
              </>
            )}
          </h2>
        )}
        {paragraphs.map((p, idx) => (
          <p key={idx} className="hero-description">
            {renderMultiline(p)}
          </p>
        ))}
        {content.highlight_note && (
          <p className="hero-urgency-note">
            <span className="hero-gold-accent">{content.highlight_note}</span>
          </p>
        )}
        {showCta && (
          <div className="hero-cta-wrapper">
            <CmsCtaButton
              label={content.cta_label}
              url={content.cta_url}
              newTab={content.cta_new_tab}
              styleType={content.cta_style}
            />
          </div>
        )}
      </div>
    );

    const isSplit = orientation === 'image-left' || orientation === 'image-right';

    return (
      <section id={anchorId} className={`hero-section cms-section ${bgClass}`}>
        <div className="container">
          {heroHeader}
          {isSplit && heroMedia ? (
            <div className={`cms-flex-section ${layoutClass} cms-hero-split`}>
              {heroMedia}
              {heroCopy}
            </div>
          ) : (
            <div className={`cms-flex-section ${layoutClass}`}>
              {heroMedia}
              {heroCopy}
            </div>
          )}
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 2. EDITORIAL STORY SECTION (supports optional image + all 4 orientations)
  // -------------------------------------------------------------------------
  if (sectionType === 'editorial') {
    const mediaEl = hasImage ? (
      <div className="cms-media-slot cms-editorial-media">
        <ResponsivePicture
          desktop={content.image_desktop}
          mobile={content.image_mobile}
          alt={content.image_alt || content.heading}
          className="cms-rounded-img"
        />
        {content.image_caption && (
          <div className="cms-image-caption-bar">{content.image_caption}</div>
        )}
      </div>
    ) : null;

    const textEl = (
      <div className="editorial-story-card cms-text-slot" style={hasImage ? { margin: 0, maxWidth: 'none' } : undefined}>
        {content.script_badge && (
          <div className="editorial-script-badge">{content.script_badge}</div>
        )}
        {content.heading && (
          <h2 className="editorial-main-headline">{renderMultiline(content.heading)}</h2>
        )}
        <div className="editorial-gold-divider" />
        <div className="editorial-paragraphs-wrap">
          {paragraphs.map((p, idx) => (
            <p
              key={idx}
              className={idx === 0 ? 'editorial-lead-paragraph' : 'editorial-sub-paragraph'}
            >
              {renderMultiline(p)}
            </p>
          ))}
          {content.italic_note && (
            <p className="editorial-sub-paragraph">
              <em>{content.italic_note}</em>
            </p>
          )}
        </div>
        {showCta && (
          <div className="cms-cta-row cms-cta-center">
            <CmsCtaButton
              label={content.cta_label}
              url={content.cta_url}
              newTab={content.cta_new_tab}
              styleType={content.cta_style}
            />
          </div>
        )}
      </div>
    );

    return (
      <section id={anchorId} className={`unforgettable-section cms-section ${bgClass}`}>
        <div className="container">
          {mediaEl ? (
            <div className={`cms-flex-section ${layoutClass}`}>
              {mediaEl}
              {textEl}
            </div>
          ) : (
            textEl
          )}
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 3. SPLIT OFFER / PRICING SECTION (supports all 4 orientations)
  // -------------------------------------------------------------------------
  if (sectionType === 'split_offer') {
    const bullets = Array.isArray(content.bullet_items)
      ? content.bullet_items.filter((b) => typeof b === 'string' && b.trim())
      : [];
    const scheduleItems = Array.isArray(content.schedule_items)
      ? content.schedule_items.filter((s) => s && (s.date || s.location))
      : [];

    const mediaEl = hasImage ? (
      <div className="dates-image-box cms-media-slot">
        <ResponsivePicture
          desktop={content.image_desktop}
          mobile={content.image_mobile}
          alt={content.image_alt || content.heading}
          className="dates-image"
        />
        {content.image_caption && (
          <div className="cms-image-caption-bar">{content.image_caption}</div>
        )}
      </div>
    ) : null;

    const textEl = (
      <div className="dates-content-box cms-text-slot">
        {content.heading && (
          <h2 className="dates-title">{renderMultiline(content.heading)}</h2>
        )}
        {content.subheading && (
          <p className="dates-subtitle">{content.subheading}</p>
        )}
        {content.price && (
          <div className="dates-price-tag">
            <span className="dates-price-amount">{content.price}</span>
          </div>
        )}
        {bullets.length > 0 && (
          <ul className="dates-list">
            {bullets.map((item, idx) => (
              <li key={idx}>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
        {scheduleItems.length > 0 && (
          <div className="dates-schedule-callout">
            {content.schedule_label && (
              <span className="dates-schedule-label">{content.schedule_label}</span>
            )}
            <div className="dates-schedule-days">
              {scheduleItems.map((sched, idx) => (
                <div key={idx} className="dates-schedule-item">
                  <MapPin size={15} className="dates-schedule-pin" />
                  {sched.date && (
                    <span className="dates-schedule-date">{sched.date}</span>
                  )}
                  {sched.location && (
                    <span className="dates-schedule-location">{sched.location}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {showCta && (
          <CmsCtaButton
            label={content.cta_label}
            url={content.cta_url}
            newTab={content.cta_new_tab}
            styleType={content.cta_style}
            fullWidth={orientation === 'image-left' || orientation === 'image-right'}
          />
        )}
      </div>
    );

    return (
      <section id={anchorId} className={`dates-section cms-section ${bgClass}`}>
        <div className="container">
          <div className={`cms-flex-section cms-offer-layout ${layoutClass} ${!mediaEl ? 'cms-no-media' : ''}`}>
            {mediaEl}
            {textEl}
          </div>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 4. PORTFOLIO GALLERY SECTION
  // -------------------------------------------------------------------------
  if (sectionType === 'portfolio') {
    const items = Array.isArray(content.items) ? content.items : [];
    return (
      <section id={anchorId} className={`portfolio-section cms-section ${bgClass}`}>
        <div className="container">
          <div className="portfolio-header">
            {content.eyebrow && <span className="section-tag">{content.eyebrow}</span>}
            {content.heading && (
              <h2 className="section-title">{renderMultiline(content.heading)}</h2>
            )}
            <div className="section-title-divider" />
          </div>
          {items.length > 0 && (
            <div className="portfolio-grid">
              {items.map((item, idx) => (
                <div key={item.id || idx} className="portfolio-item">
                  <ResponsivePicture
                    desktop={item.desktop || item.src}
                    mobile={item.mobile || item.desktop || item.src}
                    alt={item.alt || item.title || `Portfolio photograph ${idx + 1}`}
                    className="portfolio-img"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          )}
          {showCta && (
            <div className="cms-cta-row cms-cta-center" style={{ marginTop: '40px' }}>
              <CmsCtaButton
                label={content.cta_label}
                url={content.cta_url}
                newTab={content.cta_new_tab}
                styleType={content.cta_style}
              />
            </div>
          )}
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 5. SPLIT STORY (e.g. Embrace Traditions — supports all 4 orientations)
  // -------------------------------------------------------------------------
  if (sectionType === 'split_story') {
    const mediaEl = hasImage ? (
      <div className="traditions-image-card cms-media-slot">
        <ResponsivePicture
          desktop={content.image_desktop}
          mobile={content.image_mobile}
          alt={content.image_alt || content.heading}
          className="traditions-split-img"
        />
        {content.image_caption && (
          <div className="traditions-image-caption">{content.image_caption}</div>
        )}
      </div>
    ) : null;

    const textEl = (
      <div className="traditions-content-card cms-text-slot">
        {content.eyebrow && (
          <span className="section-tag traditions-tag">{content.eyebrow}</span>
        )}
        {content.heading && (
          <h2 className="section-title traditions-heading">{renderMultiline(content.heading)}</h2>
        )}
        <div className="traditions-gold-divider" />
        <div className="traditions-text-wrap">
          {content.lead_paragraph && (
            <p className="traditions-lead-text">{renderMultiline(content.lead_paragraph)}</p>
          )}
          {content.quote && (
            <div className="traditions-season-quote">{content.quote}</div>
          )}
          {content.body_paragraph && (
            <p className="traditions-body-text">{renderMultiline(content.body_paragraph)}</p>
          )}
          {paragraphs.map((p, idx) => (
            <p key={idx} className="traditions-body-text">{renderMultiline(p)}</p>
          ))}
        </div>
        {content.callout_text && (
          <div className="traditions-ps-callout">
            <p className="ps-text">{content.callout_text}</p>
          </div>
        )}
        {showCta && (
          <div className="cms-cta-row">
            <CmsCtaButton
              label={content.cta_label}
              url={content.cta_url}
              newTab={content.cta_new_tab}
              styleType={content.cta_style}
            />
          </div>
        )}
      </div>
    );

    return (
      <section id={anchorId} className={`traditions-section cms-section ${bgClass}`}>
        <div className="container">
          <div className={`cms-flex-section cms-story-layout ${layoutClass} ${!mediaEl ? 'cms-no-media' : ''}`}>
            {mediaEl}
            {textEl}
          </div>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 6. TESTIMONIALS SECTION
  // -------------------------------------------------------------------------
  if (sectionType === 'testimonials') {
    const list = Array.isArray(content.testimonials) ? content.testimonials : [];
    return (
      <section id={anchorId} className={`holiday-testimonials-section cms-section ${bgClass}`}>
        <div className="container">
          <div className="section-header text-center" style={{ marginBottom: '48px', textAlign: 'center' }}>
            {content.eyebrow && <span className="section-tag">{content.eyebrow}</span>}
            {content.heading && (
              <h2 className="section-title" style={{ letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                {renderMultiline(content.heading)}
              </h2>
            )}
            <div className="section-title-divider" />
          </div>
          <div className="holiday-testimonial-grid">
            {list.map((item, idx) => (
              <div key={item.id || idx} className="holiday-testimonial-card">
                {item.image && (
                  <div className="holiday-testimonial-img-wrap">
                    <img
                      src={item.image}
                      alt={item.alt || item.author || 'Client portrait'}
                      className="holiday-testimonial-img"
                    />
                  </div>
                )}
                <div className="holiday-testimonial-body">
                  {item.headline && (
                    <h3 className="holiday-testimonial-headline">{item.headline}</h3>
                  )}
                  {item.quote && (
                    <p className="holiday-testimonial-quote">{renderMultiline(item.quote)}</p>
                  )}
                  {item.author && (
                    <div className="holiday-testimonial-author">{item.author}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {showCta && (
            <div className="cms-cta-row cms-cta-center" style={{ marginTop: '40px' }}>
              <CmsCtaButton
                label={content.cta_label}
                url={content.cta_url}
                newTab={content.cta_new_tab}
                styleType={content.cta_style}
              />
            </div>
          )}
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // 7. SPLIT SHOWCASE (Wall Art, About Rachna) & CUSTOM MEDIA + TEXT
  //    Full 4-orientation support: image-left / image-right / image-top / image-bottom
  // -------------------------------------------------------------------------
  const isAboutStyle = Boolean(content.script_badge && content.signature);
  const bullets = Array.isArray(content.bullet_items)
    ? content.bullet_items.filter((b) => typeof b === 'string' && b.trim())
    : [];

  const mediaEl = hasImage ? (
    <div className="cms-media-slot cms-showcase-media">
      <ResponsivePicture
        desktop={content.image_desktop}
        mobile={content.image_mobile}
        alt={content.image_alt || content.heading}
        className="cms-showcase-img"
      />
      {content.image_caption && (
        <div className="cms-image-caption-bar">{content.image_caption}</div>
      )}
    </div>
  ) : null;

  const textEl = (
    <div className="cms-text-slot cms-showcase-content">
      {content.script_badge && content.signature ? (
        <div className="about-header-tagline">
          <span className="about-script">{content.script_badge}</span>
          {content.eyebrow && <span className="about-name">{content.eyebrow}</span>}
        </div>
      ) : (
        <>
          {content.script_badge && (
            <div className="editorial-script-badge cms-custom-script">{content.script_badge}</div>
          )}
          {content.eyebrow && <span className="section-tag">{content.eyebrow}</span>}
        </>
      )}

      {content.heading && (
        isAboutStyle ? (
          <h3 className="about-headline">{renderMultiline(content.heading)}</h3>
        ) : (
          <h2 className="wall-art-heading cms-showcase-heading">
            {renderMultiline(content.heading)}
          </h2>
        )
      )}

      {content.subheading && (
        <p className="cms-showcase-subheading">{content.subheading}</p>
      )}

      {!isAboutStyle && <div className="wall-art-gold-rule cms-showcase-rule" />}

      {paragraphs.map((p, idx) => (
        <p key={idx} className={isAboutStyle ? 'about-paragraph' : 'wall-art-text cms-showcase-text'}>
          {renderMultiline(p)}
        </p>
      ))}

      {content.quote && (
        <div className="traditions-season-quote" style={{ margin: '14px 0' }}>
          {content.quote}
        </div>
      )}

      {bullets.length > 0 && (
        <ul className="dates-list cms-custom-bullets">
          {bullets.map((item, idx) => (
            <li key={idx}>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      {content.callout_text && (
        <div className="traditions-ps-callout" style={{ marginTop: '14px' }}>
          <p className="ps-text">{content.callout_text}</p>
        </div>
      )}

      {(content.signoff_label || content.signature) && (
        <div className="about-signoff">
          {content.signoff_label && (
            <span className="about-signoff-label">{content.signoff_label}</span>
          )}
          {content.signature && (
            <span className="about-signature">{content.signature}</span>
          )}
        </div>
      )}

      {showCta && (
        <div className="cms-cta-row">
          <CmsCtaButton
            label={content.cta_label}
            url={content.cta_url}
            newTab={content.cta_new_tab}
            styleType={content.cta_style}
          />
        </div>
      )}
    </div>
  );

  return (
    <section
      id={anchorId}
      className={`cms-section ${isAboutStyle ? 'about-rachna-section' : 'wall-art-section'} ${bgClass}`}
    >
      <div className="container">
        <div className={`cms-flex-section cms-showcase-layout ${layoutClass} ${!mediaEl ? 'cms-no-media' : ''}`}>
          {mediaEl}
          {textEl}
        </div>
      </div>
    </section>
  );
}
