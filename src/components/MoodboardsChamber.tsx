import React, { useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  Layers,
  Palette,
  Pin,
  PinOff,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  Moodboard,
  MoodboardNote,
  PaletteSwatch,
  ReferenceItem,
} from '../types/atelier';
import { extractPaletteFromImageUrl } from '../utils/paletteExtractor';

interface MoodboardsChamberProps {
  moodboards: Moodboard[];
  references: ReferenceItem[];
  onCreateMoodboard: (name: string, description: string) => void;
  onDeleteMoodboard: (id: string) => void;
  onAddBoardNote: (boardId: string, text: string, tone: MoodboardNote['tone']) => void;
  onDeleteBoardNote: (boardId: string, noteId: string) => void;
  onAddReference: (ref: Omit<ReferenceItem, 'id' | 'createdAt'>) => void;
  onUpdateReference: (id: string, patch: Partial<ReferenceItem>) => void;
  onDeleteReference: (id: string) => void;
  onPinMoodboardToStudio: (boardId: string) => void;
  onInjectPaletteIntoPrompt: (palette: PaletteSwatch[], sourceTitle: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const MoodboardsChamber: React.FC<MoodboardsChamberProps> = ({
  moodboards,
  references,
  onCreateMoodboard,
  onDeleteMoodboard,
  onAddBoardNote,
  onDeleteBoardNote,
  onAddReference,
  onUpdateReference,
  onDeleteReference,
  onPinMoodboardToStudio,
  onInjectPaletteIntoPrompt,
  onNotify,
}) => {
  const [activeBoardId, setActiveBoardId] = useState<string>(moodboards[0]?.id ?? 'all');
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [boardDesc, setBoardDesc] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteTone, setNoteTone] = useState<MoodboardNote['tone']>('brass');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBoard = useMemo(
    () => moodboards.find((b) => b.id === activeBoardId) ?? null,
    [moodboards, activeBoardId],
  );

  const visibleRefs = useMemo(() => {
    if (activeBoardId === 'all') return references;
    return references.filter((r) => r.boardId === activeBoardId);
  }, [references, activeBoardId]);

  const combinedPalette = useMemo(() => {
    const map = new Map<string, PaletteSwatch>();
    for (const ref of visibleRefs) {
      for (const sw of ref.palette) {
        if (!map.has(sw.hex)) map.set(sw.hex, sw);
      }
    }
    return Array.from(map.values()).slice(0, 12);
  }, [visibleRefs]);

  const ingestImageFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (arr.length === 0) {
      onNotify('Drop or choose image files (JPG, PNG, WebP).', 'error');
      return;
    }
    for (const file of arr) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const palette = await extractPaletteFromImageUrl(dataUrl, 6);
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      onAddReference({
        title: cleanName || 'Uploaded Study',
        imageUrl: dataUrl,
        palette,
        styleWeight: 70,
        compositionWeight: 50,
        colorWeight: 80,
        tags: ['uploaded', 'reference'],
        boardId: activeBoard ? activeBoard.id : moodboards[0]?.id ?? null,
        notes: 'Palette automatically extracted via Canvas quantization.',
        pinnedToStudio: false,
        sourceArtworkId: null,
      });
    }
    onNotify(`Ingested ${arr.length} reference study with automatic pigment extraction.`, 'success');
  };

  return (
    <div className="stack">
      {/* Board Selector Ribbon */}
      <div className="row-between wrap">
        <div className="row wrap">
          <button
            className={`btn btn-sm ${activeBoardId === 'all' ? 'btn-primary' : ''}`}
            onClick={() => setActiveBoardId('all')}
          >
            <Layers size={13} /> All Studies ({references.length})
          </button>
          {moodboards.map((b) => (
            <button
              key={b.id}
              className={`btn btn-sm ${activeBoardId === b.id ? 'btn-primary' : ''}`}
              onClick={() => setActiveBoardId(b.id)}
            >
              {b.name} ({references.filter((r) => r.boardId === b.id).length})
            </button>
          ))}
        </div>
        <div className="row">
          {activeBoard && (
            <button
              className="btn btn-sm"
              onClick={() => onPinMoodboardToStudio(activeBoard.id)}
            >
              <Pin size={13} /> Pin Entire Board to Studio
            </button>
          )}
          <button className="btn btn-sm" onClick={() => setShowNewBoard((v) => !v)}>
            <FolderPlus size={14} /> New Moodboard
          </button>
        </div>
      </div>

      {showNewBoard && (
        <section className="panel">
          <form
            className="panel-body stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!boardName.trim()) return;
              onCreateMoodboard(boardName.trim(), boardDesc.trim());
              setBoardName('');
              setBoardDesc('');
              setShowNewBoard(false);
            }}
          >
            <div className="grid-2">
              <div className="field">
                <label className="field-label">Moodboard Name</label>
                <input
                  className="input"
                  required
                  value={boardName}
                  onChange={(e) => setBoardName(e.target.value)}
                  placeholder="e.g., Oxidized Brass & Candlelight"
                />
              </div>
              <div className="field">
                <label className="field-label">Direction / Curatorial Focus</label>
                <input
                  className="input"
                  value={boardDesc}
                  onChange={(e) => setBoardDesc(e.target.value)}
                  placeholder="Lighting, surface textures, and pigment rules…"
                />
              </div>
            </div>
            <div className="row">
              <button type="submit" className="btn btn-primary btn-sm">
                Create Moodboard
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowNewBoard(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Upload Dropzone + Board Combined Palette */}
      <div className="grid-2">
        <div
          className="panel"
          style={{
            borderStyle: 'dashed',
            borderColor: isDragging ? 'var(--accent-brass)' : 'var(--border-strong)',
            background: isDragging ? 'var(--accent-brass-dim)' : 'var(--bg-surface)',
            cursor: 'pointer',
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void ingestImageFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="panel-body" style={{ textAlign: 'center', padding: 26 }}>
            <Upload size={22} color="var(--accent-brass)" />
            <h3 style={{ fontSize: 20, marginTop: 8 }}>Upload Reference Study</h3>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
              Drag & drop JPG, PNG, or WebP here. Six dominant archival pigments are extracted automatically.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) void ingestImageFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Board Pigment Harmony</div>
              <h3 className="panel-title">
                <Palette size={15} /> {activeBoard ? activeBoard.name : 'All Reference Pigments'}
              </h3>
            </div>
            {combinedPalette.length > 0 && (
              <button
                className="btn btn-xs btn-primary"
                onClick={() =>
                  onInjectPaletteIntoPrompt(
                    combinedPalette.slice(0, 4),
                    activeBoard?.name ?? 'Reference Board',
                  )
                }
              >
                <Sparkles size={11} /> Inject into Prompt
              </button>
            )}
          </div>
          <div className="panel-body stack-sm">
            {activeBoard?.description && (
              <p className="secondary" style={{ margin: 0, fontSize: 13 }}>
                {activeBoard.description}
              </p>
            )}
            <div className="row wrap" style={{ gap: 6 }}>
              {combinedPalette.map((sw, idx) => (
                <span key={idx} className="badge" title={`${sw.name} (${sw.hex})`}>
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      background: sw.hex,
                      borderRadius: 2,
                      display: 'inline-block',
                    }}
                  />
                  {sw.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Board Sticky Annotations */}
      {activeBoard && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Curatorial Annotations</div>
              <h3 className="panel-title">
                <StickyNote size={15} /> Board Notes
              </h3>
            </div>
            <button
              className="btn btn-danger btn-xs"
              onClick={() => {
                onDeleteMoodboard(activeBoard.id);
                setActiveBoardId('all');
              }}
            >
              <Trash2 size={11} /> Delete Board
            </button>
          </div>
          <div className="panel-body stack">
            <div className="row wrap">
              <input
                className="input"
                style={{ flex: 1, minWidth: 220 }}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add lighting, pigment, or composition direction for this board…"
              />
              <select
                className="select"
                style={{ width: 120 }}
                value={noteTone}
                onChange={(e) => setNoteTone(e.target.value as MoodboardNote['tone'])}
              >
                <option value="brass">Brass</option>
                <option value="oxblood">Oxblood</option>
                <option value="verdigris">Verdigris</option>
                <option value="bone">Bone</option>
              </select>
              <button
                className="btn btn-sm"
                onClick={() => {
                  if (!noteText.trim()) return;
                  onAddBoardNote(activeBoard.id, noteText.trim(), noteTone);
                  setNoteText('');
                }}
              >
                <Plus size={13} /> Pin Note
              </button>
            </div>
            {activeBoard.notes.length > 0 && (
              <div className="grid-3">
                {activeBoard.notes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: 12,
                      borderRadius: 5,
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      borderLeft: `3px solid ${
                        n.tone === 'oxblood'
                          ? 'var(--accent-oxblood)'
                          : n.tone === 'verdigris'
                            ? 'var(--accent-verdigris)'
                            : n.tone === 'brass'
                              ? 'var(--accent-brass)'
                              : 'var(--ink-secondary)'
                      }`,
                    }}
                  >
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <p style={{ margin: 0, fontSize: 13 }}>{n.text}</p>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => onDeleteBoardNote(activeBoard.id, n.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Reference Study Cards */}
      <div className="grid-2">
        {visibleRefs.map((ref) => (
          <article key={ref.id} className="panel">
            <div className="panel-body stack">
              <div style={{ display: 'flex', gap: 14 }}>
                <img
                  src={ref.imageUrl}
                  alt={ref.title}
                  style={{
                    width: 136,
                    height: 168,
                    objectFit: 'cover',
                    borderRadius: 4,
                    border: '1px solid var(--border-strong)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }} className="stack-sm">
                  <div className="row-between">
                    <input
                      className="input"
                      style={{ fontWeight: 600, padding: '5px 8px' }}
                      value={ref.title}
                      onChange={(e) => onUpdateReference(ref.id, { title: e.target.value })}
                    />
                    <button
                      className={`btn btn-xs ${ref.pinnedToStudio ? 'btn-primary' : ''}`}
                      onClick={() =>
                        onUpdateReference(ref.id, { pinnedToStudio: !ref.pinnedToStudio })
                      }
                      title="Pin this reference to Generation Studio"
                    >
                      {ref.pinnedToStudio ? <Pin size={12} /> : <PinOff size={12} />}
                      {ref.pinnedToStudio ? 'Pinned' : 'Pin'}
                    </button>
                  </div>

                  {/* Influence Sliders */}
                  {(
                    [
                      ['styleWeight', 'Style Influence'],
                      ['compositionWeight', 'Composition'],
                      ['colorWeight', 'Pigment Color'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <div className="row-between font-mono muted" style={{ fontSize: 10.5 }}>
                        <span>{label}</span>
                        <span>{ref[field]}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={ref[field]}
                        style={{ width: '100%' }}
                        onChange={(e) =>
                          onUpdateReference(ref.id, { [field]: Number(e.target.value) })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Extracted Swatches */}
              <div className="stack-sm">
                <div className="row-between">
                  <span className="field-label">Extracted Pigments</span>
                  <div className="row">
                    <button
                      className="btn btn-xs"
                      onClick={() => onInjectPaletteIntoPrompt(ref.palette, ref.title)}
                    >
                      <Sparkles size={11} /> Inject Palette
                    </button>
                    <select
                      className="select"
                      style={{ width: 145, padding: '3px 6px', fontSize: 11.5 }}
                      value={ref.boardId ?? ''}
                      onChange={(e) =>
                        onUpdateReference(ref.id, { boardId: e.target.value || null })
                      }
                    >
                      <option value="">No Board</option>
                      {moodboards.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={() => onDeleteReference(ref.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  {ref.palette.map((sw, i) => (
                    <button
                      key={i}
                      className="badge"
                      style={{ cursor: 'pointer', fontSize: 10.5 }}
                      onClick={() => {
                        void navigator.clipboard?.writeText(sw.hex);
                        onNotify(`Copied ${sw.name} (${sw.hex})`, 'info');
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          background: sw.hex,
                          borderRadius: 2,
                          display: 'inline-block',
                        }}
                      />
                      {sw.name} · {sw.hex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
