export type QualityTier = 'economy' | 'balanced' | 'masterpiece';

export type ProviderId =
  | 'atelier-darkroom'
  | 'google-imagen'
  | 'openai-images'
  | 'replicate-flux'
  | 'local-sd';

export type AspectRatio = '1:1' | '3:4' | '4:3' | '2:3' | '16:9' | '9:16';

export type WorkspaceTheme = 'obsidian' | 'oxblood' | 'vellum';

export type ChamberId =
  | 'home'
  | 'nightmare'
  | 'darkroom-lab'
  | 'studio'
  | 'prompt-lab'
  | 'gallery'
  | 'series'
  | 'moodboards'
  | 'presets'
  | 'ledger'
  | 'analytics'
  | 'vault';

export type VocabCategory =
  | 'subject'
  | 'medium'
  | 'lighting'
  | 'atmosphere'
  | 'palette'
  | 'composition'
  | 'era'
  | 'texture'
  | 'negative';

export interface WeightedToken {
  id: string;
  text: string;
  weight: number; // 0.2 to 2.0
  category: VocabCategory;
  locked?: boolean;
}

export interface StyleBlendEntry {
  id: string;
  name: string;
  directive: string;
  weight: number; // 0 to 100
}

export interface PaletteSwatch {
  hex: string;
  name: string;
  percentage: number;
}

export interface Artwork {
  id: string;
  title: string;
  imageUrl: string;
  thumbnailUrl?: string;
  prompt: string;
  negativePrompt: string;
  tokens: WeightedToken[];
  styleBlend: StyleBlendEntry[];
  provider: ProviderId;
  model: string;
  tier: QualityTier;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  seed: number;
  steps?: number;
  cfgScale?: number;
  estimatedCostUsd: number;
  actualCostUsd: number;
  isSimulated: boolean;
  seriesId?: string | null;
  presetId?: string | null;
  referenceIds: string[];
  parentId?: string | null;
  batchId?: string | null;
  tags: string[];
  rating: number; // 0 to 5
  favorite: boolean;
  notes: string;
  palette: PaletteSwatch[];
  createdAt: string;
}

export interface ReferenceItem {
  id: string;
  title: string;
  imageUrl: string;
  palette: PaletteSwatch[];
  styleWeight: number; // 0 to 100
  compositionWeight: number; // 0 to 100
  colorWeight: number; // 0 to 100
  tags: string[];
  boardId?: string | null;
  notes: string;
  pinnedToStudio: boolean;
  sourceArtworkId?: string | null;
  createdAt: string;
}

export interface MoodboardNote {
  id: string;
  text: string;
  tone: 'brass' | 'oxblood' | 'verdigris' | 'bone';
  createdAt: string;
}

export interface Moodboard {
  id: string;
  name: string;
  description: string;
  themeTags: string[];
  notes: MoodboardNote[];
  createdAt: string;
  updatedAt: string;
}

export interface PresetRevision {
  version: string;
  timestamp: string;
  changelog: string;
  promptTemplate: string;
  negativeTemplate: string;
  tokens: WeightedToken[];
  styleBlend: StyleBlendEntry[];
  tier: QualityTier;
  aspectRatio: AspectRatio;
}

export interface Preset {
  id: string;
  name: string;
  description: string;
  category: string;
  currentVersion: string;
  locked: boolean;
  favorite: boolean;
  promptTemplate: string;
  negativeTemplate: string;
  tokens: WeightedToken[];
  styleBlend: StyleBlendEntry[];
  tier: QualityTier;
  aspectRatio: AspectRatio;
  preferredProvider: ProviderId;
  tags: string[];
  revisions: PresetRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyEntry {
  id: string;
  term: string;
  category: VocabCategory;
  defaultWeight: number;
  intensity: 'subtle' | 'moderate' | 'severe';
  description: string;
  aliases: string[];
  favorite: boolean;
  isCustom: boolean;
  usageCount: number;
  createdAt: string;
}

export type LedgerStatus = 'completed' | 'simulated' | 'blocked' | 'failed';

export interface UsageLedgerEntry {
  id: string;
  timestamp: string;
  provider: ProviderId;
  model: string;
  tier: QualityTier;
  status: LedgerStatus;
  estimatedCostUsd: number;
  actualCostUsd: number;
  promptExcerpt: string;
  artworkId?: string | null;
  batchId?: string | null;
  reason?: string;
}

export interface EstimatedCostPerImage {
  economy: number;
  balanced: number;
  masterpiece: number;
}

export interface UsageSettings {
  zeroPaidSpendingMode: boolean;
  spendingLockEngaged: boolean;
  dailyRequestLimit: number;
  monthlyBudgetUsd: number;
  estimatedCostPerImage: EstimatedCostPerImage;
}

export interface SeriesCollection {
  id: string;
  title: string;
  subtitle: string;
  curatorialStatement: string;
  status: 'draft' | 'curating' | 'exhibited';
  coverArtworkId?: string | null;
  artworkIds: string[];
  tags: string[];
  editionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  id: string;
  label: string;
  prompt: string;
  negativePrompt: string;
  tokens: WeightedToken[];
  styleBlend: StyleBlendEntry[];
  parentId?: string | null;
  createdAt: string;
}

export interface ProviderConfig {
  id: ProviderId;
  enabled: boolean;
  apiKey: string;
  endpointUrl: string;
  model: string;
}

export interface UiPreferences {
  theme: WorkspaceTheme;
  galleryView: 'grid' | 'masonry' | 'list';
  showMatFrame: boolean;
  sidebarCollapsed: boolean;
}

export interface AtelierBackupSchema {
  schemaVersion: number;
  application: string;
  phase: string;
  exportedAt: string;
  artworks: Artwork[];
  references: ReferenceItem[];
  presets: Preset[];
  customVocabulary: VocabularyEntry[];
  usageLedger: UsageLedgerEntry[];
  usageSettings: UsageSettings;
  series: SeriesCollection[];
  // Phase III extensions (optional for schemaVersion 2 backward compatibility)
  moodboards?: Moodboard[];
  promptHistory?: PromptVersion[];
  uiPreferences?: UiPreferences;
}

export interface AtelierState {
  artworks: Artwork[];
  references: ReferenceItem[];
  moodboards: Moodboard[];
  presets: Preset[];
  vocabulary: VocabularyEntry[];
  usageLedger: UsageLedgerEntry[];
  usageSettings: UsageSettings;
  series: SeriesCollection[];
  promptHistory: PromptVersion[];
  providerConfigs: Record<ProviderId, ProviderConfig>;
  uiPreferences: UiPreferences;
}

export interface StudioDraft {
  title: string;
  freeformPrompt: string;
  tokens: WeightedToken[];
  negativePrompt: string;
  styleBlend: StyleBlendEntry[];
  provider: ProviderId;
  tier: QualityTier;
  aspectRatio: AspectRatio;
  seed: number;
  seedLocked: boolean;
  steps: number;
  cfgScale: number;
  seriesId: string | null;
  presetId: string | null;
  tags: string[];
}
