import type {
  Artwork,
  AtelierBackupSchema,
  AtelierState,
  Moodboard,
  Preset,
  PromptVersion,
  ReferenceItem,
  SeriesCollection,
  UsageLedgerEntry,
  UsageSettings,
  VocabularyEntry,
} from '../types/atelier';
import {
  CURATED_VOCABULARY,
  DEFAULT_PROVIDER_CONFIGS,
  DEFAULT_UI_PREFERENCES,
  DEFAULT_USAGE_SETTINGS,
  HORROR_SEED_ARTWORKS,
  SEED_SERIES,
  createInitialSeedState,
} from '../data/seedData';

const DB_NAME = 'MorbidAtelierDB';
const DB_VERSION = 1;
const STORE_NAME = 'atelier_store';
const STATE_KEY = 'grand_atelier_state_v3';
const LOCAL_FALLBACK_KEY = 'morbid_atelier_fallback_v3';
const HORROR_PACK_FLAG = 'morbid_atelier_horror_pack_v1';

function mergeHorrorPackOnce(state: AtelierState): AtelierState {
  try {
    if (localStorage.getItem(HORROR_PACK_FLAG)) return state;
    localStorage.setItem(HORROR_PACK_FLAG, '1');
  } catch {
    // ignore storage errors
  }
  const existingArtIds = new Set(state.artworks.map((a) => a.id));
  const missingHorror = HORROR_SEED_ARTWORKS.filter((a) => !existingArtIds.has(a.id));
  const existingSeriesIds = new Set(state.series.map((s) => s.id));
  const dreadSeries = SEED_SERIES.find((s) => s.id === 'series-dread');
  const nextSeries =
    dreadSeries && !existingSeriesIds.has(dreadSeries.id)
      ? [dreadSeries, ...state.series]
      : state.series;

  if (missingHorror.length === 0 && nextSeries === state.series) return state;
  return {
    ...state,
    artworks: [...missingHorror, ...state.artworks],
    series: nextSeries,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadAtelierState(): Promise<AtelierState> {
  try {
    const db = await openDatabase();
    const stored = await new Promise<AtelierState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as AtelierState | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (stored && stored.usageSettings) {
      return mergeHorrorPackOnce(hydrateMissingFields(stored));
    }
  } catch {
    try {
      const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
      if (raw) {
        return mergeHorrorPackOnce(hydrateMissingFields(JSON.parse(raw) as Partial<AtelierState>));
      }
    } catch {
      // Fall through to seed state
    }
  }
  const seeded = createInitialSeedState();
  await saveAtelierState(seeded);
  return seeded;
}

export async function saveAtelierState(state: AtelierState): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded; ignore silently and let caller notify if needed
    }
  }
}

export async function clearAtelierDatabase(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LOCAL_FALLBACK_KEY);
  } catch {
    // ignore
  }
}

