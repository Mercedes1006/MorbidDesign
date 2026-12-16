import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Dices,
  FlaskConical,
  Lock,
  RefreshCw,
  RotateCw,
  Sparkles,
  Unlock,
  Wand2,
} from 'lucide-react';
import type { ProviderConfig, StudioDraft } from '../types/atelier';
import { STYLE_BLEND_LIBRARY } from '../data/seedData';
import {
  MORBID_ORACLE_DECK,
  compileSpreadToTokens,
  drawOracleSpread,
  type DrawnOracleCard,
  type OracleCard,
} from '../data/oracleDeck';
import {
  ALCHEMICAL_SCHOOLS,
  analyzePromptHealth,
  transmuteIdeaOffline,
  transmuteIdeaWithGemini,
  type AlchemicalSchoolId,
  type MacabreIntensity,
} from '../utils/promptAlchemist';

const IDEA_STARTERS = [
  'a Victorian plague doctor examining glowing pale fungi in a flooded abbey library',
  'a silver reliquary hand holding wilted black hellebore blossoms under moonlight',
  'an antique brass dissecting table with pressed luna moths and wax-sealed scrolls',
  'a lone raven perched atop a fractured marble angel in freezing cathedral fog',
];

const OracleSigil: React.FC<{ sigil: OracleCard['sigil']; reversed?: boolean }> = ({
  sigil,
  reversed,
}) => {
  const style: React.CSSProperties = {
    transform: reversed ? 'rotate(180deg)' : undefined,
    transition: 'transform 260ms ease',
  };

  return (
    <svg
      viewBox="0 0 80 80"
      width={68}
      height={68}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="34" strokeOpacity="0.24" />
      <circle cx="40" cy="40" r="28" strokeOpacity="0.4" strokeDasharray="2 3" />
      {sigil === 'moth' && (
        <>
          <path d="M40 24 L40 56" />
          <path d="M40 34 C28 18, 12 24, 16 40 C22 44, 32 42, 40 42" />
          <path d="M40 34 C52 18, 68 24, 64 40 C58 44, 48 42, 40 42" />
          <path d="M40 42 C30 44, 22 56, 30 58 C36 58, 38 50, 40 48" />
          <path d="M40 42 C50 44, 58 56, 50 58 C44 58, 42 50, 40 48" />
          <circle cx="27" cy="34" r="3" />
          <circle cx="53" cy="34" r="3" />
        </>
      )}
      {sigil === 'skull' && (
        <>
          <path d="M24 38 C24 24, 56 24, 56 38 C56 46, 51 50, 49 54 L49 60 L31 60 L31 54 C29 50, 24 46, 24 38 Z" />
          <circle cx="33" cy="40" r="4.5" />
          <circle cx="47" cy="40" r="4.5" />
          <path d="M40 45 L38 50 L42 50 Z" />
          <path d="M35 55 L35 60 M40 55 L40 60 M45 55 L45 60" />
        </>
      )}
      {sigil === 'astrolabe' && (
        <>
          <circle cx="40" cy="40" r="20" />
          <circle cx="44" cy="36" r="12" />
          <path d="M16 40 L64 40 M40 16 L40 64 M24 56 L56 24" />
          <circle cx="40" cy="40" r="3.5" fill="currentColor" />
        </>
      )}
      {sigil === 'flame' && (
        <>
          <path d="M40 18 C48 30, 52 38, 48 48 C46 53, 34 53, 32 48 C28 38, 32 30, 40 18 Z" />
          <path d="M40 31 C44 37, 44 43, 40 47 C36 43, 36 37, 40 31 Z" />
          <path d="M28 58 L52 58 M34 58 L34 52 M46 58 L46 52" />
        </>
      )}
      {sigil === 'eclipse' && (
        <>
          <circle cx="37" cy="40" r="16" />
          <path d="M43 25 A16 16 0 1 0 43 55 A12 12 0 1 1 43 25 Z" fill="currentColor" fillOpacity="0.22" />
          <path d="M40 14 L40 19 M40 61 L40 66 M14 40 L19 40 M61 40 L66 40" />
        </>
      )}
      {sigil === 'arch' && (
        <>
          <path d="M24 60 L24 38 C24 26, 33 20, 40 16 C47 20, 56 26, 56 38 L56 60" />
          <path d="M30 60 L30 40 C30 31, 35 26, 40 23 C45 26, 50 31, 50 40 L50 60" />
          <circle cx="40" cy="36" r="5" />
          <path d="M20 60 L60 60" />
        </>
      )}
      {sigil === 'blade' && (
        <>
          <path d="M40 15 L45 48 L40 54 L35 48 Z" />
          <path d="M40 15 L40 54" />
          <path d="M29 50 L51 50 M40 54 L40 64 M36 64 L44 64" />
        </>
      )}
      {sigil === 'flower' && (
        <>
          <circle cx="40" cy="36" r="6" />
          <path d="M40 30 C34 18, 46 18, 40 30" />
          <path d="M46 36 C58 30, 58 42, 46 36" />
          <path d="M34 36 C22 30, 22 42, 34 36" />
          <path d="M44 41 C54 50, 44 56, 40 42" />
          <path d="M36 41 C26 50, 36 56, 40 42" />
          <path d="M40 42 L40 64 M40 54 L30 50 M40 57 L50 53" />
        </>
      )}
      {sigil === 'eye' && (
        <>
          <path d="M16 40 C24 26, 56 26, 64 40 C56 54, 24 54, 16 40 Z" />
          <circle cx="40" cy="40" r="9" />
          <circle cx="40" cy="40" r="3" fill="currentColor" />
          <path d="M40 17 L40 23 M40 57 L40 63" />
        </>
      )}
      {sigil === 'hourglass' && (
        <>
          <path d="M26 20 L54 20 M26 60 L54 60" />
          <path d="M29 20 C29 33, 38 36, 40 40 C42 36, 51 33, 51 20" />
          <path d="M29 60 C29 47, 38 44, 40 40 C42 44, 51 47, 51 60" />
          <path d="M34 55 L46 55" />
        </>
      )}
      {sigil === 'key' && (
        <>
          <circle cx="40" cy="27" r="9" />
          <circle cx="40" cy="27" r="4" />
          <path d="M40 36 L40 63 M40 52 L49 52 M40 58 L47 58" />
        </>
      )}
      {sigil === 'chalice' && (
        <>
          <path d="M26 22 L54 22 C52 38, 46 43, 40 43 C34 43, 28 38, 26 22 Z" />
          <path d="M40 43 L40 58 M30 58 L50 58" />
          <path d="M35 16 C36 12, 44 12, 45 16" />
        </>
      )}
    </svg>
  );
};

