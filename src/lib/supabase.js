import { createClient } from '@supabase/supabase-js';
import {
  DEFAULT_SITE_CONFIG,
  DEFAULT_SECTIONS,
  PAGE_SLUG,
  SITE_CONFIG_ID
} from '../data/defaultCmsContent';

const supabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  'https://jmhawyevgyednvlnjhbr.supabase.co';

const supabaseKey =
  (typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_SUPABASE_ANON_KEY || import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY)) ||
  'sb_publishable_X9dppiHsrZ0hFsYh3JY_EA_Ii05m8QW';

export const SUPABASE_PROJECT_REF = 'jmhawyevgyednvlnjhbr';
export const SUPABASE_SQL_EDITOR_URL = `https://supabase.com/dashboard/project/${SUPABASE_PROJECT_REF}/sql/new`;

// Brand-new isolated tables & bucket (NEVER touches old project tables)
export const TABLES = {
  SITE_CONFIG: 'holiday_cms_site_config',
  SECTIONS: 'holiday_cms_sections',
  MEDIA: 'holiday_cms_media',
  SUBSCRIBERS: 'holiday_cms_subscribers'
};

export const MEDIA_BUCKET = 'holiday-cms-media';

export const supabase = createClient(supabaseUrl, supabaseKey);

const ADMIN_SESSION_KEY = 'holiday_cms_admin_session';

function isTableMissingError(error) {
  if (!error) return false;
  const msg = String(error.message || error.details || '').toLowerCase();
  const code = String(error.code || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

/**
 * Check connectivity & existence of the 4 isolated CMS tables and Storage bucket
 */
export async function checkCmsTablesStatus() {
  const results = {};

  for (const [label, tableName] of Object.entries(TABLES)) {
    try {
      const { error, count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true });

      if (error) {
        results[tableName] = {
          label,
          tableName,
          ready: false,
          count: 0,
          error: error.message,
          missing: isTableMissingError(error)
        };
      } else {
        results[tableName] = {
          label,
          tableName,
          ready: true,
          count: count ?? 0,
          error: null,
          missing: false
        };
      }
    } catch (err) {
      results[tableName] = {
        label,
        tableName,
        ready: false,
        count: 0,
        error: err.message,
        missing: true
      };
    }
  }

  let bucketReady = false;
  let bucketError = null;
  try {
    const { error } = await supabase.storage.from(MEDIA_BUCKET).list('', { limit: 1 });
    if (error) {
      bucketReady = false;
      bucketError = error.message;
    } else {
      bucketReady = true;
    }
  } catch (err) {
    bucketReady = false;
    bucketError = err.message;
  }

  const allTablesReady = Object.values(results).every((t) => t.ready);

  return {
    allReady: allTablesReady && bucketReady,
    allTablesReady,
    tables: results,
    bucket: {
      name: MEDIA_BUCKET,
      ready: bucketReady,
      error: bucketError
    }
  };
}

/**
 * Fetch global site config and ordered page sections directly from Supabase.
 * Falls back cleanly to default templates if the new SQL tables have not been run yet.
 */
export async function fetchCmsPageData(pageSlug = PAGE_SLUG) {
  let siteConfig = { ...DEFAULT_SITE_CONFIG };
  let sections = DEFAULT_SECTIONS;
  let needsSetup = false;
  let fromSupabase = false;
  let errorMessage = null;

  try {
    const [configRes, sectionsRes] = await Promise.all([
      supabase
        .from(TABLES.SITE_CONFIG)
        .select('id, config, updated_at')
        .eq('id', SITE_CONFIG_ID)
        .maybeSingle(),
      supabase
        .from(TABLES.SECTIONS)
        .select('*')
        .eq('page_slug', pageSlug)
        .order('sort_order', { ascending: true })
    ]);

    if (configRes.error) {
      if (isTableMissingError(configRes.error)) {
        needsSetup = true;
      }
      errorMessage = configRes.error.message;
    } else if (configRes.data?.config) {
      siteConfig = { ...DEFAULT_SITE_CONFIG, ...configRes.data.config };
      fromSupabase = true;
    }

    if (sectionsRes.error) {
      if (isTableMissingError(sectionsRes.error)) {
        needsSetup = true;
      }
      errorMessage = errorMessage || sectionsRes.error.message;
    } else if (Array.isArray(sectionsRes.data) && sectionsRes.data.length > 0) {
      sections = sectionsRes.data;
      fromSupabase = true;
    }
  } catch (err) {
    errorMessage = err.message;
  }

  return {
    siteConfig,
    sections,
    fromSupabase,
    needsSetup,
    error: errorMessage
  };
}

/**
 * Seed / upsert default site config and all 8 sections into Supabase
 */
export async function seedDefaultCmsToSupabase(
  siteConfig = DEFAULT_SITE_CONFIG,
  sections = DEFAULT_SECTIONS,
  pageSlug = PAGE_SLUG
) {
  try {
    const { error: configErr } = await supabase
      .from(TABLES.SITE_CONFIG)
      .upsert(
        {
          id: SITE_CONFIG_ID,
          config: siteConfig,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'id' }
      );

    if (configErr) throw configErr;

    const sectionRows = sections.map((sec, index) => ({
      id: sec.id,
      page_slug: sec.page_slug || pageSlug,
      section_type: sec.section_type,
      title: sec.title,
      orientation: sec.orientation || 'image-left',
      sort_order: typeof sec.sort_order === 'number' ? sec.sort_order : index,
      is_visible: sec.is_visible !== false,
      background_style: sec.background_style || 'cream',
      content: sec.content || {},
      updated_at: new Date().toISOString()
    }));

    const { error: secErr } = await supabase
      .from(TABLES.SECTIONS)
      .upsert(sectionRows, { onConflict: 'id' });

    if (secErr) throw secErr;

    return { success: true };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to seed CMS tables.'
    };
  }
}

