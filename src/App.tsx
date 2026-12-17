import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  BookMarked,
  Command,
  Compass,
  Download,
  Film,
  Flame,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  Keyboard,
  Lock,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  ShieldCheck,
  ShieldOff,
  Skull,
  Sliders,
  Sparkles,
  Sun,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  Artwork,
  AtelierState,
  ChamberId,
  MoodboardNote,
  PaletteSwatch,
  Preset,
  ProviderConfig,
  ProviderId,
  ReferenceItem,
  SeriesCollection,
  StudioDraft,
  UiPreferences,
  UsageSettings,
  VocabularyEntry,
  WorkspaceTheme,
} from './types/atelier';
import {
  DEFAULT_STUDIO_DRAFT,
  createCleanSlateState,
  createInitialSeedState,
} from './data/seedData';
import {
  loadAtelierState,
  mergeBackupIntoState,
  saveAtelierState,
  type BackupParseResult,
} from './db/atelierDb';
import { compileStudioPrompt } from './utils/promptCompiler';
import { dreadAudio } from './utils/dreadAudio';
import { getTodayUsageCount } from './services/budgetGuard';
import { runPlateGeneration } from './services/providers';
import { HomeChamber } from './components/HomeChamber';
import { NightmareBuilder } from './components/NightmareBuilder';
import { HorrorDarkroomLab } from './components/HorrorDarkroomLab';
import { StudioChamber } from './components/StudioChamber';
import { PromptLabChamber } from './components/PromptLabChamber';
import { GalleryChamber } from './components/GalleryChamber';
import { CompareModal, LightboxModal } from './components/LightboxAndCompare';
import { SeriesChamber } from './components/SeriesChamber';
import { MoodboardsChamber } from './components/MoodboardsChamber';
import { PresetsChamber } from './components/PresetsChamber';
import { LedgerChamber } from './components/LedgerChamber';
import { AnalyticsChamber } from './components/AnalyticsChamber';
import { VaultChamber } from './components/VaultChamber';
import {
  CommandPaletteModal,
  ShortcutsModal,
  type CommandItem,
} from './components/CommandPaletteAndShortcuts';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const CHAMBERS: Array<{
  id: ChamberId;
  section: 'Start' | 'Creation' | 'Curation' | 'Governance';
  label: string;
  subtitle: string;
  shortcut: string;
  icon: React.FC<{ size?: number }>;
}> = [
  {
    id: 'home',
    section: 'Start',
    label: 'Atelier Guide',
    subtitle: 'Horror case recipes, quickstart pathways & darkroom overview',
    shortcut: '0',
    icon: Compass,
  },
  {
    id: 'nightmare',
    section: 'Start',
    label: 'Nightmare Builder',
    subtitle: 'Click-to-mix entities, haunted places, dread twists & instant manifest',
    shortcut: 'N',
    icon: Skull,
  },
  {
    id: 'darkroom-lab',
    section: 'Creation',
    label: 'Horror Darkroom',
    subtitle: 'Cursed VHS glitches, RGB split, arterial blood-bath & REC burn-in',
    shortcut: 'D',
    icon: Film,
  },
  {
    id: 'studio',
    section: 'Creation',
    label: 'Darkroom Studio',
    subtitle: 'Plate exposure, weighted tokens & batch variation matrix',
    shortcut: '1',
    icon: Flame,
  },
  {
    id: 'prompt-lab',
    section: 'Creation',
    label: 'Prompt & Lexicon Lab',
    subtitle: 'Prompt Alchemist, 24-card Morbid Oracle, lexicon & diffing',
    shortcut: '2',
    icon: ScrollText,
  },
  {
    id: 'presets',
    section: 'Creation',
    label: 'Preset Forge',
    subtitle: 'Semantic versioned formulas, locks & revision rollback',
    shortcut: '3',
    icon: Sliders,
  },
  {
    id: 'gallery',
    section: 'Curation',
    label: 'Curated Gallery',
    subtitle: 'Archival grid, lightbox inspector, A/B compare & batch ops',
    shortcut: '4',
    icon: ImageIcon,
  },
  {
    id: 'series',
    section: 'Curation',
    label: 'Series & Zines',
    subtitle: 'Exhibition storyboards, contact sheets & printable catalogs',
    shortcut: '5',
    icon: FolderKanban,
  },
  {
    id: 'moodboards',
    section: 'Curation',
    label: 'Moodboards & Refs',
    subtitle: 'Reference uploads, Canvas pigment extraction & style weights',
    shortcut: '6',
    icon: Palette,
  },
  {
    id: 'ledger',
    section: 'Governance',
    label: 'Ledger & Guardrails',
    subtitle: 'Zero-paid lock, multi-provider keys & immutable spend audit',
    shortcut: '7',
    icon: BookMarked,
  },
  {
    id: 'analytics',
    section: 'Governance',
    label: 'Atelier Telemetry',
    subtitle: 'Tier breakdown, motif fingerprint & budget protection',
    shortcut: '8',
    icon: BarChart3,
  },
  {
    id: 'vault',
    section: 'Governance',
    label: 'Backup Vault',
    subtitle: 'Schema v2 & v3 JSON import/export & IndexedDB management',
    shortcut: '9',
    icon: Archive,
  },
];

const THEME_ORDER: WorkspaceTheme[] = ['obsidian', 'oxblood', 'vellum'];
const THEME_LABELS: Record<WorkspaceTheme, string> = {
  obsidian: 'Noir Silver',
  oxblood: 'Crimson Noir',
  vellum: 'Alabaster',
};

