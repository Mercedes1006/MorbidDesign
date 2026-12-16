import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  Eye,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import type { Artwork, SeriesCollection } from '../types/atelier';
import { buildExhibitionZineHtml, generateContactSheetPng } from '../utils/contactSheet';

interface SeriesChamberProps {
  series: SeriesCollection[];
  artworks: Artwork[];
  onCreateSeries: (
    payload: Omit<SeriesCollection, 'id' | 'createdAt' | 'updatedAt' | 'artworkIds'>,
  ) => void;
  onUpdateSeries: (id: string, patch: Partial<SeriesCollection>) => void;
  onDeleteSeries: (id: string) => void;
  onAssignArtworkToSeries: (artworkId: string, seriesId: string | null) => void;
  onReorderSeriesArtworks: (seriesId: string, nextOrder: string[]) => void;
  onInspectArtwork: (artwork: Artwork) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const SeriesChamber: React.FC<SeriesChamberProps> = ({
  series,
  artworks,
  onCreateSeries,
  onUpdateSeries,
  onDeleteSeries,
  onAssignArtworkToSeries,
  onReorderSeriesArtworks,
  onInspectArtwork,
  onNotify,
}) => {
  const [activeId, setActiveId] = useState<string>(series[0]?.id ?? '');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newStatement, setNewStatement] = useState('');
  const [newEdition, setNewEdition] = useState('Archival Edition · The Morbid Atelier');
  const [exporting, setExporting] = useState(false);

  const activeSeries = useMemo(
    () => series.find((s) => s.id === activeId) ?? series[0] ?? null,
    [series, activeId],
  );

  const seriesPlates = useMemo(() => {
    if (!activeSeries) return [];
    const byId = new Map(artworks.map((a) => [a.id, a]));
    const ordered = activeSeries.artworkIds
      .map((id) => byId.get(id))
      .filter((a): a is Artwork => Boolean(a));
    // Also include any artwork whose seriesId points here even if not in artworkIds yet
    const extra = artworks.filter(
      (a) => a.seriesId === activeSeries.id && !activeSeries.artworkIds.includes(a.id),
    );
    return [...ordered, ...extra];
  }, [activeSeries, artworks]);

  const unassignedArtworks = useMemo(
    () => artworks.filter((a) => !activeSeries || a.seriesId !== activeSeries.id),
    [artworks, activeSeries],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateSeries({
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || 'Curated Folio Sequence',
      curatorialStatement:
        newStatement.trim() || 'An exploratory dark-art exhibition folio.',
      status: 'draft',
      coverArtworkId: null,
      tags: ['folio'],
      editionNote: newEdition.trim(),
    });
    setNewTitle('');
    setNewSubtitle('');
    setNewStatement('');
    setShowNewForm(false);
  };

  const movePlate = (idx: number, delta: -1 | 1) => {
    if (!activeSeries) return;
    const ids = seriesPlates.map((p) => p.id);
    const target = idx + delta;
    if (target < 0 || target >= ids.length) return;
    const copy = [...ids];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onReorderSeriesArtworks(activeSeries.id, copy);
  };

  const exportContactSheet = async () => {
    if (!activeSeries || seriesPlates.length === 0) {
      onNotify('Add at least one plate to export a contact sheet.', 'error');
      return;
    }
    setExporting(true);
    try {
      const png = await generateContactSheetPng(
        activeSeries.title,
        activeSeries.subtitle,
        seriesPlates,
        activeSeries.editionNote,
      );
      const a = document.createElement('a');
      a.href = png;
      a.download = `${activeSeries.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-contact-sheet.png`;
      a.click();
      onNotify('Exported high-resolution PNG contact sheet.', 'success');
    } finally {
      setExporting(false);
    }
  };

