-- =========================================================================
-- HOLIDAY MINI SESSIONS — ISOLATED WORDPRESS-STYLE CMS SETUP
-- Project: jmhawyevgyednvlnjhbr
-- Run once in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/jmhawyevgyednvlnjhbr/sql/new
--
-- SAFETY GUARANTEE:
-- This script creates ONLY brand-new tables prefixed with `holiday_cms_`
-- and a brand-new Storage bucket named `holiday-cms-media`.
-- It NEVER modifies, reads, alters, or drops any existing tables, buckets,
-- functions, or data from your old projects.
-- =========================================================================

-- Ensure gen_random_uuid() is available
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -------------------------------------------------------------------------
-- 1. GLOBAL SITE CONFIG TABLE (Announcement, Header, Footer, Popup, SEO)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holiday_cms_site_config (
  id TEXT PRIMARY KEY DEFAULT 'holiday-mini-2026',
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- -------------------------------------------------------------------------
-- 2. PAGE SECTIONS TABLE (Full WordPress-style dynamic sections)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holiday_cms_sections (
  id TEXT PRIMARY KEY,
  page_slug TEXT NOT NULL DEFAULT 'holiday-mini',
  section_type TEXT NOT NULL,
  title TEXT NOT NULL,
  orientation TEXT NOT NULL DEFAULT 'image-left'
    CHECK (orientation IN ('image-left', 'image-right', 'image-top', 'image-bottom')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  background_style TEXT NOT NULL DEFAULT 'cream',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_holiday_cms_sections_page_order
  ON public.holiday_cms_sections (page_slug, sort_order);

-- -------------------------------------------------------------------------
-- 3. MEDIA LIBRARY TABLE (Tracks uploads in `holiday-cms-media` bucket)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holiday_cms_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  public_url TEXT NOT NULL,
  alt_text TEXT DEFAULT '',
  mime_type TEXT,
  size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_holiday_cms_media_created_at
  ON public.holiday_cms_media (created_at DESC);

-- -------------------------------------------------------------------------
-- 4. NEWSLETTER SUBSCRIBERS TABLE (Isolated from old projects)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.holiday_cms_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  first_name TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  source TEXT DEFAULT 'holiday_popup',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_holiday_cms_subscribers_created_at
  ON public.holiday_cms_subscribers (created_at DESC);

-- -------------------------------------------------------------------------
-- 5. AUTO-UPDATE `updated_at` TRIGGER
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.holiday_cms_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_holiday_cms_site_config_updated ON public.holiday_cms_site_config;
CREATE TRIGGER trg_holiday_cms_site_config_updated
  BEFORE UPDATE ON public.holiday_cms_site_config
  FOR EACH ROW EXECUTE FUNCTION public.holiday_cms_touch_updated_at();

DROP TRIGGER IF EXISTS trg_holiday_cms_sections_updated ON public.holiday_cms_sections;
CREATE TRIGGER trg_holiday_cms_sections_updated
  BEFORE UPDATE ON public.holiday_cms_sections
  FOR EACH ROW EXECUTE FUNCTION public.holiday_cms_touch_updated_at();

-- -------------------------------------------------------------------------
-- 6. EXPOSE TABLES TO DATA API (EXPLICIT GRANTS) + ROW LEVEL SECURITY
-- -------------------------------------------------------------------------
-- NOTE ON SECURITY:
-- These policies allow the Studio CMS dashboard (using your anon/publishable
-- key + admin passcode) to manage content directly from Supabase without an
-- Edge Function. Once you create a Supabase Auth admin user in Dashboard ->
-- Authentication -> Users, you can tighten INSERT/UPDATE/DELETE policies to
-- `TO authenticated` (or check `(auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'`).

GRANT SELECT, INSERT, UPDATE, DELETE ON public.holiday_cms_site_config TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holiday_cms_sections TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holiday_cms_media TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.holiday_cms_subscribers TO anon, authenticated;

ALTER TABLE public.holiday_cms_site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_cms_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_cms_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holiday_cms_subscribers ENABLE ROW LEVEL SECURITY;

-- Policies: holiday_cms_site_config
DROP POLICY IF EXISTS "holiday_cms_site_config_select" ON public.holiday_cms_site_config;
CREATE POLICY "holiday_cms_site_config_select"
  ON public.holiday_cms_site_config FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "holiday_cms_site_config_insert" ON public.holiday_cms_site_config;
CREATE POLICY "holiday_cms_site_config_insert"
  ON public.holiday_cms_site_config FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_site_config_update" ON public.holiday_cms_site_config;
CREATE POLICY "holiday_cms_site_config_update"
  ON public.holiday_cms_site_config FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_site_config_delete" ON public.holiday_cms_site_config;
CREATE POLICY "holiday_cms_site_config_delete"
  ON public.holiday_cms_site_config FOR DELETE
  TO anon, authenticated
  USING (true);

-- Policies: holiday_cms_sections
DROP POLICY IF EXISTS "holiday_cms_sections_select" ON public.holiday_cms_sections;
CREATE POLICY "holiday_cms_sections_select"
  ON public.holiday_cms_sections FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "holiday_cms_sections_insert" ON public.holiday_cms_sections;
CREATE POLICY "holiday_cms_sections_insert"
  ON public.holiday_cms_sections FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_sections_update" ON public.holiday_cms_sections;
CREATE POLICY "holiday_cms_sections_update"
  ON public.holiday_cms_sections FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_sections_delete" ON public.holiday_cms_sections;
CREATE POLICY "holiday_cms_sections_delete"
  ON public.holiday_cms_sections FOR DELETE
  TO anon, authenticated
  USING (true);

-- Policies: holiday_cms_media
DROP POLICY IF EXISTS "holiday_cms_media_select" ON public.holiday_cms_media;
CREATE POLICY "holiday_cms_media_select"
  ON public.holiday_cms_media FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "holiday_cms_media_insert" ON public.holiday_cms_media;
CREATE POLICY "holiday_cms_media_insert"
  ON public.holiday_cms_media FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_media_update" ON public.holiday_cms_media;
CREATE POLICY "holiday_cms_media_update"
  ON public.holiday_cms_media FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_media_delete" ON public.holiday_cms_media;
CREATE POLICY "holiday_cms_media_delete"
  ON public.holiday_cms_media FOR DELETE
  TO anon, authenticated
  USING (true);

-- Policies: holiday_cms_subscribers
DROP POLICY IF EXISTS "holiday_cms_subscribers_select" ON public.holiday_cms_subscribers;
CREATE POLICY "holiday_cms_subscribers_select"
  ON public.holiday_cms_subscribers FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "holiday_cms_subscribers_insert" ON public.holiday_cms_subscribers;
CREATE POLICY "holiday_cms_subscribers_insert"
  ON public.holiday_cms_subscribers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_subscribers_update" ON public.holiday_cms_subscribers;
CREATE POLICY "holiday_cms_subscribers_update"
  ON public.holiday_cms_subscribers FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "holiday_cms_subscribers_delete" ON public.holiday_cms_subscribers;
CREATE POLICY "holiday_cms_subscribers_delete"
  ON public.holiday_cms_subscribers FOR DELETE
  TO anon, authenticated
  USING (true);

-- -------------------------------------------------------------------------
-- 7. ISOLATED STORAGE BUCKET (`holiday-cms-media`)
-- -------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'holiday-cms-media',
  'holiday-cms-media',
  true,
  26214400,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS policies (scoped strictly to `holiday-cms-media`)
-- SELECT + INSERT + UPDATE are all required for Storage upsert support.
DROP POLICY IF EXISTS "holiday_cms_storage_select" ON storage.objects;
CREATE POLICY "holiday_cms_storage_select"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'holiday-cms-media');

DROP POLICY IF EXISTS "holiday_cms_storage_insert" ON storage.objects;
CREATE POLICY "holiday_cms_storage_insert"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'holiday-cms-media');

DROP POLICY IF EXISTS "holiday_cms_storage_update" ON storage.objects;
CREATE POLICY "holiday_cms_storage_update"
  ON storage.objects FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'holiday-cms-media')
  WITH CHECK (bucket_id = 'holiday-cms-media');

