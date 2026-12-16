import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  KeyRound,
  Lock,
  Plug,
  ShieldCheck,
  ShieldOff,
  Unlock,
} from 'lucide-react';
import type {
  LedgerStatus,
  ProviderConfig,
  ProviderId,
  UsageLedgerEntry,
  UsageSettings,
} from '../types/atelier';
import {
  getCurrentMonthSpendUsd,
  getTodayUsageCount,
  getTotalSimulatedSavingsUsd,
} from '../services/budgetGuard';
import {
  PROVIDERS_CATALOG,
  fetchServerProviderStatus,
  testGoogleConnection,
  testLocalSdConnection,
  type ServerProviderStatus,
} from '../services/providers';

interface LedgerChamberProps {
  usageSettings: UsageSettings;
  usageLedger: UsageLedgerEntry[];
  providerConfigs: Record<ProviderId, ProviderConfig>;
  onUpdateUsageSettings: (next: UsageSettings) => void;
  onUpdateProviderConfig: (id: ProviderId, patch: Partial<ProviderConfig>) => void;
  onClearLedger: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export const LedgerChamber: React.FC<LedgerChamberProps> = ({
  usageSettings,
  usageLedger,
  providerConfigs,
  onUpdateUsageSettings,
  onUpdateProviderConfig,
  onClearLedger,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<LedgerStatus | 'all'>('all');
  const [showUnlockConfirm, setShowUnlockConfirm] = useState(false);
  const [unlockPhrase, setUnlockPhrase] = useState('');
  const [localTestStatus, setLocalTestStatus] = useState<string | null>(null);
  const [testingLocal, setTestingLocal] = useState(false);
  const [googleTestStatus, setGoogleTestStatus] = useState<string | null>(null);
  const [testingGoogle, setTestingGoogle] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerProviderStatus>({
    google: false,
    openai: false,
    replicate: false,
  });

  useEffect(() => {
    void fetchServerProviderStatus().then(setServerStatus);
  }, []);

  const todayCount = useMemo(() => getTodayUsageCount(usageLedger), [usageLedger]);
  const monthSpend = useMemo(() => getCurrentMonthSpendUsd(usageLedger), [usageLedger]);
  const savedUsd = useMemo(() => getTotalSimulatedSavingsUsd(usageLedger), [usageLedger]);

  const filteredLedger = useMemo(() => {
    if (statusFilter === 'all') return usageLedger;
    return usageLedger.filter((e) => e.status === statusFilter);
  }, [usageLedger, statusFilter]);

  const exportCsv = () => {
    const header = 'timestamp,provider,model,tier,status,estimatedCostUsd,actualCostUsd,reason,promptExcerpt';
    const rows = usageLedger.map((e) =>
      [
        e.timestamp,
        e.provider,
        e.model,
        e.tier,
        e.status,
        e.estimatedCostUsd.toFixed(4),
        e.actualCostUsd.toFixed(4),
        JSON.stringify(e.reason ?? ''),
        JSON.stringify(e.promptExcerpt),
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `morbid-atelier-usage-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported usage ledger CSV.', 'success');
  };

  const handleTestLocal = async () => {
    setTestingLocal(true);
    const res = await testLocalSdConnection(providerConfigs['local-sd'].endpointUrl);
    setLocalTestStatus(res.message);
    onNotify(res.message, res.ok ? 'success' : 'error');
    setTestingLocal(false);
  };

  const handleTestGoogle = async () => {
    setTestingGoogle(true);
    const cfg = providerConfigs['google-imagen'];
    const res = await testGoogleConnection(cfg.apiKey, cfg.endpointUrl);
    setGoogleTestStatus(res.message);
    onNotify(res.message, res.ok ? 'success' : 'error');
    setTestingGoogle(false);
  };

  const quotaPct = Math.min(
    100,
    Math.round((todayCount / Math.max(1, usageSettings.dailyRequestLimit)) * 100),
  );

  return (
    <div className="stack">
      {/* KPI Guardrail Strip */}
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Zero-Paid Spending Mode</div>
          <div className="kpi-value" style={{ color: usageSettings.zeroPaidSpendingMode ? 'var(--accent-verdigris)' : 'var(--accent-oxblood)' }}>
            {usageSettings.zeroPaidSpendingMode ? 'ENFORCED' : 'OPEN'}
          </div>
          <div className="kpi-sub">
            {usageSettings.zeroPaidSpendingMode
              ? 'All paid cloud APIs hard-blocked ($0.00)'
              : 'Paid APIs permitted within budget cap'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Today&apos;s Request Quota</div>
          <div className="kpi-value font-mono">
            {todayCount} / {usageSettings.dailyRequestLimit}
          </div>
          <div className="meter-track">
            <div
              className={`meter-fill ${quotaPct >= 100 ? 'oxblood' : 'verdigris'}`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Month Spend / Ceiling</div>
          <div className="kpi-value font-mono">
            ${monthSpend.toFixed(2)} / ${usageSettings.monthlyBudgetUsd.toFixed(2)}
          </div>
          <div className="kpi-sub">Tracked per live API exposure</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Zero-Spend Value Preserved</div>
          <div className="kpi-value font-mono" style={{ color: 'var(--accent-brass)' }}>
            ${savedUsd.toFixed(2)}
          </div>
          <div className="kpi-sub">Estimated cloud cost avoided via Darkroom</div>
        </div>
      </div>

      {/* Spending Lock & Quota Policy */}
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Schema v2 & v3 Policy Controls</div>
              <h2 className="panel-title">Spending Lock & Budget Guardrails</h2>
            </div>
            <span
              className={`badge ${usageSettings.spendingLockEngaged ? 'badge-verdigris' : 'badge-oxblood'}`}
            >
              {usageSettings.spendingLockEngaged ? <Lock size={11} /> : <Unlock size={11} />}
              {usageSettings.spendingLockEngaged ? 'LOCK ENGAGED' : 'UNLOCKED'}
            </span>
          </div>
          <div className="panel-body stack">
            <div className="row-between">
              <div>
                <strong>Zero-Paid Spending Mode</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  Hard-blocks Gemini, OpenAI, and Replicate before any network dispatch.
                </div>
              </div>
              <button
                className={`btn btn-sm ${usageSettings.zeroPaidSpendingMode ? 'btn-safe' : 'btn-danger'}`}
                onClick={() =>
                  onUpdateUsageSettings({
                    ...usageSettings,
                    zeroPaidSpendingMode: !usageSettings.zeroPaidSpendingMode,
                  })
                }
              >
                {usageSettings.zeroPaidSpendingMode ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}
                {usageSettings.zeroPaidSpendingMode ? 'Active ($0.00)' : 'Disabled'}
              </button>
            </div>

            <div className="divider" />

            <div className="row-between">
              <div>
                <strong>Hardware-Style Spending Lock</strong>
                <div className="muted" style={{ fontSize: 12 }}>
                  Requires typed confirmation to unlock paid spending.
                </div>
              </div>
              {usageSettings.spendingLockEngaged ? (
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => setShowUnlockConfirm(true)}
                >
                  <Unlock size={13} /> Request Unlock
                </button>
              ) : (
                <button
                  className="btn btn-sm btn-safe"
                  onClick={() => {
                    onUpdateUsageSettings({ ...usageSettings, spendingLockEngaged: true });
                    onNotify('Spending Lock re-engaged.', 'success');
                  }}
                >
                  <Lock size={13} /> Re-Engage Lock
                </button>
              )}
            </div>

            <div className="divider" />

            <div className="grid-2">
              <div className="field">
                <label className="field-label">Daily Request Limit</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  className="input font-mono"
                  value={usageSettings.dailyRequestLimit}
                  onChange={(e) =>
                    onUpdateUsageSettings({
                      ...usageSettings,
                      dailyRequestLimit: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">Monthly Budget Ceiling (USD)</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  className="input font-mono"
                  value={usageSettings.monthlyBudgetUsd}
                  onChange={(e) =>
                    onUpdateUsageSettings({
                      ...usageSettings,
                      monthlyBudgetUsd: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
            </div>

            <div className="field">
              <span className="field-label">Estimated Cost Per Image by Tier (USD)</span>
              <div className="grid-3">
                {(['economy', 'balanced', 'masterpiece'] as const).map((tier) => (
                  <div key={tier} className="field">
                    <label className="muted font-mono" style={{ fontSize: 11 }}>
                      {tier}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      className="input font-mono"
                      value={usageSettings.estimatedCostPerImage[tier]}
                      onChange={(e) =>
                        onUpdateUsageSettings({
                          ...usageSettings,
                          estimatedCostPerImage: {
                            ...usageSettings.estimatedCostPerImage,
                            [tier]: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Provider Endpoints & Keys */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Browser-Local Credentials</div>
              <h2 className="panel-title">
                <KeyRound size={15} /> Provider Backends
              </h2>
            </div>
          </div>
          <div className="panel-body stack" style={{ maxHeight: 440, overflowY: 'auto' }}>
            {(Object.keys(PROVIDERS_CATALOG) as ProviderId[]).map((pid) => {
              const meta = PROVIDERS_CATALOG[pid];
              const cfg = providerConfigs[pid];
              const hasServerKey =
                (pid === 'google-imagen' && serverStatus.google) ||
                (pid === 'openai-images' && serverStatus.openai) ||
                (pid === 'replicate-flux' && serverStatus.replicate);
              return (
                <div
                  key={pid}
                  style={{
                    padding: 12,
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 5,
                  }}
                >
                  <div className="row-between">
                    <strong>{meta.name}</strong>
                    <div className="row" style={{ gap: 6 }}>
                      {hasServerKey && (
                        <span className="badge badge-verdigris">ENV KEY ACTIVE</span>
                      )}
                      <span className={`badge ${meta.isFree ? 'badge-verdigris' : 'badge-brass'}`}>
                        {meta.isFree ? '$0.00 FREE' : 'PAID API'}
                      </span>
                    </div>
                  </div>
                  <p className="muted" style={{ fontSize: 12, margin: '4px 0 8px' }}>
                    {meta.description}
                  </p>
                  <div className="grid-2">
                    <div className="field">
                      <label className="field-label">Model</label>
                      <select
                        className="select"
                        value={cfg.model}
                        onChange={(e) => onUpdateProviderConfig(pid, { model: e.target.value })}
                      >
                        {meta.models.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    {meta.requiresKey ? (
                      <div className="field">
                        <label className="field-label">
                          {hasServerKey ? 'API Key (Optional Override)' : 'API Key (Stored Locally)'}
                        </label>
                        <div className="row">
                          <input
                            type="password"
                            className="input font-mono"
                            placeholder={
                              hasServerKey ? 'Using secure server key…' : 'Paste local API key…'
                            }
                            value={cfg.apiKey}
                            onChange={(e) => onUpdateProviderConfig(pid, { apiKey: e.target.value })}
                          />
                          {pid === 'google-imagen' && (
                            <button
                              id="test-google-btn"
                              className="btn btn-xs"
                              disabled={testingGoogle}
                              onClick={() => void handleTestGoogle()}
                            >
                              <Plug size={12} /> {testingGoogle ? '…' : 'Test'}
                            </button>
                          )}
                        </div>
                      </div>
                    ) : pid === 'local-sd' ? (
                      <div className="field">
                        <label className="field-label">Local Endpoint URL</label>
                        <div className="row">
                          <input
                            className="input font-mono"
                            value={cfg.endpointUrl}
                            onChange={(e) =>
                              onUpdateProviderConfig(pid, { endpointUrl: e.target.value })
                            }
                          />
                          <button
                            className="btn btn-xs"
                            disabled={testingLocal}
                            onClick={() => void handleTestLocal()}
                          >
                            <Plug size={12} /> Test
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="field">
                        <label className="field-label">Engine Status</label>
                        <div className="badge badge-verdigris" style={{ height: 35, justifyContent: 'center' }}>
                          Ready · Offline Canvas Synthesizer
                        </div>
                      </div>
                    )}
                  </div>
                  {pid === 'google-imagen' && googleTestStatus && (
                    <div className="font-mono secondary" style={{ fontSize: 11, marginTop: 6 }}>
                      {googleTestStatus}
                    </div>
                  )}
                  {pid === 'local-sd' && localTestStatus && (
                    <div className="font-mono muted" style={{ fontSize: 11, marginTop: 6 }}>
                      {localTestStatus}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Immutable Audit Ledger */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">Immutable Spend Audit</div>
            <h2 className="panel-title">Usage Ledger ({filteredLedger.length})</h2>
          </div>
          <div className="row wrap">
            {(['all', 'simulated', 'completed', 'blocked', 'failed'] as const).map((st) => (
              <button
                key={st}
                className={`btn btn-xs ${statusFilter === st ? 'btn-primary' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
            <button className="btn btn-xs" onClick={exportCsv}>
              <Download size={12} /> Export CSV
            </button>
            {usageLedger.length > 0 && (
              <button className="btn btn-danger btn-xs" onClick={onClearLedger}>
                Clear Log
              </button>
            )}
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="atelier-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Status</th>
                <th>Provider / Model</th>
                <th>Tier</th>
                <th>Est. / Actual</th>
                <th>Prompt & Guardrail Note</th>
              </tr>
            </thead>
            <tbody>
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 28 }}>
                    No ledger entries match this status filter.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-mono muted" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          entry.status === 'blocked' || entry.status === 'failed'
                            ? 'badge-oxblood'
                            : entry.status === 'simulated'
                              ? 'badge-verdigris'
                              : 'badge-brass'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="font-mono" style={{ fontSize: 11.5 }}>
                      <div>{entry.provider}</div>
                      <div className="muted">{entry.model}</div>
                    </td>
                    <td className="font-mono" style={{ fontSize: 11.5 }}>
                      {entry.tier}
                    </td>
                    <td className="font-mono" style={{ fontSize: 11.5 }}>
                      <span className="muted">${entry.estimatedCostUsd.toFixed(2)}</span> /{' '}
                      <strong>${entry.actualCostUsd.toFixed(2)}</strong>
                    </td>
                    <td style={{ maxWidth: 360 }}>
                      <div style={{ fontSize: 12.5 }}>{entry.promptExcerpt}</div>
                      {entry.reason && (
                        <div className="muted font-mono" style={{ fontSize: 11, marginTop: 2 }}>
                          {entry.reason}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-step Spending Lock Confirmation Modal */}
      {showUnlockConfirm && (
        <div className="modal-backdrop" onClick={() => setShowUnlockConfirm(false)}>
          <div className="modal-card compact" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h3 className="panel-title">
                <AlertTriangle size={18} color="var(--accent-oxblood)" /> Disengage Spending Lock
              </h3>
            </div>
            <div className="panel-body stack">
              <p style={{ margin: 0 }}>
                Unlocking allows paid API requests (if Zero-Paid Spending Mode is also disabled and your monthly budget is above $0.00). Type <code>UNLOCK</code> to confirm.
              </p>
              <input
                className="input font-mono"
                value={unlockPhrase}
                onChange={(e) => setUnlockPhrase(e.target.value)}
                placeholder="Type UNLOCK"
              />
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowUnlockConfirm(false)}>
                  Cancel
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  disabled={unlockPhrase.trim().toUpperCase() !== 'UNLOCK'}
                  onClick={() => {
                    onUpdateUsageSettings({ ...usageSettings, spendingLockEngaged: false });
                    setUnlockPhrase('');
                    setShowUnlockConfirm(false);
                    onNotify('Spending Lock disengaged. Monthly ceiling remains enforced.', 'info');
                  }}
                >
                  Confirm Unlock
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