/**
 * Save global site config (announcement, header, footer, popup, SEO, terms) to Supabase
 */
export async function saveSiteConfigToSupabase(config) {
  try {
    const { data, error } = await supabase
      .from(TABLES.SITE_CONFIG)
      .upsert(
        {
          id: SITE_CONFIG_ID,
          config,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to save global settings to Supabase.'
    };
  }
}

/**
 * Create or update a single page section in Supabase
 */
export async function upsertSectionToSupabase(section) {
  try {
    const payload = {
      id: section.id,
      page_slug: section.page_slug || PAGE_SLUG,
      section_type: section.section_type,
      title: section.title,
      orientation: section.orientation || 'image-left',
      sort_order: typeof section.sort_order === 'number' ? section.sort_order : 0,
      is_visible: section.is_visible !== false,
      background_style: section.background_style || 'cream',
      content: section.content || {},
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from(TABLES.SECTIONS)
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    return { success: true, section: data };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to save section to Supabase.'
    };
  }
}

/**
 * Delete a section from Supabase
 */
export async function deleteSectionFromSupabase(sectionId) {
  try {
    const { error } = await supabase
      .from(TABLES.SECTIONS)
      .delete()
      .eq('id', sectionId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to delete section from Supabase.'
    };
  }
}

/**
 * Persist updated sort_order for all sections in Supabase
 */
export async function reorderSectionsInSupabase(sections) {
  try {
    const updates = sections.map((sec, idx) => ({
      id: sec.id,
      page_slug: sec.page_slug || PAGE_SLUG,
      section_type: sec.section_type,
      title: sec.title,
      orientation: sec.orientation || 'image-left',
      sort_order: idx,
      is_visible: sec.is_visible !== false,
      background_style: sec.background_style || 'cream',
      content: sec.content || {},
      updated_at: new Date().toISOString()
    }));

    const { error } = await supabase
      .from(TABLES.SECTIONS)
      .upsert(updates, { onConflict: 'id' });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to reorder sections in Supabase.'
    };
  }
}

/**
 * Replace all sections for a page in Supabase (removes orphan rows and upserts the provided list).
 * Used by Undo/Redo and Restore All Defaults so Supabase matches exactly.
 */