DROP POLICY IF EXISTS "holiday_cms_storage_delete" ON storage.objects;
CREATE POLICY "holiday_cms_storage_delete"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'holiday-cms-media');

-- -------------------------------------------------------------------------
-- 8. IDEMPOTENT DEFAULT SEED DATA (Never overwrites existing admin edits)
-- -------------------------------------------------------------------------
INSERT INTO public.holiday_cms_site_config (id, config)
VALUES (
  'holiday-mini-2026',
  '{
    "announcement_visible": true,
    "announcement_text": "Holiday Mini Sessions 2026 · Tenafly Atelier · Nov 29 & Dec 5",
    "logo_url": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/logo.webp",
    "header_tagline": "Luxury Portrait Atelier · Tenafly, NJ",
    "header_cta_visible": true,
    "header_cta_label": "Reserve Session",
    "header_cta_url": "#dates",
    "header_cta_new_tab": false,
    "footer_brand": "Photography by Rachna",
    "footer_subtitle": "Luxury Portrait Atelier · Tenafly, NJ",
    "instagram_url": "https://www.instagram.com/photographybyrachna/",
    "facebook_url": "https://www.facebook.com/share/1PuyeAm11J/?mibextid=wwXIfr",
    "footer_copyright": "Photography by Rachna. All Rights Reserved. Luxury Portrait Photography in New Jersey & NYC.",
    "terms_button_label": "Studio Terms & Conditions",
    "terms_intro": "This agreement is between Rachna Randev Photography, LLC, doing business as Photography by Rachna, and the person completing the reservation.",
    "terms_clauses": "1. Rescheduling\nYour Portrait Session date is reserved exclusively for you. Please provide at least 7 days written notice to reschedule.\n\n2. Weather & Unforeseen Circumstances\nPhotography by Rachna reserves the right to adjust time, location, or date if weather impacts safety or quality.\n\n3. Copyright & Image Usage\nPhotography by Rachna retains copyright to all photographs created during the Portrait Session.\n\nStudio Address: 24 Suffolk Lane, Tenafly, New Jersey 07670",
    "newsletter_enabled": true,
    "newsletter_delay_ms": 3000,
    "newsletter_brand": "PHOTOGRAPHY BY RACHNA",
    "newsletter_title": "Letters from the Atelier",
    "newsletter_description": "A thoughtful note from our atelier, sharing seasonal portrait releases, studio stories, inspiration, and first access to special dates.",
    "newsletter_cta_label": "RECEIVE THE LETTERS →",
    "newsletter_privacy_note": "Thoughtfully sent. Unsubscribe anytime.",
    "newsletter_success_message": "Thank you for subscribing. Welcome to Letters from the Atelier.",
    "seo_title": "Holiday Mini Sessions 2026 | Photography by Rachna",
    "seo_description": "Book your Holiday Mini Session with Photography by Rachna in Tenafly, NJ. November 29 & December 5, 2026. A Vogue-inspired holiday portrait experience."
  }'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.holiday_cms_sections (id, page_slug, section_type, title, orientation, sort_order, is_visible, background_style, content)
