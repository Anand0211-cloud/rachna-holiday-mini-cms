import React, { useState, useEffect, useCallback } from 'react';
import '../App.css';
import { DEFAULT_SITE_CONFIG, DEFAULT_SECTIONS, PAGE_SLUG } from '../data/defaultCmsContent';
import { fetchCmsPageData, subscribeHolidayNewsletter } from '../lib/supabase';
import SectionRenderer, { CmsCtaButton, normalizeCtaUrl } from '../components/SectionRenderer';
import AdminCmsDashboard from '../components/AdminCmsDashboard';

const InstagramIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const FacebookIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

function shouldOpenAdminFromLocation() {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const search = window.location.search.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/admin' ||
    path === '/studio-admin' ||
    search.includes('admin=true') ||
    search.includes('dashboard=admin') ||
    hash === '#admin'
  );
}

export default function HolidayMiniPage() {
  const [siteConfig, setSiteConfig] = useState(DEFAULT_SITE_CONFIG);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [fromSupabase, setFromSupabase] = useState(false);
  const [loading, setLoading] = useState(true);

  const [isAdminOpen, setIsAdminOpen] = useState(() => shouldOpenAdminFromLocation());
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Newsletter Popup State
  const [showNewsletterPopup, setShowNewsletterPopup] = useState(false);
  const [newsletterFirstName, setNewsletterFirstName] = useState('');
  const [newsletterLastName, setNewsletterLastName] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);

  const loadCmsData = useCallback(async () => {
    setLoading(true);
    const data = await fetchCmsPageData(PAGE_SLUG);
    setSiteConfig(data.siteConfig);
    setSections(data.sections);
    setNeedsSetup(Boolean(data.needsSetup));
    setFromSupabase(Boolean(data.fromSupabase));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCmsData();
  }, [loadCmsData]);

  // Sync SEO title & meta description from Supabase CMS config
  useEffect(() => {
    if (siteConfig.seo_title) {
      document.title = siteConfig.seo_title;
    }
    if (siteConfig.seo_description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', siteConfig.seo_description);
      }
    }
  }, [siteConfig.seo_title, siteConfig.seo_description]);

  // Route listener for /admin, ?admin=true, #admin
  useEffect(() => {
    const syncRoute = () => setIsAdminOpen(shouldOpenAdminFromLocation());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Newsletter popup trigger
  useEffect(() => {
    if (isAdminOpen || !siteConfig.newsletter_enabled) return;
    const dismissed = sessionStorage.getItem('holiday_cms_newsletter_dismissed');
    if (dismissed) return;
    const delay = Number(siteConfig.newsletter_delay_ms) || 3000;
    const timer = setTimeout(() => setShowNewsletterPopup(true), delay);
    return () => clearTimeout(timer);
  }, [isAdminOpen, siteConfig.newsletter_enabled, siteConfig.newsletter_delay_ms]);

  // Re-fetch fresh Supabase CMS data whenever returning to a frontend tab
  useEffect(() => {
    if (isAdminOpen) return;
    const handleFocus = () => {
      loadCmsData();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadCmsData();
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAdminOpen, loadCmsData]);

  const openAdmin = () => {
    setIsAdminOpen(true);
    window.history.pushState({}, '', '/admin');
  };

  const closeAdmin = () => {
    setIsAdminOpen(false);
    window.history.pushState({}, '', '/');
    loadCmsData();
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    setNewsletterError('');
    setNewsletterLoading(true);
    const res = await subscribeHolidayNewsletter({
      email: newsletterEmail,
      firstName: newsletterFirstName,
      lastName: newsletterLastName,
      source: 'holiday_popup'
    });
    setNewsletterLoading(false);

    if (res.success) {
      setNewsletterSubmitted(true);
      sessionStorage.setItem('holiday_cms_newsletter_dismissed', 'true');
      setTimeout(() => {
        setShowNewsletterPopup(false);
        setNewsletterSubmitted(false);
        setNewsletterFirstName('');
        setNewsletterLastName('');
        setNewsletterEmail('');
      }, 2400);
    } else {
      setNewsletterError(res.error || 'Could not save your subscription right now.');
    }
  };

  // =========================================================================
  // ADMIN CMS VIEW
  // =========================================================================
  if (isAdminOpen) {
    return (
      <AdminCmsDashboard
        siteConfig={siteConfig}
        sections={sections}
        needsSetup={needsSetup}
        fromSupabase={fromSupabase}
        onSiteConfigChange={setSiteConfig}
        onSectionsChange={setSections}
        onRefreshData={loadCmsData}
        onCloseAdmin={closeAdmin}
      />
    );
  }

  // =========================================================================
  // PUBLIC LANDING PAGE (100% CMS-DRIVEN)
  // =========================================================================
  const visibleSections = sections.filter((s) => s && s.is_visible !== false);

  return (
    <div className="landing-page" data-cms-source={fromSupabase ? 'supabase' : 'default'} data-cms-loading={loading ? 'true' : 'false'}>
      {/* Announcement Bar */}
      {siteConfig.announcement_visible !== false && siteConfig.announcement_text && (
        <div className="cms-announcement-bar">
          <span>✨ {siteConfig.announcement_text}</span>
        </div>
      )}

      {/* Header */}
      <header className="site-header">
        <div className="nav-container">
          <a href="#" className="brand-logo-wrap">
            {siteConfig.logo_url && (
              <img
                src={siteConfig.logo_url}
                alt={siteConfig.footer_brand || 'Photography by Rachna'}
                className="site-header-logo"
              />
            )}
          </a>

          <div className="header-right-action" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {siteConfig.header_tagline && (
              <span className="header-atelier-text">{siteConfig.header_tagline}</span>
            )}
            {siteConfig.header_cta_visible !== false && siteConfig.header_cta_label && (
              <CmsCtaButton
                label={siteConfig.header_cta_label}
                url={siteConfig.header_cta_url}
                newTab={siteConfig.header_cta_new_tab}
                styleType="primary"
                className="nav-cta"
              />
            )}
          </div>
        </div>
      </header>

      {/* Dynamic CMS Sections */}
      <main>
        {visibleSections.map((section) => (
          <SectionRenderer key={section.id} section={section} />
        ))}
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          {siteConfig.footer_brand && <div className="footer-brand">{siteConfig.footer_brand}</div>}
          {siteConfig.footer_subtitle && <div className="footer-subtitle">{siteConfig.footer_subtitle}</div>}

          <div className="footer-social-links">
            {siteConfig.instagram_url && (
              <a
                href={normalizeCtaUrl(siteConfig.instagram_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="Instagram"
              >
                <InstagramIcon size={20} />
              </a>
            )}
            {siteConfig.facebook_url && (
              <a
                href={normalizeCtaUrl(siteConfig.facebook_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="Facebook"
              >
                <FacebookIcon size={20} />
              </a>
            )}
          </div>

          <div className="footer-divider" />

          <p className="footer-bottom">
            © {new Date().getFullYear()} {siteConfig.footer_copyright}
          </p>

          <div style={{ textAlign: 'center', marginTop: '14px', display: 'flex', justifyContent: 'center', gap: '18px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="footer-admin-link"
              title="Studio Terms & Conditions"
            >
              {siteConfig.terms_button_label || 'Studio Terms & Conditions'}
            </button>
            <button
              type="button"
              onClick={openAdmin}
              className="footer-admin-link"
              title="Open Studio CMS Dashboard"
            >
              Studio CMS
            </button>
          </div>
        </div>
      </footer>

      {/* Newsletter Popup Modal */}
      {showNewsletterPopup && siteConfig.newsletter_enabled !== false && (
        <div
          className="newsletter-popup-overlay"
          onClick={() => {
            setShowNewsletterPopup(false);
            sessionStorage.setItem('holiday_cms_newsletter_dismissed', 'true');
          }}
        >
          <div className="newsletter-popup-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => {
                setShowNewsletterPopup(false);
                sessionStorage.setItem('holiday_cms_newsletter_dismissed', 'true');
              }}
              className="newsletter-popup-close"
              aria-label="Close newsletter popup"
            >
              ✕
            </button>

            <div className="newsletter-popup-brand">{siteConfig.newsletter_brand}</div>
            <h3 className="newsletter-popup-title">{siteConfig.newsletter_title}</h3>
            <p className="newsletter-popup-desc">{siteConfig.newsletter_description}</p>

            {newsletterSubmitted ? (
              <div style={{ padding: '18px 20px', background: '#E6F4EA', borderRadius: '3px', color: '#137333', fontWeight: 500, fontSize: '0.88rem', lineHeight: 1.5 }}>
                ✓ {siteConfig.newsletter_success_message}
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="newsletter-popup-form">
                {newsletterError && (
                  <div className="portal-error-msg" style={{ marginBottom: '10px' }}>
                    {newsletterError}
                  </div>
                )}
                <div className="newsletter-popup-name-row">
                  <input
                    type="text"
                    placeholder="First Name"
                    value={newsletterFirstName}
                    onChange={(e) => setNewsletterFirstName(e.target.value)}
                    className="newsletter-popup-input"
                    autoComplete="given-name"
                  />
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={newsletterLastName}
                    onChange={(e) => setNewsletterLastName(e.target.value)}
                    className="newsletter-popup-input"
                    autoComplete="family-name"
                  />
                </div>
                <input
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  className="newsletter-popup-input"
                  autoComplete="email"
                />
                <button
                  type="submit"
                  disabled={newsletterLoading}
                  className="btn-primary-luxury newsletter-popup-submit"
                >
                  {newsletterLoading ? 'CONFIRMING...' : siteConfig.newsletter_cta_label}
                </button>
                <p className="newsletter-popup-privacy">{siteConfig.newsletter_privacy_note}</p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="terms-modal-overlay" onClick={() => setShowTermsModal(false)}>
          <div className="terms-popup-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="terms-popup-header">
              <div className="terms-popup-brand">
                <span className="terms-badge-label">Studio Policy &amp; Agreement</span>
                <h2 className="terms-popup-title">Terms &amp; Conditions</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="terms-close-btn"
                aria-label="Close Terms"
              >
                ✕
              </button>
            </div>
            <div className="terms-popup-body">
              {siteConfig.terms_intro && (
                <div className="terms-intro-box">{siteConfig.terms_intro}</div>
              )}
              {(siteConfig.terms_clauses || '').split('\n\n').map((block, i) => (
                <div key={i} className="terms-policy-section">
                  <p style={{ whiteSpace: 'pre-line' }}>{block}</p>
                </div>
              ))}
            </div>
            <div className="terms-popup-footer">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="btn-primary-luxury"
                style={{ width: '100%', textAlign: 'center' }}
              >
                I Understand &amp; Agree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