export async function replaceAllSectionsInSupabase(sections, pageSlug = PAGE_SLUG) {
  try {
    const normalized = sections.map((sec, idx) => ({
      id: sec.id,
      page_slug: sec.page_slug || pageSlug,
      section_type: sec.section_type,
      title: sec.title,
      orientation: sec.orientation || 'image-left',
      sort_order: idx,
      is_visible: sec.is_visible !== false,
      background_style: sec.background_style || 'cream',
      content: sec.content || {},
      updated_at: new Date().toISOString()
    }));

    const { data: existingRows, error: fetchErr } = await supabase
      .from(TABLES.SECTIONS)
      .select('id')
      .eq('page_slug', pageSlug);

    if (fetchErr) throw fetchErr;

    const keepIds = new Set(normalized.map((s) => s.id));
    const orphanIds = (existingRows || []).map((r) => r.id).filter((id) => !keepIds.has(id));

    if (orphanIds.length > 0) {
      const { error: delErr } = await supabase
        .from(TABLES.SECTIONS)
        .delete()
        .in('id', orphanIds);
      if (delErr) throw delErr;
    }

    if (normalized.length > 0) {
      const { error: upsertErr } = await supabase
        .from(TABLES.SECTIONS)
        .upsert(normalized, { onConflict: 'id' });
      if (upsertErr) throw upsertErr;
    }

    return { success: true, sections: normalized };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Failed to sync restored sections to Supabase.'
    };
  }
}

/**
 * Convert an uploaded image file to optimized WebP in the browser before uploading to Supabase Storage.
 * Keeps SVGs intact as vector files and never upscales smaller images.
 */
async function convertImageToWebp(file, { maxDimension = 2000, quality = 0.85 } = {}) {
  if (!file || file.type === 'image/svg+xml') {
    return file;
  }

  let bitmap = null;
  let objectUrl = null;
  try {
    let source = null;
    let srcWidth = 0;
    let srcHeight = 0;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file);
        source = bitmap;
        srcWidth = bitmap.width;
        srcHeight = bitmap.height;
      } catch {
        // Fallback to HTMLImageElement below
      }
    }

    if (!source) {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image file for WebP conversion.'));
        el.src = objectUrl;
      });
      source = img;
      srcWidth = img.naturalWidth || img.width;
      srcHeight = img.naturalHeight || img.height;
    }

    if (!srcWidth || !srcHeight) {
      return file;
    }

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    const webpBlob = await new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
    });

    if (!webpBlob) {
      return file;
    }

    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
    const webpName = `${baseName}.webp`;
    return new File([webpBlob], webpName, { type: 'image/webp' });
  } catch (err) {
    console.warn('WebP conversion fallback (uploading original):', err);
    return file;
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Upload an image directly to Supabase Storage (`holiday-cms-media`) as optimized `.webp`
 * and log it in `holiday_cms_media`.
 */
export async function uploadCmsMediaToSupabase(file, altText = '') {
  try {
    if (!file) {
      return { success: false, error: 'Please select an image file to upload.' };
    }
    if (file.size > 25 * 1024 * 1024) {
      return { success: false, error: 'Image must be smaller than 25MB.' };
    }

    const uploadFile = await convertImageToWebp(file);
    const isSvg = uploadFile.type === 'image/svg+xml';
    const contentType = isSvg ? 'image/svg+xml' : (uploadFile.type || 'image/webp');
    const cleanName = (uploadFile.name || (isSvg ? 'image.svg' : 'image.webp'))
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]/g, '_');
    const storagePath = `uploads/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${cleanName}`;

    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(storagePath, uploadFile, {
        contentType,
        cacheControl: '31536000',
        upsert: true
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: pubData } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    const publicUrl = pubData?.publicUrl;
    if (!publicUrl) {
      throw new Error('Could not obtain public URL from Supabase Storage.');
    }

    const { data: mediaRow, error: dbErr } = await supabase
      .from(TABLES.MEDIA)
      .insert([
        {
          file_name: uploadFile.name || cleanName,
          storage_path: storagePath,
          public_url: publicUrl,
          alt_text: altText || uploadFile.name || '',
          mime_type: contentType,
          size_bytes: uploadFile.size || 0
        }
      ])
      .select()
      .single();

    if (dbErr) {
      console.warn('Media uploaded to Storage, metadata insert notice:', dbErr.message);
    }

    return {
      success: true,
      publicUrl,
      convertedToWebp: contentType === 'image/webp',
      media: mediaRow || {
        id: storagePath,
        file_name: uploadFile.name || cleanName,
        storage_path: storagePath,
        public_url: publicUrl,
        alt_text: altText || '',
        mime_type: contentType,
        size_bytes: uploadFile.size || 0,
        created_at: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      success: false,
      needsSetup:
        isTableMissingError(error) ||
        String(error.message || '').toLowerCase().includes('bucket'),
      error: error.message || 'Failed to upload image to Supabase Storage.'
    };
  }
}

/**
 * Fetch all media items uploaded to the isolated CMS Media Library
 */
export async function fetchCmsMediaLibrary() {
  try {
    const { data, error } = await supabase
      .from(TABLES.MEDIA)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, items: data || [] };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      items: [],
      error: error.message
    };
  }
}