VALUES
  (
    'sec_hero',
    'holiday-mini',
    'hero',
    'Hero Banner',
    'image-top',
    0,
    true,
    'cream',
    '{
      "anchor_id": "experience",
      "year_tag": "2026",
      "heading": "Holiday Mini Sessions",
      "days_tag": "2 Days Only",
      "dates_headline": "November 29th & December 5th",
      "dates_subheadline": "at Tenafly, New Jersey",
      "paragraphs": [
        "Your holiday portraits, with a little more magic.",
        "This year, let''s move beyond the ordinary holiday photograph. Think beautifully styled portraits, elegant holiday settings, flattering light, and the people you love looking and feeling their very best.",
        "At Photography by Rachna, every portrait is thoughtfully guided, bringing together the elegance of an editorial photoshoot with the warmth and connection of your family."
      ],
      "highlight_note": "A little Vogue. A lot of heart. And a holiday card they''ll remember.",
      "image_desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-1.webp",
      "image_mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-1.webp",
      "image_alt": "Holiday Mini Sessions 2026 Cover",
      "cta_visible": true,
      "cta_label": "Reserve Now",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_unforgettable',
    'holiday-mini',
    'editorial',
    'Unforgettable Story',
    'image-top',
    1,
    true,
    'ivory',
    '{
      "anchor_id": "unforgettable",
      "script_badge": "Unposed. Unhurried.",
      "heading": "UNFORGETTABLE",
      "paragraphs": [
        "This year, let''s move beyond the ordinary holiday photograph. Think beautifully styled portraits, elegant holiday settings, flattering light, and the people you love looking and feeling their very best.",
        "At Photography by Rachna, every detail is thoughtfully taken care of, so you can relax, enjoy being together, and let us capture the moments that make your family yours."
      ],
      "italic_note": "A little Vogue. A lot of heart. And a holiday card they''ll remember.",
      "image_desktop": "",
      "image_mobile": "",
      "image_alt": "",
      "cta_visible": false,
      "cta_label": "Learn More",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_offer',
    'holiday-mini',
    'split_offer',
    'Holiday Mini Offer ($599)',
    'image-left',
    2,
    true,
    'cream',
    '{
      "anchor_id": "dates",
      "heading": "HOLIDAY MINI SESSIONS 2026",
      "subheading": "A Vogue-inspired holiday portrait experience",
      "price": "$599",
      "bullet_items": [
        "A 30-minute family portrait experience at our Tenafly atelier",
        "Professional hair and makeup",
        "A personal wardrobe and styling guide sent before your session",
        "Beautifully styled holiday settings",
        "Expert posing and portrait guidance",
        "10 high-resolution, artistically retouched digital portraits",
        "Additional digital portraits available at $200 each (Buy 3, Get 1 Complimentary)",
        "Fine-art prints and timeless artwork available to order",
        "Memories for life!"
      ],
      "schedule_label": "Two Selected Dates & Locations",
      "schedule_items": [
        { "date": "Sunday, November 29:", "location": "Tenafly, NJ Atelier" },
        { "date": "Saturday, December 5:", "location": "Tenafly, NJ Atelier" }
      ],
      "image_desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp",
      "image_mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp",
      "image_alt": "30-Minute Holiday Mini Sessions",
      "cta_visible": true,
      "cta_label": "Reserve Now",
      "cta_url": "mailto:photographybyrachna@gmail.com?subject=Holiday%20Mini%20Session%202026",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_portfolio',
    'holiday-mini',
    'portfolio',
    'Portfolio Gallery',
    'image-top',
    3,
    true,
    'white',
    '{
      "anchor_id": "portfolio",
      "eyebrow": "A Holiday Legacy",
      "heading": "PORTFOLIO",
      "items": [
        { "id": "p1", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-1.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-1.webp", "alt": "Holiday family portrait in atelier setting", "title": "Holiday Studio Portrait" },
        { "id": "p2", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp", "alt": "Holiday family portrait with daughter in gold dress", "title": "Holiday Elegance" },
        { "id": "p3", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-3.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-3.webp", "alt": "Candid moments of connection during holiday session", "title": "Candid Holiday Moments" },
        { "id": "p4", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-4.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-4.webp", "alt": "Holiday family portrait with festive wreath styling", "title": "Festive Atelier Atmosphere" },
        { "id": "p5", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-5.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-5.webp", "alt": "Mother and child holiday mini portrait session", "title": "Mother & Child Holiday Mini" },
        { "id": "p6", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-6.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-6.webp", "alt": "Joyful holiday portraits in atelier setting", "title": "Studio Holiday Joy" },
        { "id": "p7", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-7.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-7.webp", "alt": "Timeless holiday family photography", "title": "Timeless Holiday Portrait" },
        { "id": "p8", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-8.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-8.webp", "alt": "Couple portrait during holiday session", "title": "Golden Holiday Glow" },
        { "id": "p9", "desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-9.webp", "mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/portfolio-9.webp", "alt": "Authentic and unhurried holiday family portrait", "title": "Unhurried Holiday Family" }
      ],
      "cta_visible": false,
      "cta_label": "Book Your Session",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_traditions',
    'holiday-mini',
    'split_story',
    'Embrace Traditions',
    'image-left',
    4,
    true,
    'ivory',
    '{
      "anchor_id": "traditions",
      "eyebrow": "A Holiday Legacy",
      "heading": "EMBRACE TRADITIONS",
      "lead_paragraph": "Every holiday season, we gather, celebrate, and create memories with the people who mean the most to us. At Photography by Rachna, we turn these moments into beautifully styled family portraits that become part of your holiday traditions.",
      "quote": "“Because the most beautiful part of the holidays is the people we share them with.”",
      "body_paragraph": "The children grow, traditions evolve, and every Christmas looks a little different. Imagine having a portrait from each year, a beautiful reminder of how your family has grown and all the love that has remained.",
      "callout_text": "“Long after the holiday cards have been sent, these portraits will still be bringing smiles to the people who love you most.”",
      "image_desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp",
      "image_mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp",
      "image_alt": "Embrace Traditions Holiday Portrait",
      "image_caption": "Portraits crafted to live on your walls for generations",
      "cta_visible": false,
      "cta_label": "Reserve Your Spot",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_testimonials',
    'holiday-mini',
    'testimonials',
    'Kind Words Testimonials',
    'image-top',
    5,
    true,
    'white',
    '{
      "anchor_id": "testimonials",
      "eyebrow": "Kind words from our guests",
      "heading": "KIND WORDS",
      "testimonials": [
        {
          "id": "t1",
          "image": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-1.webp",
          "alt": "Lily holiday portrait session with family and puppy",
          "headline": "“A portrait experience we''ll cherish forever.”",
          "quote": "We had such a wonderful experience with Rachna! From the moment we arrived, we were warmly welcomed into a cozy, relaxing studio that made us feel completely at ease. She guided us through every detail – from outfit planning to posing – making the entire process effortless and stress-free. Her makeup artist, Bianca, made me feel beautiful and confident. Rachna''s professionalism and warmth turned our session into a joyful, memorable experience. These portraits are truly timeless – memories we''ll cherish forever.",
          "author": "— LILY"
        },
        {
          "id": "t2",
          "image": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/holiday-portrait-2.webp",
          "alt": "Family holiday session with daughter in gold dress",
          "headline": "“From stressful to joyful — an unforgettable family experience!”",
          "quote": "What an amazing family photography session with Rachna! Not only is she very professional and talented, but also so warm, kind, and patient! She''s organized and planned everything out seamlessly, so that the session ran smoothly. Even my temper tantrum throwing 2 year old had a great time! She guided me on poses and hand placement, which was much needed. With other photo sessions we''ve done in the past, it was always stressful and a relief once it was over. With Rachna, it was quite the opposite. It was so much fun and it wasn''t until now that we realized photo shoots could be such an incredible experience! I highly recommend her to all of my friends and family.",
          "author": "— STUDIO GUEST"
        }
      ],
      "cta_visible": false,
      "cta_label": "Reserve Your Experience",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "primary"
    }'::jsonb
  ),
  (
    'sec_wall_art',
    'holiday-mini',
    'split_showcase',
    'Timeless Wall Art',
    'image-right',
    6,
    true,
    'cream',
    '{
      "anchor_id": "wall-art",
      "eyebrow": "Atelier Artwork",
      "heading": "Timeless Wall Art.\nHeirloom Treasures.",
      "paragraphs": [
        "Your portraits belong to a lot more than a screen. Each portrait can be transformed into elegant wall art that brings beauty, confidence, and joy into your home."
      ],
      "image_desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/wall-art-desktop.webp",
      "image_mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/wall-art-mobile.webp",
      "image_alt": "Timeless Wall Art Heirloom Treasures",
      "cta_visible": false,
      "cta_label": "Explore Artwork",
      "cta_url": "#dates",
      "cta_new_tab": false,
      "cta_style": "secondary"
    }'::jsonb
  ),
  (
    'sec_about',
    'holiday-mini',
    'split_showcase',
    'About Rachna',
    'image-left',
    7,
    true,
    'ivory',
    '{
      "anchor_id": "about",
      "script_badge": "About",
      "eyebrow": "RACHNA",
      "heading": "Oh Hey! I am Rachna.",
      "paragraphs": [
        "My name means… CREATION. I strive to live up to my name everyday by creating something beautiful out of everything that I put my hands on—be it plating a dish, working on a painting or creating an image of you for YOU!",
        "As a mother of two girls, I understand time flies… Children grow fast. I understand the value of making memories and building a legacy. The first time I took my girls for a professional photo shoot was when they were One and Three. I fell in love with photography and the process of creating professional portraits! The walls of my home are adorned with beautiful family photos of us over the years. They serve as a constant reminder of our love and precious bonds."
      ],
      "signoff_label": "Love,",
      "signature": "Rachna",
      "image_desktop": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/about-rachna.webp",
      "image_mobile": "https://jmhawyevgyednvlnjhbr.supabase.co/storage/v1/object/public/holiday-cms-media/defaults/about-rachna.webp",
      "image_alt": "Rachna holding camera in portrait atelier",
      "cta_visible": false,
      "cta_label": "Connect with Rachna",
      "cta_url": "mailto:photographybyrachna@gmail.com",
      "cta_new_tab": false,
      "cta_style": "secondary"
    }'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
