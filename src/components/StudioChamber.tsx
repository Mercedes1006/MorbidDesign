import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  Dices,
  Eye,
  Flame,
  GitCompare,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  Artwork,
  AspectRatio,
  Preset,
  ProviderConfig,
  ProviderId,
  QualityTier,
  ReferenceItem,
  SeriesCollection,
  StudioDraft,
  UsageLedgerEntry,
  UsageSettings,
  VocabularyEntry,
} from '../types/atelier';
import { NEGATIVE_EXCLUSION_PACKS, STYLE_BLEND_LIBRARY } from '../data/seedData';
import { compileStudioPrompt, composeSerendipityDraft } from '../utils/promptCompiler';
import { evaluateBudgetGuard } from '../services/budgetGuard';
import { PROVIDERS_CATALOG } from '../services/providers';

interface StudioChamberProps {
  draft: StudioDraft;
  onChangeDraft: (next: StudioDraft) => void;
  artworks: Artwork[];
  series: SeriesCollection[];
  presets: Preset[];
  references: ReferenceItem[];
  vocabulary: VocabularyEntry[];
  usageSettings: UsageSettings;
  usageLedger: UsageLedgerEntry[];
  providerConfigs: Record<ProviderId, ProviderConfig>;
  isGenerating: boolean;
  onGenerateSingle: () => Promise<void>;
  onGenerateBatch: (variants: Array<{ label: string; draft: StudioDraft }>) => Promise<void>;
  onSavePromptVersion: (label: string) => void;
  onSaveAsPreset: (name: string) => void;
  onInspectArtwork: (artwork: Artwork) => void;
  onCompareArtworks: (a: Artwork, b: Artwork) => void;
  onTogglePinReference: (refId: string) => void;
  onOpenGuardrails: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const ASPECT_OPTIONS: AspectRatio[] = ['3:4', '1:1', '4:3', '2:3', '16:9', '9:16'];
const TIER_OPTIONS: QualityTier[] = ['economy', 'balanced', 'masterpiece'];

export const StudioChamber: React.FC<StudioChamberProps> = ({
  draft,
  onChangeDraft,
  artworks,
  series,
  presets,
  references,
  vocabulary,
  usageSettings,
  usageLedger,
  providerConfigs,
  isGenerating,
  onGenerateSingle,
  onGenerateBatch,
  onSavePromptVersion,
  onSaveAsPreset,
  onInspectArtwork,
  onCompareArtworks,
  onTogglePinReference,
  onOpenGuardrails,
  onNotify,
}) => {
  const [studioMode, setStudioMode] = useState<'single' | 'batch'>('single');
  const [newTokenText, setNewTokenText] = useState('');
  const [newTagText, setNewTagText] = useState('');
  const [batchAxis, setBatchAxis] = useState<'seeds' | 'tiers' | 'styles' | 'aspects'>('seeds');
  const [batchSeedCount, setBatchSeedCount] = useState(3);
  const [selectedBatchTiers, setSelectedBatchTiers] = useState<QualityTier[]>(['economy', 'balanced', 'masterpiece']);
  const [selectedBatchStyles, setSelectedBatchStyles] = useState<string[]>([
    'style-copperplate',
    'style-tenebrism',
    'style-collodion',
  ]);
  const [selectedBatchAspects, setSelectedBatchAspects] = useState<AspectRatio[]>(['3:4', '1:1', '4:3']);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const pinnedReferences = useMemo(
    () => references.filter((r) => r.pinnedToStudio),
    [references],
  );

  const compiledPrompt = useMemo(
    () =>
      compileStudioPrompt(
        draft.freeformPrompt,
        draft.tokens,
        draft.styleBlend,
        pinnedReferences,
      ),
    [draft.freeformPrompt, draft.tokens, draft.styleBlend, pinnedReferences],
  );

  const batchVariants = useMemo(() => {
    const out: Array<{ label: string; draft: StudioDraft }> = [];
    if (batchAxis === 'seeds') {
      for (let i = 0; i < batchSeedCount; i++) {
        const s = draft.seed + i * 137;
        out.push({
          label: `Seed ${s}`,
          draft: { ...draft, seed: s, seedLocked: true, title: `${draft.title} · Var ${i + 1}` },
        });
      }
    } else if (batchAxis === 'tiers') {
      for (const tier of selectedBatchTiers) {
        out.push({
          label: `Tier: ${tier}`,
          draft: { ...draft, tier, seedLocked: true, title: `${draft.title} · ${tier}` },
        });
      }
    } else if (batchAxis === 'styles') {
      for (const sid of selectedBatchStyles) {
        const st = STYLE_BLEND_LIBRARY.find((x) => x.id === sid);
        if (!st) continue;
        out.push({
          label: st.name,
          draft: {
            ...draft,
            seedLocked: true,
            styleBlend: [{ ...st, weight: 80 }],
            title: `${draft.title} · ${st.name.split(' ')[0]}`,
          },
        });
      }
    } else {
      for (const aspectRatio of selectedBatchAspects) {
        out.push({
          label: `Aspect ${aspectRatio}`,
          draft: {
            ...draft,
            aspectRatio,
            seedLocked: true,
            title: `${draft.title} · ${aspectRatio}`,
          },
        });
      }
    }
    return out;
  }, [batchAxis, batchSeedCount, selectedBatchTiers, selectedBatchStyles, selectedBatchAspects, draft]);

  const activeRequestCount = studioMode === 'single' ? 1 : Math.max(1, batchVariants.length);

  const guard = useMemo(
    () =>
      evaluateBudgetGuard(
        draft.provider,
        draft.tier,
        activeRequestCount,
        usageSettings,
        usageLedger,
      ),
    [draft.provider, draft.tier, activeRequestCount, usageSettings, usageLedger],
  );

  const latestArtwork = artworks[0] ?? null;

  const addToken = () => {
    const text = newTokenText.trim();
    if (!text) return;
    onChangeDraft({
      ...draft,
      tokens: [
        ...draft.tokens,
        {
          id: `tok-${Date.now()}`,
          text,
          weight: 1.15,
          category: 'subject',
          locked: false,
        },
      ],
    });
    setNewTokenText('');
  };

  const applyPreset = (presetId: string) => {
    const found = presets.find((p) => p.id === presetId);
    if (!found) {
      onChangeDraft({ ...draft, presetId: null });
      return;
    }
    onChangeDraft({
      ...draft,
      presetId: found.id,
      freeformPrompt: found.promptTemplate,
      negativePrompt: found.negativeTemplate,
      tokens: structuredClone(found.tokens),
      styleBlend: structuredClone(found.styleBlend),
      tier: found.tier,
      aspectRatio: found.aspectRatio,
      tags: Array.from(new Set([...draft.tags, ...found.tags])),
    });
    onNotify(`Loaded preset "${found.name}" (v${found.currentVersion})`, 'success');
  };

  const copyCompiled = async () => {
    try {
      await navigator.clipboard.writeText(compiledPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      onNotify('Clipboard unavailable in this browser context.', 'error');
    }
  };

  const addTag = () => {
    const clean = newTagText.trim().toLowerCase().replace(/\s+/g, '-');
    if (!clean || draft.tags.includes(clean)) return;
    onChangeDraft({ ...draft, tags: [...draft.tags, clean] });
    setNewTagText('');
  };

  return (
    <div className="stack">
      {/* Studio Mode & Quick Tools Bar */}
      <div className="row-between wrap">
        <div className="tabs">
          <button
            className={`tab-btn ${studioMode === 'single' ? 'active' : ''}`}
            onClick={() => setStudioMode('single')}
          >
            <Flame size={14} /> Single Plate Darkroom
          </button>
          <button
            className={`tab-btn ${studioMode === 'batch' ? 'active' : ''}`}
            onClick={() => setStudioMode('batch')}
          >
            <Layers size={14} /> Batch Variation Matrix ({batchVariants.length})
          </button>
        </div>

        <div className="row wrap">
          <button
            className="btn btn-sm"
            onClick={() => {
              onChangeDraft(composeSerendipityDraft(vocabulary, draft));
              onNotify('Alchemical Serendipity composed a fresh weighted prompt.', 'info');
            }}
          >
            <Dices size={14} /> Alchemical Draw
          </button>
          <button
            className="btn btn-sm"
            onClick={() => {
              const label = `Snapshot · ${draft.title.slice(0, 28)} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
              onSavePromptVersion(label);
            }}
          >
            <Bookmark size={14} /> Save Prompt Version
          </button>
          <button
            className="btn btn-sm"
            onClick={() => {
              onSaveAsPreset(`${draft.title || 'Custom Plate'} Preset`);
            }}
          >
            <Sparkles size={14} /> Save as Preset
          </button>
        </div>
      </div>

      <div className="studio-layout">
        {/* Left Column: Composer, Tokens, Batch Matrix */}
        <div className="stack">
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Plate Composition</div>
                <h2 className="panel-title">Prompt & Weighted Motifs</h2>
              </div>
              <div className="row">
                <select
                  className="select"
                  style={{ width: 220 }}
                  value={draft.presetId ?? ''}
                  onChange={(e) => applyPreset(e.target.value)}
                  aria-label="Load Preset"
                >
                  <option value="">Load Preset Formula…</option>
                  {presets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (v{p.currentVersion})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="panel-body stack">
              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="studio-title">
                    Plate Title
                  </label>
                  <input
                    id="studio-title"
                    className="input"
                    value={draft.title}
                    onChange={(e) => onChangeDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g., Plate V — Lunar Moth Reliquary"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="studio-series">
                    Assign to Exhibition Series
                  </label>
                  <select
                    id="studio-series"
                    className="select"
                    value={draft.seriesId ?? ''}
                    onChange={(e) =>
                      onChangeDraft({ ...draft, seriesId: e.target.value || null })
                    }
                  >
                    <option value="">Unassigned Study</option>
                    {series.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="studio-freeform">
                  <span>Base Narrative Prompt</span>
                  <span className="muted">{draft.freeformPrompt.length} chars</span>
                </label>
                <textarea
                  id="studio-freeform"
                  className="textarea"
                  rows={3}
                  value={draft.freeformPrompt}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, freeformPrompt: e.target.value })
                  }
                  placeholder="Describe the scene, subject placement, atmosphere, and historical medium..."
                />
              </div>

              {/* Weighted Tokens */}
              <div className="stack-sm">
                <div className="field-label">
                  <span>Weighted Vocabulary Tokens ({draft.tokens.length})</span>
                  <span className="muted">0.20× suppress · 2.00× emphasize</span>
                </div>
                <div className="token-list">
                  {draft.tokens.map((tok) => (
                    <div
                      key={tok.id}
                      className={`token-row ${tok.locked ? 'locked' : ''}`}
                    >
                      <button
                        className="btn btn-ghost btn-xs"
                        title={tok.locked ? 'Unlock token' : 'Lock token during Alchemical Draw'}
                        onClick={() =>
                          onChangeDraft({
                            ...draft,
                            tokens: draft.tokens.map((t) =>
                              t.id === tok.id ? { ...t, locked: !t.locked } : t,
                            ),
                          })
                        }
                      >
                        {tok.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>

                      <div className="row" style={{ minWidth: 0 }}>
                        <span className="badge">{tok.category}</span>
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {tok.text}
                        </span>
                      </div>

                      <div className="row">
                        <input
                          type="range"
                          min={0.2}
                          max={2.0}
                          step={0.05}
                          value={tok.weight}
                          style={{ width: 82 }}
                          onChange={(e) =>
                            onChangeDraft({
                              ...draft,
                              tokens: draft.tokens.map((t) =>
                                t.id === tok.id
                                  ? { ...t, weight: parseFloat(e.target.value) }
                                  : t,
                              ),
                            })
                          }
                        />
                        <span className="font-mono" style={{ fontSize: 11.5, width: 34 }}>
                          {tok.weight.toFixed(2)}
                        </span>
                      </div>

                      <button
                        className="btn btn-ghost btn-xs"
                        title="Remove token"
                        onClick={() =>
                          onChangeDraft({
                            ...draft,
                            tokens: draft.tokens.filter((t) => t.id !== tok.id),
                          })
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="row">
                  <input
                    className="input"
                    value={newTokenText}
                    onChange={(e) => setNewTokenText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addToken();
                      }
                    }}
                    placeholder="Add weighted motif token (e.g., oxidized verdigris patina)…"
                  />
                  <button className="btn" onClick={addToken}>
                    <Plus size={14} /> Add Token
                  </button>
                </div>
              </div>

              {/* Negative Prompt + Quick Exclusion Packs */}
              <div className="field">
                <div className="field-label">
                  <span>Negative Prompt Exclusions</span>
                  <div className="row wrap">
                    {NEGATIVE_EXCLUSION_PACKS.map((pack) => (
                      <button
                        key={pack.id}
                        className="btn btn-ghost btn-xs"
                        onClick={() => {
                          const merged = draft.negativePrompt
                            ? `${draft.negativePrompt}, ${pack.terms}`
                            : pack.terms;
                          onChangeDraft({ ...draft, negativePrompt: merged });
                        }}
                      >
                        + {pack.name}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  className="textarea"
                  rows={2}
                  value={draft.negativePrompt}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, negativePrompt: e.target.value })
                  }
                />
              </div>

              {/* Compiled Prompt Preview */}
              <div className="stack-sm">
                <div className="row-between">
                  <span className="field-label">Live Compiled Directive</span>
                  <button className="btn btn-ghost btn-xs" onClick={copyCompiled}>
                    {copiedPrompt ? <Check size={12} /> : <Copy size={12} />}
                    {copiedPrompt ? 'Copied' : 'Copy Directive'}
                  </button>
                </div>
                <div className="compiled-box">{compiledPrompt || 'Enter a prompt or tokens above…'}</div>
              </div>
            </div>
          </section>

          {/* Batch Variation Matrix Panel */}
          {studioMode === 'batch' && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-eyebrow">Variation Matrix</div>
                  <h2 className="panel-title">Systematic Plate Sweep</h2>
                </div>
                <span className="badge badge-brass">
                  {batchVariants.length} plates queued
                </span>
              </div>
              <div className="panel-body stack">
                <div className="row wrap">
                  {(
                    [
                      ['seeds', 'Seed Matrix'],
                      ['tiers', 'Quality Tier Sweep'],
                      ['styles', 'Style Blend Matrix'],
                      ['aspects', 'Aspect Ratio Matrix'],
                    ] as const
                  ).map(([axis, label]) => (
                    <button
                      key={axis}
                      className={`btn btn-sm ${batchAxis === axis ? 'btn-primary' : ''}`}
                      onClick={() => setBatchAxis(axis)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {batchAxis === 'seeds' && (
                  <div className="field">
                    <label className="field-label">
                      <span>Deterministic Seed Variations</span>
                      <span className="font-mono">{batchSeedCount} plates</span>
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={6}
                      value={batchSeedCount}
                      onChange={(e) => setBatchSeedCount(Number(e.target.value))}
                    />
                  </div>
                )}

                {batchAxis === 'tiers' && (
                  <div className="row wrap">
                    {TIER_OPTIONS.map((t) => {
                      const active = selectedBatchTiers.includes(t);
                      return (
                        <button
                          key={t}
                          className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                          onClick={() =>
                            setSelectedBatchTiers((prev) =>
                              active
                                ? prev.length > 1
                                  ? prev.filter((x) => x !== t)
                                  : prev
                                : [...prev, t],
                            )
                          }
                        >
                          {t} (${usageSettings.estimatedCostPerImage[t].toFixed(2)})
                        </button>
                      );
                    })}
                  </div>
                )}

                {batchAxis === 'styles' && (
                  <div className="row wrap">
                    {STYLE_BLEND_LIBRARY.slice(0, 6).map((st) => {
                      const active = selectedBatchStyles.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                          onClick={() =>
                            setSelectedBatchStyles((prev) =>
                              active
                                ? prev.length > 1
                                  ? prev.filter((x) => x !== st.id)
                                  : prev
                                : [...prev, st.id],
                            )
                          }
                        >
                          {st.name}
                        </button>
                      );
                    })}
                  </div>
                )}

                {batchAxis === 'aspects' && (
                  <div className="row wrap">
                    {ASPECT_OPTIONS.map((ar) => {
                      const active = selectedBatchAspects.includes(ar);
                      return (
                        <button
                          key={ar}
                          className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                          onClick={() =>
                            setSelectedBatchAspects((prev) =>
                              active
                                ? prev.length > 1
                                  ? prev.filter((x) => x !== ar)
                                  : prev
                                : [...prev, ar],
                            )
                          }
                        >
                          {ar}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="row wrap">
                  {batchVariants.map((v, i) => (
                    <span key={i} className="badge">
                      #{i + 1} · {v.label}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Active Pinned References */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Visual Conditioning</div>
                <h2 className="panel-title">Pinned Studio References ({pinnedReferences.length})</h2>
              </div>
            </div>
            <div className="panel-body">
              {pinnedReferences.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  No references pinned. Visit the Reference & Moodboards chamber to pin visual studies and pigment harmonies into the Studio.
                </p>
              ) : (
                <div className="grid-2">
                  {pinnedReferences.map((ref) => (
                    <div
                      key={ref.id}
                      style={{
                        display: 'flex',
                        gap: 12,
                        padding: 10,
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: 5,
                      }}
                    >
                      <img
                        src={ref.imageUrl}
                        alt={ref.title}
                        style={{
                          width: 64,
                          height: 64,
                          objectFit: 'cover',
                          borderRadius: 4,
                          border: '1px solid var(--border-strong)',
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>{ref.title}</div>
                        <div className="font-mono muted" style={{ fontSize: 11, marginTop: 3 }}>
                          Style {ref.styleWeight}% · Comp {ref.compositionWeight}% · Color {ref.colorWeight}%
                        </div>
                        <div className="row-between" style={{ marginTop: 6 }}>
                          <div className="swatch-strip">
                            {ref.palette.slice(0, 5).map((sw, idx) => (
                              <span
                                key={idx}
                                className="swatch-chip"
                                style={{ background: sw.hex }}
                                title={`${sw.name} (${sw.hex})`}
                              />
                            ))}
                          </div>
                          <button
                            className="btn btn-ghost btn-xs"
                            onClick={() => onTogglePinReference(ref.id)}
                          >
                            Unpin
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Provider Controls, Guardrails Pre-Flight, Latest Plate Preview */}
        <div className="stack">
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Exposure Apparatus</div>
                <h2 className="panel-title">
                  <Sliders size={16} /> Provider & Guardrails
                </h2>
              </div>
              <button className="btn btn-ghost btn-xs" onClick={onOpenGuardrails}>
                Configure Keys
              </button>
            </div>
            <div className="panel-body stack">
              <div className="field">
                <label className="field-label" htmlFor="studio-provider">
                  Generation Engine
                </label>
                <select
                  id="studio-provider"
                  className="select"
                  value={draft.provider}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, provider: e.target.value as ProviderId })
                  }
                >
                  {(Object.keys(PROVIDERS_CATALOG) as ProviderId[]).map((pid) => {
                    const meta = PROVIDERS_CATALOG[pid];
                    return (
                      <option key={pid} value={pid}>
                        {meta.name} {meta.isFree ? '($0.00)' : '(Paid API)'}
                      </option>
                    );
                  })}
                </select>
                <span className="muted" style={{ fontSize: 12 }}>
                  {PROVIDERS_CATALOG[draft.provider].description}
                </span>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="studio-tier">
                    Quality Tier
                  </label>
                  <select
                    id="studio-tier"
                    className="select"
                    value={draft.tier}
                    onChange={(e) =>
                      onChangeDraft({ ...draft, tier: e.target.value as QualityTier })
                    }
                  >
                    {TIER_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)} (est. $
                        {usageSettings.estimatedCostPerImage[t].toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="studio-aspect">
                    Aspect Ratio
                  </label>
                  <select
                    id="studio-aspect"
                    className="select"
                    value={draft.aspectRatio}
                    onChange={(e) =>
                      onChangeDraft({
                        ...draft,
                        aspectRatio: e.target.value as AspectRatio,
                      })
                    }
                  >
                    {ASPECT_OPTIONS.map((ar) => (
                      <option key={ar} value={ar}>
                        {ar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Seed & Sampling */}
              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="studio-seed">
                    <span>Seed</span>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() =>
                        onChangeDraft({
                          ...draft,
                          seedLocked: !draft.seedLocked,
                        })
                      }
                    >
                      {draft.seedLocked ? <Lock size={11} /> : <Unlock size={11} />}
                      {draft.seedLocked ? 'Locked' : 'Random'}
                    </button>
                  </label>
                  <div className="row">
                    <input
                      id="studio-seed"
                      type="number"
                      className="input font-mono"
                      value={draft.seed}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          seed: Number(e.target.value) || 0,
                          seedLocked: true,
                        })
                      }
                    />
                    <button
                      className="btn btn-icon"
                      title="Roll new seed"
                      onClick={() =>
                        onChangeDraft({
                          ...draft,
                          seed: Math.floor(100000 + Math.random() * 899999),
                        })
                      }
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label className="field-label">
                    <span>CFG / Steps</span>
                    <span className="font-mono">
                      {draft.cfgScale} · {draft.steps}st
                    </span>
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={60}
                    value={draft.steps}
                    onChange={(e) =>
                      onChangeDraft({ ...draft, steps: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              {/* Tags */}
              <div className="field">
                <span className="field-label">Archival Tags</span>
                <div className="row wrap">
                  {draft.tags.map((tg) => (
                    <span key={tg} className="badge">
                      #{tg}
                      <button
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'inherit',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                        onClick={() =>
                          onChangeDraft({
                            ...draft,
                            tags: draft.tags.filter((x) => x !== tg),
                          })
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    className="input"
                    style={{ width: 140, padding: '4px 8px', fontSize: 12 }}
                    placeholder="+ add tag"
                    value={newTagText}
                    onChange={(e) => setNewTagText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="divider" />

              {/* Pre-flight Guardrail Readout */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 5,
                  background: guard.allowed
                    ? 'var(--accent-verdigris-dim)'
                    : 'var(--accent-oxblood-dim)',
                  border: `1px solid ${
                    guard.allowed
                      ? 'rgba(101, 158, 136, 0.36)'
                      : 'rgba(192, 72, 72, 0.44)'
                  }`,
                }}
              >
                <div className="row-between">
                  <span
                    className="row font-mono"
                    style={{
                      fontSize: 11.5,
                      color: guard.allowed
                        ? 'var(--accent-verdigris)'
                        : 'var(--accent-oxblood)',
                    }}
                  >
                    {guard.allowed ? <ShieldCheck size={15} /> : <ShieldOff size={15} />}
                    {guard.allowed ? 'PRE-FLIGHT CLEARED' : 'GUARDRAIL INTERCEPT'}
                  </span>
                  <span className="font-mono" style={{ fontSize: 12 }}>
                    Actual Cost: <strong>${guard.projectedActualCostUsd.toFixed(2)}</strong>
                  </span>
                </div>
                <div className="font-mono muted" style={{ fontSize: 11, marginTop: 6 }}>
                  Daily Quota: {guard.todayCount}/{guard.dailyLimit} used · Model:{' '}
                  {providerConfigs[draft.provider].model}
                </div>
                {guard.blockReason && (
                  <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--ink-primary)' }}>
                    {guard.blockReason}
                  </p>
                )}
                {!guard.allowed && !guard.isFree && (
                  <button
                    className="btn btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() =>
                      onChangeDraft({ ...draft, provider: 'atelier-darkroom' })
                    }
                  >
                    Switch to Free Offline Darkroom ($0.00)
                  </button>
                )}
                {guard.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="row"
                    style={{ marginTop: 6, fontSize: 12, color: 'var(--accent-brass)' }}
                  >
                    <AlertTriangle size={13} /> {w}
                  </div>
                ))}
              </div>

              <button
                id="generate-plate-btn"
                className="btn btn-primary"
                style={{ padding: '12px 16px', fontSize: 14.5 }}
                disabled={isGenerating}
                onClick={() => {
                  if (studioMode === 'single') {
                    void onGenerateSingle();
                  } else {
                    void onGenerateBatch(batchVariants);
                  }
                }}
              >
                <Sparkles size={16} />
                {isGenerating
                  ? 'Developing Plate in Darkroom…'
                  : studioMode === 'single'
                    ? `Expose Plate · $${guard.projectedActualCostUsd.toFixed(2)}`
                    : `Run Batch Matrix (${batchVariants.length} Plates) · $${guard.projectedActualCostUsd.toFixed(2)}`}
              </button>
            </div>
          </section>

          {/* Latest Developed Plate Preview */}
          {latestArtwork && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-eyebrow">Latest Darkroom Proof</div>
                  <h3 className="panel-title">{latestArtwork.title}</h3>
                </div>
                <div className="row">
                  <button
                    className="btn btn-xs"
                    onClick={() => onInspectArtwork(latestArtwork)}
                  >
                    <Eye size={12} /> Inspect
                  </button>
                  {artworks.length >= 2 && (
                    <button
                      className="btn btn-xs"
                      onClick={() => onCompareArtworks(artworks[0], artworks[1])}
                    >
                      <GitCompare size={12} /> A/B
                    </button>
                  )}
                </div>
              </div>
              <div className="panel-body stack-sm">
                <div
                  className="plate-frame matted"
                  style={{ borderRadius: 4, border: '1px solid var(--border-hairline)' }}
                  onClick={() => onInspectArtwork(latestArtwork)}
                >
                  <img
                    src={latestArtwork.imageUrl}
                    alt={latestArtwork.title}
                    style={{ maxHeight: 360, objectFit: 'contain' }}
                  />
                </div>
                <div className="row-between font-mono muted" style={{ fontSize: 11 }}>
                  <span>
                    SEED {latestArtwork.seed} · {latestArtwork.aspectRatio} ·{' '}
                    {latestArtwork.tier.toUpperCase()}
                  </span>
                  <span>
                    {latestArtwork.actualCostUsd === 0
                      ? '$0.00 (Zero-Spend)'
                      : `$${latestArtwork.actualCostUsd.toFixed(2)}`}
                  </span>
                </div>
                {latestArtwork.palette.length > 0 && (
                  <div className="swatch-strip">
                    {latestArtwork.palette.map((sw, i) => (
                      <span
                        key={i}
                        className="swatch-chip"
                        style={{ background: sw.hex, flex: 1, height: 14 }}
                        title={`${sw.name} (${sw.hex}) · ${sw.percentage}%`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