export function App() {
  const [state, setState] = useState<AtelierState>(() => createInitialSeedState());
  const [hydrated, setHydrated] = useState(false);
  const [activeChamber, setActiveChamber] = useState<ChamberId>('home');
  const [promptLabTab, setPromptLabTab] = useState<
    'alchemist' | 'oracle' | 'lexicon' | 'styles' | 'versions'
  >('alchemist');
  const [draft, setDraft] = useState<StudioDraft>(DEFAULT_STUDIO_DRAFT);
  const [isGenerating, setIsGenerating] = useState(false);

  const [lightboxArtworkId, setLightboxArtworkId] = useState<string | null>(null);
  const [comparePair, setComparePair] = useState<[Artwork, Artwork] | null>(null);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [dreadAudioOn, setDreadAudioOn] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => () => dreadAudio.stop(), []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        },
      );
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const notify = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  // Hydrate from IndexedDB
  useEffect(() => {
    let mounted = true;
    void loadAtelierState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync theme attribute
  useEffect(() => {
    document.documentElement.dataset.theme = state.uiPreferences.theme;
  }, [state.uiPreferences.theme]);

  // Debounced IndexedDB persistence
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveAtelierState(state);
    }, 260);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [state, hydrated]);

  const pinnedReferences = useMemo(
    () => state.references.filter((r) => r.pinnedToStudio),
    [state.references],
  );

  const todayCount = useMemo(
    () => getTodayUsageCount(state.usageLedger),
    [state.usageLedger],
  );

  const lightboxArtwork = useMemo(
    () => state.artworks.find((a) => a.id === lightboxArtworkId) ?? null,
    [state.artworks, lightboxArtworkId],
  );

  const handleGenerateSingle = useCallback(
    async (overrideDraft?: StudioDraft) => {
      if (isGenerating) return;
      const activeDraft = overrideDraft ?? draft;
      if (overrideDraft) setDraft(overrideDraft);
      setIsGenerating(true);
      try {
        const outcome = await runPlateGeneration({
          draft: activeDraft,
          pinnedReferences,
          providerConfig: state.providerConfigs[activeDraft.provider],
          usageSettings: state.usageSettings,
          usageLedger: state.usageLedger,
        });

        setState((prev) => {
          const nextLedger = [outcome.ledgerEntry, ...prev.usageLedger];
          if (!outcome.ok || !outcome.artwork) {
            return { ...prev, usageLedger: nextLedger };
          }
          const art = outcome.artwork;
          const nextSeries = art.seriesId
            ? prev.series.map((s) =>
                s.id === art.seriesId
                  ? { ...s, artworkIds: [art.id, ...s.artworkIds], updatedAt: art.createdAt }
                  : s,
              )
            : prev.series;
          return {
            ...prev,
            artworks: [art, ...prev.artworks],
            usageLedger: nextLedger,
            series: nextSeries,
          };
        });

        if (outcome.ok && outcome.artwork) {
          if (!activeDraft.seedLocked) {
            setDraft((d) => ({ ...d, seed: outcome.artwork!.seed }));
          }
          notify(`Manifested "${outcome.artwork.title}" (Seed ${outcome.artwork.seed}).`, 'success');
        } else {
          notify(outcome.error ?? 'Generation intercepted by guardrails.', 'error');
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [
      isGenerating,
      draft,
      pinnedReferences,
      state.providerConfigs,
      state.usageSettings,
      state.usageLedger,
      notify,
    ],
  );

  const handleGenerateBatch = useCallback(
    async (variants: Array<{ label: string; draft: StudioDraft }>) => {
      if (isGenerating || variants.length === 0) return;
      setIsGenerating(true);
      const batchId = `batch-${Date.now()}`;
      const producedArtworks: Artwork[] = [];
      const producedLedger = [...state.usageLedger];

      try {
        for (const variant of variants) {
          const outcome = await runPlateGeneration({
            draft: variant.draft,
            pinnedReferences,
            providerConfig: state.providerConfigs[variant.draft.provider],
            usageSettings: state.usageSettings,
            usageLedger: producedLedger,
            batchId,
            titleOverride: variant.draft.title,
          });
          producedLedger.unshift(outcome.ledgerEntry);
          if (outcome.ok && outcome.artwork) {
            producedArtworks.push(outcome.artwork);
          } else {
            notify(outcome.error ?? 'Batch stopped by budget guardrail.', 'error');
            break;
          }
        }

        setState((prev) => {
          const nextArtworks = [...producedArtworks.reverse(), ...prev.artworks];
          const nextSeries = prev.series.map((s) => {
            const added = producedArtworks.filter((a) => a.seriesId === s.id).map((a) => a.id);
            if (added.length === 0) return s;
            return {
              ...s,
              artworkIds: [...added, ...s.artworkIds],
              updatedAt: new Date().toISOString(),
            };
          });
          return {
            ...prev,
            artworks: nextArtworks,
            usageLedger: producedLedger,
            series: nextSeries,
          };
        });

        if (producedArtworks.length > 0) {
          notify(
            `Batch matrix developed ${producedArtworks.length} plate(s) into your Gallery.`,
            'success',
          );
          if (producedArtworks.length >= 2) {
            setComparePair([producedArtworks[0], producedArtworks[1]]);
          }
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [isGenerating, pinnedReferences, state.providerConfigs, state.usageSettings, state.usageLedger, notify],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && activeChamber === 'studio') {
        e.preventDefault();
        void handleGenerateSingle();
        return;
      }

      if (e.key === 'Escape') {
        setShowCommandPalette(false);
        setShowShortcuts(false);
        setLightboxArtworkId(null);
        setComparePair(null);
        return;
      }

      if (isInput) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      } else if (e.key.toLowerCase() === 'n') {
        setActiveChamber('nightmare');
      } else if (e.key.toLowerCase() === 'd') {
        setActiveChamber('darkroom-lab');
      } else if (e.key.toLowerCase() === 'l') {
        setActiveChamber('ledger');
      } else if (e.key >= '0' && e.key <= '9') {
        const found = CHAMBERS.find((c) => c.shortcut === e.key);
        if (found) setActiveChamber(found.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeChamber, handleGenerateSingle]);

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(state.uiPreferences.theme);
    const nextTheme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setState((prev) => ({
      ...prev,
      uiPreferences: { ...prev.uiPreferences, theme: nextTheme },
    }));
    notify(`Workspace theme switched to ${THEME_LABELS[nextTheme]}.`, 'info');
  };

  const handleSavePromptVersion = (label: string) => {
    const compiled = compileStudioPrompt(
      draft.freeformPrompt,
      draft.tokens,
      draft.styleBlend,
      pinnedReferences,
    );
    setState((prev) => ({
      ...prev,
      promptHistory: [
        {
          id: `pv-${Date.now()}`,
          label,
          prompt: compiled,
          negativePrompt: draft.negativePrompt,
          tokens: structuredClone(draft.tokens),
          styleBlend: structuredClone(draft.styleBlend),
          parentId: prev.promptHistory[0]?.id ?? null,
          createdAt: new Date().toISOString(),
        },
        ...prev.promptHistory,
      ],
    }));
    notify(`Committed prompt snapshot "${label}".`, 'success');
  };

  const handleSaveDraftAsPreset = (name: string) => {
    const now = new Date().toISOString();
    const id = `preset-${Date.now()}`;
    const newPreset: Preset = {
      id,
      name,
      description: `Captured from Studio draft (${draft.tier}, ${draft.aspectRatio}).`,
      category: 'Studio Custom',
      currentVersion: '1.0',
      locked: false,
      favorite: false,
      promptTemplate: draft.freeformPrompt,
      negativeTemplate: draft.negativePrompt,
      tokens: structuredClone(draft.tokens),
      styleBlend: structuredClone(draft.styleBlend),
      tier: draft.tier,
      aspectRatio: draft.aspectRatio,
      preferredProvider: draft.provider,
      tags: [...draft.tags],
      revisions: [
        {
          version: '1.0',
          timestamp: now,
          changelog: 'Initial studio capture.',
          promptTemplate: draft.freeformPrompt,
          negativeTemplate: draft.negativePrompt,
          tokens: structuredClone(draft.tokens),
          styleBlend: structuredClone(draft.styleBlend),
          tier: draft.tier,
          aspectRatio: draft.aspectRatio,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, presets: [newPreset, ...prev.presets] }));
    notify(`Saved preset "${name}" (v1.0) to Preset Forge.`, 'success');
  };

  const handleLoadArtworkIntoStudio = (art: Artwork, asVariation = false) => {
    setDraft({
      title: asVariation ? `${art.title} · Var` : art.title,
      freeformPrompt: art.tokens.length > 0 ? '' : art.prompt,
      tokens:
        art.tokens.length > 0
          ? structuredClone(art.tokens)
          : [
              {
                id: `from-art-${Date.now()}`,
                text: art.prompt.slice(0, 120),
                weight: 1.0,
                category: 'subject',
              },
            ],
      negativePrompt: art.negativePrompt,
      styleBlend: structuredClone(art.styleBlend),
      provider: art.provider,
      tier: art.tier,
      aspectRatio: art.aspectRatio,
      seed: asVariation ? Math.floor(100000 + Math.random() * 899999) : art.seed,
      seedLocked: !asVariation,
      steps: art.steps ?? 34,
      cfgScale: art.cfgScale ?? 7.5,
      seriesId: art.seriesId ?? null,
      presetId: art.presetId ?? null,
      tags: [...art.tags],
    });
    setActiveChamber('studio');
    notify(
      asVariation
        ? `Loaded "${art.title}" as a fresh variation draft.`
        : `Loaded "${art.title}" parameters into Studio.`,
      'info',
    );
  };

  const handlePromoteArtworkToReference = (art: Artwork) => {
    const newRef: ReferenceItem = {
      id: `ref-${Date.now()}`,
      title: `${art.title} (Study)`,
      imageUrl: art.imageUrl,
      palette: structuredClone(art.palette),
      styleWeight: 75,
      compositionWeight: 55,
      colorWeight: 80,
      tags: [...art.tags, 'from-gallery'],
      boardId: state.moodboards[0]?.id ?? null,
      notes: `Promoted from Gallery plate (Seed ${art.seed}).`,
      pinnedToStudio: true,
      sourceArtworkId: art.id,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, references: [newRef, ...prev.references] }));
    notify(`Promoted "${art.title}" to Reference Moodboards & pinned to Studio.`, 'success');
  };

  const handleInjectPaletteIntoPrompt = (palette: PaletteSwatch[], sourceTitle: string) => {
    const pigmentNames = palette
      .slice(0, 4)
      .map((p) => p.name.toLowerCase())
      .join(', ');
    if (!pigmentNames) return;
    setDraft((prev) => ({
      ...prev,
      tokens: [
        ...prev.tokens,
        {
          id: `pal-${Date.now()}`,
          text: `${pigmentNames} archival pigment palette`,
          weight: 1.2,
          category: 'palette',
          locked: false,
        },
      ],
    }));
    notify(`Injected pigment palette from "${sourceTitle}" into Studio prompt.`, 'success');
  };

  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      ...CHAMBERS.map((c) => ({
        id: `nav-${c.id}`,
        group: 'Chamber',
        label: c.label,
        hint: c.subtitle,
        shortcut: c.shortcut,
        action: () => setActiveChamber(c.id),
      })),
      {
        id: 'act-expose',
        group: 'Action',
        label: 'Expose Plate in Darkroom Studio',
        shortcut: '⌘↵',
        action: () => {
          setActiveChamber('studio');
          void handleGenerateSingle();
        },
      },
      {
        id: 'act-alchemist',
        group: 'Alchemist',
        label: 'Open Prompt Alchemist & Conflict Detector',
        hint: 'Transmute plain ideas + audit prompt health',
        action: () => {
          setPromptLabTab('alchemist');
          setActiveChamber('prompt-lab');
        },
      },
      {
        id: 'act-oracle',
        group: 'Oracle',
        label: 'Draw Morbid Oracle Spread (24-Card Arcana)',
        hint: 'Alchemical Triad Tarot spread',
        action: () => {
          setPromptLabTab('oracle');
          setActiveChamber('prompt-lab');
        },
      },
      {
        id: 'act-theme',
        group: 'Theme',
        label: `Cycle Workspace Theme (Current: ${THEME_LABELS[state.uiPreferences.theme]})`,
        action: cycleTheme,
      },
      {
        id: 'act-shortcuts',
        group: 'Help',
        label: 'Show Keyboard Shortcuts',
        shortcut: '?',
        action: () => setShowShortcuts(true),
      },
      ...state.presets.map((p) => ({
        id: `cmd-preset-${p.id}`,
        group: 'Preset',
        label: `Load Preset: ${p.name}`,
        hint: `v${p.currentVersion} · ${p.tier}`,
        action: () => {
          setDraft((prev) => ({
            ...prev,
            presetId: p.id,
            freeformPrompt: p.promptTemplate,
            negativePrompt: p.negativeTemplate,
            tokens: structuredClone(p.tokens),
            styleBlend: structuredClone(p.styleBlend),
            tier: p.tier,
            aspectRatio: p.aspectRatio,
          }));
          setActiveChamber('studio');
          notify(`Loaded preset "${p.name}".`, 'success');
        },
      })),
      ...state.artworks.slice(0, 8).map((a) => ({
        id: `cmd-art-${a.id}`,
        group: 'Plate',
        label: `Inspect: ${a.title}`,
        hint: `Seed ${a.seed}`,
        action: () => setLightboxArtworkId(a.id),
      })),
    ];
    return items;
  }, [state.presets, state.artworks, state.uiPreferences.theme, handleGenerateSingle, notify]);

  const currentChamberMeta = CHAMBERS.find((c) => c.id === activeChamber) ?? CHAMBERS[0];
  const collapsed = state.uiPreferences.sidebarCollapsed;

  return (
    <div className={`atelier-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Left Archival Navigation Rail */}
      <aside className="atelier-rail">
        <div className="rail-brand">
          <div className="rail-brand-top">
            <div
              className="brand-crest"
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveChamber('home')}
              title="Return to Atelier Guide (Home)"
            >
              M
            </div>
            <button
              className="btn btn-ghost btn-xs"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  uiPreferences: {
                    ...prev.uiPreferences,
                    sidebarCollapsed: !prev.uiPreferences.sidebarCollapsed,
                  },
                }))
              }
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </button>
          </div>
          {!collapsed && (
            <div
              className="brand-mark"
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveChamber('home')}
              title="Return to Atelier Guide (Home)"
            >
              <div className="brand-title">
                The Morbid{' '}
                <br />
                Atelier
              </div>
              <div className="brand-sub">Phase III · Grand Atelier</div>
            </div>
          )}
        </div>

        <nav className="rail-nav" aria-label="Atelier Chambers">
          {(['Start', 'Creation', 'Curation', 'Governance'] as const).map((section) => (
            <React.Fragment key={section}>
              {!collapsed && <div className="rail-section-label">{section}</div>}
              {CHAMBERS.filter((c) => c.section === section).map((c) => {
                const Icon = c.icon;
                const count =
                  c.id === 'gallery'
                    ? state.artworks.length
                    : c.id === 'series'
                      ? state.series.length
                      : c.id === 'presets'
                        ? state.presets.length
                        : c.id === 'moodboards'
                          ? state.references.length
                          : null;
                return (
                  <button
                    key={c.id}
                    id={`nav-${c.id}`}
                    className={`rail-item ${activeChamber === c.id ? 'active' : ''}`}
                    onClick={() => setActiveChamber(c.id)}
                    title={c.label}
                  >
                    <Icon size={16} />
                    {!collapsed && <span>{c.label}</span>}
                    {!collapsed && count !== null && (
                      <span className="rail-item-meta">{count}</span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        {!collapsed && (
          <div className="rail-footer">
            <button
              className="btn btn-sm"
              style={{ width: '100%', justifyContent: 'space-between' }}
              onClick={() => setShowCommandPalette(true)}
            >
              <span className="row" style={{ gap: 6 }}>
                <Command size={13} /> Command Palette
              </span>
              <span className="kbd">⌘K</span>
            </button>
            <div className="font-mono muted" style={{ fontSize: 10.5, textAlign: 'center' }}>
              IndexedDB · Schema v2 &amp; v3 Ready
            </div>
          </div>
        )}
      </aside>

      {/* Main Workspace */}
      <div className="atelier-main">
        <header className="atelier-topbar">
          <div className="topbar-left">
            <div>
              <h1 className="topbar-title">{currentChamberMeta.label}</h1>
              <div className="topbar-sub">{currentChamberMeta.subtitle}</div>
            </div>
          </div>

          <div className="topbar-right">
            <button
              className={`badge ${
                state.usageSettings.zeroPaidSpendingMode && state.usageSettings.spendingLockEngaged
                  ? 'badge-verdigris'
                  : 'badge-oxblood'
              }`}
              style={{ cursor: 'pointer' }}
              onClick={() => setActiveChamber('ledger')}
              title="Inspect Guardrails & Spending Lock"
            >
              {state.usageSettings.zeroPaidSpendingMode ? (
                <ShieldCheck size={12} />
              ) : (
                <ShieldOff size={12} />
              )}
              {state.usageSettings.zeroPaidSpendingMode ? 'ZERO-SPEND' : 'PAID OPEN'}
              {' · '}
              {state.usageSettings.spendingLockEngaged ? <Lock size={11} /> : <Unlock size={11} />}
            </button>

            <span className="badge" title="Daily request usage against configured daily limit">
              <Sparkles size={11} color="var(--accent-brass)" />
              {todayCount}/{state.usageSettings.dailyRequestLimit} today
            </span>

            {installPrompt && (
              <button
                className="btn btn-primary btn-xs"
                onClick={async () => {
                  await installPrompt.prompt();
                  const choice = await installPrompt.userChoice;
                  if (choice.outcome === 'accepted') {
                    notify('The Morbid Atelier installed to your desktop.', 'success');
                  }
                  setInstallPrompt(null);
                }}
                title="Install The Morbid Atelier as a standalone desktop app"
              >
                <Download size={12} /> Install App
              </button>
            )}

            <button
              id="dread-audio-toggle"
              className={`btn btn-xs ${dreadAudioOn ? 'btn-crimson' : ''}`}
              onClick={() => {
                const playing = dreadAudio.toggle();
                setDreadAudioOn(playing);
                notify(
                  playing
                    ? 'Subterranean Dread Drone active.'
                    : 'Ambient Dread Drone muted.',
                  'info',
                );
              }}
              title="Toggle synthesized subterranean darkroom ambient dread drone"
            >
              {dreadAudioOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
              {dreadAudioOn ? 'Dread Audio' : 'Muted'}
            </button>

            <button
              className="btn btn-xs"
              onClick={cycleTheme}
              title="Cycle Noir Silver / Crimson Noir / Alabaster theme"
            >
              {state.uiPreferences.theme === 'vellum' ? <Sun size={13} /> : <Moon size={13} />}
              {THEME_LABELS[state.uiPreferences.theme]}
            </button>

            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setShowCommandPalette(true)}
              title="Command Palette (Cmd/Ctrl+K)"
            >
              <Command size={15} />
            </button>

            <button
              className="btn btn-ghost btn-icon"
              onClick={() => setShowShortcuts(true)}
              title="Keyboard Shortcuts (?)"
            >
              <HelpCircle size={15} />
            </button>
          </div>
        </header>

        <main className="atelier-body">
          {activeChamber === 'home' && (
            <HomeChamber
              artworks={state.artworks}
              series={state.series}
              presetCount={state.presets.length}
              todayCount={todayCount}
              usageSettings={state.usageSettings}
              onNavigate={(chamber, tab) => {
                if (tab) setPromptLabTab(tab);
                setActiveChamber(chamber);
              }}
              onLoadExampleIntoStudio={(art) => handleLoadArtworkIntoStudio(art, true)}
              onInspectArtwork={(art) => setLightboxArtworkId(art.id)}
              onOpenCommandPalette={() => setShowCommandPalette(true)}
            />
          )}

          {activeChamber === 'nightmare' && (
            <NightmareBuilder
              draft={draft}
              latestArtwork={state.artworks[0] ?? null}
              isGenerating={isGenerating}
              onApplyDraft={setDraft}
              onManifestDraftNow={(nextDraft) => handleGenerateSingle(nextDraft)}
              onGoToStudio={() => setActiveChamber('studio')}
              onInspectArtwork={(art) => setLightboxArtworkId(art.id)}
              onNotify={notify}
            />
          )}

          {activeChamber === 'darkroom-lab' && (
            <HorrorDarkroomLab
              artworks={state.artworks}
              onSaveProcessedArtwork={({
                sourceArtwork,
                title,
                imageUrl,
                width,
                height,
                presetName,
                palette,
              }) => {
                const now = new Date().toISOString();
                const created: Artwork = {
                  id: `art-darkroom-${Date.now()}`,
                  title,
                  imageUrl,
                  prompt: sourceArtwork?.prompt ?? `Darkroom chemical finish: ${presetName}`,
                  negativePrompt: sourceArtwork?.negativePrompt ?? '',
                  tokens: sourceArtwork ? structuredClone(sourceArtwork.tokens) : [],
                  styleBlend: sourceArtwork ? structuredClone(sourceArtwork.styleBlend) : [],
                  provider: 'atelier-darkroom',
                  model: `darkroom-lab:${presetName.toLowerCase().replace(/\s+/g, '-')}`,
                  tier: sourceArtwork?.tier ?? 'masterpiece',
                  aspectRatio: sourceArtwork?.aspectRatio ?? '3:4',
                  width,
                  height,
                  seed: sourceArtwork?.seed ?? Math.floor(100000 + Math.random() * 899999),
                  estimatedCostUsd: 0,
                  actualCostUsd: 0,
                  isSimulated: true,
                  seriesId: sourceArtwork?.seriesId ?? 'series-dread',
                  presetId: sourceArtwork?.presetId ?? null,
                  referenceIds: sourceArtwork?.referenceIds ?? [],
                  parentId: sourceArtwork?.id ?? null,
                  batchId: null,
                  tags: Array.from(
                    new Set([
                      ...(sourceArtwork?.tags ?? ['horror']),
                      'darkroom-lab',
                      presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    ]),
                  ),
                  rating: 5,
                  favorite: false,
                  notes: `Processed through Horror Darkroom Lab (${presetName}).`,
                  palette,
                  createdAt: now,
                };
                setState((prev) => ({
                  ...prev,
                  artworks: [created, ...prev.artworks],
                }));
                notify(`Saved "${title}" to Curated Gallery.`, 'success');
              }}
              onNotify={notify}
            />
          )}

          {activeChamber === 'studio' && (
            <StudioChamber
              draft={draft}
              onChangeDraft={setDraft}
              artworks={state.artworks}
              series={state.series}
              presets={state.presets}
              references={state.references}
              vocabulary={state.vocabulary}
              usageSettings={state.usageSettings}
              usageLedger={state.usageLedger}
              providerConfigs={state.providerConfigs}
              isGenerating={isGenerating}
              onGenerateSingle={handleGenerateSingle}
              onGenerateBatch={handleGenerateBatch}
              onSavePromptVersion={handleSavePromptVersion}
              onSaveAsPreset={handleSaveDraftAsPreset}
              onInspectArtwork={(a) => setLightboxArtworkId(a.id)}
              onCompareArtworks={(a, b) => setComparePair([a, b])}
              onTogglePinReference={(refId) =>
                setState((prev) => ({
                  ...prev,
                  references: prev.references.map((r) =>
                    r.id === refId ? { ...r, pinnedToStudio: !r.pinnedToStudio } : r,
                  ),
                }))
              }
              onOpenGuardrails={() => setActiveChamber('ledger')}
              onNotify={notify}
            />
          )}

          {activeChamber === 'prompt-lab' && (
            <PromptLabChamber
              key={promptLabTab}
              draft={draft}
              onChangeDraft={setDraft}
              vocabulary={state.vocabulary}
              promptHistory={state.promptHistory}
              googleConfig={state.providerConfigs['google-imagen']}
              initialTab={promptLabTab}
              onAddVocabulary={(entry: Omit<VocabularyEntry, 'id' | 'createdAt' | 'usageCount'>) => {
                setState((prev) => ({
                  ...prev,
                  vocabulary: [
                    {
                      ...entry,
                      id: `voc-custom-${Date.now()}`,
                      usageCount: 0,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.vocabulary,
                  ],
                }));
                notify(`Inscribed "${entry.term}" into Custom Vocabulary.`, 'success');
              }}
              onDeleteVocabulary={(id) =>
                setState((prev) => ({
                  ...prev,
                  vocabulary: prev.vocabulary.filter((v) => v.id !== id),
                }))
              }
              onToggleFavoriteVocab={(id) =>
                setState((prev) => ({
                  ...prev,
                  vocabulary: prev.vocabulary.map((v) =>
                    v.id === id ? { ...v, favorite: !v.favorite } : v,
                  ),
                }))
              }
              onRecordVocabUse={(id) =>
                setState((prev) => ({
                  ...prev,
                  vocabulary: prev.vocabulary.map((v) =>
                    v.id === id ? { ...v, usageCount: v.usageCount + 1 } : v,
                  ),
                }))
              }
              onSavePromptVersion={handleSavePromptVersion}
              onDeletePromptVersion={(id) =>
                setState((prev) => ({
                  ...prev,
                  promptHistory: prev.promptHistory.filter((p) => p.id !== id),
                }))
              }
              onGoToStudio={() => setActiveChamber('studio')}
              onNotify={notify}
            />
          )}

          {activeChamber === 'gallery' && (
            <GalleryChamber
              artworks={state.artworks}
              series={state.series}
              uiPreferences={state.uiPreferences}
              onUpdateUiPreferences={(patch: Partial<UiPreferences>) =>
                setState((prev) => ({
                  ...prev,
                  uiPreferences: { ...prev.uiPreferences, ...patch },
                }))
              }
              onInspectArtwork={(a) => setLightboxArtworkId(a.id)}
              onCompareArtworks={(a, b) => setComparePair([a, b])}
              onUpdateArtwork={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  artworks: prev.artworks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
                }))
              }
              onDeleteArtworks={(ids) => {
                setState((prev) => ({
                  ...prev,
                  artworks: prev.artworks.filter((a) => !ids.includes(a.id)),
                  series: prev.series.map((s) => ({
                    ...s,
                    artworkIds: s.artworkIds.filter((aid) => !ids.includes(aid)),
                  })),
                }));
                notify(`Removed ${ids.length} plate(s) from archive.`, 'info');
              }}
              onBatchAssignSeries={(ids, seriesId) => {
                setState((prev) => ({
                  ...prev,
                  artworks: prev.artworks.map((a) =>
                    ids.includes(a.id) ? { ...a, seriesId } : a,
                  ),
                  series: prev.series.map((s) => {
                    const cleaned = s.artworkIds.filter((aid) => !ids.includes(aid));
                    if (s.id === seriesId) {
                      return { ...s, artworkIds: [...ids, ...cleaned] };
                    }
                    return { ...s, artworkIds: cleaned };
                  }),
                }));
                notify(`Updated series assignment for ${ids.length} plate(s).`, 'success');
              }}
              onBatchAddTag={(ids, tag) => {
                setState((prev) => ({
                  ...prev,
                  artworks: prev.artworks.map((a) =>
                    ids.includes(a.id) && !a.tags.includes(tag)
                      ? { ...a, tags: [...a.tags, tag] }
                      : a,
                  ),
                }));
                notify(`Tagged ${ids.length} plate(s) with #${tag}.`, 'success');
              }}
              onLoadIntoStudio={handleLoadArtworkIntoStudio}
              onPromoteToReference={handlePromoteArtworkToReference}
              onNotify={notify}
            />
          )}

          {activeChamber === 'series' && (
            <SeriesChamber
              series={state.series}
              artworks={state.artworks}
              onCreateSeries={(payload) => {
                const now = new Date().toISOString();
                const created: SeriesCollection = {
                  ...payload,
                  id: `series-${Date.now()}`,
                  artworkIds: [],
                  createdAt: now,
                  updatedAt: now,
                };
                setState((prev) => ({ ...prev, series: [created, ...prev.series] }));
                notify(`Created exhibition series "${created.title}".`, 'success');
              }}
              onUpdateSeries={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  series: prev.series.map((s) =>
                    s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s,
                  ),
                }))
              }
              onDeleteSeries={(id) => {
                setState((prev) => ({
                  ...prev,
                  series: prev.series.filter((s) => s.id !== id),
                  artworks: prev.artworks.map((a) =>
                    a.seriesId === id ? { ...a, seriesId: null } : a,
                  ),
                }));
                notify('Deleted exhibition series (plates kept in Gallery).', 'info');
              }}
              onAssignArtworkToSeries={(artworkId, seriesId) =>
                setState((prev) => ({
                  ...prev,
                  artworks: prev.artworks.map((a) =>
                    a.id === artworkId ? { ...a, seriesId } : a,
                  ),
                  series: prev.series.map((s) => {
                    const without = s.artworkIds.filter((x) => x !== artworkId);
                    if (s.id === seriesId) {
                      return { ...s, artworkIds: [...without, artworkId] };
                    }
                    return { ...s, artworkIds: without };
                  }),
                }))
              }
              onReorderSeriesArtworks={(seriesId, nextOrder) =>
                setState((prev) => ({
                  ...prev,
                  series: prev.series.map((s) =>
                    s.id === seriesId ? { ...s, artworkIds: nextOrder } : s,
                  ),
                }))
              }
              onInspectArtwork={(a) => setLightboxArtworkId(a.id)}
              onNotify={notify}
            />
          )}

          {activeChamber === 'moodboards' && (
            <MoodboardsChamber
              moodboards={state.moodboards}
              references={state.references}
              onCreateMoodboard={(name, description) => {
                const now = new Date().toISOString();
                setState((prev) => ({
                  ...prev,
                  moodboards: [
                    {
                      id: `board-${Date.now()}`,
                      name,
                      description,
                      themeTags: [],
                      notes: [],
                      createdAt: now,
                      updatedAt: now,
                    },
                    ...prev.moodboards,
                  ],
                }));
                notify(`Created moodboard "${name}".`, 'success');
              }}
              onDeleteMoodboard={(id) =>
                setState((prev) => ({
                  ...prev,
                  moodboards: prev.moodboards.filter((b) => b.id !== id),
                  references: prev.references.map((r) =>
                    r.boardId === id ? { ...r, boardId: null } : r,
                  ),
                }))
              }
              onAddBoardNote={(boardId, text, tone: MoodboardNote['tone']) =>
                setState((prev) => ({
                  ...prev,
                  moodboards: prev.moodboards.map((b) =>
                    b.id === boardId
                      ? {
                          ...b,
                          notes: [
                            { id: `note-${Date.now()}`, text, tone, createdAt: new Date().toISOString() },
                            ...b.notes,
                          ],
                        }
                      : b,
                  ),
                }))
              }
              onDeleteBoardNote={(boardId, noteId) =>
                setState((prev) => ({
                  ...prev,
                  moodboards: prev.moodboards.map((b) =>
                    b.id === boardId
                      ? { ...b, notes: b.notes.filter((n) => n.id !== noteId) }
                      : b,
                  ),
                }))
              }
              onAddReference={(ref) =>
                setState((prev) => ({
                  ...prev,
                  references: [
                    { ...ref, id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, createdAt: new Date().toISOString() },
                    ...prev.references,
                  ],
                }))
              }
              onUpdateReference={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  references: prev.references.map((r) => (r.id === id ? { ...r, ...patch } : r)),
                }))
              }
              onDeleteReference={(id) =>
                setState((prev) => ({
                  ...prev,
                  references: prev.references.filter((r) => r.id !== id),
                }))
              }
              onPinMoodboardToStudio={(boardId) => {
                setState((prev) => ({
                  ...prev,
                  references: prev.references.map((r) => ({
                    ...r,
                    pinnedToStudio: r.boardId === boardId,
                  })),
                }));
                notify('Pinned all references in this moodboard to the Generation Studio.', 'success');
              }}
              onInjectPaletteIntoPrompt={handleInjectPaletteIntoPrompt}
              onNotify={notify}
            />
          )}

          {activeChamber === 'presets' && (
            <PresetsChamber
              presets={state.presets}
              onLoadPresetIntoStudio={(p) => {
                setDraft((prev) => ({
                  ...prev,
                  presetId: p.id,
                  freeformPrompt: p.promptTemplate,
                  negativePrompt: p.negativeTemplate,
                  tokens: structuredClone(p.tokens),
                  styleBlend: structuredClone(p.styleBlend),
                  tier: p.tier,
                  aspectRatio: p.aspectRatio,
                  tags: Array.from(new Set([...prev.tags, ...p.tags])),
                }));
                setActiveChamber('studio');
                notify(`Loaded "${p.name}" (v${p.currentVersion}) into Studio.`, 'success');
              }}
              onCreateBlankPreset={(name, category, description) => {
                const now = new Date().toISOString();
                const created: Preset = {
                  id: `preset-${Date.now()}`,
                  name,
                  category,
                  description: description || 'Custom archival preset formula.',
                  currentVersion: '1.0',
                  locked: false,
                  favorite: false,
                  promptTemplate: draft.freeformPrompt,
                  negativeTemplate: draft.negativePrompt,
                  tokens: structuredClone(draft.tokens),
                  styleBlend: structuredClone(draft.styleBlend),
                  tier: draft.tier,
                  aspectRatio: draft.aspectRatio,
                  preferredProvider: draft.provider,
                  tags: [...draft.tags],
                  revisions: [
                    {
                      version: '1.0',
                      timestamp: now,
                      changelog: 'Initial formula created.',
                      promptTemplate: draft.freeformPrompt,
                      negativeTemplate: draft.negativePrompt,
                      tokens: structuredClone(draft.tokens),
                      styleBlend: structuredClone(draft.styleBlend),
                      tier: draft.tier,
                      aspectRatio: draft.aspectRatio,
                    },
                  ],
                  createdAt: now,
                  updatedAt: now,
                };
                setState((prev) => ({ ...prev, presets: [created, ...prev.presets] }));
                notify(`Created preset "${name}" (v1.0).`, 'success');
              }}
              onSavePresetRevision={(presetId, patch, bump, changelog) => {
                const now = new Date().toISOString();
                setState((prev) => ({
                  ...prev,
                  presets: prev.presets.map((p) => {
                    if (p.id !== presetId) return p;
                    const [maj, min] = p.currentVersion.split('.').map((n) => Number(n) || 0);
                    const nextVersion = bump === 'major' ? `${maj + 1}.0` : `${maj}.${min + 1}`;
                    return {
                      ...p,
                      ...patch,
                      currentVersion: nextVersion,
                      updatedAt: now,
                      revisions: [
                        ...p.revisions,
                        {
                          version: nextVersion,
                          timestamp: now,
                          changelog,
                          promptTemplate: patch.promptTemplate,
                          negativeTemplate: patch.negativeTemplate,
                          tokens: structuredClone(p.tokens),
                          styleBlend: structuredClone(p.styleBlend),
                          tier: patch.tier,
                          aspectRatio: patch.aspectRatio,
                        },
                      ],
                    };
                  }),
                }));
                notify('Committed new preset revision.', 'success');
              }}
              onRollbackPreset={(presetId, version) => {
                setState((prev) => ({
                  ...prev,
                  presets: prev.presets.map((p) => {
                    if (p.id !== presetId) return p;
                    const rev = p.revisions.find((r) => r.version === version);
                    if (!rev) return p;
                    return {
                      ...p,
                      currentVersion: rev.version,
                      promptTemplate: rev.promptTemplate,
                      negativeTemplate: rev.negativeTemplate,
                      tokens: structuredClone(rev.tokens),
                      styleBlend: structuredClone(rev.styleBlend),
                      tier: rev.tier,
                      aspectRatio: rev.aspectRatio,
                      updatedAt: new Date().toISOString(),
                    };
                  }),
                }));
                notify(`Rolled back preset to v${version}.`, 'info');
              }}
              onToggleLockPreset={(id) =>
                setState((prev) => ({
                  ...prev,
                  presets: prev.presets.map((p) =>
                    p.id === id ? { ...p, locked: !p.locked } : p,
                  ),
                }))
              }
              onToggleFavoritePreset={(id) =>
                setState((prev) => ({
                  ...prev,
                  presets: prev.presets.map((p) =>
                    p.id === id ? { ...p, favorite: !p.favorite } : p,
                  ),
                }))
              }
              onClonePreset={(id) => {
                const orig = state.presets.find((p) => p.id === id);
                if (!orig) return;
                const copy: Preset = {
                  ...structuredClone(orig),
                  id: `preset-${Date.now()}`,
                  name: `${orig.name} (Copy)`,
                  locked: false,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                setState((prev) => ({ ...prev, presets: [copy, ...prev.presets] }));
                notify(`Cloned "${orig.name}".`, 'success');
              }}
              onDeletePreset={(id) => {
                setState((prev) => ({
                  ...prev,
                  presets: prev.presets.filter((p) => p.id !== id),
                }));
                notify('Deleted preset formula.', 'info');
              }}
            />
          )}

          {activeChamber === 'ledger' && (
            <LedgerChamber
              usageSettings={state.usageSettings}
              usageLedger={state.usageLedger}
              providerConfigs={state.providerConfigs}
              onUpdateUsageSettings={(next: UsageSettings) =>
                setState((prev) => ({ ...prev, usageSettings: next }))
              }
              onUpdateProviderConfig={(id: ProviderId, patch: Partial<ProviderConfig>) =>
                setState((prev) => ({
                  ...prev,
                  providerConfigs: {
                    ...prev.providerConfigs,
                    [id]: { ...prev.providerConfigs[id], ...patch },
                  },
                }))
              }
              onClearLedger={() => {
                setState((prev) => ({ ...prev, usageLedger: [] }));
                notify('Cleared usage ledger entries.', 'info');
              }}
              onNotify={notify}
            />
          )}

          {activeChamber === 'analytics' && (
            <AnalyticsChamber
              artworks={state.artworks}
              series={state.series}
              presets={state.presets}
              vocabulary={state.vocabulary}
              usageLedger={state.usageLedger}
              usageSettings={state.usageSettings}
            />
          )}

          {activeChamber === 'vault' && (
            <VaultChamber
              state={state}
              onApplyImportedBackup={(result: BackupParseResult, mode) => {
                if (!result.ok || !result.data) return;
                setState((prev) => mergeBackupIntoState(prev, result.data!, mode));
                notify(
                  `Imported schemaVersion ${result.schemaVersion} backup (${mode} mode).`,
                  'success',
                );
              }}
              onResetToSeeded={() => {
                setState(createInitialSeedState());
                notify('Restored curated demo exhibition archive.', 'success');
              }}
              onClearToEmpty={() => {
                setState(createCleanSlateState());
                notify('Cleared archive to clean slate (lexicon & guardrails preserved).', 'info');
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Overlays & Modals */}
      {lightboxArtwork && (
        <LightboxModal
          artwork={lightboxArtwork}
          series={state.series}
          onClose={() => setLightboxArtworkId(null)}
          onUpdate={(id, patch) =>
            setState((prev) => ({
              ...prev,
              artworks: prev.artworks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
            }))
          }
          onDelete={(id) => {
            setState((prev) => ({
              ...prev,
              artworks: prev.artworks.filter((a) => a.id !== id),
            }));
            notify('Removed plate from archive.', 'info');
          }}
          onLoadIntoStudio={handleLoadArtworkIntoStudio}
          onPromoteToReference={handlePromoteArtworkToReference}
          onNotify={notify}
        />
      )}

      {comparePair && (
        <CompareModal
          artworkA={comparePair[0]}
          artworkB={comparePair[1]}
          onClose={() => setComparePair(null)}
        />
      )}

      {showCommandPalette && (
        <CommandPaletteModal
          commands={commands}
          onClose={() => setShowCommandPalette(false)}
        />
      )}

      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.tone}`}>
              <span>{t.message}</span>
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Subtle shortcut badge hint in bottom-left when collapsed */}
      {collapsed && (
        <button
          className="btn btn-xs"
          style={{ position: 'fixed', bottom: 14, left: 12, zIndex: 50 }}
          onClick={() => setShowShortcuts(true)}
          title="Keyboard shortcuts"
        >
          <Keyboard size={13} />
        </button>
      )}
    </div>
  );
}

export default App;