/**
 * Delete a media item from both Supabase Storage and `holiday_cms_media`
 */
export async function deleteCmsMedia(mediaItem) {
  try {
    if (mediaItem?.storage_path) {
      await supabase.storage.from(MEDIA_BUCKET).remove([mediaItem.storage_path]);
    }
    if (mediaItem?.id) {
      const { error } = await supabase
        .from(TABLES.MEDIA)
        .delete()
        .eq('id', mediaItem.id);
      if (error) throw error;
    }
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to delete media item.'
    };
  }
}

/**
 * Subscribe a visitor to the isolated `holiday_cms_subscribers` table
 */
export async function subscribeHolidayNewsletter({
  email,
  firstName = '',
  lastName = '',
  source = 'holiday_popup'
}) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  try {
    const { error } = await supabase.from(TABLES.SUBSCRIBERS).insert([
      {
        email: cleanEmail,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        source,
        status: 'active'
      }
    ]);

    if (error) {
      if (error.code === '23505' || String(error.message || '').toLowerCase().includes('duplicate')) {
        return { success: true, alreadySubscribed: true };
      }
      throw error;
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      error: error.message || 'Could not save subscription right now.'
    };
  }
}

/**
 * Fetch newsletter subscribers from `holiday_cms_subscribers`
 */
export async function fetchHolidaySubscribers() {
  try {
    const { data, error } = await supabase
      .from(TABLES.SUBSCRIBERS)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, subscribers: data || [] };
  } catch (error) {
    return {
      success: false,
      needsSetup: isTableMissingError(error),
      subscribers: [],
      error: error.message
    };
  }
}

/**
 * Delete a subscriber record from `holiday_cms_subscribers`
 */
export async function deleteHolidaySubscriber(id) {
  try {
    const { error } = await supabase
      .from(TABLES.SUBSCRIBERS)
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to delete subscriber.'
    };
  }
}

/**
 * Studio CMS Admin Login:
 * 1) Attempts Supabase Auth (`signInWithPassword`) first if an admin account exists in Supabase Auth.
 * 2) Falls back to configured studio credentials (`VITE_ADMIN_EMAIL` / `VITE_ADMIN_PASSCODE`).
 * Note: Only a login session flag is stored in sessionStorage — zero CMS content is stored in browser storage.
 */
export async function cmsAdminLogin(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (!cleanEmail || !cleanPass) {
    return { success: false, error: 'Please enter both your studio email and password.' };
  }

  // 1. Try Supabase Auth first
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPass
    });
    if (!error && data?.session) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ email: cleanEmail, mode: 'supabase_auth' }));
      return { success: true, email: cleanEmail, mode: 'supabase_auth' };
    }
  } catch {
    // Fall through to studio passcode check
  }

  // 2. Fallback to studio passcode configured in .env
  const expectedEmail = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_EMAIL) ||
    'photographybyrachna@gmail.com'
  )
    .trim()
    .toLowerCase();
  const expectedPass = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_PASSCODE) ||
    'PBR2026!'
  ).trim();

  if (cleanEmail === expectedEmail && cleanPass === expectedPass) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ email: cleanEmail, mode: 'passcode' }));
    return { success: true, email: cleanEmail, mode: 'passcode' };
  }

  return {
    success: false,
    error: 'Invalid studio email or password. Please verify your CMS credentials.'
  };
}

export async function cmsAdminLogout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore sign out errors when in passcode mode
  }
}

export function getCmsAdminSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isCmsAdminAuthenticated() {
  return Boolean(getCmsAdminSession());
}
