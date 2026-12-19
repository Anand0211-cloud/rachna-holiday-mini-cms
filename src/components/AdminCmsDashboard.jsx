import React, { useState, useEffect, useCallback, useRef } from 'react';
import setupSqlRaw from '../../supabase/HOLIDAY_CMS_SETUP.sql?raw';
import { normalizeCtaUrl } from './SectionRenderer';
import {
  ORIENTATION_OPTIONS,
  BACKGROUND_OPTIONS,
  SECTION_TYPE_LABELS,
  SECTION_TEMPLATES,
  DEFAULT_SECTIONS,
  DEFAULT_SITE_CONFIG,
  createNewSectionFromTemplate,
  duplicateSectionObject,
  generateSectionId
} from '../data/defaultCmsContent';
import {
  SUPABASE_SQL_EDITOR_URL,
  SUPABASE_PROJECT_REF,
  MEDIA_BUCKET,
  checkCmsTablesStatus,
  seedDefaultCmsToSupabase,
  saveSiteConfigToSupabase,
  upsertSectionToSupabase,
  deleteSectionFromSupabase,
  reorderSectionsInSupabase,
  replaceAllSectionsInSupabase,
  uploadCmsMediaToSupabase,
  fetchCmsMediaLibrary,
  deleteCmsMedia,
  fetchHolidaySubscribers,
  deleteHolidaySubscriber,
  cmsAdminLogin,
  cmsAdminLogout,
  isCmsAdminAuthenticated
} from '../lib/supabase';
import {
  Layout,
  Settings,
  Image as ImageIcon,
  Inbox,
  Database,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Save,
  Upload,
  ExternalLink,
  RefreshCw,
  LogOut,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  Link2,
  Search,
  Download,
  X,
  Check,
  FolderOpen,
  Undo2,
  Redo2,
  RotateCcw
} from 'lucide-react';

function OrientationWireframe({ orientation }) {
  return (
    <div className={`cms-wireframe wf-${orientation}`} aria-hidden="true">
      <div className="wf-img" />
      <div className="wf-text">
        <span />
        <span />
        <span className="wf-short" />
      </div>
    </div>
  );
}