interface PromptAlchemistPanelProps {
  draft: StudioDraft;
  onChangeDraft: (next: StudioDraft) => void;
  googleConfig: ProviderConfig;
  onGoToStudio: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const PromptAlchemistPanel: React.FC<PromptAlchemistPanelProps> = ({
  draft,
  onChangeDraft,
  googleConfig,
  onGoToStudio,
  onNotify,
}) => {
  const [idea, setIdea] = useState('');
  const [schoolId, setSchoolId] = useState<AlchemicalSchoolId>('flemish-chiaroscuro');
  const [intensity, setIntensity] = useState<MacabreIntensity>('dramatic');
  const [distilling, setDistilling] = useState(false);

  const health = useMemo(() => analyzePromptHealth(draft), [draft]);

  const handleOfflineTransmute = () => {
    const next = transmuteIdeaOffline(idea, schoolId, intensity, draft);
    onChangeDraft(next);
    onNotify('Transmuted concept into weighted Morbid Atelier prompt.', 'success');
  };

  const handleGeminiTransmute = async () => {
    if (!idea.trim()) {
      onNotify('Enter a rough concept first so Gemini can distill it.', 'error');
      return;
    }
    setDistilling(true);
    try {
      const res = await transmuteIdeaWithGemini(
        idea,
        schoolId,
        intensity,
        draft,
        googleConfig,
      );
      if (res.ok && res.draft) {
        onChangeDraft(res.draft);
        onNotify('Gemini 2.5 distilled your concept into weighted archival tokens.', 'success');
      } else {
        onNotify(res.error ?? 'Gemini distillation unavailable.', 'error');
      }
    } finally {
      setDistilling(false);
    }
  };

  const scoreTone =
    health.score >= 80
      ? 'var(--accent-verdigris)'
      : health.score >= 55
        ? 'var(--accent-brass)'
        : 'var(--accent-oxblood)';

  return (
    <div className="promptlab-layout">
      {/* Left: Idea Transmuter */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">Concept Transmutation</div>
            <h2 className="panel-title">
              <FlaskConical size={16} /> The Prompt Alchemist
            </h2>
          </div>
          <span className="badge badge-verdigris">Instant Offline + Gemini</span>
        </div>

        <div className="panel-body stack">
          <div className="field">
            <label className="field-label" htmlFor="alchemist-idea">
              <span>Rough Concept or Scene Idea</span>
              <span className="muted">Plain English → Weighted Plate</span>
            </label>
            <textarea
              id="alchemist-idea"
              className="textarea"
              rows={3}
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="e.g., a cracked porcelain mask resting beside dried black roses on a wet slate altar…"
            />
            <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
              {IDEA_STARTERS.map((starter, idx) => (
                <button
                  key={idx}
                  className="btn btn-ghost btn-xs"
                  style={{ border: '1px solid var(--border-hairline)' }}
                  onClick={() => setIdea(starter)}
                >
                  Idea {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Alchemical School</span>
            <div className="grid-2" style={{ gap: 10 }}>
              {ALCHEMICAL_SCHOOLS.map((school) => {
                const active = school.id === schoolId;
                return (
                  <button
                    key={school.id}
                    type="button"
                    className="panel"
                    style={{
                      padding: '10px 12px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: active ? 'var(--accent-brass)' : 'var(--border-hairline)',
                      background: active ? 'var(--accent-brass-dim)' : 'var(--bg-canvas)',
                    }}
                    onClick={() => setSchoolId(school.id)}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--ink-primary)' }}>
                      {school.name}
                    </div>
                    <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>
                      {school.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Macabre Intensity</span>
            <div className="row wrap">
              {(
                [
                  ['subtle', 'Subtle Elegy'],
                  ['dramatic', 'Chiaroscuro Drama'],
                  ['visceral', 'Visceral Gothic'],
                ] as const
              ).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  className={`btn btn-sm ${intensity === lvl ? 'btn-primary' : ''}`}
                  onClick={() => setIntensity(lvl)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="divider" />

          <div className="row wrap">
            <button
              id="alchemist-transmute-btn"
              className="btn btn-primary"
              onClick={handleOfflineTransmute}
            >
              <Wand2 size={14} /> Transmute Offline ($0.00)
            </button>
            <button
              className="btn"
              disabled={distilling}
              onClick={() => void handleGeminiTransmute()}
              title="Uses your connected Google AI Studio key with gemini-2.5-flash"
            >
              <Sparkles size={14} />
              {distilling ? 'Distilling via Gemini…' : 'Distill with Gemini 2.5'}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onGoToStudio}>
              Open in Studio <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* Right: Live Prompt Diagnostic & Conflict Detector */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">Real-Time Composition Audit</div>
            <h2 className="panel-title">Prompt Critique &amp; Conflict Detector</h2>
          </div>
          <div className="font-mono" style={{ fontSize: 22, fontWeight: 600, color: scoreTone }}>
            {health.score}
            <span className="muted" style={{ fontSize: 12 }}>/100</span>
          </div>
        </div>

        <div className="panel-body stack">
          <div className="meter-track" style={{ height: 8 }}>
            <div
              className={`meter-fill ${
                health.score >= 80 ? 'verdigris' : health.score < 55 ? 'oxblood' : ''
              }`}
              style={{ width: `${health.score}%` }}
            />
          </div>

          {/* 6 Pillar Coverage */}
          <div className="stack-sm">
            <span className="field-label">Six Darkroom Pillars</span>
            <div className="row wrap" style={{ gap: 6 }}>
              {health.pillars.map((p) => (
                <span
                  key={p.key}
                  className={`badge ${p.covered ? 'badge-verdigris' : 'badge-oxblood'}`}
                >
                  {p.covered ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                  {p.label}
                </span>
              ))}
            </div>
          </div>

          <div className="divider" />

          {/* Diagnostics & One-Click Auto-Fixes */}
          {health.diagnostics.length === 0 ? (
            <div
              style={{
                padding: 16,
                borderRadius: 6,
                background: 'var(--accent-verdigris-dim)',
                border: '1px solid rgba(77, 184, 156, 0.35)',
              }}
            >
              <div className="row" style={{ color: 'var(--accent-verdigris)', fontWeight: 600 }}>
                <CheckCircle2 size={16} /> Balanced Archival Formulation
              </div>
              <p className="secondary" style={{ margin: '6px 0 0', fontSize: 12.5 }}>
                All six artistic pillars are anchored, token weights are healthy, and zero lighting or medium clashes were detected. Ready to expose.
              </p>
            </div>
          ) : (
            <div className="stack-sm">
              <span className="field-label">
                Findings &amp; Auto-Fixes ({health.diagnostics.length})
              </span>
              {health.diagnostics.map((diag) => (
                <div
                  key={diag.id}
                  style={{
                    padding: 12,
                    borderRadius: 6,
                    background: 'var(--bg-canvas)',
                    border: `1px solid ${
                      diag.severity === 'conflict'
                        ? 'rgba(224, 72, 90, 0.45)'
                        : diag.severity === 'warning'
                          ? 'var(--border-accent)'
                          : 'var(--border-hairline)'
                    }`,
                  }}
                >
                  <div className="row-between" style={{ alignItems: 'flex-start' }}>
                    <div className="row" style={{ gap: 7 }}>
                      {diag.severity === 'conflict' ? (
                        <AlertOctagon size={14} color="var(--accent-oxblood)" />
                      ) : (
                        <AlertTriangle size={14} color="var(--accent-brass)" />
                      )}
                      <strong style={{ fontSize: 13 }}>{diag.title}</strong>
                    </div>
                    {diag.applyFix && diag.fixLabel && (
                      <button
                        className="btn btn-xs btn-primary"
                        onClick={() => {
                          onChangeDraft(diag.applyFix!(draft));
                          onNotify(`Applied fix: ${diag.fixLabel}`, 'success');
                        }}
                      >
                        {diag.fixLabel}
                      </button>
                    )}
                  </div>
                  <p className="muted" style={{ margin: '5px 0 0', fontSize: 12 }}>
                    {diag.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

interface MorbidOraclePanelProps {
  draft: StudioDraft;
  onChangeDraft: (next: StudioDraft) => void;
  onGoToStudio: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const MorbidOraclePanel: React.FC<MorbidOraclePanelProps> = ({
  draft,
  onChangeDraft,
  onGoToStudio,
  onNotify,
}) => {
  const [spread, setSpread] = useState<DrawnOracleCard[]>(() => drawOracleSpread());
  const [viewArchive, setViewArchive] = useState(false);

  const handleRedraw = () => {
    setSpread((prev) => drawOracleSpread(prev));
    onNotify('Drew fresh cards from the Morbid Oracle deck.', 'info');
  };

  const toggleLock = (slot: DrawnOracleCard['slot']) => {
    setSpread((prev) =>
      prev.map((d) => (d.slot === slot ? { ...d, locked: !d.locked } : d)),
    );
  };

  const toggleReversed = (slot: DrawnOracleCard['slot']) => {
    setSpread((prev) =>
      prev.map((d) => (d.slot === slot ? { ...d, reversed: !d.reversed } : d)),
    );
  };

  const handleConjureIntoStudio = () => {
    const compiled = compileSpreadToTokens(spread, STYLE_BLEND_LIBRARY);
    onChangeDraft({
      ...draft,
      title: compiled.title,
      freeformPrompt:
        'museum-grade dark-art composition conjured from the Morbid Oracle, rich tonal depth, intricate archival surface',
      tokens: compiled.tokens,
      styleBlend: compiled.styleBlend.length > 0 ? compiled.styleBlend : draft.styleBlend,
      tags: Array.from(new Set([...draft.tags, ...compiled.tags])),
      seed: draft.seedLocked
        ? draft.seed
        : Math.floor(100000 + Math.random() * 899999),
    });
    onNotify(`Conjured "${compiled.title}" into Darkroom Studio.`, 'success');
    onGoToStudio();
  };

  const injectSingleCard = (card: OracleCard, reversed = false) => {
    const tok = reversed ? card.reversedToken : card.uprightToken;
    onChangeDraft({
      ...draft,
      tokens: [
        ...draft.tokens,
        {
          id: `ora-single-${Date.now()}`,
          text: tok.text,
          weight: tok.weight,
          category: tok.category,
          locked: false,
        },
      ],
    });
    onNotify(`Added "${card.name}" (${reversed ? 'Reversed' : 'Upright'}) to Studio tokens.`, 'success');
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">24-Card Darkroom Arcana</div>
            <h2 className="panel-title">The Morbid Oracle — Alchemical Triad Spread</h2>
          </div>
          <div className="row wrap">
            <button
              className={`btn btn-sm ${viewArchive ? 'btn-primary' : ''}`}
              onClick={() => setViewArchive((v) => !v)}
            >
              {viewArchive ? 'Back to 3-Card Spread' : `Browse All ${MORBID_ORACLE_DECK.length} Cards`}
            </button>
            {!viewArchive && (
              <>
                <button id="oracle-draw-btn" className="btn btn-sm" onClick={handleRedraw}>
                  <Dices size={14} /> Draw Spread
                </button>
                <button
                  id="oracle-conjure-btn"
                  className="btn btn-primary btn-sm"
                  onClick={handleConjureIntoStudio}
                >
                  <Sparkles size={14} /> Conjure into Studio <ArrowRight size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="panel-body">
          {!viewArchive ? (
            <div className="oracle-spread-grid">
              {spread.map((item) => {
                const tok = item.reversed ? item.card.reversedToken : item.card.uprightToken;
                const meaning = item.reversed
                  ? item.card.reversedMeaning
                  : item.card.uprightMeaning;
                return (
                  <article
                    key={item.slot}
                    className={`oracle-card ${item.reversed ? 'reversed' : ''} ${
                      item.locked ? 'locked' : ''
                    }`}
                  >
                    <div className="row-between">
                      <span className="font-mono muted" style={{ fontSize: 10 }}>
                        {item.slotTitle}
                      </span>
                      <div className="row" style={{ gap: 4 }}>
                        <button
                          className="btn btn-ghost btn-xs"
                          title="Flip Upright / Reversed"
                          onClick={() => toggleReversed(item.slot)}
                        >
                          <RotateCw size={12} />
                        </button>
                        <button
                          className={`btn btn-xs ${item.locked ? 'btn-primary' : 'btn-ghost'}`}
                          title={item.locked ? 'Unlock card' : 'Lock card for next draw'}
                          onClick={() => toggleLock(item.slot)}
                        >
                          {item.locked ? <Lock size={11} /> : <Unlock size={11} />}
                        </button>
                      </div>
                    </div>

                    <div className="oracle-sigil-stage">
                      <div className="oracle-numeral">{item.card.numeral}</div>
                      <OracleSigil sigil={item.card.sigil} reversed={item.reversed} />
                      <span
                        className={`badge ${item.reversed ? 'badge-oxblood' : 'badge-brass'}`}
                        style={{ marginTop: 8 }}
                      >
                        {item.reversed ? 'REVERSED' : 'UPRIGHT'} · {item.card.suitLabel}
                      </span>
                    </div>

                    <div className="stack-sm">
                      <h3 className="oracle-card-name">{item.card.name}</h3>
                      <p className="secondary" style={{ margin: 0, fontSize: 12.5 }}>
                        {meaning}
                      </p>
                      <div className="compiled-box" style={{ fontSize: 11, padding: '8px 10px' }}>
                        ({tok.text}:{tok.weight.toFixed(2)})
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid-3">
              {MORBID_ORACLE_DECK.map((card) => (
                <article key={card.id} className="oracle-card compact">
                  <div className="row-between">
                    <span className="badge">{card.numeral} · {card.suitLabel}</span>
                    <button
                      className="btn btn-xs"
                      onClick={() => injectSingleCard(card, false)}
                    >
                      + Upright
                    </button>
                  </div>
                  <div className="row" style={{ marginTop: 8 }}>
                    <div style={{ color: 'var(--accent-oxblood)', flexShrink: 0 }}>
                      <OracleSigil sigil={card.sigil} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ fontSize: 18 }}>{card.name}</h4>
                      <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>
                        {card.uprightMeaning}
                      </p>
                    </div>
                  </div>
                  <div className="row-between" style={{ marginTop: 8 }}>
                    <span className="font-mono muted" style={{ fontSize: 10.5 }}>
                      #{card.tag}
                    </span>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => injectSingleCard(card, true)}
                    >
                      <RefreshCw size={10} /> + Reversed
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
