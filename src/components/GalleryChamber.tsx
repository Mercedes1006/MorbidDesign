import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Eye,
  Frame,
  GitCompare,
  Grid,
  Heart,
  ImagePlus,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Square,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  Artwork,
  ProviderId,
  QualityTier,
  SeriesCollection,
  UiPreferences,
} from '../types/atelier';
import { generateContactSheetPng } from '../utils/contactSheet';

interface GalleryChamberProps {
  artworks: Artwork[];
  series: SeriesCollection[];
  uiPreferences: UiPreferences;
  onUpdateUiPreferences: (patch: Partial<UiPreferences>) => void;
  onInspectArtwork: (artwork: Artwork) => void;
  onCompareArtworks: (a: Artwork, b: Artwork) => void;
  onUpdateArtwork: (id: string, patch: Partial<Artwork>) => void;
  onDeleteArtworks: (ids: string[]) => void;
  onBatchAssignSeries: (ids: string[], seriesId: string | null) => void;
  onBatchAddTag: (ids: string[], tag: string) => void;
  onLoadIntoStudio: (artwork: Artwork, asVariation?: boolean) => void;
  onPromoteToReference: (artwork: Artwork) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const GalleryChamber: React.FC<GalleryChamberProps> = ({
  artworks,
  series,
  uiPreferences,
  onUpdateUiPreferences,
  onInspectArtwork,
  onCompareArtworks,
  onUpdateArtwork,
  onDeleteArtworks,
  onBatchAssignSeries,
  onBatchAddTag,
  onLoadIntoStudio,
  onPromoteToReference,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [seriesFilter, setSeriesFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState<QualityTier | 'all'>('all');
  const [providerFilter, setProviderFilter] = useState<ProviderId | 'all'>('all');
  const [minRating, setMinRating] = useState(0);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchTagInput, setBatchTagInput] = useState('');
  const [exportingSheet, setExportingSheet] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((a) => {
      if (onlyFavorites && !a.favorite) return false;
      if (minRating > 0 && a.rating < minRating) return false;
      if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
      if (providerFilter !== 'all' && a.provider !== providerFilter) return false;
      if (seriesFilter === 'unassigned' && a.seriesId) return false;
      if (seriesFilter !== 'all' && seriesFilter !== 'unassigned' && a.seriesId !== seriesFilter)
        return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.prompt.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q)) ||
        String(a.seed).includes(q)
      );
    });
  }, [artworks, search, seriesFilter, tierFilter, providerFilter, minRating, onlyFavorites]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectedArtworks = useMemo(
    () => artworks.filter((a) => selectedIds.includes(a.id)),
    [artworks, selectedIds],
  );

  const handleExportContactSheet = async () => {
    const targets = selectedArtworks.length > 0 ? selectedArtworks : filtered;
    if (targets.length === 0) {
      onNotify('No plates available to export.', 'error');
      return;
    }
    setExportingSheet(true);
    try {
      const dataUrl = await generateContactSheetPng(
        selectedArtworks.length > 0 ? 'Selected Curatorial Proofs' : 'The Morbid Atelier Archive',
        `${targets.length} archival plates · Filtered Gallery Proof`,
        targets.slice(0, 12),
      );
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `morbid-atelier-contact-sheet-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      onNotify(`Exported PNG contact sheet (${Math.min(12, targets.length)} plates).`, 'success');
    } finally {
      setExportingSheet(false);
    }
  };

  return (
    <div className="stack">
      {/* Filter & View Bar */}
      <section className="panel">
        <div className="panel-body stack-sm">
          <div className="row-between wrap">
            <div className="row wrap" style={{ flex: 1 }}>
              <div style={{ position: 'relative', minWidth: 230, flex: '1 1 240px' }}>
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
                  placeholder="Search titles, prompts, seeds, tags…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="select"
                style={{ width: 175 }}
                value={seriesFilter}
                onChange={(e) => setSeriesFilter(e.target.value)}
              >
                <option value="all">All Series</option>
                <option value="unassigned">Unassigned</option>
                {series.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>

              <select
                className="select"
                style={{ width: 140 }}
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value as QualityTier | 'all')}
              >
                <option value="all">All Tiers</option>
                <option value="economy">Economy</option>
                <option value="balanced">Balanced</option>
                <option value="masterpiece">Masterpiece</option>
              </select>

              <select
                className="select"
                style={{ width: 150 }}
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value as ProviderId | 'all')}
              >
                <option value="all">All Providers</option>
                <option value="atelier-darkroom">Darkroom Offline</option>
                <option value="google-imagen">Google Imagen</option>
                <option value="openai-images">OpenAI</option>
                <option value="replicate-flux">Replicate</option>
                <option value="local-sd">Local SD</option>
              </select>

              <select
                className="select"
                style={{ width: 120 }}
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
              >
                <option value={0}>Any Rating</option>
                <option value={3}>3+ Stars</option>
                <option value={4}>4+ Stars</option>
                <option value={5}>5 Stars</option>
              </select>

              <button
                className={`btn btn-sm ${onlyFavorites ? 'btn-primary' : ''}`}
                onClick={() => setOnlyFavorites((v) => !v)}
              >
                <Heart size={13} /> Favorites
              </button>
            </div>

            <div className="row">
              <button
                className={`btn btn-sm ${uiPreferences.showMatFrame ? 'btn-primary' : ''}`}
                title="Toggle archival mat framing"
                onClick={() =>
                  onUpdateUiPreferences({ showMatFrame: !uiPreferences.showMatFrame })
                }
              >
                <Frame size={13} /> Mat
              </button>
              <div className="tabs">
                <button
                  className={`tab-btn ${uiPreferences.galleryView === 'grid' ? 'active' : ''}`}
                  onClick={() => onUpdateUiPreferences({ galleryView: 'grid' })}
                  title="Uniform Archival Grid"
                >
                  <Grid size={13} />
                </button>
                <button
                  className={`tab-btn ${uiPreferences.galleryView === 'masonry' ? 'active' : ''}`}
                  onClick={() => onUpdateUiPreferences({ galleryView: 'masonry' })}
                  title="Natural Aspect Masonry"
                >
                  <LayoutGrid size={13} />
                </button>
                <button
                  className={`tab-btn ${uiPreferences.galleryView === 'list' ? 'active' : ''}`}
                  onClick={() => onUpdateUiPreferences({ galleryView: 'list' })}
                  title="Archival Catalog Table"
                >
                  <List size={13} />
                </button>
              </div>
              <button
                className="btn btn-sm"
                disabled={exportingSheet}
                onClick={() => void handleExportContactSheet()}
              >
                <Download size={13} /> Contact Sheet
              </button>
            </div>
          </div>

          {/* Bulk Operations Ribbon */}
          {selectedIds.length > 0 && (
            <div
              className="row-between wrap"
              style={{
                padding: '9px 12px',
                background: 'var(--accent-brass-dim)',
                border: '1px solid var(--border-accent)',
                borderRadius: 5,
              }}
            >
              <div className="row wrap">
                <strong className="font-mono" style={{ fontSize: 12 }}>
                  {selectedIds.length} SELECTED
                </strong>
                {selectedArtworks.length === 2 && (
                  <button
                    className="btn btn-primary btn-xs"
                    onClick={() => onCompareArtworks(selectedArtworks[0], selectedArtworks[1])}
                  >
                    <GitCompare size={12} /> A/B Compare These 2
                  </button>
                )}
                <select
                  className="select"
                  style={{ width: 170, padding: '4px 8px', fontSize: 12 }}
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value === '') return;
                    onBatchAssignSeries(
                      selectedIds,
                      e.target.value === '__none__' ? null : e.target.value,
                    );
                    e.target.value = '';
                  }}
                >
                  <option value="">Assign to Series…</option>
                  <option value="__none__">Unassign</option>
                  {series.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <div className="row" style={{ gap: 5 }}>
                  <input
                    className="input"
                    style={{ width: 120, padding: '4px 8px', fontSize: 12 }}
                    placeholder="Add tag…"
                    value={batchTagInput}
                    onChange={(e) => setBatchTagInput(e.target.value)}
                  />
                  <button
                    className="btn btn-xs"
                    onClick={() => {
                      if (!batchTagInput.trim()) return;
                      onBatchAddTag(selectedIds, batchTagInput.trim().toLowerCase());
                      setBatchTagInput('');
                    }}
                  >
                    <Tag size={11} /> Tag
                  </button>
                </div>
              </div>
              <div className="row">
                <button
                  className="btn btn-danger btn-xs"
                  onClick={() => {
                    onDeleteArtworks(selectedIds);
                    setSelectedIds([]);
                  }}
                >
                  <Trash2 size={12} /> Delete ({selectedIds.length})
                </button>
                <button className="btn btn-ghost btn-xs" onClick={() => setSelectedIds([])}>
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Gallery Empty State */}
      {filtered.length === 0 ? (
        <section className="panel">
          <div className="panel-body" style={{ textAlign: 'center', padding: 48 }}>
            <h3 style={{ fontSize: 24 }}>No Archival Plates Match</h3>
            <p className="muted">
              Adjust your filters above or expose a fresh plate in the Darkroom Studio.
            </p>
          </div>
        </section>
      ) : uiPreferences.galleryView === 'list' ? (
        <section className="panel">
          <table className="atelier-table">
            <thead>
              <tr>
                <th style={{ width: 32 }} />
                <th>Plate</th>
                <th>Prompt Excerpt</th>
                <th>Specs</th>
                <th>Rating</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((art) => {
                const isSel = selectedIds.includes(art.id);
                return (
                  <tr key={art.id}>
                    <td>
                      <button className="btn btn-ghost btn-xs" onClick={() => toggleSelect(art.id)}>
                        {isSel ? <CheckSquare size={14} /> : <Square size={14} />}
                      </button>
                    </td>
                    <td>
                      <div className="row">
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          style={{
                            width: 48,
                            height: 60,
                            objectFit: 'cover',
                            borderRadius: 3,
                            cursor: 'pointer',
                          }}
                          onClick={() => onInspectArtwork(art)}
                        />
                        <div>
                          <div style={{ fontWeight: 600 }}>{art.title}</div>
                          <div className="font-mono muted" style={{ fontSize: 11 }}>
                            {new Date(art.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ maxWidth: 340 }}>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {art.prompt.slice(0, 120)}…
                      </div>
                    </td>
                    <td className="font-mono" style={{ fontSize: 11.5 }}>
                      <div>SEED {art.seed}</div>
                      <div className="muted">
                        {art.tier} · {art.aspectRatio}
                      </div>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 2 }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            className="btn btn-ghost btn-xs"
                            style={{ padding: 2 }}
                            onClick={() => onUpdateArtwork(art.id, { rating: star })}
                          >
                            <Star
                              size={12}
                              fill={star <= art.rating ? 'var(--accent-brass)' : 'none'}
                              color={
                                star <= art.rating ? 'var(--accent-brass)' : 'var(--ink-muted)'
                              }
                            />
                          </button>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="row">
                        <button className="btn btn-xs" onClick={() => onInspectArtwork(art)}>
                          <Eye size={12} />
                        </button>
                        <button
                          className="btn btn-xs"
                          onClick={() => onLoadIntoStudio(art, true)}
                          title="Spawn Variation"
                        >
                          <Sparkles size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : (
        <div
          className={
            uiPreferences.galleryView === 'masonry' ? 'gallery-masonry' : 'gallery-grid'
          }
        >
          {filtered.map((art) => {
            const isSel = selectedIds.includes(art.id);
            return (
              <article key={art.id} className={`plate-card ${isSel ? 'selected' : ''}`}>
                <div
                  className={`plate-frame ${uiPreferences.showMatFrame ? 'matted' : ''} ${
                    uiPreferences.galleryView === 'grid' ? 'aspect-uniform' : ''
                  }`}
                  onClick={() => onInspectArtwork(art)}
                >
                  <img src={art.imageUrl} alt={art.title} loading="lazy" />

                  <button
                    className="btn btn-xs plate-checkbox"
                    style={{ background: 'rgba(12,10,9,0.78)' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSelect(art.id);
                    }}
                    title="Select for batch action or A/B compare"
                  >
                    {isSel ? <CheckSquare size={13} color="var(--accent-brass)" /> : <Square size={13} />}
                  </button>

                  <div
                    className="plate-overlay-actions"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className="btn btn-xs"
                      style={{ background: 'rgba(12,10,9,0.82)' }}
                      title="Toggle favorite"
                      onClick={() => onUpdateArtwork(art.id, { favorite: !art.favorite })}
                    >
                      <Heart
                        size={12}
                        fill={art.favorite ? 'var(--accent-oxblood)' : 'none'}
                        color={art.favorite ? 'var(--accent-oxblood)' : 'var(--ink-primary)'}
                      />
                    </button>
                    <button
                      className="btn btn-xs"
                      style={{ background: 'rgba(12,10,9,0.82)' }}
                      title="Promote to Reference Moodboard"
                      onClick={() => onPromoteToReference(art)}
                    >
                      <ImagePlus size={12} />
                    </button>
                    <button
                      className="btn btn-xs"
                      style={{ background: 'rgba(12,10,9,0.82)' }}
                      title="Spawn variation in Studio"
                      onClick={() => onLoadIntoStudio(art, true)}
                    >
                      <Sparkles size={12} />
                    </button>
                  </div>
                </div>

                <div className="plate-meta">
                  <div className="row-between">
                    <span className="font-mono muted" style={{ fontSize: 10.5 }}>
                      SEED {art.seed} · {art.tier.toUpperCase()}
                    </span>
                    <div className="row" style={{ gap: 1 }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          className="btn btn-ghost btn-xs"
                          style={{ padding: 1 }}
                          onClick={() => onUpdateArtwork(art.id, { rating: star })}
                        >
                          <Star
                            size={11}
                            fill={star <= art.rating ? 'var(--accent-brass)' : 'none'}
                            color={
                              star <= art.rating ? 'var(--accent-brass)' : 'var(--ink-muted)'
                            }
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="plate-title">{art.title}</div>

                  {art.palette.length > 0 && (
                    <div className="swatch-strip">
                      {art.palette.slice(0, 6).map((sw, i) => (
                        <span
                          key={i}
                          className="swatch-chip"
                          style={{ background: sw.hex }}
                          title={`${sw.name} (${sw.hex})`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="row wrap" style={{ gap: 5 }}>
                    {art.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="badge" style={{ fontSize: 10 }}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