export default function AdminCmsDashboard({
  siteConfig,
  sections,
  needsSetup,
  fromSupabase,
  onSiteConfigChange,
  onSectionsChange,
  onRefreshData,
  onCloseAdmin
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => isCmsAdminAuthenticated());
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('builder'); // 'builder' | 'global' | 'media' | 'subscribers' | 'setup'
  const [notice, setNotice] = useState({ type: '', text: '' });

  // Page builder state
  const [selectedSectionId, setSelectedSectionId] = useState(() => sections[0]?.id || null);
  const [draftSection, setDraftSection] = useState(() => (sections[0] ? JSON.parse(JSON.stringify(sections[0])) : null));
  const [isDirty, setIsDirty] = useState(false);
  const [savingSection, setSavingSection] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState('');
  const [lastSavedText, setLastSavedText] = useState('');

  // Global settings state
  const [draftConfig, setDraftConfig] = useState(() => ({ ...siteConfig }));
  const [isConfigDirty, setIsConfigDirty] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  // Undo / Redo History Stacks (max 30 snapshots)
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);
  const [historySyncing, setHistorySyncing] = useState(false);
  const historyPastRef = useRef([]);
  const historyFutureRef = useRef([]);
  const lastHistoryPushRef = useRef({ label: '', time: 0 });
  const selectedSectionIdRef = useRef(selectedSectionId);

  useEffect(() => {
    historyPastRef.current = historyPast;
  }, [historyPast]);
  useEffect(() => {
    historyFutureRef.current = historyFuture;
  }, [historyFuture]);
  useEffect(() => {
    selectedSectionIdRef.current = selectedSectionId;
  }, [selectedSectionId]);

  // Refs to always hold latest drafts for auto-save & flush-on-exit
  const draftSectionRef = useRef(draftSection);
  const draftConfigRef = useRef(draftConfig);
  const isDirtyRef = useRef(isDirty);
  const isConfigDirtyRef = useRef(isConfigDirty);
  const sectionTimerRef = useRef(null);
  const configTimerRef = useRef(null);
  const sectionsRef = useRef(sections);

  useEffect(() => {
    draftSectionRef.current = draftSection;
  }, [draftSection]);
  useEffect(() => {
    draftConfigRef.current = draftConfig;
  }, [draftConfig]);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);
  useEffect(() => {
    isConfigDirtyRef.current = isConfigDirty;
  }, [isConfigDirty]);
  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);

  // Media Library state
  const [mediaItems, setMediaItems] = useState([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState(null); // { kind, ... }
  const [copiedUrlId, setCopiedUrlId] = useState('');

  // Subscribers state
  const [subscribers, setSubscribers] = useState([]);
  const [subscribersLoading, setSubscribersLoading] = useState(false);
  const [subscriberSearch, setSubscriberSearch] = useState('');

  // Setup & diagnostics state
  const [dbStatus, setDbStatus] = useState(null);
  const [checkingDb, setCheckingDb] = useState(false);
  const [seedingDb, setSeedingDb] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const flashNotice = useCallback((type, text, duration) => {
    const ms = duration !== undefined ? duration : type === 'error' ? 0 : 4500;
    setNotice({ type, text });
    if (ms > 0) {
      setTimeout(() => {
        setNotice((curr) => (curr.text === text ? { type: '', text: '' } : curr));
      }, ms);
    }
  }, []);

  // Push current state onto Undo stack before making a mutation
  const pushHistorySnapshot = useCallback((label, { coalesce = false } = {}) => {
    const now = Date.now();
    if (
      coalesce &&
      lastHistoryPushRef.current.label === label &&
      now - lastHistoryPushRef.current.time < 1200
    ) {
      return;
    }
    lastHistoryPushRef.current = { label, time: now };

    const snapshot = {
      sections: JSON.parse(JSON.stringify(sectionsRef.current || [])),
      siteConfig: JSON.parse(JSON.stringify(draftConfigRef.current || {})),
      selectedSectionId: selectedSectionIdRef.current,
      label
    };
    const nextPast = [...historyPastRef.current.slice(-29), snapshot];
    historyPastRef.current = nextPast;
    setHistoryPast(nextPast);
    historyFutureRef.current = [];
    setHistoryFuture([]);
  }, []);

  const applyHistorySnapshot = useCallback(async (snapshot, verb) => {
    if (sectionTimerRef.current) {
      clearTimeout(sectionTimerRef.current);
      sectionTimerRef.current = null;
    }
    if (configTimerRef.current) {
      clearTimeout(configTimerRef.current);
      configTimerRef.current = null;
    }

    setHistorySyncing(true);
    const restoredSections = JSON.parse(JSON.stringify(snapshot.sections || []));
    const restoredConfig = JSON.parse(JSON.stringify(snapshot.siteConfig || {}));
    const nextSelected =
      restoredSections.find((s) => s.id === snapshot.selectedSectionId)?.id ||
      restoredSections[0]?.id ||
      null;
    const nextDraft = nextSelected
      ? JSON.parse(JSON.stringify(restoredSections.find((s) => s.id === nextSelected)))
      : null;

    sectionsRef.current = restoredSections;
    draftConfigRef.current = restoredConfig;
    draftSectionRef.current = nextDraft;
    selectedSectionIdRef.current = nextSelected;

    onSectionsChange(restoredSections);
    onSiteConfigChange(restoredConfig);
    setDraftConfig(restoredConfig);
    setSelectedSectionId(nextSelected);
    setDraftSection(nextDraft);
    setIsDirty(false);
    isDirtyRef.current = false;
    setIsConfigDirty(false);
    isConfigDirtyRef.current = false;

    const [secRes, cfgRes] = await Promise.all([
      replaceAllSectionsInSupabase(restoredSections),
      saveSiteConfigToSupabase(restoredConfig)
    ]);
    setHistorySyncing(false);

    if (secRes.success && cfgRes.success) {
      setLastSavedText(`${verb} at ${new Date().toLocaleTimeString()}`);
      flashNotice('success', `${verb}: ${snapshot.label} (synced to Supabase)`);
    } else {
      const errMsg = (!secRes.success && secRes.error) || (!cfgRes.success && cfgRes.error) || 'Sync error';
      flashNotice('error', `${verb} locally, but Supabase sync failed: ${errMsg}`, 0);
    }
  }, [onSectionsChange, onSiteConfigChange, flashNotice]);

  const handleUndo = useCallback(async () => {
    const past = historyPastRef.current;
    if (!past.length || historySyncing) return;

    const target = past[past.length - 1];
    const currentSnapshot = {
      sections: JSON.parse(JSON.stringify(sectionsRef.current || [])),
      siteConfig: JSON.parse(JSON.stringify(draftConfigRef.current || {})),
      selectedSectionId: selectedSectionIdRef.current,
      label: target.label
    };

    const nextPast = past.slice(0, -1);
    const nextFuture = [currentSnapshot, ...historyFutureRef.current.slice(0, 29)];
    historyPastRef.current = nextPast;
    historyFutureRef.current = nextFuture;
    setHistoryPast(nextPast);
    setHistoryFuture(nextFuture);

    await applyHistorySnapshot(target, 'Undid');
  }, [historySyncing, applyHistorySnapshot]);

  const handleRedo = useCallback(async () => {
    const future = historyFutureRef.current;
    if (!future.length || historySyncing) return;

    const target = future[0];
    const currentSnapshot = {
      sections: JSON.parse(JSON.stringify(sectionsRef.current || [])),
      siteConfig: JSON.parse(JSON.stringify(draftConfigRef.current || {})),
      selectedSectionId: selectedSectionIdRef.current,
      label: target.label
    };

    const nextFuture = future.slice(1);
    const nextPast = [...historyPastRef.current.slice(-29), currentSnapshot];
    historyFutureRef.current = nextFuture;
    historyPastRef.current = nextPast;
    setHistoryFuture(nextFuture);
    setHistoryPast(nextPast);

    await applyHistorySnapshot(target, 'Redid');
  }, [historySyncing, applyHistorySnapshot]);

  // Keyboard shortcuts: Ctrl+Z / Cmd+Z (Undo) and Ctrl+Shift+Z / Cmd+Shift+Z / Ctrl+Y (Redo)
  useEffect(() => {
    if (!isAuthenticated) return;
    const onKeyDown = (e) => {
      const active = document.activeElement;
      const tag = active?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || active?.isContentEditable) {
        return; // Let native text-field Undo work while actively typing
      }
      const key = (e.key || '').toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && key === 'z') {
        if (historyPastRef.current.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && ((e.shiftKey && key === 'z') || key === 'y')) {
        if (historyFutureRef.current.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthenticated, handleUndo, handleRedo]);

  // Keep draftConfig synced when remote config loads (only when no local unsaved edits)
  useEffect(() => {
    if (!isConfigDirtyRef.current) {
      setDraftConfig({ ...siteConfig });
    }
  }, [siteConfig]);

  // Keep draftSection synced with latest Supabase rows whenever there are no local unsaved edits
  useEffect(() => {
    if (!sections.length) {
      setSelectedSectionId(null);
      setDraftSection(null);
      return;
    }
    const found = sections.find((s) => s.id === selectedSectionId);
    if (!found) {
      setSelectedSectionId(sections[0].id);
      setDraftSection(JSON.parse(JSON.stringify(sections[0])));
      setIsDirty(false);
      isDirtyRef.current = false;
    } else if (!isDirtyRef.current && JSON.stringify(found) !== JSON.stringify(draftSectionRef.current)) {
      setDraftSection(JSON.parse(JSON.stringify(found)));
    }
  }, [sections, selectedSectionId]);

  const loadMedia = useCallback(async () => {
    setMediaLoading(true);
    const res = await fetchCmsMediaLibrary();
    if (res.success) {
      setMediaItems(res.items || []);
    }
    setMediaLoading(false);
  }, []);

  const loadSubscribers = useCallback(async () => {
    setSubscribersLoading(true);
    const res = await fetchHolidaySubscribers();
    if (res.success) {
      setSubscribers(res.subscribers || []);
    }
    setSubscribersLoading(false);
  }, []);

  const runDbCheck = useCallback(async () => {
    setCheckingDb(true);
    const status = await checkCmsTablesStatus();
    setDbStatus(status);
    setCheckingDb(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      runDbCheck();
      loadMedia();
      loadSubscribers();
    }
  }, [isAuthenticated, runDbCheck, loadMedia, loadSubscribers]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    const res = await cmsAdminLogin(loginEmail, loginPassword);
    setLoginLoading(false);
    if (res.success) {
      setIsAuthenticated(true);
      setLoginPassword('');
    } else {
      setLoginError(res.error || 'Unable to sign in.');
    }
  };

  const handleLogout = async () => {
    await cmsAdminLogout();
    setIsAuthenticated(false);
  };

  // Save current section directly to Supabase (returns boolean success)
  const handleSaveSection = useCallback(async (overrideSection = null, { silentSuccess = false } = {}) => {
    if (sectionTimerRef.current) {
      clearTimeout(sectionTimerRef.current);
      sectionTimerRef.current = null;
    }
    const target = overrideSection || draftSectionRef.current;
    if (!target) return true;
    setSavingSection(true);
    const res = await upsertSectionToSupabase(target);
    setSavingSection(false);

    if (res.success) {
      const saved = res.section || target;
      const nextList = sectionsRef.current.map((s) => (s.id === saved.id ? saved : s));
      onSectionsChange(nextList);
      // Only overwrite draft if user hasn't typed newer changes during save
      if (draftSectionRef.current?.id === saved.id && overrideSection) {
        setDraftSection(JSON.parse(JSON.stringify(saved)));
      }
      setIsDirty(false);
      isDirtyRef.current = false;
      setLastSavedText(`Saved "${saved.title}" at ${new Date().toLocaleTimeString()}`);
      if (!silentSuccess) {
        flashNotice('success', `Saved "${saved.title}" to Supabase!`);
      }
      return true;
    } else {
      flashNotice(
        'error',
        res.needsSetup
          ? 'Supabase CMS tables are not created yet. Open the "Supabase Setup" tab and run HOLIDAY_CMS_SETUP.sql once.'
          : `Save to Supabase failed: ${res.error}`,
        0
      );
      if (res.needsSetup) setActiveTab('setup');
      return false;
    }
  }, [onSectionsChange, flashNotice]);

  // Global config save helper
  const persistGlobalConfig = useCallback(async (overrideConfig = null, { silentSuccess = false } = {}) => {
    if (configTimerRef.current) {
      clearTimeout(configTimerRef.current);
      configTimerRef.current = null;
    }
    const target = overrideConfig || draftConfigRef.current;
    setSavingConfig(true);
    const res = await saveSiteConfigToSupabase(target);
    setSavingConfig(false);
    if (res.success) {
      onSiteConfigChange(target);
      setIsConfigDirty(false);
      isConfigDirtyRef.current = false;
      setLastSavedText(`Global settings saved at ${new Date().toLocaleTimeString()}`);
      if (!silentSuccess) {
        flashNotice('success', 'Global site settings saved to Supabase!');
      }
      return true;
    } else {
      flashNotice(
        'error',
        res.needsSetup
          ? 'Supabase CMS tables are not created yet. Run HOLIDAY_CMS_SETUP.sql in the Supabase Setup tab.'
          : `Save failed: ${res.error}`,
        0
      );
      if (res.needsSetup) setActiveTab('setup');
      return false;
    }
  }, [onSiteConfigChange, flashNotice]);

  // Debounced auto-save for text edits inside active section
  useEffect(() => {
    if (!isAuthenticated || !isDirty || !draftSection) return;
    if (sectionTimerRef.current) clearTimeout(sectionTimerRef.current);
    sectionTimerRef.current = setTimeout(() => {
      handleSaveSection(draftSectionRef.current, { silentSuccess: true });
    }, 700);
    return () => {
      if (sectionTimerRef.current) clearTimeout(sectionTimerRef.current);
    };
  }, [isAuthenticated, isDirty, draftSection, handleSaveSection]);

  // Debounced auto-save for global settings edits
  useEffect(() => {
    if (!isAuthenticated || !isConfigDirty) return;
    if (configTimerRef.current) clearTimeout(configTimerRef.current);
    configTimerRef.current = setTimeout(() => {
      persistGlobalConfig(draftConfigRef.current, { silentSuccess: true });
    }, 700);
    return () => {
      if (configTimerRef.current) clearTimeout(configTimerRef.current);
    };
  }, [isAuthenticated, isConfigDirty, draftConfig, persistGlobalConfig]);

  // Flush any pending edits before leaving /admin for the live site
  const handleViewLiveSite = async () => {
    if (isDirtyRef.current && draftSectionRef.current) {
      await handleSaveSection(draftSectionRef.current, { silentSuccess: true });
    }
    if (isConfigDirtyRef.current) {
      await persistGlobalConfig(draftConfigRef.current, { silentSuccess: true });
    }
    onCloseAdmin();
  };

  // Select section in Page Builder (auto-saves current section first if dirty)
  const selectSection = async (section) => {
    if (isDirtyRef.current && draftSectionRef.current && draftSectionRef.current.id !== section.id) {
      await handleSaveSection(draftSectionRef.current, { silentSuccess: true });
    }
    setSelectedSectionId(section.id);
    setDraftSection(JSON.parse(JSON.stringify(section)));
    setIsDirty(false);
    isDirtyRef.current = false;
  };

  const updateDraftField = (key, value, { saveNow = false } = {}) => {
    const base = draftSectionRef.current;
    if (!base) return;
    pushHistorySnapshot(`edit "${base.title}"`, { coalesce: !saveNow });
    const next = { ...base, [key]: value };
    draftSectionRef.current = next;
    setDraftSection(next);
    setIsDirty(true);
    isDirtyRef.current = true;
    onSectionsChange(sectionsRef.current.map((s) => (s.id === next.id ? next : s)));
    if (saveNow) {
      handleSaveSection(next, { silentSuccess: false });
    }
  };

  const updateDraftContent = (key, value, { saveNow = false } = {}) => {
    const base = draftSectionRef.current;
    if (!base) return;
    pushHistorySnapshot(`edit "${base.title}"`, { coalesce: !saveNow });
    const nextContent = {
      ...(base.content || {}),
      [key]: value
    };
    const next = {
      ...base,
      content: nextContent
    };
    draftSectionRef.current = next;
    setDraftSection(next);
    setIsDirty(true);
    isDirtyRef.current = true;
    onSectionsChange(sectionsRef.current.map((s) => (s.id === next.id ? next : s)));
    if (saveNow) {
      handleSaveSection(next, { silentSuccess: false });
    }
  };

  const updateDraftConfigField = (patch) => {
    pushHistorySnapshot('edit Global Settings', { coalesce: true });
    const next = { ...draftConfigRef.current, ...patch };
    draftConfigRef.current = next;
    setDraftConfig(next);
    setIsConfigDirty(true);
    isConfigDirtyRef.current = true;
  };

  // Restore a single default section to its original Supabase WebP content & orientation
  const handleRestoreSectionDefault = async (section) => {
    const def = DEFAULT_SECTIONS.find((d) => d.id === section?.id);
    if (!def) return;
    if (!window.confirm(`Restore "${def.title}" back to its default text, layout, links, and WebP images? (You can Undo this afterwards.)`)) {
      return;
    }
    pushHistorySnapshot(`restore "${def.title}"`);
    const restored = {
      ...JSON.parse(JSON.stringify(def)),
      sort_order: typeof section.sort_order === 'number' ? section.sort_order : def.sort_order
    };
    draftSectionRef.current = restored;
    setDraftSection(restored);
    onSectionsChange(sectionsRef.current.map((s) => (s.id === restored.id ? restored : s)));
    const ok = await handleSaveSection(restored, { silentSuccess: true });
    if (ok) {
      flashNotice('success', `Restored "${def.title}" to default & saved to Supabase! (Click Undo to revert.)`);
    }
  };

  // Restore global header, footer, popup, SEO & terms to defaults
  const handleRestoreGlobalDefaults = async () => {
    if (!window.confirm('Restore Header, Footer, Announcement Bar, Newsletter Popup, and SEO settings to default? (You can Undo this afterwards.)')) {
      return;
    }
    pushHistorySnapshot('restore Global Settings');
    const restored = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
    draftConfigRef.current = restored;
    setDraftConfig(restored);
    const ok = await persistGlobalConfig(restored, { silentSuccess: true });
    if (ok) {
      flashNotice('success', 'Restored Global Settings to defaults & saved to Supabase!');
    }
  };

  // Restore entire page (all 8 default sections + global config) to defaults
  const handleRestoreAllDefaults = async () => {
    if (!window.confirm('Restore ALL 8 page sections and global settings back to factory defaults? Custom added/duplicated sections will be removed. (You can click Undo afterwards.)')) {
      return;
    }
    pushHistorySnapshot('restore all defaults');
    const restoredSections = JSON.parse(JSON.stringify(DEFAULT_SECTIONS));
    const restoredConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));

    setSeedingDb(true);
    const [secRes, cfgRes] = await Promise.all([
      replaceAllSectionsInSupabase(restoredSections),
      saveSiteConfigToSupabase(restoredConfig)
    ]);
    setSeedingDb(false);

    if (secRes.success && cfgRes.success) {
      sectionsRef.current = restoredSections;
      draftConfigRef.current = restoredConfig;
      onSectionsChange(restoredSections);
      onSiteConfigChange(restoredConfig);
      setDraftConfig(restoredConfig);
      setSelectedSectionId(restoredSections[0].id);
      setDraftSection(JSON.parse(JSON.stringify(restoredSections[0])));
      setIsDirty(false);
      isDirtyRef.current = false;
      setIsConfigDirty(false);
      isConfigDirtyRef.current = false;
      await runDbCheck();
      flashNotice('success', 'Restored entire page to factory defaults & synced to Supabase!');
    } else {
      flashNotice('error', `Restore failed: ${secRes.error || cfgRes.error}`, 0);
    }
  };

  // Add new section (with any of the 4 orientations or templates)
  const handleAddSection = async (templateKey) => {
    pushHistorySnapshot('add new section');
    const newSec = createNewSectionFromTemplate(templateKey, sections.length);
    setShowAddModal(false);
    setSavingSection(true);

    const res = await upsertSectionToSupabase(newSec);
    setSavingSection(false);

    const nextList = [...sections, res.success && res.section ? res.section : newSec];
    onSectionsChange(nextList);
    setSelectedSectionId(newSec.id);
    setDraftSection(JSON.parse(JSON.stringify(res.success && res.section ? res.section : newSec)));
    setIsDirty(!res.success);

    if (res.success) {
      flashNotice('success', `Added "${newSec.title}" to Supabase! Edit the text, image, and link below.`);
    } else {
      flashNotice(
        'error',
        res.needsSetup
          ? 'Section added to preview. Run HOLIDAY_CMS_SETUP.sql in the "Supabase Setup" tab to save permanently to Supabase.'
          : `Could not save to Supabase: ${res.error}`,
        7000
      );
    }
  };

  // Duplicate any section
  const handleDuplicateSection = async (section) => {
    pushHistorySnapshot(`duplicate "${section.title}"`);
    const idx = sections.findIndex((s) => s.id === section.id);
    const cloned = duplicateSectionObject(section, idx + 1);
    const nextList = [...sections];
    nextList.splice(idx + 1, 0, cloned);
    const reindexed = nextList.map((s, i) => ({ ...s, sort_order: i }));

    onSectionsChange(reindexed);
    setSelectedSectionId(cloned.id);
    setDraftSection(JSON.parse(JSON.stringify(cloned)));
    setIsDirty(false);

    const res = await reorderSectionsInSupabase(reindexed);
    if (res.success) {
      flashNotice('success', `Duplicated "${section.title}" and saved to Supabase!`);
    } else {
      flashNotice(
        'error',
        res.needsSetup
          ? 'Duplicated in preview. Run HOLIDAY_CMS_SETUP.sql in Supabase Setup tab to save to Supabase.'
          : `Save error: ${res.error}`,
        6500
      );
    }
  };

  // Delete section
  const handleDeleteSection = async (section) => {
    if (!window.confirm(`Delete section "${section.title}"? This removes it from the live page.`)) {
      return;
    }
    pushHistorySnapshot(`delete "${section.title}"`);
    const nextList = sections
      .filter((s) => s.id !== section.id)
      .map((s, i) => ({ ...s, sort_order: i }));

    const res = await deleteSectionFromSupabase(section.id);
    if (res.success) {
      await reorderSectionsInSupabase(nextList);
      onSectionsChange(nextList);
      flashNotice('success', `Deleted "${section.title}" from Supabase.`);
    } else if (res.needsSetup) {
      onSectionsChange(nextList);
      flashNotice('error', 'Tables not created yet. Run HOLIDAY_CMS_SETUP.sql in the Supabase Setup tab.', 6500);
    } else {
      flashNotice('error', `Delete failed: ${res.error}`);
    }
  };

  // Reorder section up/down
  const handleMoveSection = async (sectionId, direction) => {
    const idx = sections.findIndex((s) => s.id === sectionId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sections.length) return;
    pushHistorySnapshot('reorder sections');

    const nextList = [...sections];
    const [moved] = nextList.splice(idx, 1);
    nextList.splice(swapIdx, 0, moved);
    const reindexed = nextList.map((s, i) => ({ ...s, sort_order: i }));

    onSectionsChange(reindexed);
    if (draftSection && draftSection.id === sectionId) {
      setDraftSection((prev) => ({ ...prev, sort_order: swapIdx }));
    }

    const res = await reorderSectionsInSupabase(reindexed);
    if (res.success) {
      flashNotice('success', 'Section order saved to Supabase.', 2500);
    } else if (res.needsSetup) {
      flashNotice('error', 'Run HOLIDAY_CMS_SETUP.sql in Supabase Setup tab to persist section order.', 5000);
    }
  };

  // Toggle visibility
  const handleToggleVisibility = async (section) => {
    pushHistorySnapshot(`toggle visibility of "${section.title}"`);
    const updated = { ...section, is_visible: section.is_visible === false ? true : false };
    const nextList = sections.map((s) => (s.id === updated.id ? updated : s));
    onSectionsChange(nextList);
    if (draftSection && draftSection.id === updated.id) {
      setDraftSection(JSON.parse(JSON.stringify(updated)));
    }
    const res = await upsertSectionToSupabase(updated);
    if (res.success) {
      flashNotice(
        'success',
        `"${updated.title}" is now ${updated.is_visible ? 'visible' : 'hidden'} on the live site.`,
        2800
      );
    } else if (res.needsSetup) {
      flashNotice('error', 'Run HOLIDAY_CMS_SETUP.sql in Supabase Setup tab to save visibility.', 5000);
    }
  };

  // Upload image directly to Supabase Storage, apply to target, and SAVE IMMEDIATELY to Supabase DB
  const handleUploadImageForTarget = async (file, target) => {
    if (!file) return;
    const slotKey = JSON.stringify(target);
    setUploadingSlot(slotKey);
    const res = await uploadCmsMediaToSupabase(file, target.alt || '');
    setUploadingSlot('');

    if (res.success && res.publicUrl) {
      if (res.media) {
        setMediaItems((prev) => [res.media, ...prev]);
      }
      const saved = await applyImageUrlToTarget(res.publicUrl, target, { saveNow: true });
      if (saved) {
        flashNotice(
          'success',
          res.convertedToWebp
            ? 'Converted to WebP, uploaded to Supabase Storage & published live!'
            : 'Image uploaded to Supabase Storage & published live!'
        );
      }
    } else {
      flashNotice(
        'error',
        res.needsSetup
          ? 'Storage bucket "holiday-cms-media" is not ready yet. Run HOLIDAY_CMS_SETUP.sql in Supabase Setup tab.'
          : `Upload failed: ${res.error}`,
        0
      );
      if (res.needsSetup) setActiveTab('setup');
    }
  };

  const applyImageUrlToTarget = async (url, target, { saveNow = false } = {}) => {
    if (!target) return false;
    const base = draftSectionRef.current;

    if (target.kind === 'section_image' && base) {
      pushHistorySnapshot(`change image in "${base.title}"`);
      const prevDesktop = base.content?.image_desktop || '';
      const prevMobile = base.content?.image_mobile || '';
      const nextContent = {
        ...(base.content || {}),
        [target.field]: url
      };
      // Automatically keep mobile image in sync when desktop image is updated
      if (target.field === 'image_desktop' && (!prevMobile || prevMobile === prevDesktop)) {
        nextContent.image_mobile = url;
      }
      const nextSection = { ...base, content: nextContent };
      draftSectionRef.current = nextSection;
      setDraftSection(nextSection);
      setIsDirty(true);
      isDirtyRef.current = true;
      onSectionsChange(sectionsRef.current.map((s) => (s.id === nextSection.id ? nextSection : s)));
      if (saveNow) {
        return handleSaveSection(nextSection, { silentSuccess: true });
      }
      return true;
    } else if (target.kind === 'portfolio_item' && base) {
      const items = [...(base.content?.items || [])];
      if (items[target.index]) {
        items[target.index] = {
          ...items[target.index],
          [target.field]: url,
          ...(target.field === 'desktop' ? { mobile: url } : {})
        };
        const nextSection = { ...base, content: { ...(base.content || {}), items } };
        draftSectionRef.current = nextSection;
        setDraftSection(nextSection);
        setIsDirty(true);
        isDirtyRef.current = true;
        onSectionsChange(sectionsRef.current.map((s) => (s.id === nextSection.id ? nextSection : s)));
        if (saveNow) {
          return handleSaveSection(nextSection, { silentSuccess: true });
        }
      }
      return true;
    } else if (target.kind === 'testimonial_item' && base) {
      const list = [...(base.content?.testimonials || [])];
      if (list[target.index]) {
        list[target.index] = { ...list[target.index], image: url };
        const nextSection = { ...base, content: { ...(base.content || {}), testimonials: list } };
        draftSectionRef.current = nextSection;
        setDraftSection(nextSection);
        setIsDirty(true);
        isDirtyRef.current = true;
        onSectionsChange(sectionsRef.current.map((s) => (s.id === nextSection.id ? nextSection : s)));
        if (saveNow) {
          return handleSaveSection(nextSection, { silentSuccess: true });
        }
      }
      return true;
    } else if (target.kind === 'global_logo') {
      const nextCfg = { ...draftConfigRef.current, logo_url: url };
      draftConfigRef.current = nextCfg;
      setDraftConfig(nextCfg);
      setIsConfigDirty(true);
      isConfigDirtyRef.current = true;
      if (saveNow) {
        return persistGlobalConfig(nextCfg, { silentSuccess: true });
      }
      return true;
    }
    return false;
  };

  // Global config save form submit handler
  const handleSaveGlobalConfig = async (e) => {
    if (e) e.preventDefault();
    await persistGlobalConfig(draftConfigRef.current, { silentSuccess: false });
  };

  // Media Library standalone upload
  const handleMediaLibraryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setMediaUploading(true);
    let okCount = 0;
    for (const file of files) {
      const res = await uploadCmsMediaToSupabase(file, file.name);
      if (res.success && res.media) {
        setMediaItems((prev) => [res.media, ...prev]);
        okCount += 1;
      } else {
        flashNotice('error', res.error || 'Upload failed.');
        if (res.needsSetup) setActiveTab('setup');
        break;
      }
    }
    setMediaUploading(false);
    e.target.value = '';
    if (okCount > 0) {
      flashNotice('success', `Converted to WebP & uploaded ${okCount} image${okCount > 1 ? 's' : ''} to Supabase Storage.`);
    }
  };

  const handleDeleteMediaItem = async (item) => {
    if (!window.confirm(`Delete "${item.file_name}" from Supabase Storage?`)) return;
    const res = await deleteCmsMedia(item);
    if (res.success) {
      setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      flashNotice('success', 'Deleted media from Supabase Storage.');
    } else {
      flashNotice('error', res.error);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(setupSqlRaw);
      setSqlCopied(true);
      flashNotice('success', 'SQL script copied! Paste it into the Supabase SQL Editor and click Run.');
      setTimeout(() => setSqlCopied(false), 3000);
    } catch {
      flashNotice('error', 'Could not copy automatically — select the SQL text manually below.');
    }
  };

  const handleSeedDefaults = async () => {
    setSeedingDb(true);
    const res = await seedDefaultCmsToSupabase(siteConfig, sections);
    setSeedingDb(false);
    if (res.success) {
      await onRefreshData();
      await runDbCheck();
      flashNotice('success', 'All sections and global settings are synced to Supabase!');
    } else {
      flashNotice('error', `Sync failed: ${res.error}`, 7000);
    }
  };

  const handleExportSubscribers = () => {
    if (!subscribers.length) return;
    const headers = ['Email', 'First Name', 'Last Name', 'Source', 'Subscribed At'];
    const rows = subscribers.map((s) => [
      `"${s.email || ''}"`,
      `"${s.first_name || ''}"`,
      `"${s.last_name || ''}"`,
      `"${s.source || ''}"`,
      `"${s.created_at || ''}"`
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `holiday_cms_subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // =========================================================================
  // LOGIN VIEW
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="admin-dashboard-page">
        <header className="admin-nav-bar">
          <div className="admin-brand-area">
            <span className="admin-logo-text">{siteConfig.footer_brand || 'Photography by Rachna'}</span>
            <span className="admin-badge-tag">Studio CMS</span>
          </div>
          <div className="admin-nav-actions">
            <button onClick={onCloseAdmin} className="admin-nav-btn">
              ← Back to Website
            </button>
          </div>
        </header>

        <div className="admin-login-wrapper">
          <div className="portal-modal-card" style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
            <div className="portal-header">
              <div style={{ display: 'inline-flex', padding: '12px', background: 'rgba(179, 159, 119, 0.12)', borderRadius: '50%', marginBottom: '12px', color: 'var(--color-gold)' }}>
                <ShieldCheck size={28} />
              </div>
              <h2 className="portal-title">Studio CMS Sign In</h2>
              <p className="portal-subtitle">
                Manage every section, orientation, image, text block, and button link directly in Supabase.
              </p>
            </div>

            {loginError && <div className="portal-error-msg">{loginError}</div>}

            <form onSubmit={handleLogin}>
              <div className="portal-form-group">
                <label>Studio Email</label>
                <input
                  type="email"
                  required
                  placeholder="photographybyrachna@gmail.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="portal-input"
                  autoFocus
                />
              </div>
              <div className="portal-form-group">
                <label>Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="portal-input"
                />
              </div>
              <button type="submit" disabled={loginLoading} className="btn-primary-luxury admin-login-submit-btn">
                {loginLoading ? 'Signing in...' : 'Sign In to CMS Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Helpers for dynamic array fields
  const content = draftSection?.content || {};
  const sectionType = draftSection?.section_type || 'custom_media_text';
  const showPrimaryImageEditor = ['hero', 'editorial', 'split_offer', 'split_story', 'split_showcase', 'custom_media_text'].includes(sectionType);
  const filteredSubscribers = subscribers.filter((s) => {
    if (!subscriberSearch) return true;
    const q = subscriberSearch.toLowerCase();
    return (
      (s.email || '').toLowerCase().includes(q) ||
      (s.first_name || '').toLowerCase().includes(q) ||
      (s.last_name || '').toLowerCase().includes(q)
    );
  });

  const dbAllReady = dbStatus ? dbStatus.allReady : !needsSetup && fromSupabase;
  const dbCheckDone = dbStatus !== null;

  return (
    <div className="admin-dashboard-page cms-admin-root">
      {/* Top Admin Header */}
      <header className="admin-nav-bar">
        <div className="admin-brand-area">
          <span className="admin-logo-text">{siteConfig.footer_brand || 'Photography by Rachna'}</span>
          <span className="admin-badge-tag">WordPress-Style CMS</span>
          <span
            className={`cms-sync-pill ${!dbCheckDone ? 'is-checking' : dbAllReady ? 'is-ok' : 'is-warn'}`}
            onClick={() => setActiveTab('setup')}
            title="Click to open Supabase Setup & Diagnostics"
          >
            {!dbCheckDone ? '◌ Checking Supabase...' : dbAllReady ? '● Supabase Live' : '▲ Setup SQL Required'}
          </span>
        </div>

        <div className="admin-nav-actions">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyPast.length === 0 || historySyncing}
            className="admin-nav-btn"
            title="Undo last change (Ctrl+Z / Cmd+Z)"
          >
            <Undo2 size={13} />
            Undo{historyPast.length > 0 ? ` (${historyPast.length})` : ''}
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyFuture.length === 0 || historySyncing}
            className="admin-nav-btn"
            title="Redo (Ctrl+Shift+Z / Cmd+Shift+Z)"
          >
            <Redo2 size={13} />
            Redo
          </button>
          <button type="button" onClick={onRefreshData} className="admin-nav-btn" title="Refresh from Supabase">
            <RefreshCw size={13} />
            Sync
          </button>
          <button type="button" onClick={handleViewLiveSite} className="admin-nav-btn">
            <ExternalLink size={13} />
            View Live Site
          </button>
          <button type="button" onClick={handleLogout} className="admin-nav-btn">
            <LogOut size={13} />
            Sign Out
          </button>
        </div>
      </header>

      <div className="admin-dashboard-layout">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          <div className="admin-sidebar-header">
            <h3 className="admin-sidebar-title">Site Manager</h3>
            <p className="admin-sidebar-subtitle">Supabase Cloud · Isolated Tables</p>
          </div>

          <nav className="admin-sidebar-nav">
            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'builder' ? 'active' : ''}`}
              onClick={() => setActiveTab('builder')}
            >
              <Layout size={16} />
              <span>Page Builder</span>
              <span className="tab-badge">{sections.length}</span>
            </button>

            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'global' ? 'active' : ''}`}
              onClick={() => setActiveTab('global')}
            >
              <Settings size={16} />
              <span>Header, Footer &amp; SEO</span>
            </button>

            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'media' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('media');
                loadMedia();
              }}
            >
              <ImageIcon size={16} />
              <span>Media Library</span>
              <span className="tab-badge">{mediaItems.length}</span>
            </button>

            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'subscribers' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('subscribers');
                loadSubscribers();
              }}
            >
              <Inbox size={16} />
              <span>Subscribers</span>
              <span className="tab-badge">{subscribers.length}</span>
            </button>

            <button
              type="button"
              className={`admin-tab-btn ${activeTab === 'setup' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('setup');
                runDbCheck();
              }}
            >
              <Database size={16} />
              <span>Supabase Setup</span>
            </button>
          </nav>

          <div className="admin-sidebar-footer">
            Project: {SUPABASE_PROJECT_REF}
            <br />
            Bucket: {MEDIA_BUCKET}
          </div>
        </aside>

        {/* Main Content */}
        <main className="admin-tab-content cms-admin-main">
          {notice.text && (
            <div className={`cms-notice cms-notice-${notice.type}`}>
              {notice.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
              <span>{notice.text}</span>
              <button type="button" className="cms-notice-close" onClick={() => setNotice({ type: '', text: '' })}>
                <X size={14} />
              </button>
            </div>
          )}

          {/* Setup banner when tables aren't created yet */}
          {dbCheckDone && !dbAllReady && activeTab !== 'setup' && (
            <div className="cms-setup-banner">
              <div>
                <strong>One-time Supabase Setup Needed</strong>
                <p>
                  Run <code>supabase/HOLIDAY_CMS_SETUP.sql</code> once to create the brand-new <code>holiday_cms_*</code> tables and <code>holiday-cms-media</code> storage bucket. None of your old project tables will be touched.
                </p>
              </div>
              <button type="button" className="btn-primary-luxury" onClick={() => setActiveTab('setup')}>
                Open Setup SQL
              </button>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 1: WORDPRESS-STYLE PAGE BUILDER                             */}
          {/* =============================================================== */}
          {activeTab === 'builder' && (
            <div className="cms-builder-shell">
              {/* Left Column: Ordered Sections List */}
              <div className="cms-sections-panel">
                <div className="cms-panel-top">
                  <div>
                    <h2 className="cms-panel-title">Page Sections</h2>
                    <p className="cms-panel-sub">Reorder, duplicate, hide, or add sections</p>
                  </div>
                  <button
                    type="button"
                    className="btn-primary-luxury cms-add-btn"
                    onClick={() => setShowAddModal(true)}
                  >
                    <Plus size={14} />
                    Add Section
                  </button>
                </div>

                <div className="cms-section-list">
                  {sections.map((sec, idx) => {
                    const isSelected = sec.id === selectedSectionId;
                    const orientObj = ORIENTATION_OPTIONS.find((o) => o.value === sec.orientation) || ORIENTATION_OPTIONS[0];
                    return (
                      <div
                        key={sec.id}
                        className={`cms-section-row ${isSelected ? 'is-selected' : ''} ${sec.is_visible === false ? 'is-hidden' : ''}`}
                        onClick={() => selectSection(sec)}
                      >
                        <div className="cms-row-main">
                          <span className="cms-row-index">{String(idx + 1).padStart(2, '0')}</span>
                          <div className="cms-row-info">
                            <div className="cms-row-title">{sec.title}</div>
                            <div className="cms-row-meta">
                              <span>{SECTION_TYPE_LABELS[sec.section_type] || sec.section_type}</span>
                              <span className="cms-meta-pill">{orientObj.shortLabel}</span>
                              {sec.is_visible === false && <span className="cms-meta-pill is-muted">Hidden</span>}
                            </div>
                          </div>
                        </div>

                        <div className="cms-row-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="cms-icon-btn"
                            title="Move Up"
                            disabled={idx === 0}
                            onClick={() => handleMoveSection(sec.id, -1)}
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="cms-icon-btn"
                            title="Move Down"
                            disabled={idx === sections.length - 1}
                            onClick={() => handleMoveSection(sec.id, 1)}
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="cms-icon-btn"
                            title="Duplicate Section"
                            onClick={() => handleDuplicateSection(sec)}
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            className="cms-icon-btn"
                            title={sec.is_visible === false ? 'Show Section' : 'Hide Section'}
                            onClick={() => handleToggleVisibility(sec)}
                          >
                            {sec.is_visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                          <button
                            type="button"
                            className="cms-icon-btn is-danger"
                            title="Delete Section"
                            onClick={() => handleDeleteSection(sec)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="cms-panel-footer">
                  <button
                    type="button"
                    className="btn-secondary-luxury cms-sm-btn"
                    onClick={handleRestoreAllDefaults}
                    disabled={seedingDb}
                    title="Reset all 8 sections and global settings back to factory defaults"
                  >
                    <RotateCcw size={13} />
                    Restore All Defaults
                  </button>
                </div>
              </div>

              {/* Right Column: Section Inspector / Editor */}
              <div className="cms-editor-panel">
                {!draftSection ? (
                  <div className="cms-empty-editor">
                    <Layout size={36} style={{ opacity: 0.35 }} />
                    <p>Select a section on the left or click &ldquo;Add Section&rdquo; to begin editing.</p>
                  </div>
                ) : (
                  <>
                    {/* Sticky Editor Toolbar */}
                    <div className="cms-editor-header">
                      <div className="cms-editor-title-wrap">
                        <label className="cms-mini-label">Section Name (Admin Label)</label>
                        <input
                          type="text"
                          className="cms-title-input"
                          value={draftSection.title || ''}
                          onChange={(e) => updateDraftField('title', e.target.value)}
                        />
                      </div>
                      <div className="cms-editor-header-btns">
                        {DEFAULT_SECTIONS.some((d) => d.id === draftSection.id) && (
                          <button
                            type="button"
                            className="btn-secondary-luxury cms-sm-btn"
                            onClick={() => handleRestoreSectionDefault(draftSection)}
                            title="Restore this section to its original default text, orientation, links, and WebP images"
                          >
                            <RotateCcw size={13} />
                            Restore Default
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-secondary-luxury cms-sm-btn"
                          onClick={() => handleDuplicateSection(draftSection)}
                        >
                          <Copy size={13} />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-luxury cms-sm-btn cms-danger-outline"
                          onClick={() => handleDeleteSection(draftSection)}
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                        <button
                          type="button"
                          className="btn-primary-luxury cms-sm-btn"
                          disabled={savingSection}
                          onClick={() => handleSaveSection()}
                        >
                          <Save size={13} />
                          {savingSection ? 'Saving...' : isDirty ? 'Save to Supabase*' : 'Save to Supabase'}
                        </button>
                      </div>
                    </div>

                    {/* 1. LAYOUT & ORIENTATION */}
                    <div className="cms-card">
                      <div className="cms-card-heading">
                        <h3>Layout &amp; Orientation</h3>
                        <span className="cms-card-badge">{SECTION_TYPE_LABELS[sectionType] || sectionType}</span>
                      </div>

                      {!['portfolio', 'testimonials'].includes(sectionType) && (
                        <div className="cms-orientation-grid">
                          {ORIENTATION_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              className={`cms-orientation-card ${draftSection.orientation === opt.value ? 'active' : ''}`}
                              onClick={() => updateDraftField('orientation', opt.value, { saveNow: true })}
                            >
                              <OrientationWireframe orientation={opt.value} />
                              <span className="cms-orientation-label">{opt.label}</span>
                              <span className="cms-orientation-desc">{opt.description}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="cms-form-grid-3" style={{ marginTop: '14px' }}>
                        <div className="cms-field">
                          <label>Background Style</label>
                          <select
                            value={draftSection.background_style || 'cream'}
                            onChange={(e) => updateDraftField('background_style', e.target.value, { saveNow: true })}
                          >
                            {BACKGROUND_OPTIONS.map((bg) => (
                              <option key={bg.value} value={bg.value}>
                                {bg.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="cms-field">
                          <label>Anchor ID (for #links)</label>
                          <input
                            type="text"
                            placeholder="e.g. dates, about, story"
                            value={content.anchor_id || ''}
                            onChange={(e) => updateDraftContent('anchor_id', e.target.value.replace(/[^a-zA-Z0-9\-_]/g, ''))}
                          />
                        </div>
                        <div className="cms-field">
                          <label>Visibility</label>
                          <label className="cms-toggle-row">
                            <input
                              type="checkbox"
                              checked={draftSection.is_visible !== false}
                              onChange={(e) => updateDraftField('is_visible', e.target.checked, { saveNow: true })}
                            />
                            <span>{draftSection.is_visible !== false ? 'Published on site' : 'Hidden draft'}</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 2. BUTTON & LINK SETTINGS */}
                    <div className="cms-card">
                      <div className="cms-card-heading">
                        <h3>
                          <Link2 size={15} style={{ marginRight: '6px', verticalAlign: '-2px' }} />
                          Button &amp; Link
                        </h3>
                        <label className="cms-toggle-row">
                          <input
                            type="checkbox"
                            checked={Boolean(content.cta_visible)}
                            onChange={(e) => updateDraftContent('cta_visible', e.target.checked)}
                          />
                          <span>Show Button</span>
                        </label>
                      </div>

                      <div className="cms-form-grid-2">
                        <div className="cms-field">
                          <label>Button Text</label>
                          <input
                            type="text"
                            placeholder="e.g. Reserve Now"
                            value={content.cta_label || ''}
                            onChange={(e) => updateDraftContent('cta_label', e.target.value)}
                          />
                        </div>
                        <div className="cms-field">
                          <label>Button Link URL (https://, #anchor, mailto:, tel:)</label>
                          <input
                            type="text"
                            placeholder="https://example.com or #dates"
                            value={content.cta_url || ''}
                            onChange={(e) => updateDraftContent('cta_url', e.target.value)}
                          />
                          {content.cta_url && (
                            <span style={{ display: 'block', fontSize: '0.72rem', color: '#6E645D', marginTop: '4px', wordBreak: 'break-all' }}>
                              Opens: <code>{normalizeCtaUrl(content.cta_url)}</code>
                            </span>
                          )}
                        </div>
                        <div className="cms-field">
                          <label>Button Style</label>
                          <select
                            value={content.cta_style || 'primary'}
                            onChange={(e) => updateDraftContent('cta_style', e.target.value)}
                          >
                            <option value="primary">Primary (Charcoal &amp; Gold)</option>
                            <option value="secondary">Secondary (White Outlined)</option>
                          </select>
                        </div>
                        <div className="cms-field">
                          <label>Link Target</label>
                          <label className="cms-toggle-row">
                            <input
                              type="checkbox"
                              checked={Boolean(content.cta_new_tab)}
                              onChange={(e) => updateDraftContent('cta_new_tab', e.target.checked)}
                            />
                            <span>Open link in new browser tab</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* 3. TEXT CONTENT */}
                    <div className="cms-card">
                      <div className="cms-card-heading">
                        <h3>Text Content</h3>
                      </div>

                      <div className="cms-form-grid-2">
                        {sectionType === 'hero' && (
                          <>
                            <div className="cms-field">
                              <label>Year Tag</label>
                              <input
                                type="text"
                                value={content.year_tag || ''}
                                onChange={(e) => updateDraftContent('year_tag', e.target.value)}
                              />
                            </div>
                            <div className="cms-field">
                              <label>Days Tag</label>
                              <input
                                type="text"
                                value={content.days_tag || ''}
                                onChange={(e) => updateDraftContent('days_tag', e.target.value)}
                              />
                            </div>
                          </>
                        )}

                        {['editorial', 'split_showcase', 'custom_media_text'].includes(sectionType) && (
                          <div className="cms-field">
                            <label>Script Accent Text</label>
                            <input
                              type="text"
                              placeholder="Optional cursive accent..."
                              value={content.script_badge || ''}
                              onChange={(e) => updateDraftContent('script_badge', e.target.value)}
                            />
                          </div>
                        )}

                        {sectionType !== 'hero' && sectionType !== 'editorial' && (
                          <div className="cms-field">
                            <label>Eyebrow / Small Tag</label>
                            <input
                              type="text"
                              value={content.eyebrow || ''}
                              onChange={(e) => updateDraftContent('eyebrow', e.target.value)}
                            />
                          </div>
                        )}

                        <div className="cms-field cms-span-2">
                          <label>Main Heading</label>
                          <textarea
                            rows={2}
                            value={content.heading || ''}
                            onChange={(e) => updateDraftContent('heading', e.target.value)}
                          />
                        </div>

                        {sectionType === 'hero' && (
                          <>
                            <div className="cms-field">
                              <label>Dates Headline</label>
                              <input
                                type="text"
                                value={content.dates_headline || ''}
                                onChange={(e) => updateDraftContent('dates_headline', e.target.value)}
                              />
                            </div>
                            <div className="cms-field">
                              <label>Dates Subheadline</label>
                              <input
                                type="text"
                                value={content.dates_subheadline || ''}
                                onChange={(e) => updateDraftContent('dates_subheadline', e.target.value)}
                              />
                            </div>
                            <div className="cms-field cms-span-2">
                              <label>Gold Highlight Note</label>
                              <input
                                type="text"
                                value={content.highlight_note || ''}
                                onChange={(e) => updateDraftContent('highlight_note', e.target.value)}
                              />
                            </div>
                          </>
                        )}

                        {['split_offer', 'custom_media_text', 'split_showcase'].includes(sectionType) && (
                          <div className="cms-field">
                            <label>Subheading</label>
                            <input
                              type="text"
                              value={content.subheading || ''}
                              onChange={(e) => updateDraftContent('subheading', e.target.value)}
                            />
                          </div>
                        )}

                        {sectionType === 'split_offer' && (
                          <div className="cms-field">
                            <label>Price Label</label>
                            <input
                              type="text"
                              placeholder="$599"
                              value={content.price || ''}
                              onChange={(e) => updateDraftContent('price', e.target.value)}
                            />
                          </div>
                        )}

                        {sectionType === 'editorial' && (
                          <div className="cms-field cms-span-2">
                            <label>Closing Italic Note</label>
                            <input
                              type="text"
                              value={content.italic_note || ''}
                              onChange={(e) => updateDraftContent('italic_note', e.target.value)}
                            />
                          </div>
                        )}

                        {sectionType === 'split_story' && (
                          <>
                            <div className="cms-field cms-span-2">
                              <label>Lead Paragraph</label>
                              <textarea
                                rows={3}
                                value={content.lead_paragraph || ''}
                                onChange={(e) => updateDraftContent('lead_paragraph', e.target.value)}
                              />
                            </div>
                            <div className="cms-field cms-span-2">
                              <label>Quote Box</label>
                              <textarea
                                rows={2}
                                value={content.quote || ''}
                                onChange={(e) => updateDraftContent('quote', e.target.value)}
                              />
                            </div>
                            <div className="cms-field cms-span-2">
                              <label>Body Paragraph</label>
                              <textarea
                                rows={3}
                                value={content.body_paragraph || ''}
                                onChange={(e) => updateDraftContent('body_paragraph', e.target.value)}
                              />
                            </div>
                            <div className="cms-field cms-span-2">
                              <label>Bottom Callout Quote</label>
                              <textarea
                                rows={2}
                                value={content.callout_text || ''}
                                onChange={(e) => updateDraftContent('callout_text', e.target.value)}
                              />
                            </div>
                          </>
                        )}

                        {['split_showcase', 'custom_media_text'].includes(sectionType) && (
                          <>
                            <div className="cms-field cms-span-2">
                              <label>Optional Quote Highlight</label>
                              <input
                                type="text"
                                value={content.quote || ''}
                                onChange={(e) => updateDraftContent('quote', e.target.value)}
                              />
                            </div>
                            <div className="cms-field">
                              <label>Signoff Label (optional)</label>
                              <input
                                type="text"
                                placeholder="Love,"
                                value={content.signoff_label || ''}
                                onChange={(e) => updateDraftContent('signoff_label', e.target.value)}
                              />
                            </div>
                            <div className="cms-field">
                              <label>Signature (optional)</label>
                              <input
                                type="text"
                                placeholder="Rachna"
                                value={content.signature || ''}
                                onChange={(e) => updateDraftContent('signature', e.target.value)}
                              />
                            </div>
                          </>
                        )}
                      </div>

                      {/* Dynamic Paragraphs Editor */}
                      {!['portfolio', 'testimonials'].includes(sectionType) && (
                        <div className="cms-list-editor">
                          <div className="cms-list-editor-head">
                            <label>Paragraphs</label>
                            <button
                              type="button"
                              className="cms-link-btn"
                              onClick={() =>
                                updateDraftContent('paragraphs', [...(content.paragraphs || []), ''])
                              }
                            >
                              + Add Paragraph
                            </button>
                          </div>
                          {(content.paragraphs || []).map((para, pIdx) => (
                            <div key={pIdx} className="cms-list-item-row">
                              <textarea
                                rows={3}
                                value={para}
                                onChange={(e) => {
                                  const next = [...(content.paragraphs || [])];
                                  next[pIdx] = e.target.value;
                                  updateDraftContent('paragraphs', next);
                                }}
                              />
                              <button
                                type="button"
                                className="cms-icon-btn is-danger"
                                title="Remove Paragraph"
                                onClick={() => {
                                  const next = (content.paragraphs || []).filter((_, i) => i !== pIdx);
                                  updateDraftContent('paragraphs', next);
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Dynamic Bullet List Editor (for offer & custom blocks) */}
                      {['split_offer', 'custom_media_text'].includes(sectionType) && (
                        <div className="cms-list-editor">
                          <div className="cms-list-editor-head">
                            <label>Checklist / Bullet Items</label>
                            <button
                              type="button"
                              className="cms-link-btn"
                              onClick={() =>
                                updateDraftContent('bullet_items', [...(content.bullet_items || []), ''])
                              }
                            >
                              + Add Bullet Item
                            </button>
                          </div>
                          {(content.bullet_items || []).map((bullet, bIdx) => (
                            <div key={bIdx} className="cms-list-item-row">
                              <input
                                type="text"
                                value={bullet}
                                onChange={(e) => {
                                  const next = [...(content.bullet_items || [])];
                                  next[bIdx] = e.target.value;
                                  updateDraftContent('bullet_items', next);
                                }}
                              />
                              <button
                                type="button"
                                className="cms-icon-btn is-danger"
                                title="Remove Item"
                                onClick={() => {
                                  const next = (content.bullet_items || []).filter((_, i) => i !== bIdx);
                                  updateDraftContent('bullet_items', next);
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Schedule Items Editor (for offer sections) */}
                      {sectionType === 'split_offer' && (
                        <div className="cms-list-editor">
                          <div className="cms-list-editor-head">
                            <label>Schedule Dates &amp; Locations</label>
                            <button
                              type="button"
                              className="cms-link-btn"
                              onClick={() =>
                                updateDraftContent('schedule_items', [
                                  ...(content.schedule_items || []),
                                  { date: '', location: '' }
                                ])
                              }
                            >
                              + Add Date
                            </button>
                          </div>
                          <div className="cms-field" style={{ marginBottom: '10px' }}>
                            <label>Schedule Box Heading</label>
                            <input
                              type="text"
                              value={content.schedule_label || ''}
                              onChange={(e) => updateDraftContent('schedule_label', e.target.value)}
                            />
                          </div>
                          {(content.schedule_items || []).map((sched, sIdx) => (
                            <div key={sIdx} className="cms-list-item-row cms-two-inputs">
                              <input
                                type="text"
                                placeholder="Date (e.g. Sunday, Nov 29:)"
                                value={sched.date || ''}
                                onChange={(e) => {
                                  const next = [...(content.schedule_items || [])];
                                  next[sIdx] = { ...next[sIdx], date: e.target.value };
                                  updateDraftContent('schedule_items', next);
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Location (e.g. Tenafly, NJ Atelier)"
                                value={sched.location || ''}
                                onChange={(e) => {
                                  const next = [...(content.schedule_items || [])];
                                  next[sIdx] = { ...next[sIdx], location: e.target.value };
                                  updateDraftContent('schedule_items', next);
                                }}
                              />
                              <button
                                type="button"
                                className="cms-icon-btn is-danger"
                                onClick={() => {
                                  const next = (content.schedule_items || []).filter((_, i) => i !== sIdx);
                                  updateDraftContent('schedule_items', next);
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 4. PRIMARY IMAGE EDITOR (Supabase Storage) */}
                    {showPrimaryImageEditor && (
                      <div className="cms-card">
                        <div className="cms-card-heading">
                          <h3>Section Image (Supabase Storage)</h3>
                          {(content.image_desktop || content.image_mobile) && (
                            <button
                              type="button"
                              className="cms-link-btn is-danger"
                              onClick={() => {
                                const base = draftSectionRef.current;
                                if (!base) return;
                                const next = {
                                  ...base,
                                  content: { ...(base.content || {}), image_desktop: '', image_mobile: '' }
                                };
                                draftSectionRef.current = next;
                                setDraftSection(next);
                                onSectionsChange(sectionsRef.current.map((s) => (s.id === next.id ? next : s)));
                                handleSaveSection(next, { silentSuccess: false });
                              }}
                            >
                              Remove Image
                            </button>
                          )}
                        </div>

                        <div className="cms-form-grid-2">
                          {['image_desktop', 'image_mobile'].map((field) => {
                            const label = field === 'image_desktop' ? 'Desktop Image' : 'Mobile Override Image';
                            const urlVal = content[field] || '';
                            const target = { kind: 'section_image', field, alt: content.image_alt || draftSection.title };
                            const isUploading = uploadingSlot === JSON.stringify(target);
                            return (
                              <div key={field} className="cms-image-box">
                                <span className="cms-mini-label">
                                  {label}
                                  {field === 'image_mobile' && content.image_desktop && (
                                    <button
                                      type="button"
                                      className="cms-link-btn"
                                      style={{ marginLeft: '8px', textTransform: 'none' }}
                                      onClick={() => applyImageUrlToTarget(content.image_desktop, target, { saveNow: true })}
                                    >
                                      Use Desktop
                                    </button>
                                  )}
                                </span>
                                <div className="cms-image-preview">
                                  {urlVal ? (
                                    <img src={urlVal} alt={label} />
                                  ) : (
                                    <span className="cms-no-img">No image selected</span>
                                  )}
                                </div>
                                <div className="cms-image-actions">
                                  <label className="cms-upload-btn">
                                    <Upload size={13} />
                                    <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      style={{ display: 'none' }}
                                      disabled={isUploading}
                                      onChange={(e) => {
                                        handleUploadImageForTarget(e.target.files?.[0], target);
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="cms-picker-btn"
                                    onClick={() => setMediaPickerTarget(target)}
                                  >
                                    <FolderOpen size={13} />
                                    Library
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  className="cms-url-input"
                                  placeholder="Or paste Supabase / HTTPS image URL..."
                                  value={urlVal}
                                  onChange={(e) => applyImageUrlToTarget(e.target.value, target, { saveNow: false })}
                                />
                              </div>
                            );
                          })}
                        </div>

                        <div className="cms-form-grid-2" style={{ marginTop: '12px' }}>
                          <div className="cms-field">
                            <label>Image Alt Text (SEO)</label>
                            <input
                              type="text"
                              value={content.image_alt || ''}
                              onChange={(e) => updateDraftContent('image_alt', e.target.value)}
                            />
                          </div>
                          <div className="cms-field">
                            <label>Image Caption (optional overlay)</label>
                            <input
                              type="text"
                              value={content.image_caption || ''}
                              onChange={(e) => updateDraftContent('image_caption', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 5. PORTFOLIO GALLERY MANAGER */}
                    {sectionType === 'portfolio' && (
                      <div className="cms-card">
                        <div className="cms-card-heading">
                          <h3>Portfolio Photos ({(content.items || []).length})</h3>
                          <button
                            type="button"
                            className="btn-primary-luxury cms-sm-btn"
                            onClick={() =>
                              updateDraftContent('items', [
                                ...(content.items || []),
                                { id: generateSectionId('img'), desktop: '', mobile: '', alt: '', title: 'New Photo' }
                              ])
                            }
                          >
                            <Plus size={13} />
                            Add Photo
                          </button>
                        </div>

                        <div className="cms-gallery-editor-grid">
                          {(content.items || []).map((item, idx) => {
                            const desktopTarget = { kind: 'portfolio_item', index: idx, field: 'desktop', alt: item.alt || item.title };
                            const isUploading = uploadingSlot === JSON.stringify(desktopTarget);
                            return (
                              <div key={item.id || idx} className="cms-gallery-editor-card">
                                <div className="cms-gallery-thumb">
                                  {item.desktop || item.src ? (
                                    <img src={item.desktop || item.src} alt={item.alt || `Slot ${idx + 1}`} />
                                  ) : (
                                    <span className="cms-no-img">Slot {idx + 1}</span>
                                  )}
                                  <button
                                    type="button"
                                    className="cms-thumb-del"
                                    title="Remove photo"
                                    onClick={() => {
                                      const next = (content.items || []).filter((_, i) => i !== idx);
                                      updateDraftContent('items', next);
                                    }}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                                <div className="cms-image-actions">
                                  <label className="cms-upload-btn">
                                    <Upload size={12} />
                                    <span>{isUploading ? '...' : 'Upload'}</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      style={{ display: 'none' }}
                                      onChange={(e) => {
                                        handleUploadImageForTarget(e.target.files?.[0], desktopTarget);
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="cms-picker-btn"
                                    onClick={() => setMediaPickerTarget(desktopTarget)}
                                  >
                                    <FolderOpen size={12} />
                                    Library
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  className="cms-url-input"
                                  placeholder="Image URL..."
                                  value={item.desktop || item.src || ''}
                                  onChange={(e) => {
                                    const next = [...(content.items || [])];
                                    next[idx] = { ...next[idx], desktop: e.target.value, mobile: e.target.value };
                                    updateDraftContent('items', next);
                                  }}
                                />
                                <input
                                  type="text"
                                  className="cms-url-input"
                                  placeholder="Alt text..."
                                  value={item.alt || ''}
                                  onChange={(e) => {
                                    const next = [...(content.items || [])];
                                    next[idx] = { ...next[idx], alt: e.target.value };
                                    updateDraftContent('items', next);
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 6. TESTIMONIALS MANAGER */}
                    {sectionType === 'testimonials' && (
                      <div className="cms-card">
                        <div className="cms-card-heading">
                          <h3>Testimonials ({(content.testimonials || []).length})</h3>
                          <button
                            type="button"
                            className="btn-primary-luxury cms-sm-btn"
                            onClick={() =>
                              updateDraftContent('testimonials', [
                                ...(content.testimonials || []),
                                {
                                  id: generateSectionId('t'),
                                  image: '',
                                  alt: '',
                                  headline: '“Wonderful experience!”',
                                  quote: '',
                                  author: '— CLIENT NAME'
                                }
                              ])
                            }
                          >
                            <Plus size={13} />
                            Add Testimonial
                          </button>
                        </div>

                        {(content.testimonials || []).map((t, idx) => {
                          const tTarget = { kind: 'testimonial_item', index: idx, alt: t.alt || t.author };
                          const isUploading = uploadingSlot === JSON.stringify(tTarget);
                          return (
                            <div key={t.id || idx} className="cms-sub-card">
                              <div className="cms-sub-card-head">
                                <strong>Testimonial #{idx + 1}</strong>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    className="cms-icon-btn"
                                    title="Duplicate testimonial"
                                    onClick={() => {
                                      const next = [...(content.testimonials || [])];
                                      next.splice(idx + 1, 0, { ...t, id: generateSectionId('t') });
                                      updateDraftContent('testimonials', next);
                                    }}
                                  >
                                    <Copy size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="cms-icon-btn is-danger"
                                    title="Remove testimonial"
                                    onClick={() => {
                                      const next = (content.testimonials || []).filter((_, i) => i !== idx);
                                      updateDraftContent('testimonials', next);
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                              <div className="cms-testimonial-editor-grid">
                                <div className="cms-image-box">
                                  <div className="cms-image-preview">
                                    {t.image ? <img src={t.image} alt={t.alt || ''} /> : <span className="cms-no-img">No photo</span>}
                                  </div>
                                  <div className="cms-image-actions">
                                    <label className="cms-upload-btn">
                                      <Upload size={12} />
                                      <span>{isUploading ? '...' : 'Upload'}</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                          handleUploadImageForTarget(e.target.files?.[0], tTarget);
                                          e.target.value = '';
                                        }}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      className="cms-picker-btn"
                                      onClick={() => setMediaPickerTarget(tTarget)}
                                    >
                                      <FolderOpen size={12} />
                                      Library
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    className="cms-url-input"
                                    placeholder="Image URL..."
                                    value={t.image || ''}
                                    onChange={(e) => {
                                      const next = [...(content.testimonials || [])];
                                      next[idx] = { ...next[idx], image: e.target.value };
                                      updateDraftContent('testimonials', next);
                                    }}
                                  />
                                </div>
                                <div className="cms-field-stack">
                                  <div className="cms-field">
                                    <label>Headline Quote</label>
                                    <input
                                      type="text"
                                      value={t.headline || ''}
                                      onChange={(e) => {
                                        const next = [...(content.testimonials || [])];
                                        next[idx] = { ...next[idx], headline: e.target.value };
                                        updateDraftContent('testimonials', next);
                                      }}
                                    />
                                  </div>
                                  <div className="cms-field">
                                    <label>Full Review</label>
                                    <textarea
                                      rows={4}
                                      value={t.quote || ''}
                                      onChange={(e) => {
                                        const next = [...(content.testimonials || [])];
                                        next[idx] = { ...next[idx], quote: e.target.value };
                                        updateDraftContent('testimonials', next);
                                      }}
                                    />
                                  </div>
                                  <div className="cms-field">
                                    <label>Author Name</label>
                                    <input
                                      type="text"
                                      value={t.author || ''}
                                      onChange={(e) => {
                                        const next = [...(content.testimonials || [])];
                                        next[idx] = { ...next[idx], author: e.target.value };
                                        updateDraftContent('testimonials', next);
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Bottom Save Bar */}
                    <div className="cms-bottom-save-bar">
                      <span>
                        {savingSection
                          ? 'Saving to Supabase...'
                          : isDirty
                            ? 'Auto-saving changes to Supabase...'
                            : lastSavedText || 'Synced with Supabase'}
                      </span>
                      <button
                        type="button"
                        className="btn-primary-luxury cms-sm-btn"
                        disabled={savingSection}
                        onClick={() => handleSaveSection()}
                      >
                        <Save size={13} />
                        {savingSection ? 'Saving...' : 'Save Section to Supabase'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: GLOBAL SETTINGS (HEADER, FOOTER, POPUP, SEO, TERMS)      */}
          {/* =============================================================== */}
          {activeTab === 'global' && (
            <form onSubmit={handleSaveGlobalConfig} className="cms-global-form">
              <div className="admin-tab-header">
                <div>
                  <h2>Header, Footer, Popup &amp; SEO Settings</h2>
                  <p>Stored centrally in Supabase table <code>holiday_cms_site_config</code>.</p>
                </div>
                <div className="admin-header-actions">
                  <button
                    type="button"
                    className="btn-secondary-luxury cms-sm-btn"
                    onClick={handleRestoreGlobalDefaults}
                  >
                    <RotateCcw size={13} />
                    Restore Defaults
                  </button>
                  <button type="submit" disabled={savingConfig} className="btn-primary-luxury cms-sm-btn">
                    <Save size={14} />
                    {savingConfig ? 'Saving...' : 'Save Global Settings'}
                  </button>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>Top Announcement Bar</h3>
                  <label className="cms-toggle-row">
                    <input
                      type="checkbox"
                      checked={Boolean(draftConfig.announcement_visible)}
                      onChange={(e) => updateDraftConfigField({ announcement_visible: e.target.checked })}
                    />
                    <span>Visible</span>
                  </label>
                </div>
                <div className="cms-field">
                  <label>Announcement Text</label>
                  <input
                    type="text"
                    value={draftConfig.announcement_text || ''}
                    onChange={(e) => updateDraftConfigField({ announcement_text: e.target.value })}
                  />
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>Header &amp; Navigation Button</h3>
                  <label className="cms-toggle-row">
                    <input
                      type="checkbox"
                      checked={Boolean(draftConfig.header_cta_visible)}
                      onChange={(e) => updateDraftConfigField({ header_cta_visible: e.target.checked })}
                    />
                    <span>Show Header Button</span>
                  </label>
                </div>
                <div className="cms-form-grid-2">
                  <div className="cms-image-box">
                    <span className="cms-mini-label">Brand Logo</span>
                    <div className="cms-image-preview" style={{ background: '#F6F4EF', height: '90px' }}>
                      {draftConfig.logo_url ? (
                        <img src={draftConfig.logo_url} alt="Logo" style={{ objectFit: 'contain', padding: '10px' }} />
                      ) : (
                        <span className="cms-no-img">No logo</span>
                      )}
                    </div>
                    <div className="cms-image-actions">
                      <label className="cms-upload-btn">
                        <Upload size={12} />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadImageForTarget(e.target.files?.[0], { kind: 'global_logo', alt: 'Studio Logo' });
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="cms-picker-btn"
                        onClick={() => setMediaPickerTarget({ kind: 'global_logo' })}
                      >
                        <FolderOpen size={12} />
                        Library
                      </button>
                    </div>
                    <input
                      type="text"
                      className="cms-url-input"
                      value={draftConfig.logo_url || ''}
                      onChange={(e) => updateDraftConfigField({ logo_url: e.target.value })}
                    />
                  </div>
                  <div className="cms-field-stack">
                    <div className="cms-field">
                      <label>Header Tagline</label>
                      <input
                        type="text"
                        value={draftConfig.header_tagline || ''}
                        onChange={(e) => updateDraftConfigField({ header_tagline: e.target.value })}
                      />
                    </div>
                    <div className="cms-field">
                      <label>Header Button Text</label>
                      <input
                        type="text"
                        value={draftConfig.header_cta_label || ''}
                        onChange={(e) => updateDraftConfigField({ header_cta_label: e.target.value })}
                      />
                    </div>
                    <div className="cms-field">
                      <label>Header Button Link URL</label>
                      <input
                        type="text"
                        value={draftConfig.header_cta_url || ''}
                        onChange={(e) => updateDraftConfigField({ header_cta_url: e.target.value })}
                      />
                      {draftConfig.header_cta_url && (
                        <span style={{ display: 'block', fontSize: '0.72rem', color: '#6E645D', marginTop: '4px', wordBreak: 'break-all' }}>
                          Opens: <code>{normalizeCtaUrl(draftConfig.header_cta_url)}</code>
                        </span>
                      )}
                    </div>
                    <label className="cms-toggle-row">
                      <input
                        type="checkbox"
                        checked={Boolean(draftConfig.header_cta_new_tab)}
                        onChange={(e) => updateDraftConfigField({ header_cta_new_tab: e.target.checked })}
                      />
                      <span>Open header button in new tab</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>Footer &amp; Social Links</h3>
                </div>
                <div className="cms-form-grid-2">
                  <div className="cms-field">
                    <label>Footer Brand Name</label>
                    <input
                      type="text"
                      value={draftConfig.footer_brand || ''}
                      onChange={(e) => updateDraftConfigField({ footer_brand: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Footer Subtitle</label>
                    <input
                      type="text"
                      value={draftConfig.footer_subtitle || ''}
                      onChange={(e) => updateDraftConfigField({ footer_subtitle: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Instagram URL</label>
                    <input
                      type="text"
                      value={draftConfig.instagram_url || ''}
                      onChange={(e) => updateDraftConfigField({ instagram_url: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Facebook URL</label>
                    <input
                      type="text"
                      value={draftConfig.facebook_url || ''}
                      onChange={(e) => updateDraftConfigField({ facebook_url: e.target.value })}
                    />
                  </div>
                  <div className="cms-field cms-span-2">
                    <label>Copyright Text</label>
                    <input
                      type="text"
                      value={draftConfig.footer_copyright || ''}
                      onChange={(e) => updateDraftConfigField({ footer_copyright: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>Newsletter Popup</h3>
                  <label className="cms-toggle-row">
                    <input
                      type="checkbox"
                      checked={Boolean(draftConfig.newsletter_enabled)}
                      onChange={(e) => updateDraftConfigField({ newsletter_enabled: e.target.checked })}
                    />
                    <span>Enabled</span>
                  </label>
                </div>
                <div className="cms-form-grid-2">
                  <div className="cms-field">
                    <label>Popup Eyebrow</label>
                    <input
                      type="text"
                      value={draftConfig.newsletter_brand || ''}
                      onChange={(e) => updateDraftConfigField({ newsletter_brand: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Popup Title</label>
                    <input
                      type="text"
                      value={draftConfig.newsletter_title || ''}
                      onChange={(e) => updateDraftConfigField({ newsletter_title: e.target.value })}
                    />
                  </div>
                  <div className="cms-field cms-span-2">
                    <label>Popup Description</label>
                    <textarea
                      rows={2}
                      value={draftConfig.newsletter_description || ''}
                      onChange={(e) => updateDraftConfigField({ newsletter_description: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Submit Button Label</label>
                    <input
                      type="text"
                      value={draftConfig.newsletter_cta_label || ''}
                      onChange={(e) => updateDraftConfigField({ newsletter_cta_label: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Privacy Note</label>
                    <input
                      type="text"
                      value={draftConfig.newsletter_privacy_note || ''}
                      onChange={(e) => updateDraftConfigField({ newsletter_privacy_note: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>SEO &amp; Terms Modal</h3>
                </div>
                <div className="cms-form-grid-2">
                  <div className="cms-field">
                    <label>Browser Page Title (SEO)</label>
                    <input
                      type="text"
                      value={draftConfig.seo_title || ''}
                      onChange={(e) => updateDraftConfigField({ seo_title: e.target.value })}
                    />
                  </div>
                  <div className="cms-field">
                    <label>Terms Button Label</label>
                    <input
                      type="text"
                      value={draftConfig.terms_button_label || ''}
                      onChange={(e) => updateDraftConfigField({ terms_button_label: e.target.value })}
                    />
                  </div>
                  <div className="cms-field cms-span-2">
                    <label>Meta Description (SEO)</label>
                    <textarea
                      rows={2}
                      value={draftConfig.seo_description || ''}
                      onChange={(e) => updateDraftConfigField({ seo_description: e.target.value })}
                    />
                  </div>
                  <div className="cms-field cms-span-2">
                    <label>Terms &amp; Conditions Content</label>
                    <textarea
                      rows={6}
                      value={draftConfig.terms_clauses || ''}
                      onChange={(e) => updateDraftConfigField({ terms_clauses: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* =============================================================== */}
          {/* TAB 3: SUPABASE STORAGE MEDIA LIBRARY                           */}
          {/* =============================================================== */}
          {activeTab === 'media' && (
            <div>
              <div className="admin-tab-header">
                <div>
                  <h2>Supabase Media Library</h2>
                  <p>Upload images directly to the isolated <code>{MEDIA_BUCKET}</code> Supabase Storage bucket.</p>
                </div>
                <div className="admin-header-actions">
                  <button type="button" className="btn-secondary-luxury cms-sm-btn" onClick={loadMedia}>
                    <RefreshCw size={13} className={mediaLoading ? 'spin' : ''} />
                    Refresh
                  </button>
                  <label className="btn-primary-luxury cms-sm-btn" style={{ cursor: 'pointer' }}>
                    <Upload size={13} />
                    {mediaUploading ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      disabled={mediaUploading}
                      onChange={handleMediaLibraryUpload}
                    />
                  </label>
                </div>
              </div>

              {mediaItems.length === 0 ? (
                <div className="cms-card cms-empty-editor">
                  <ImageIcon size={36} style={{ opacity: 0.35 }} />
                  <p>No media uploaded to <code>{MEDIA_BUCKET}</code> yet. Click &ldquo;Upload Images&rdquo; to add photos.</p>
                </div>
              ) : (
                <div className="cms-media-library-grid">
                  {mediaItems.map((item) => (
                    <div key={item.id} className="cms-media-tile">
                      <div className="cms-media-tile-img">
                        <img src={item.public_url} alt={item.alt_text || item.file_name} loading="lazy" />
                      </div>
                      <div className="cms-media-tile-body">
                        <div className="cms-media-tile-name" title={item.file_name}>{item.file_name}</div>
                        <div className="cms-media-tile-btns">
                          <button
                            type="button"
                            className="cms-picker-btn"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(item.public_url);
                                setCopiedUrlId(item.id);
                                setTimeout(() => setCopiedUrlId(''), 1800);
                              } catch {}
                            }}
                          >
                            {copiedUrlId === item.id ? <Check size={12} /> : <Copy size={12} />}
                            {copiedUrlId === item.id ? 'Copied' : 'Copy URL'}
                          </button>
                          <button
                            type="button"
                            className="cms-icon-btn is-danger"
                            onClick={() => handleDeleteMediaItem(item)}
                            title="Delete from Supabase"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: NEWSLETTER SUBSCRIBERS                                   */}
          {/* =============================================================== */}
          {activeTab === 'subscribers' && (
            <div>
              <div className="admin-tab-header">
                <div>
                  <h2>Newsletter Subscribers</h2>
                  <p>Stored cleanly in <code>holiday_cms_subscribers</code> (separate from old projects).</p>
                </div>
                <div className="admin-header-actions">
                  <button type="button" className="btn-secondary-luxury cms-sm-btn" onClick={loadSubscribers}>
                    <RefreshCw size={13} className={subscribersLoading ? 'spin' : ''} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    className="btn-primary-luxury cms-sm-btn"
                    disabled={!subscribers.length}
                    onClick={handleExportSubscribers}
                  >
                    <Download size={13} />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="admin-table-container">
                <div className="admin-table-controls">
                  <div className="admin-search-input-wrap">
                    <Search size={15} className="admin-search-icon" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search subscribers..."
                      value={subscriberSearch}
                      onChange={(e) => setSubscriberSearch(e.target.value)}
                    />
                  </div>
                </div>

                {filteredSubscribers.length === 0 ? (
                  <div style={{ padding: '48px 20px', textAlign: 'center', color: '#8C827A' }}>
                    No subscribers yet in <code>holiday_cms_subscribers</code>.
                  </div>
                ) : (
                  <table className="admin-bookings-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Source</th>
                        <th>Date</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubscribers.map((sub) => (
                        <tr key={sub.id}>
                          <td>{[sub.first_name, sub.last_name].filter(Boolean).join(' ') || '—'}</td>
                          <td>{sub.email}</td>
                          <td>{sub.source || 'holiday_popup'}</td>
                          <td>{sub.created_at ? new Date(sub.created_at).toLocaleDateString() : '—'}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="cms-icon-btn is-danger"
                              onClick={async () => {
                                if (!window.confirm(`Remove ${sub.email}?`)) return;
                                const res = await deleteHolidaySubscriber(sub.id);
                                if (res.success) {
                                  setSubscribers((prev) => prev.filter((x) => x.id !== sub.id));
                                }
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 5: SUPABASE SETUP & DIAGNOSTICS                             */}
          {/* =============================================================== */}
          {activeTab === 'setup' && (
            <div>
              <div className="admin-tab-header">
                <div>
                  <h2>Supabase Setup &amp; Health Check</h2>
                  <p>
                    All tables below are brand-new and isolated in project <code>{SUPABASE_PROJECT_REF}</code>. Zero old tables are touched.
                  </p>
                </div>
                <div className="admin-header-actions">
                  <button type="button" className="btn-secondary-luxury cms-sm-btn" onClick={runDbCheck} disabled={checkingDb}>
                    <RefreshCw size={13} className={checkingDb ? 'spin' : ''} />
                    Re-check Tables
                  </button>
                  <button type="button" className="btn-secondary-luxury cms-sm-btn" onClick={handleRestoreAllDefaults} disabled={seedingDb}>
                    <RotateCcw size={13} />
                    Restore All Defaults
                  </button>
                  <button type="button" className="btn-primary-luxury cms-sm-btn" onClick={handleSeedDefaults} disabled={seedingDb}>
                    <Database size={13} />
                    {seedingDb ? 'Syncing...' : 'Seed / Sync Current Sections'}
                  </button>
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>Live Table &amp; Storage Status</h3>
                </div>
                <div className="cms-status-grid">
                  {dbStatus &&
                    Object.values(dbStatus.tables).map((t) => (
                      <div key={t.tableName} className={`cms-status-item ${t.ready ? 'is-ok' : 'is-bad'}`}>
                        <div>
                          <strong>{t.tableName}</strong>
                          <span>{t.ready ? `${t.count} row(s)` : t.error || 'Not created yet'}</span>
                        </div>
                        <span className="cms-status-badge">{t.ready ? 'Ready' : 'Missing'}</span>
                      </div>
                    ))}
                  {dbStatus && (
                    <div className={`cms-status-item ${dbStatus.bucket.ready ? 'is-ok' : 'is-bad'}`}>
                      <div>
                        <strong>Storage: {dbStatus.bucket.name}</strong>
                        <span>{dbStatus.bucket.ready ? 'Bucket reachable' : dbStatus.bucket.error || 'Missing bucket'}</span>
                      </div>
                      <span className="cms-status-badge">{dbStatus.bucket.ready ? 'Ready' : 'Missing'}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="cms-card">
                <div className="cms-card-heading">
                  <h3>One-Time SQL Script (<code>supabase/HOLIDAY_CMS_SETUP.sql</code>)</h3>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" className="btn-primary-luxury cms-sm-btn" onClick={handleCopySql}>
                      {sqlCopied ? <Check size={13} /> : <Copy size={13} />}
                      {sqlCopied ? 'Copied SQL!' : 'Copy Setup SQL'}
                    </button>
                    <a
                      href={SUPABASE_SQL_EDITOR_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary-luxury cms-sm-btn"
                    >
                      <ExternalLink size={13} />
                      Open Supabase SQL Editor
                    </a>
                  </div>
                </div>
                <p style={{ fontSize: '0.86rem', color: '#6E645D', marginBottom: '12px' }}>
                  1. Click <strong>Copy Setup SQL</strong> above. 2. Click <strong>Open Supabase SQL Editor</strong>. 3. Paste and click <strong>Run</strong>. 4. Return here and click <strong>Re-check Tables</strong>.
                </p>
                <pre className="cms-sql-preview">{setupSqlRaw}</pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ADD NEW SECTION MODAL */}
      {showAddModal && (
        <div className="admin-confirm-overlay" onClick={() => setShowAddModal(false)}>
          <div className="cms-add-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cms-add-modal-head">
              <div>
                <h3>Add New Section</h3>
                <p>Pick one of the 4 image + text orientations or a specialized block.</p>
              </div>
              <button type="button" className="cms-icon-btn" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="cms-modal-section-label">Image + Text Orientations</div>
            <div className="cms-template-grid">
              {SECTION_TEMPLATES.filter((t) => t.group === 'media').map((tmpl) => (
                <button
                  key={tmpl.key}
                  type="button"
                  className="cms-template-card"
                  onClick={() => handleAddSection(tmpl.key)}
                >
                  <OrientationWireframe orientation={tmpl.orientation} />
                  <strong>{tmpl.title}</strong>
                  <span>{tmpl.description}</span>
                </button>
              ))}
            </div>

            <div className="cms-modal-section-label" style={{ marginTop: '20px' }}>Specialized Sections</div>
            <div className="cms-template-grid">
              {SECTION_TEMPLATES.filter((t) => t.group === 'more').map((tmpl) => (
                <button
                  key={tmpl.key}
                  type="button"
                  className="cms-template-card"
                  onClick={() => handleAddSection(tmpl.key)}
                >
                  <strong>{tmpl.title}</strong>
                  <span>{tmpl.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MEDIA LIBRARY PICKER MODAL */}
      {mediaPickerTarget && (
        <div className="admin-confirm-overlay" onClick={() => setMediaPickerTarget(null)}>
          <div className="cms-add-modal" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cms-add-modal-head">
              <div>
                <h3>Choose from Supabase Media Library</h3>
                <p>Select a previously uploaded image or upload a new one straight to Supabase Storage.</p>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <label className="btn-primary-luxury cms-sm-btn" style={{ cursor: 'pointer' }}>
                  <Upload size={12} />
                  Upload New
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        await handleUploadImageForTarget(file, mediaPickerTarget);
                        setMediaPickerTarget(null);
                      }
                    }}
                  />
                </label>
                <button type="button" className="cms-icon-btn" onClick={() => setMediaPickerTarget(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            {mediaItems.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#8C827A' }}>
                No images in <code>{MEDIA_BUCKET}</code> yet. Use &ldquo;Upload New&rdquo; above.
              </div>
            ) : (
              <div className="cms-media-library-grid">
                {mediaItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="cms-media-tile cms-media-pick-tile"
                    onClick={async () => {
                      const ok = await applyImageUrlToTarget(item.public_url, mediaPickerTarget, { saveNow: true });
                      setMediaPickerTarget(null);
                      if (ok) {
                        flashNotice('success', 'Selected image from Supabase Media Library & published live!');
                      }
                    }}
                  >
                    <div className="cms-media-tile-img">
                      <img src={item.public_url} alt={item.alt_text || item.file_name} />
                    </div>
                    <div className="cms-media-tile-name">{item.file_name}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
