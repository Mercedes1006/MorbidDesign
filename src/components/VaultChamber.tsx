import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileJson,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AtelierState } from '../types/atelier';
import {
  buildBackupExport,
  estimateStorageUsageBytes,
  parseAndMigrateBackup,
  type BackupParseResult,
} from '../db/atelierDb';

interface VaultChamberProps {
  state: AtelierState;
  onApplyImportedBackup: (result: BackupParseResult, mode: 'merge' | 'replace') => void;
  onResetToSeeded: () => void;
  onClearToEmpty: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const VaultChamber: React.FC<VaultChamberProps> = ({
  state,
  onApplyImportedBackup,
  onResetToSeeded,
  onClearToEmpty,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsePreview, setParsePreview] = useState<BackupParseResult | null>(null);
  const [storageBytes, setStorageBytes] = useState<number>(0);

  useEffect(() => {
    void estimateStorageUsageBytes().then(setStorageBytes);
  }, [state.artworks.length, state.references.length]);

  const downloadBackup = (version: 2 | 3) => {
    const payload = buildBackupExport(state, version);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const date = new Date().toISOString().slice(0, 10);
    a.download =
      version === 2
        ? `morbid-atelier-backup-${date}-v2-compat.json`
        : `morbid-atelier-backup-${date}-v3.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      `Exported schemaVersion ${version} backup (${(json.length / 1024).toFixed(1)} KB).`,
      'success',
    );
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    const res = parseAndMigrateBackup(text);
    setParsePreview(res);
    if (!res.ok) {
      onNotify(res.error ?? 'Backup validation failed.', 'error');
    } else {
      onNotify(`Validated ${res.application} (schemaVersion ${res.schemaVersion}).`, 'info');
    }
  };

  const customVocabCount = state.vocabulary.filter((v) => v.isCustom).length;

  return (
    <div className="stack">
      <div className="grid-2">
        {/* Export Vault */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Schema-Safe Archival Export</div>
              <h2 className="panel-title">
                <Download size={16} /> Export Atelier Backup
              </h2>
            </div>
            <span className="badge badge-verdigris">IndexedDB Active</span>
          </div>
          <div className="panel-body stack">
            <p className="secondary" style={{ margin: 0 }}>
              Every artwork, reference study, moodboard, versioned preset, custom vocabulary entry, usage ledger record, and spending guardrail is persisted locally in IndexedDB.
            </p>

            <div className="grid-3 font-mono" style={{ fontSize: 12 }}>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">ARTWORKS</div>
                <strong>{state.artworks.length}</strong>
              </div>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">REFERENCES</div>
                <strong>{state.references.length}</strong>
              </div>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">PRESETS</div>
                <strong>{state.presets.length}</strong>
              </div>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">SERIES</div>
                <strong>{state.series.length}</strong>
              </div>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">CUSTOM VOCAB</div>
                <strong>{customVocabCount}</strong>
              </div>
              <div className="panel" style={{ padding: 10 }}>
                <div className="muted">LEDGER ROWS</div>
                <strong>{state.usageLedger.length}</strong>
              </div>
            </div>

            <div className="row wrap">
              <button className="btn btn-primary" onClick={() => downloadBackup(3)}>
                <FileJson size={14} /> Export Phase III Full Backup (v3)
              </button>
              <button className="btn" onClick={() => downloadBackup(2)}>
                <FileJson size={14} /> Export Phase II Compatible (v2)
              </button>
            </div>

            <div className="font-mono muted" style={{ fontSize: 11.5 }}>
              <Database size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Estimated browser storage used:{' '}
              {storageBytes > 0 ? `${(storageBytes / (1024 * 1024)).toFixed(2)} MB` : 'IndexedDB Ready'}
            </div>
          </div>
        </section>

        {/* Import & Schema Migration */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Phase II → Phase III Migration</div>
              <h2 className="panel-title">
                <Upload size={16} /> Import JSON Backup
              </h2>
            </div>
          </div>
          <div className="panel-body stack">
            <p className="secondary" style={{ margin: 0 }}>
              Fully compatible with <code>morbid-atelier-backup-*.json</code> (<code>schemaVersion: 2</code>) and Phase III (<code>schemaVersion: 3</code>) backups. Inspect counts before merging or replacing.
            </p>

            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = '';
              }}
            />

            <button className="btn" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Select Backup JSON File…
            </button>

            {parsePreview && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 5,
                  background: 'var(--bg-canvas)',
                  border: `1px solid ${
                    parsePreview.ok ? 'var(--border-accent)' : 'var(--accent-oxblood)'
                  }`,
                }}
                className="stack-sm"
              >
                {!parsePreview.ok ? (
                  <div style={{ color: 'var(--accent-oxblood)' }}>{parsePreview.error}</div>
                ) : (
                  <>
                    <div className="row-between">
                      <span className="row" style={{ color: 'var(--accent-verdigris)' }}>
                        <CheckCircle2 size={15} />
                        <strong>{parsePreview.application}</strong>
                      </span>
                      <span className="badge badge-brass">
                        schemaVersion {parsePreview.schemaVersion}
                        {parsePreview.migrated ? ' → auto-migrated' : ''}
                      </span>
                    </div>
                    <div className="font-mono muted" style={{ fontSize: 11 }}>
                      {parsePreview.phase} · Exported{' '}
                      {parsePreview.exportedAt
                        ? new Date(parsePreview.exportedAt).toLocaleString()
                        : 'unknown'}
                    </div>
                    {parsePreview.counts && (
                      <div className="row wrap font-mono" style={{ gap: 6, fontSize: 11 }}>
                        <span className="badge">Artworks: {parsePreview.counts.artworks}</span>
                        <span className="badge">Refs: {parsePreview.counts.references}</span>
                        <span className="badge">Presets: {parsePreview.counts.presets}</span>
                        <span className="badge">Vocab: {parsePreview.counts.customVocabulary}</span>
                        <span className="badge">Series: {parsePreview.counts.series}</span>
                        <span className="badge">Ledger: {parsePreview.counts.usageLedger}</span>
                      </div>
                    )}
                    <div className="row wrap" style={{ marginTop: 6 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          onApplyImportedBackup(parsePreview, 'merge');
                          setParsePreview(null);
                        }}
                      >
                        Merge into Current Archive
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          onApplyImportedBackup(parsePreview, 'replace');
                          setParsePreview(null);
                        }}
                      >
                        Replace Entire Archive
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Maintenance Controls */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">Archive Maintenance</div>
            <h2 className="panel-title">Workspace Reset Utilities</h2>
          </div>
        </div>
        <div className="panel-body row wrap">
          <button className="btn btn-sm" onClick={onResetToSeeded}>
            <RefreshCw size={13} /> Restore Demo Exhibition Archive
          </button>
          <button className="btn btn-danger btn-sm" onClick={onClearToEmpty}>
            <Trash2 size={13} /> Clear to Empty Slate (Keep Lexicon & Guardrails)
          </button>
        </div>
      </section>
    </div>
  );
};