function hydrateMissingFields(raw: Partial<AtelierState>): AtelierState {
  const usageSettings: UsageSettings = {
    zeroPaidSpendingMode:
      raw.usageSettings?.zeroPaidSpendingMode ?? DEFAULT_USAGE_SETTINGS.zeroPaidSpendingMode,
    spendingLockEngaged:
      raw.usageSettings?.spendingLockEngaged ?? DEFAULT_USAGE_SETTINGS.spendingLockEngaged,
    dailyRequestLimit:
      typeof raw.usageSettings?.dailyRequestLimit === 'number'
        ? raw.usageSettings.dailyRequestLimit
        : DEFAULT_USAGE_SETTINGS.dailyRequestLimit,
    monthlyBudgetUsd:
      typeof raw.usageSettings?.monthlyBudgetUsd === 'number'
        ? raw.usageSettings.monthlyBudgetUsd
        : DEFAULT_USAGE_SETTINGS.monthlyBudgetUsd,
    estimatedCostPerImage: {
      economy:
        raw.usageSettings?.estimatedCostPerImage?.economy ??
        DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.economy,
      balanced:
        raw.usageSettings?.estimatedCostPerImage?.balanced ??
        DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.balanced,
      masterpiece:
        raw.usageSettings?.estimatedCostPerImage?.masterpiece ??
        DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.masterpiece,
    },
  };

  const fixDemoUrl = (url: string) =>
    url.startsWith('/demo-artworks/') ? `.${url}` : url;

  return {
    artworks: Array.isArray(raw.artworks)
      ? raw.artworks.map((a) => ({ ...a, imageUrl: fixDemoUrl(a.imageUrl) }))
      : [],
    references: Array.isArray(raw.references)
      ? raw.references.map((r) => ({ ...r, imageUrl: fixDemoUrl(r.imageUrl) }))
      : [],
    moodboards: Array.isArray(raw.moodboards) ? raw.moodboards : [],
    presets: Array.isArray(raw.presets) ? raw.presets : [],
    vocabulary:
      Array.isArray(raw.vocabulary) && raw.vocabulary.length > 0
        ? raw.vocabulary
        : CURATED_VOCABULARY,
    usageLedger: Array.isArray(raw.usageLedger) ? raw.usageLedger : [],
    usageSettings,
    series: Array.isArray(raw.series) ? raw.series : [],
    promptHistory: Array.isArray(raw.promptHistory) ? raw.promptHistory : [],
    providerConfigs: {
      ...structuredClone(DEFAULT_PROVIDER_CONFIGS),
      ...(raw.providerConfigs ?? {}),
    },
    uiPreferences: {
      ...DEFAULT_UI_PREFERENCES,
      ...(raw.uiPreferences ?? {}),
    },
  };
}

export function buildBackupExport(
  state: AtelierState,
  targetVersion: 2 | 3 = 3,
): AtelierBackupSchema {
  const customVocabulary = state.vocabulary.filter((v) => v.isCustom);

  const base: AtelierBackupSchema = {
    schemaVersion: targetVersion,
    application: 'The Morbid Atelier',
    phase:
      targetVersion === 2
        ? 'Phase II — The Creative Laboratory'
        : 'Phase III — The Grand Atelier',
    exportedAt: new Date().toISOString(),
    artworks: state.artworks,
    references: state.references,
    presets: state.presets,
    customVocabulary,
    usageLedger: state.usageLedger,
    usageSettings: state.usageSettings,
    series: state.series,
  };

  if (targetVersion === 3) {
    base.moodboards = state.moodboards;
    base.promptHistory = state.promptHistory;
    base.uiPreferences = state.uiPreferences;
  }

  return base;
}

export interface BackupParseResult {
  ok: boolean;
  error?: string;
  schemaVersion?: number;
  application?: string;
  phase?: string;
  exportedAt?: string;
  migrated?: boolean;
  counts?: {
    artworks: number;
    references: number;
    presets: number;
    customVocabulary: number;
    usageLedger: number;
    series: number;
    moodboards: number;
    promptHistory: number;
  };
  data?: AtelierBackupSchema;
}

