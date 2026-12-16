import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Frame,
  Heart,
  ImagePlus,
  Sparkles,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Artwork, SeriesCollection } from '../types/atelier';
import { computeWordDiff } from '../utils/promptCompiler';

interface LightboxModalProps {
  artwork: Artwork;
  series: SeriesCollection[];
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Artwork>) => void;
  onDelete: (id: string) => void;
  onLoadIntoStudio: (artwork: Artwork, asVariation?: boolean) => void;
  onPromoteToReference: (artwork: Artwork) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  artwork,
  series,
  onClose,
  onUpdate,
  onDelete,
  onLoadIntoStudio,
  onPromoteToReference,
  onNotify,
}) => {
  const [zoom, setZoom] = useState(1);
  const [matFrame, setMatFrame] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [newTag, setNewTag] = useState('');

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      onNotify('Clipboard access blocked.', 'error');
    }
  };

  const downloadImage = () => {
    const a = document.createElement('a');
    a.href = artwork.imageUrl;
    a.download = `${artwork.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-seed-${artwork.seed}.jpg`;
    a.click();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div className="row" style={{ minWidth: 0 }}>
            <span className="badge badge-brass">PLATE INSPECTOR</span>
            <h2 className="panel-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {artwork.title}
            </h2>
          </div>
          <div className="row">
            <button className="btn btn-xs" onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}>
              <ZoomOut size={13} />
            </button>
            <span className="font-mono" style={{ fontSize: 11.5, minWidth: 42, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button className="btn btn-xs" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}>
              <ZoomIn size={13} />
            </button>
            <button
              className={`btn btn-xs ${matFrame ? 'btn-primary' : ''}`}
              onClick={() => setMatFrame((m) => !m)}
            >
              <Frame size={13} /> Mat
            </button>
            <button className="btn btn-xs" onClick={downloadImage}>
              <Download size={13} /> Save Image
            </button>
            <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="lightbox-grid">
          <div className="lightbox-stage">
            <div
              style={{
                padding: matFrame ? 20 : 0,
                background: matFrame ? 'var(--bg-surface)' : 'transparent',
                border: matFrame ? '1px solid var(--border-strong)' : 'none',
                transition: 'transform 160ms ease',
                transform: `scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              <img
                src={artwork.imageUrl}
                alt={artwork.title}
                style={{
                  maxHeight: '72vh',
                  maxWidth: '100%',
                  display: 'block',
                  boxShadow: '0 14px 40px rgba(0,0,0,0.65)',
                }}
              />
            </div>
          </div>

          <div className="lightbox-inspector">
            <div className="field">
              <label className="field-label">Plate Title</label>
              <input
                className="input"
                value={artwork.title}
                onChange={(e) => onUpdate(artwork.id, { title: e.target.value })}
              />
            </div>

            <div className="row-between">
              <div className="row" style={{ gap: 2 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    className="btn btn-ghost btn-xs"
                    onClick={() => onUpdate(artwork.id, { rating: s })}
                  >
                    <Star
                      size={14}
                      fill={s <= artwork.rating ? 'var(--accent-brass)' : 'none'}
                      color={s <= artwork.rating ? 'var(--accent-brass)' : 'var(--ink-muted)'}
                    />
                  </button>
                ))}
              </div>
              <button
                className={`btn btn-xs ${artwork.favorite ? 'btn-danger' : ''}`}
                onClick={() => onUpdate(artwork.id, { favorite: !artwork.favorite })}
              >
                <Heart size={12} fill={artwork.favorite ? 'currentColor' : 'none'} />
                {artwork.favorite ? 'Favorited' : 'Favorite'}
              </button>
            </div>

            <div className="grid-2 font-mono" style={{ fontSize: 11.5 }}>
              <div className="panel" style={{ padding: 8 }}>
                <div className="muted">SEED</div>
                <div className="row-between">
                  <strong>{artwork.seed}</strong>
                  <button
                    className="btn btn-ghost btn-xs"
                    onClick={() => void copyText('seed', String(artwork.seed))}
                  >
                    {copiedField === 'seed' ? <Check size={11} /> : <Copy size={11} />}
                  </button>
                </div>
              </div>
              <div className="panel" style={{ padding: 8 }}>
                <div className="muted">TIER / COST</div>
                <strong>
                  {artwork.tier} · ${artwork.actualCostUsd.toFixed(2)}
                </strong>
              </div>
              <div className="panel" style={{ padding: 8 }}>
                <div className="muted">DIMENSIONS</div>
                <strong>
                  {artwork.width}×{artwork.height} ({artwork.aspectRatio})
                </strong>
              </div>
              <div className="panel" style={{ padding: 8 }}>
                <div className="muted">ENGINE</div>
                <strong>{artwork.provider}</strong>
              </div>
            </div>

            <div className="field">
              <label className="field-label">Exhibition Series</label>
              <select
                className="select"
                value={artwork.seriesId ?? ''}
                onChange={(e) => onUpdate(artwork.id, { seriesId: e.target.value || null })}
              >
                <option value="">Unassigned Study</option>
                {series.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="stack-sm">
              <div className="row-between">
                <span className="field-label">Compiled Prompt</span>
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => void copyText('prompt', artwork.prompt)}
                >
                  {copiedField === 'prompt' ? <Check size={11} /> : <Copy size={11} />} Copy
                </button>
              </div>
              <div className="compiled-box" style={{ maxHeight: 110, overflowY: 'auto' }}>
                {artwork.prompt}
              </div>
            </div>

            {artwork.negativePrompt && (
              <div className="stack-sm">
                <span className="field-label">Negative Exclusions</span>
                <div className="compiled-box" style={{ maxHeight: 74, overflowY: 'auto' }}>
                  {artwork.negativePrompt}
                </div>
              </div>
            )}

            {/* Pigment Palette */}
            {artwork.palette.length > 0 && (
              <div className="stack-sm">
                <span className="field-label">Extracted Pigment Swatches</span>
                <div className="row wrap" style={{ gap: 6 }}>
                  {artwork.palette.map((sw, idx) => (
                    <button
                      key={idx}
                      className="badge"
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        void copyText(`hex-${idx}`, sw.hex);
                        onNotify(`Copied ${sw.name} (${sw.hex})`, 'info');
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 2,
                          background: sw.hex,
                          display: 'inline-block',
                          border: '1px solid rgba(255,255,255,0.2)',
                        }}
                      />
                      {sw.name} {sw.hex}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            <div className="field">
              <span className="field-label">Tags</span>
              <div className="row wrap" style={{ gap: 5 }}>
                {artwork.tags.map((tg) => (
                  <span key={tg} className="badge">
                    #{tg}
                    <button
                      style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
                      onClick={() =>
                        onUpdate(artwork.id, { tags: artwork.tags.filter((x) => x !== tg) })
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  className="input"
                  style={{ width: 110, padding: '3px 7px', fontSize: 11.5 }}
                  placeholder="+ tag"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTag.trim()) {
                      e.preventDefault();
                      const clean = newTag.trim().toLowerCase();
                      if (!artwork.tags.includes(clean)) {
                        onUpdate(artwork.id, { tags: [...artwork.tags, clean] });
                      }
                      setNewTag('');
                    }
                  }}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label">Curatorial Notes</label>
              <textarea
                className="textarea"
                rows={3}
                value={artwork.notes}
                onChange={(e) => onUpdate(artwork.id, { notes: e.target.value })}
                placeholder="Observations on tonal balance, print paper, or iteration adjustments…"
              />
            </div>

            <div className="divider" />

            <div className="row wrap">
              <button
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  onLoadIntoStudio(artwork, true);
                  onClose();
                }}
              >
                <Sparkles size={13} /> Spawn Variation
              </button>
              <button
                className="btn btn-sm"
                onClick={() => {
                  onPromoteToReference(artwork);
                }}
              >
                <ImagePlus size={13} /> To Reference
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  onDelete(artwork.id);
                  onClose();
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CompareModalProps {
  artworkA: Artwork;
  artworkB: Artwork;
  onClose: () => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  artworkA,
  artworkB,
  onClose,
}) => {
  const [mode, setMode] = useState<'curtain' | 'side'>('curtain');
  const [swapped, setSwapped] = useState(false);
  const [splitPct, setSplitPct] = useState(50);

  const left = swapped ? artworkB : artworkA;
  const right = swapped ? artworkA : artworkB;

  const promptDiff = useMemo(
    () => computeWordDiff(left.prompt, right.prompt),
    [left.prompt, right.prompt],
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div className="row">
            <span className="badge badge-brass">A / B COMPARATOR</span>
            <h2 className="panel-title">
              {left.title} vs. {right.title}
            </h2>
          </div>
          <div className="row">
            <div className="tabs">
              <button
                className={`tab-btn ${mode === 'curtain' ? 'active' : ''}`}
                onClick={() => setMode('curtain')}
              >
                Curtain Slider
              </button>
              <button
                className={`tab-btn ${mode === 'side' ? 'active' : ''}`}
                onClick={() => setMode('side')}
              >
                Side-by-Side
              </button>
            </div>
            <button className="btn btn-xs" onClick={() => setSwapped((s) => !s)}>
              <ArrowLeftRight size={13} /> Swap A/B
            </button>
            <button className="btn btn-ghost btn-icon" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="panel-body stack" style={{ overflowY: 'auto' }}>
          {mode === 'curtain' ? (
            <div className="stack-sm">
              <div className="curtain-stage">
                <img src={right.imageUrl} alt={right.title} />
                <img
                  src={left.imageUrl}
                  alt={left.title}
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                />
                <div className="curtain-divider" style={{ left: `${splitPct}%` }} />
                <div className="curtain-handle" style={{ left: `${splitPct}%` }}>
                  A|B
                </div>
                <span
                  className="badge"
                  style={{ position: 'absolute', bottom: 10, left: 10, background: 'rgba(10,8,7,0.84)' }}
                >
                  A · {left.title}
                </span>
                <span
                  className="badge"
                  style={{ position: 'absolute', bottom: 10, right: 10, background: 'rgba(10,8,7,0.84)' }}
                >
                  B · {right.title}
                </span>
              </div>
              <div className="row" style={{ maxWidth: 680, width: '100%', margin: '0 auto' }}>
                <span className="font-mono muted" style={{ fontSize: 11 }}>Plate A</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPct}
                  style={{ flex: 1 }}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                />
                <span className="font-mono muted" style={{ fontSize: 11 }}>Plate B</span>
              </div>
            </div>
          ) : (
            <div className="grid-2">
              {[
                { label: 'Plate A', item: left },
                { label: 'Plate B', item: right },
              ].map(({ label, item }) => (
                <div key={label} className="panel" style={{ padding: 12 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <span className="badge badge-brass">{label}</span>
                    <span className="font-mono muted" style={{ fontSize: 11 }}>
                      SEED {item.seed} · {item.tier}
                    </span>
                  </div>
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{ width: '100%', maxHeight: 420, objectFit: 'contain', background: 'var(--mat-bg)' }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Technical Parameter Comparison */}
          <table className="atelier-table font-mono" style={{ fontSize: 12 }}>
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Plate A ({left.title})</th>
                <th>Plate B ({right.title})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="muted">Provider / Model</td>
                <td>{left.provider} · {left.model}</td>
                <td>{right.provider} · {right.model}</td>
              </tr>
              <tr>
                <td className="muted">Tier & Cost</td>
                <td>{left.tier} (${left.actualCostUsd.toFixed(2)})</td>
                <td>{right.tier} (${right.actualCostUsd.toFixed(2)})</td>
              </tr>
              <tr>
                <td className="muted">Seed & Dimensions</td>
                <td>{left.seed} · {left.width}×{left.height} ({left.aspectRatio})</td>
                <td>{right.seed} · {right.width}×{right.height} ({right.aspectRatio})</td>
              </tr>
            </tbody>
          </table>

          <div className="stack-sm">
            <span className="field-label">Prompt Delta (Plate A → Plate B)</span>
            <div className="diff-box">
              {promptDiff.map((seg, i) => (
                <span
                  key={i}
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
          </div>
        </div>
      </div>
    </div>
  );
};