  const exportExhibitionZine = () => {
    if (!activeSeries) return;
    const html = buildExhibitionZineHtml(activeSeries, seriesPlates);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSeries.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-exhibition-zine.html`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported print-ready Exhibition Zine (.html). Open and Print → Save as PDF.', 'success');
  };

  return (
    <div className="stack">
      <div className="row-between wrap">
        <div className="row wrap">
          {series.map((s) => (
            <button
              key={s.id}
              className={`btn btn-sm ${activeSeries?.id === s.id ? 'btn-primary' : ''}`}
              onClick={() => setActiveId(s.id)}
            >
              <BookOpen size={13} /> {s.title}
              <span className="font-mono" style={{ opacity: 0.75, fontSize: 10.5 }}>
                ({artworks.filter((a) => a.seriesId === s.id).length})
              </span>
            </button>
          ))}
        </div>
        <button className="btn btn-sm" onClick={() => setShowNewForm((v) => !v)}>
          <FolderPlus size={14} /> New Exhibition Series
        </button>
      </div>

      {showNewForm && (
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Curate New Series / Storyboard</h2>
          </div>
          <form className="panel-body stack" onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="field">
                <label className="field-label">Series Title</label>
                <input
                  className="input"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Herbarium of Nocturnal Poisons"
                />
              </div>
              <div className="field">
                <label className="field-label">Folio Subtitle</label>
                <input
                  className="input"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="e.g., Folio III · Etched Botanical Studies"
                />
              </div>
            </div>
            <div className="field">
              <label className="field-label">Curatorial Statement</label>
              <textarea
                className="textarea"
                rows={2}
                value={newStatement}
                onChange={(e) => setNewStatement(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label">Edition Colophon Note</label>
              <input
                className="input"
                value={newEdition}
                onChange={(e) => setNewEdition(e.target.value)}
              />
            </div>
            <div className="row">
              <button type="submit" className="btn btn-primary btn-sm">
                Create Series
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowNewForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {!activeSeries ? (
        <section className="panel">
          <div className="panel-body" style={{ textAlign: 'center', padding: 48 }}>
            <h3>No Exhibition Series Yet</h3>
            <p className="muted">Create your first series to sequence storyboards and export print-ready zines.</p>
          </div>
        </section>
      ) : (
        <div className="stack">
          {/* Curatorial Header */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Exhibition Folio · {activeSeries.status.toUpperCase()}</div>
                <h2 className="panel-title" style={{ fontSize: 28 }}>
                  {activeSeries.title}
                </h2>
              </div>
              <div className="row wrap">
                <select
                  className="select"
                  style={{ width: 136 }}
                  value={activeSeries.status}
                  onChange={(e) =>
                    onUpdateSeries(activeSeries.id, {
                      status: e.target.value as SeriesCollection['status'],
                    })
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="curating">Curating</option>
                  <option value="exhibited">Exhibited</option>
                </select>
                <button
                  className="btn btn-sm"
                  disabled={exporting}
                  onClick={() => void exportContactSheet()}
                >
                  <Download size={13} /> PNG Contact Sheet
                </button>
                <button className="btn btn-primary btn-sm" onClick={exportExhibitionZine}>
                  <FileText size={13} /> Export Exhibition Zine
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDeleteSeries(activeSeries.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div className="panel-body stack">
              <div className="grid-2">
                <div className="field">
                  <label className="field-label">Subtitle</label>
                  <input
                    className="input"
                    value={activeSeries.subtitle}
                    onChange={(e) =>
                      onUpdateSeries(activeSeries.id, { subtitle: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label className="field-label">Edition Colophon</label>
                  <input
                    className="input"
                    value={activeSeries.editionNote}
                    onChange={(e) =>
                      onUpdateSeries(activeSeries.id, { editionNote: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Curatorial Statement</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={activeSeries.curatorialStatement}
                  onChange={(e) =>
                    onUpdateSeries(activeSeries.id, { curatorialStatement: e.target.value })
                  }
                />
              </div>
            </div>
          </section>

          {/* Storyboard Plate Sequence */}
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow">Ordered Plate Sequence</div>
                <h3 className="panel-title">Storyboard Wall ({seriesPlates.length} plates)</h3>
              </div>
              {unassignedArtworks.length > 0 && (
                <select
                  className="select"
                  style={{ width: 240 }}
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onAssignArtworkToSeries(e.target.value, activeSeries.id);
                    e.target.value = '';
                  }}
                >
                  <option value="">+ Add plate from Gallery…</option>
                  {unassignedArtworks.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} (Seed {a.seed})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="panel-body">
              {seriesPlates.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32 }} className="muted">
                  <ImageIcon size={24} style={{ marginBottom: 8, opacity: 0.6 }} />
                  <div>No plates assigned to this exhibition yet. Use the selector above or generate directly into this series.</div>
                </div>
              ) : (
                <div className="gallery-grid">
                  {seriesPlates.map((plate, idx) => {
                    const isCover = activeSeries.coverArtworkId === plate.id;
                    return (
                      <article key={plate.id} className="plate-card">
                        <div className="plate-frame matted aspect-uniform" onClick={() => onInspectArtwork(plate)}>
                          <img src={plate.imageUrl} alt={plate.title} />
                          <span
                            className="badge badge-brass"
                            style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(12,10,9,0.88)' }}
                          >
                            PLATE {String(idx + 1).padStart(2, '0')}
                          </span>
                          {isCover && (
                            <span
                              className="badge badge-verdigris"
                              style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(12,10,9,0.88)' }}
                            >
                              COVER
                            </span>
                          )}
                        </div>
                        <div className="plate-meta">
                          <div className="plate-title">{plate.title}</div>
                          <div className="row-between">
                            <div className="row" style={{ gap: 4 }}>
                              <button
                                className="btn btn-xs"
                                disabled={idx === 0}
                                onClick={() => movePlate(idx, -1)}
                                title="Move earlier"
                              >
                                <ArrowLeft size={12} />
                              </button>
                              <button
                                className="btn btn-xs"
                                disabled={idx === seriesPlates.length - 1}
                                onClick={() => movePlate(idx, 1)}
                                title="Move later"
                              >
                                <ArrowRight size={12} />
                              </button>
                            </div>
                            <div className="row" style={{ gap: 4 }}>
                              <button
                                className={`btn btn-xs ${isCover ? 'btn-primary' : ''}`}
                                title="Set as Series Cover"
                                onClick={() =>
                                  onUpdateSeries(activeSeries.id, { coverArtworkId: plate.id })
                                }
                              >
                                <Star size={11} />
                              </button>
                              <button
                                className="btn btn-xs"
                                onClick={() => onInspectArtwork(plate)}
                              >
                                <Eye size={11} />
                              </button>
                              <button
                                className="btn btn-ghost btn-xs"
                                title="Remove from series"
                                onClick={() => onAssignArtworkToSeries(plate.id, null)}
                              >
                                <Plus size={12} style={{ transform: 'rotate(45deg)' }} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