function normalizeArtwork(raw: Record<string, unknown>, idx: number): Artwork {
  return {
    id: String(raw.id ?? `imported-art-${Date.now()}-${idx}`),
    title: String(raw.title ?? `Archival Plate ${idx + 1}`),
    imageUrl: String(raw.imageUrl ?? raw.url ?? raw.dataUrl ?? ''),
    thumbnailUrl: raw.thumbnailUrl ? String(raw.thumbnailUrl) : undefined,
    prompt: String(raw.prompt ?? ''),
    negativePrompt: String(raw.negativePrompt ?? ''),
    tokens: Array.isArray(raw.tokens) ? (raw.tokens as Artwork['tokens']) : [],
    styleBlend: Array.isArray(raw.styleBlend) ? (raw.styleBlend as Artwork['styleBlend']) : [],
    provider: (raw.provider as Artwork['provider']) ?? 'atelier-darkroom',
    model: String(raw.model ?? 'imported-plate'),
    tier: (raw.tier as Artwork['tier']) ?? 'balanced',
    aspectRatio: (raw.aspectRatio as Artwork['aspectRatio']) ?? '3:4',
    width: Number(raw.width ?? 1024),
    height: Number(raw.height ?? 1024),
    seed: Number(raw.seed ?? Math.floor(Math.random() * 999999)),
    steps: raw.steps ? Number(raw.steps) : 32,
    cfgScale: raw.cfgScale ? Number(raw.cfgScale) : 7.5,
    estimatedCostUsd: Number(raw.estimatedCostUsd ?? 0),
    actualCostUsd: Number(raw.actualCostUsd ?? 0),
    isSimulated: Boolean(raw.isSimulated ?? true),
    seriesId: raw.seriesId ? String(raw.seriesId) : null,
    presetId: raw.presetId ? String(raw.presetId) : null,
    referenceIds: Array.isArray(raw.referenceIds) ? (raw.referenceIds as string[]) : [],
    parentId: raw.parentId ? String(raw.parentId) : null,
    batchId: raw.batchId ? String(raw.batchId) : null,
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [],
    rating: Number(raw.rating ?? 0),
    favorite: Boolean(raw.favorite ?? false),
    notes: String(raw.notes ?? ''),
    palette: Array.isArray(raw.palette) ? (raw.palette as Artwork['palette']) : [],
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function normalizeVocabulary(raw: Record<string, unknown>, idx: number): VocabularyEntry {
  return {
    id: String(raw.id ?? `imported-voc-${Date.now()}-${idx}`),
    term: String(raw.term ?? raw.text ?? raw.label ?? `Custom Term ${idx + 1}`),
    category: (raw.category as VocabularyEntry['category']) ?? 'subject',
    defaultWeight: Number(raw.defaultWeight ?? raw.weight ?? 1.15),
    intensity: (raw.intensity as VocabularyEntry['intensity']) ?? 'moderate',
    description: String(raw.description ?? 'Imported custom vocabulary entry.'),
    aliases: Array.isArray(raw.aliases) ? (raw.aliases as string[]) : [],
    favorite: Boolean(raw.favorite ?? false),
    isCustom: true,
    usageCount: Number(raw.usageCount ?? 0),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

export function parseAndMigrateBackup(jsonText: string): BackupParseResult {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup JSON must be an object.' };
    }
    const schemaVersion = Number(parsed.schemaVersion ?? 2);
    if (Number.isNaN(schemaVersion) || schemaVersion < 1 || schemaVersion > 3) {
      return { ok: false, error: `Unsupported schemaVersion: ${String(parsed.schemaVersion)}` };
    }

    const rawSettings = (parsed.usageSettings ?? {}) as Partial<UsageSettings>;
    const usageSettings: UsageSettings = {
      zeroPaidSpendingMode:
        rawSettings.zeroPaidSpendingMode ?? DEFAULT_USAGE_SETTINGS.zeroPaidSpendingMode,
      spendingLockEngaged:
        rawSettings.spendingLockEngaged ?? DEFAULT_USAGE_SETTINGS.spendingLockEngaged,
      dailyRequestLimit:
        typeof rawSettings.dailyRequestLimit === 'number'
          ? rawSettings.dailyRequestLimit
          : DEFAULT_USAGE_SETTINGS.dailyRequestLimit,
      monthlyBudgetUsd:
        typeof rawSettings.monthlyBudgetUsd === 'number'
          ? rawSettings.monthlyBudgetUsd
          : DEFAULT_USAGE_SETTINGS.monthlyBudgetUsd,
      estimatedCostPerImage: {
        economy:
          rawSettings.estimatedCostPerImage?.economy ??
          DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.economy,
        balanced:
          rawSettings.estimatedCostPerImage?.balanced ??
          DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.balanced,
        masterpiece:
          rawSettings.estimatedCostPerImage?.masterpiece ??
          DEFAULT_USAGE_SETTINGS.estimatedCostPerImage.masterpiece,
      },
    };

    const artworks = Array.isArray(parsed.artworks)
      ? parsed.artworks.map((a, i) => normalizeArtwork(a as Record<string, unknown>, i))
      : [];
    const references = Array.isArray(parsed.references)
      ? (parsed.references as ReferenceItem[])
      : [];
    const presets = Array.isArray(parsed.presets) ? (parsed.presets as Preset[]) : [];
    const customVocabulary = Array.isArray(parsed.customVocabulary)
      ? parsed.customVocabulary.map((v, i) =>
          typeof v === 'string'
            ? normalizeVocabulary({ term: v }, i)
            : normalizeVocabulary(v as Record<string, unknown>, i),
        )
      : [];
    const usageLedger = Array.isArray(parsed.usageLedger)
      ? (parsed.usageLedger as UsageLedgerEntry[])
      : [];
    const series = Array.isArray(parsed.series) ? (parsed.series as SeriesCollection[]) : [];
    const moodboards = Array.isArray(parsed.moodboards) ? (parsed.moodboards as Moodboard[]) : [];
    const promptHistory = Array.isArray(parsed.promptHistory)
      ? (parsed.promptHistory as PromptVersion[])
      : [];

    const data: AtelierBackupSchema = {
      schemaVersion,
      application: String(parsed.application ?? 'The Morbid Atelier'),
      phase: String(parsed.phase ?? 'Phase II — The Creative Laboratory'),
      exportedAt: String(parsed.exportedAt ?? new Date().toISOString()),
      artworks,
      references,
      presets,
      customVocabulary,
      usageLedger,
      usageSettings,
      series,
      moodboards,
      promptHistory,
      uiPreferences: parsed.uiPreferences as AtelierBackupSchema['uiPreferences'],
    };

    return {
      ok: true,
      schemaVersion,
      application: data.application,
      phase: data.phase,
      exportedAt: data.exportedAt,
      migrated: schemaVersion < 3,
      counts: {
        artworks: artworks.length,
        references: references.length,
        presets: presets.length,
        customVocabulary: customVocabulary.length,
        usageLedger: usageLedger.length,
        series: series.length,
        moodboards: moodboards.length,
        promptHistory: promptHistory.length,
      },
      data,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
    };
  }
}

export function mergeBackupIntoState(
  current: AtelierState,
  backup: AtelierBackupSchema,
  mode: 'merge' | 'replace',
): AtelierState {
  if (mode === 'replace') {
    const mergedVocab = [
      ...CURATED_VOCABULARY,
      ...backup.customVocabulary.filter((cv) => !CURATED_VOCABULARY.some((c) => c.id === cv.id)),
    ];
    return {
      ...current,
      artworks: backup.artworks,
      references: backup.references,
      moodboards: backup.moodboards ?? [],
      presets: backup.presets,
      vocabulary: mergedVocab,
      usageLedger: backup.usageLedger,
      usageSettings: backup.usageSettings,
      series: backup.series,
      promptHistory: backup.promptHistory ?? [],
      uiPreferences: backup.uiPreferences
        ? { ...current.uiPreferences, ...backup.uiPreferences }
        : current.uiPreferences,
    };
  }

  const dedupeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
    const map = new Map<string, T>();
    existing.forEach((item) => map.set(item.id, item));
    incoming.forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  };

  return {
    ...current,
    artworks: dedupeById(current.artworks, backup.artworks),
    references: dedupeById(current.references, backup.references),
    moodboards: dedupeById(current.moodboards, backup.moodboards ?? []),
    presets: dedupeById(current.presets, backup.presets),
    vocabulary: dedupeById(current.vocabulary, backup.customVocabulary),
    usageLedger: dedupeById(current.usageLedger, backup.usageLedger),
    usageSettings: backup.usageSettings,
    series: dedupeById(current.series, backup.series),
    promptHistory: dedupeById(current.promptHistory, backup.promptHistory ?? []),
    uiPreferences: backup.uiPreferences
      ? { ...current.uiPreferences, ...backup.uiPreferences }
      : current.uiPreferences,
  };
}

export async function estimateStorageUsageBytes(): Promise<number> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return est.usage ?? 0;
    }
  } catch {
    // ignore
  }
  return 0;
}
