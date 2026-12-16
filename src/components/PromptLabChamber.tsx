import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Dices,
  FlaskConical,
  GitBranch,
  History,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  PromptVersion,
  ProviderConfig,
  StudioDraft,
  VocabCategory,
  VocabularyEntry,
} from '../types/atelier';
import { STYLE_BLEND_LIBRARY } from '../data/seedData';
import {
  compileStudioPrompt,
  composeSerendipityDraft,
  computeWordDiff,
} from '../utils/promptCompiler';
import { MorbidOraclePanel, PromptAlchemistPanel } from './AlchemistAndOracle';

interface PromptLabChamberProps {
  draft: StudioDraft;
  onChangeDraft: (next: StudioDraft) => void;
  vocabulary: VocabularyEntry[];
  promptHistory: PromptVersion[];
  googleConfig: ProviderConfig;
  initialTab?: 'alchemist' | 'oracle' | 'lexicon' | 'styles' | 'versions';
  onAddVocabulary: (entry: Omit<VocabularyEntry, 'id' | 'createdAt' | 'usageCount'>) => void;
  onDeleteVocabulary: (id: string) => void;
  onToggleFavoriteVocab: (id: string) => void;
  onRecordVocabUse: (id: string) => void;
  onSavePromptVersion: (label: string) => void;
  onDeletePromptVersion: (id: string) => void;
  onGoToStudio: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const CATEGORIES: Array<{ id: VocabCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Lexicon' },
  { id: 'subject', label: 'Subject' },
  { id: 'medium', label: 'Medium' },
  { id: 'lighting', label: 'Lighting' },
  { id: 'atmosphere', label: 'Atmosphere' },
  { id: 'palette', label: 'Palette' },
  { id: 'composition', label: 'Composition' },
  { id: 'era', label: 'Era' },
  { id: 'texture', label: 'Texture' },
  { id: 'negative', label: 'Negative' },
];

export const PromptLabChamber: React.FC<PromptLabChamberProps> = ({
  draft,
  onChangeDraft,
  vocabulary,
  promptHistory,
  googleConfig,
  initialTab = 'alchemist',
  onAddVocabulary,
  onDeleteVocabulary,
  onToggleFavoriteVocab,
  onRecordVocabUse,
  onSavePromptVersion,
  onDeletePromptVersion,
  onGoToStudio,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'alchemist' | 'oracle' | 'lexicon' | 'styles' | 'versions'>(
    initialTab,
  );
  const [categoryFilter, setCategoryFilter] = useState<VocabCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // New custom term form
  const [term, setTerm] = useState('');
  const [termCat, setTermCat] = useState<VocabCategory>('subject');
  const [termWeight, setTermWeight] = useState(1.2);
  const [termIntensity, setTermIntensity] = useState<'subtle' | 'moderate' | 'severe'>('moderate');
  const [termDesc, setTermDesc] = useState('');

  // Prompt versioning diff selection
  const [versionLabel, setVersionLabel] = useState('');
  const [diffBaseId, setDiffBaseId] = useState<string>(promptHistory[1]?.id ?? promptHistory[0]?.id ?? '');
  const [diffTargetId, setDiffTargetId] = useState<string>(promptHistory[0]?.id ?? '');

  const filteredVocab = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vocabulary.filter((v) => {
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (onlyFavorites && !v.favorite) return false;
      if (!q) return true;
      return (
        v.term.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [vocabulary, categoryFilter, search, onlyFavorites]);

  const compiled = useMemo(
    () => compileStudioPrompt(draft.freeformPrompt, draft.tokens, draft.styleBlend),
    [draft.freeformPrompt, draft.tokens, draft.styleBlend],
  );

  const insertVocabEntry = (entry: VocabularyEntry) => {
    onRecordVocabUse(entry.id);
    if (entry.category === 'negative') {
      const nextNeg = draft.negativePrompt
        ? `${draft.negativePrompt}, ${entry.term}`
        : entry.term;
      onChangeDraft({ ...draft, negativePrompt: nextNeg });
      onNotify(`Added "${entry.term}" to negative exclusions.`, 'info');
      return;
    }
    if (draft.tokens.some((t) => t.text.toLowerCase() === entry.term.toLowerCase())) {
      onNotify(`"${entry.term}" is already in your weighted token stack.`, 'info');
      return;
    }
    onChangeDraft({
      ...draft,
      tokens: [
        ...draft.tokens,
        {
          id: `vtok-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          text: entry.term,
          weight: entry.defaultWeight,
          category: entry.category,
          locked: false,
        },
      ],
    });
    onNotify(`Injected (${entry.term}:${entry.defaultWeight.toFixed(2)}) into draft.`, 'success');
  };

  const handleCreateCustomTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    onAddVocabulary({
      term: term.trim(),
      category: termCat,
      defaultWeight: termWeight,
      intensity: termIntensity,
      description: termDesc.trim() || 'Custom atelier lexicon entry.',
      aliases: [],
      favorite: false,
      isCustom: true,
    });
    setTerm('');
    setTermDesc('');
  };

  const toggleStyleBlend = (styleId: string) => {
    const exists = draft.styleBlend.some((s) => s.id === styleId);
    if (exists) {
      onChangeDraft({
        ...draft,
        styleBlend: draft.styleBlend.filter((s) => s.id !== styleId),
      });
    } else {
      const lib = STYLE_BLEND_LIBRARY.find((s) => s.id === styleId);
      if (!lib) return;
      onChangeDraft({
        ...draft,
        styleBlend: [...draft.styleBlend, { ...lib, weight: 60 }],
      });
    }
  };

  const diffBase = promptHistory.find((p) => p.id === diffBaseId);
  const diffTarget = promptHistory.find((p) => p.id === diffTargetId);
  const diffSegments = useMemo(() => {
    if (!diffBase || !diffTarget) return [];
    return computeWordDiff(diffBase.prompt, diffTarget.prompt);
  }, [diffBase, diffTarget]);

  return (
    <div className="stack">
      <div className="row-between wrap">
        <div className="tabs wrap">
          <button
            id="tab-alchemist"
            className={`tab-btn ${subTab === 'alchemist' ? 'active' : ''}`}
            onClick={() => setSubTab('alchemist')}
          >
            <FlaskConical size={14} /> Prompt Alchemist
          </button>
          <button
            id="tab-oracle"
            className={`tab-btn ${subTab === 'oracle' ? 'active' : ''}`}
            onClick={() => setSubTab('oracle')}
          >
            <Sparkles size={14} /> Morbid Oracle (24)
          </button>
          <button
            className={`tab-btn ${subTab === 'lexicon' ? 'active' : ''}`}
            onClick={() => setSubTab('lexicon')}
          >
            <BookOpen size={14} /> Lexicon ({vocabulary.length})
          </button>
          <button
            className={`tab-btn ${subTab === 'styles' ? 'active' : ''}`}
            onClick={() => setSubTab('styles')}
          >
            <Sliders size={14} /> Style Blend ({draft.styleBlend.length})
          </button>
          <button
            className={`tab-btn ${subTab === 'versions' ? 'active' : ''}`}
            onClick={() => setSubTab('versions')}
          >
            <History size={14} /> Diff &amp; History ({promptHistory.length})
          </button>
        </div>

        <div className="row">
          <button
            className="btn btn-sm"
            onClick={() => {
              onChangeDraft(composeSerendipityDraft(vocabulary, draft));
              onNotify('Synthesized a fresh Alchemical prompt.', 'info');
            }}
          >
            <Dices size={14} /> Alchemical Draw
          </button>
          <button className="btn btn-primary btn-sm" onClick={onGoToStudio}>
            Expose in Studio <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Live Draft Ribbon */}
      <section className="panel">
        <div className="panel-body stack-sm">
          <div className="row-between wrap">
            <span className="panel-eyebrow">Active Compiled Directive</span>
            <span className="font-mono muted" style={{ fontSize: 11 }}>
              {draft.tokens.length} tokens · {draft.styleBlend.length} blended styles
            </span>
          </div>
          <div className="compiled-box">{compiled}</div>
        </div>
      </section>

      {subTab === 'alchemist' && (
        <PromptAlchemistPanel
          draft={draft}
          onChangeDraft={onChangeDraft}
          googleConfig={googleConfig}
          onGoToStudio={onGoToStudio}
          onNotify={onNotify}
        />
      )}

      {subTab === 'oracle' && (
        <MorbidOraclePanel
          draft={draft}
          onChangeDraft={onChangeDraft}
          onGoToStudio={onGoToStudio}
          onNotify={onNotify}
        />
      )}

      {subTab === 'lexicon' && (
        <div className="promptlab-layout">
          {/* Lexicon Browser */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Curated & Custom Vocabulary</div>
                <h2 className="panel-title">Lexicon Index</h2>
              </div>
              <button
                className={`btn btn-xs ${onlyFavorites ? 'btn-primary' : ''}`}
                onClick={() => setOnlyFavorites((v) => !v)}
              >
                <Star size={12} /> Favorites
              </button>
            </div>
            <div className="panel-body stack">
              <div className="row wrap">
                <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                  <Search
                    size={14}
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--ink-muted)',
                    }}
                  />
                  <input
                    className="input"
                    style={{ paddingLeft: 32 }}
                    placeholder="Search terms, aliases, pigments, techniques…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="row wrap">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    className={`btn btn-xs ${categoryFilter === c.id ? 'btn-primary' : ''}`}
                    onClick={() => setCategoryFilter(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="stack-sm" style={{ maxHeight: 540, overflowY: 'auto', paddingRight: 4 }}>
                {filteredVocab.map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="row wrap" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13.5 }}>{entry.term}</strong>
                        <span className="badge">{entry.category}</span>
                        <span className="badge badge-brass">{entry.defaultWeight.toFixed(2)}×</span>
                        {entry.isCustom && <span className="badge badge-verdigris">custom</span>}
                      </div>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>
                        {entry.description}
                      </p>
                    </div>
                    <div className="row" style={{ flexShrink: 0 }}>
                      <button
                        className="btn btn-ghost btn-xs"
                        title="Toggle favorite"
                        onClick={() => onToggleFavoriteVocab(entry.id)}
                      >
                        <Star
                          size={13}
                          fill={entry.favorite ? 'var(--accent-brass)' : 'none'}
                          color={entry.favorite ? 'var(--accent-brass)' : 'currentColor'}
                        />
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => insertVocabEntry(entry)}
                      >
                        <Plus size={13} /> Insert
                      </button>
                      {entry.isCustom && (
                        <button
                          className="btn btn-ghost btn-xs"
                          title="Delete custom term"
                          onClick={() => onDeleteVocabulary(entry.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Custom Vocabulary Creator */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Custom Vocabulary Forge</div>
                <h2 className="panel-title">Inscribe New Term</h2>
              </div>
            </div>
            <form className="panel-body stack" onSubmit={handleCreateCustomTerm}>
              <div className="field">
                <label className="field-label" htmlFor="voc-term">
                  Term / Phrase
                </label>
                <input
                  id="voc-term"
                  className="input"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="e.g., silver-gelatin darkroom selenium toning"
                  required
                />
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="voc-cat">
                    Category
                  </label>
                  <select
                    id="voc-cat"
                    className="select"
                    value={termCat}
                    onChange={(e) => setTermCat(e.target.value as VocabCategory)}
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="voc-int">
                    Intensity
                  </label>
                  <select
                    id="voc-int"
                    className="select"
                    value={termIntensity}
                    onChange={(e) =>
                      setTermIntensity(e.target.value as 'subtle' | 'moderate' | 'severe')
                    }
                  >
                    <option value="subtle">Subtle</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label">
                  <span>Default Token Weight</span>
                  <span className="font-mono">{termWeight.toFixed(2)}×</span>
                </label>
                <input
                  type="range"
                  min={0.3}
                  max={1.8}
                  step={0.05}
                  value={termWeight}
                  onChange={(e) => setTermWeight(parseFloat(e.target.value))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="voc-desc">
                  Curatorial Note
                </label>
                <textarea
                  id="voc-desc"
                  className="textarea"
                  rows={3}
                  value={termDesc}
                  onChange={(e) => setTermDesc(e.target.value)}
                  placeholder="When and why to apply this motif or medium…"
                />
              </div>

              <button type="submit" className="btn btn-primary">
                <Plus size={14} /> Save to Custom Vocabulary
              </button>
              <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                Custom entries are exported inside <code>customVocabulary</code> in both Phase II (schemaVersion 2) and Phase III backups.
              </p>
            </form>
          </section>
        </div>
      )}

      {subTab === 'styles' && (
        <div className="promptlab-layout">
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Historical & Fine-Art Movements</div>
                <h2 className="panel-title">Select Styles to Blend</h2>
              </div>
            </div>
            <div className="panel-body grid-2">
              {STYLE_BLEND_LIBRARY.map((st) => {
                const active = draft.styleBlend.some((s) => s.id === st.id);
                return (
                  <button
                    key={st.id}
                    className="panel"
                    style={{
                      padding: 14,
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: active ? 'var(--accent-brass)' : 'var(--border-hairline)',
                      background: active ? 'var(--accent-brass-dim)' : 'var(--bg-canvas)',
                    }}
                    onClick={() => toggleStyleBlend(st.id)}
                  >
                    <div className="row-between">
                      <strong style={{ color: 'var(--ink-primary)' }}>{st.name}</strong>
                      {active && <span className="badge badge-brass">Active</span>}
                    </div>
                    <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>
                      {st.directive}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Active Mixture</div>
                <h2 className="panel-title">Style Blend Proportions</h2>
              </div>
            </div>
            <div className="panel-body stack">
              {draft.styleBlend.length === 0 ? (
                <p className="muted">Choose one or more styles on the left to blend their influence weights.</p>
              ) : (
                draft.styleBlend.map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      padding: 12,
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 5,
                    }}
                  >
                    <div className="row-between">
                      <strong>{entry.name}</strong>
                      <div className="row">
                        <span className="font-mono badge badge-brass">{entry.weight}%</span>
                        <button
                          className="btn btn-ghost btn-xs"
                          onClick={() => toggleStyleBlend(entry.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={entry.weight}
                      style={{ width: '100%', marginTop: 8 }}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          styleBlend: draft.styleBlend.map((s) =>
                            s.id === entry.id ? { ...s, weight: Number(e.target.value) } : s,
                          ),
                        })
                      }
                    />
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {subTab === 'versions' && (
        <div className="promptlab-layout">
          {/* Timeline */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Prompt Revision Ledger</div>
                <h2 className="panel-title">Saved Prompt Snapshots</h2>
              </div>
            </div>
            <div className="panel-body stack">
              <div className="row">
                <input
                  className="input"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="Label this snapshot (e.g., v4 · Stronger copperplate hatching)…"
                />
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    onSavePromptVersion(
                      versionLabel.trim() ||
                        `Snapshot · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                    );
                    setVersionLabel('');
                  }}
                >
                  <GitBranch size={14} /> Commit Snapshot
                </button>
              </div>

              <div className="stack-sm">
                {promptHistory.map((pv) => (
                  <div
                    key={pv.id}
                    style={{
                      padding: 12,
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 5,
                    }}
                  >
                    <div className="row-between">
                      <strong>{pv.label}</strong>
                      <span className="font-mono muted" style={{ fontSize: 11 }}>
                        {new Date(pv.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p
                      className="font-mono muted"
                      style={{ fontSize: 11.5, margin: '6px 0 10px' }}
                    >
                      {pv.prompt}
                    </p>
                    <div className="row wrap">
                      <button
                        className="btn btn-xs"
                        onClick={() => {
                          onChangeDraft({
                            ...draft,
                            freeformPrompt: pv.prompt,
                            negativePrompt: pv.negativePrompt,
                            tokens: structuredClone(pv.tokens),
                            styleBlend: structuredClone(pv.styleBlend),
                          });
                          onNotify(`Restored "${pv.label}" into Studio draft.`, 'success');
                        }}
                      >
                        <RotateCcw size={11} /> Restore to Studio
                      </button>
                      <button
                        className={`btn btn-xs ${diffBaseId === pv.id ? 'btn-primary' : ''}`}
                        onClick={() => setDiffBaseId(pv.id)}
                      >
                        Set Diff A
                      </button>
                      <button
                        className={`btn btn-xs ${diffTargetId === pv.id ? 'btn-primary' : ''}`}
                        onClick={() => setDiffTargetId(pv.id)}
                      >
                        Set Diff B
                      </button>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => onDeletePromptVersion(pv.id)}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Visual Word-Level Diff */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Semantic Revision Comparison</div>
                <h2 className="panel-title">Prompt Diff Inspector</h2>
              </div>
            </div>
            <div className="panel-body stack">
              <div className="grid-2">
                <div className="field">
                  <label className="field-label">Baseline (A)</label>
                  <select
                    className="select"
                    value={diffBaseId}
                    onChange={(e) => setDiffBaseId(e.target.value)}
                  >
                    {promptHistory.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Revision (B)</label>
                  <select
                    className="select"
                    value={diffTargetId}
                    onChange={(e) => setDiffTargetId(e.target.value)}
                  >
                    {promptHistory.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {diffBase && diffTarget ? (
                <div className="diff-box">
                  {diffSegments.map((seg, idx) => (
                    <span
                      key={idx}
                      className={
                        seg.type === 'added'
                          ? 'diff-add'
                          : seg.type === 'removed'
                            ? 'diff-del'
                            : undefined
                      }
                    >
                      {seg.text}{' '}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="muted">Save at least two prompt snapshots to inspect word-level additions and removals.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
