import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  GitCommit,
  History,
  Lock,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { AspectRatio, Preset, QualityTier } from '../types/atelier';

interface PresetsChamberProps {
  presets: Preset[];
  onLoadPresetIntoStudio: (preset: Preset) => void;
  onCreateBlankPreset: (name: string, category: string, description: string) => void;
  onSavePresetRevision: (
    presetId: string,
    patch: {
      name: string;
      description: string;
      promptTemplate: string;
      negativeTemplate: string;
      tier: QualityTier;
      aspectRatio: AspectRatio;
    },
    bump: 'minor' | 'major',
    changelog: string,
  ) => void;
  onRollbackPreset: (presetId: string, version: string) => void;
  onToggleLockPreset: (presetId: string) => void;
  onToggleFavoritePreset: (presetId: string) => void;
  onClonePreset: (presetId: string) => void;
  onDeletePreset: (presetId: string) => void;
}

export const PresetsChamber: React.FC<PresetsChamberProps> = ({
  presets,
  onLoadPresetIntoStudio,
  onCreateBlankPreset,
  onSavePresetRevision,
  onRollbackPreset,
  onToggleLockPreset,
  onToggleFavoritePreset,
  onClonePreset,
  onDeletePreset,
}) => {
  const [selectedId, setSelectedId] = useState<string>(presets[0]?.id ?? '');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('Oil & Vanitas');
  const [newDesc, setNewDesc] = useState('');

  const selected = useMemo(
    () => presets.find((p) => p.id === selectedId) ?? presets[0] ?? null,
    [presets, selectedId],
  );

  const [editName, setEditName] = useState(selected?.name ?? '');
  const [editDesc, setEditDesc] = useState(selected?.description ?? '');
  const [editPrompt, setEditPrompt] = useState(selected?.promptTemplate ?? '');
  const [editNeg, setEditNeg] = useState(selected?.negativeTemplate ?? '');
  const [editTier, setEditTier] = useState<QualityTier>(selected?.tier ?? 'balanced');
  const [editAspect, setEditAspect] = useState<AspectRatio>(selected?.aspectRatio ?? '3:4');
  const [changelog, setChangelog] = useState('');
  const [bumpType, setBumpType] = useState<'minor' | 'major'>('minor');

  const selectPreset = (p: Preset) => {
    setSelectedId(p.id);
    setEditName(p.name);
    setEditDesc(p.description);
    setEditPrompt(p.promptTemplate);
    setEditNeg(p.negativeTemplate);
    setEditTier(p.tier);
    setEditAspect(p.aspectRatio);
    setChangelog('');
  };

  return (
    <div className="stack">
      <div className="row-between wrap">
        <div>
          <span className="panel-eyebrow">Formula Archive · Semantic Versioning</span>
        </div>
        <button className="btn btn-sm" onClick={() => setShowNew((v) => !v)}>
          <Plus size={14} /> New Preset Formula
        </button>
      </div>

      {showNew && (
        <section className="panel">
          <form
            className="panel-body stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              onCreateBlankPreset(newName.trim(), newCat.trim(), newDesc.trim());
              setNewName('');
              setNewDesc('');
              setShowNew(false);
            }}
          >
            <div className="grid-2">
              <div className="field">
                <label className="field-label">Formula Name</label>
                <input
                  className="input"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Mezzotint Ossuary Reliquary"
                />
              </div>
              <div className="field">
                <label className="field-label">Category</label>
                <input
                  className="input"
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label className="field-label">Description</label>
              <input
                className="input"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
            <div className="row">
              <button type="submit" className="btn btn-primary btn-sm">
                Create v1.0 Formula
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowNew(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="promptlab-layout">
        {/* Preset List */}
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Preset Formulas ({presets.length})</h2>
          </div>
          <div className="panel-body stack-sm">
            {presets.map((p) => {
              const isSel = selected?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => selectPreset(p)}
                  style={{
                    padding: 13,
                    borderRadius: 5,
                    cursor: 'pointer',
                    background: isSel ? 'var(--accent-brass-dim)' : 'var(--bg-canvas)',
                    border: `1px solid ${isSel ? 'var(--accent-brass)' : 'var(--border-hairline)'}`,
                  }}
                >
                  <div className="row-between">
                    <div className="row" style={{ gap: 7 }}>
                      <strong>{p.name}</strong>
                      <span className="badge badge-brass">v{p.currentVersion}</span>
                      {p.locked && <Lock size={12} color="var(--accent-brass)" />}
                    </div>
                    <div className="row" style={{ gap: 4 }} onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-ghost btn-xs"
                        onClick={() => onToggleFavoritePreset(p.id)}
                      >
                        <Star
                          size={12}
                          fill={p.favorite ? 'var(--accent-brass)' : 'none'}
                          color={p.favorite ? 'var(--accent-brass)' : 'currentColor'}
                        />
                      </button>
                      <button
                        className="btn btn-xs btn-primary"
                        onClick={() => onLoadPresetIntoStudio(p)}
                      >
                        Load <ArrowRight size={11} />
                      </button>
                    </div>
                  </div>
                  <p className="muted" style={{ fontSize: 12, margin: '6px 0 8px' }}>
                    {p.description}
                  </p>
                  <div className="row wrap font-mono" style={{ gap: 6, fontSize: 10.5 }}>
                    <span className="badge">{p.category}</span>
                    <span className="badge">{p.tier}</span>
                    <span className="badge">{p.aspectRatio}</span>
                    <span className="badge">{p.revisions.length} rev</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Versioned Editor & Revision History */}
        {selected && (
          <div className="stack">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-eyebrow">Editing Formula · v{selected.currentVersion}</div>
                  <h2 className="panel-title">{selected.name}</h2>
                </div>
                <div className="row">
                  <button
                    className={`btn btn-xs ${selected.locked ? 'btn-primary' : ''}`}
                    onClick={() => onToggleLockPreset(selected.id)}
                    title="Lock preset against accidental revision"
                  >
                    {selected.locked ? <Lock size={12} /> : <Unlock size={12} />}
                    {selected.locked ? 'Locked' : 'Unlocked'}
                  </button>
                  <button
                    className="btn btn-xs"
                    onClick={() => onClonePreset(selected.id)}
                    title="Clone preset"
                  >
                    <Copy size={12} /> Clone
                  </button>
                  <button
                    className="btn btn-danger btn-xs"
                    disabled={selected.locked}
                    onClick={() => onDeletePreset(selected.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div className="panel-body stack">
                <div className="field">
                  <label className="field-label">Formula Name</label>
                  <input
                    className="input"
                    disabled={selected.locked}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Description</label>
                  <input
                    className="input"
                    disabled={selected.locked}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label className="field-label">Default Tier</label>
                    <select
                      className="select"
                      disabled={selected.locked}
                      value={editTier}
                      onChange={(e) => setEditTier(e.target.value as QualityTier)}
                    >
                      <option value="economy">Economy</option>
                      <option value="balanced">Balanced</option>
                      <option value="masterpiece">Masterpiece</option>
                    </select>
                  </div>
                  <div className="field">
                    <label className="field-label">Default Aspect</label>
                    <select
                      className="select"
                      disabled={selected.locked}
                      value={editAspect}
                      onChange={(e) => setEditAspect(e.target.value as AspectRatio)}
                    >
                      {(['3:4', '1:1', '4:3', '2:3', '16:9', '9:16'] as AspectRatio[]).map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">Prompt Template</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    disabled={selected.locked}
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Negative Template</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    disabled={selected.locked}
                    value={editNeg}
                    onChange={(e) => setEditNeg(e.target.value)}
                  />
                </div>

                <div className="divider" />

                <div className="row wrap">
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    disabled={selected.locked}
                    placeholder="Revision changelog note (e.g., Boosted mezzotint density)…"
                    value={changelog}
                    onChange={(e) => setChangelog(e.target.value)}
                  />
                  <select
                    className="select"
                    style={{ width: 120 }}
                    disabled={selected.locked}
                    value={bumpType}
                    onChange={(e) => setBumpType(e.target.value as 'minor' | 'major')}
                  >
                    <option value="minor">Minor +0.1</option>
                    <option value="major">Major +1.0</option>
                  </select>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={selected.locked}
                    onClick={() => {
                      onSavePresetRevision(
                        selected.id,
                        {
                          name: editName,
                          description: editDesc,
                          promptTemplate: editPrompt,
                          negativeTemplate: editNeg,
                          tier: editTier,
                          aspectRatio: editAspect,
                        },
                        bumpType,
                        changelog.trim() || 'Updated formula parameters.',
                      );
                      setChangelog('');
                    }}
                  >
                    <GitCommit size={14} /> Commit Revision
                  </button>
                </div>
              </div>
            </section>

            {/* Revision History */}
            <section className="panel">
              <div className="panel-header">
                <h3 className="panel-title">
                  <History size={15} /> Revision History ({selected.revisions.length})
                </h3>
              </div>
              <div className="panel-body stack-sm">
                {[...selected.revisions].reverse().map((rev) => (
                  <div
                    key={rev.version}
                    style={{
                      padding: 10,
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 5,
                    }}
                  >
                    <div className="row-between">
                      <div className="row">
                        <span className="badge badge-brass">v{rev.version}</span>
                        <span style={{ fontSize: 13 }}>{rev.changelog}</span>
                      </div>
                      <div className="row">
                        <span className="font-mono muted" style={{ fontSize: 10.5 }}>
                          {new Date(rev.timestamp).toLocaleDateString()}
                        </span>
                        {rev.version !== selected.currentVersion && !selected.locked && (
                          <button
                            className="btn btn-xs"
                            onClick={() => onRollbackPreset(selected.id, rev.version)}
                          >
                            <RotateCcw size={11} /> Rollback
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
