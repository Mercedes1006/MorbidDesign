import React, { useMemo } from 'react';
import type {
  Artwork,
  Preset,
  SeriesCollection,
  UsageLedgerEntry,
  UsageSettings,
  VocabularyEntry,
} from '../types/atelier';
import {
  getCurrentMonthSpendUsd,
  getTodayUsageCount,
  getTotalSimulatedSavingsUsd,
} from '../services/budgetGuard';

interface AnalyticsChamberProps {
  artworks: Artwork[];
  series: SeriesCollection[];
  presets: Preset[];
  vocabulary: VocabularyEntry[];
  usageLedger: UsageLedgerEntry[];
  usageSettings: UsageSettings;
}

export const AnalyticsChamber: React.FC<AnalyticsChamberProps> = ({
  artworks,
  series,
  presets,
  vocabulary,
  usageLedger,
  usageSettings,
}) => {
  const stats = useMemo(() => {
    const rated = artworks.filter((a) => a.rating > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((s, a) => s + a.rating, 0) / rated.length
        : 0;
    const favorites = artworks.filter((a) => a.favorite).length;

    const tierCounts = { economy: 0, balanced: 0, masterpiece: 0 };
    artworks.forEach((a) => {
      tierCounts[a.tier] = (tierCounts[a.tier] ?? 0) + 1;
    });

    const providerCounts = new Map<string, number>();
    usageLedger.forEach((e) => {
      providerCounts.set(e.provider, (providerCounts.get(e.provider) ?? 0) + 1);
    });

    const tagCounts = new Map<string, number>();
    artworks.forEach((a) => {
      a.tags.forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1));
    });
    const topTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const topVocab = [...vocabulary]
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, 7);

    const blockedCount = usageLedger.filter((e) => e.status === 'blocked').length;

    return {
      avgRating,
      favorites,
      tierCounts,
      providerEntries: Array.from(providerCounts.entries()),
      topTags,
      topVocab,
      blockedCount,
      todayCount: getTodayUsageCount(usageLedger),
      monthSpend: getCurrentMonthSpendUsd(usageLedger),
      savedUsd: getTotalSimulatedSavingsUsd(usageLedger),
    };
  }, [artworks, vocabulary, usageLedger]);

  const maxTier = Math.max(
    1,
    stats.tierCounts.economy,
    stats.tierCounts.balanced,
    stats.tierCounts.masterpiece,
  );

  const maxVocabUse = Math.max(1, ...stats.topVocab.map((v) => v.usageCount));

  return (
    <div className="stack">
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Archived Plates</div>
          <div className="kpi-value">{artworks.length}</div>
          <div className="kpi-sub">
            {stats.favorites} favorited · across {series.length} series
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Curatorial Rating Avg</div>
          <div className="kpi-value">
            {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '—'} / 5
          </div>
          <div className="kpi-sub">{presets.length} versioned preset formulas</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Budget Protected</div>
          <div className="kpi-value font-mono" style={{ color: 'var(--accent-verdigris)' }}>
            ${stats.savedUsd.toFixed(2)}
          </div>
          <div className="kpi-sub">
            {stats.blockedCount} paid dispatch(es) intercepted by lock
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Daily Quota Used</div>
          <div className="kpi-value font-mono">
            {stats.todayCount} / {usageSettings.dailyRequestLimit}
          </div>
          <div className="kpi-sub">Month spend: ${stats.monthSpend.toFixed(2)}</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Quality Tier Distribution SVG */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Exposure Quality Mix</div>
              <h2 className="panel-title">Plates by Quality Tier</h2>
            </div>
          </div>
          <div className="panel-body">
            <svg viewBox="0 0 420 180" style={{ width: '100%', height: 180 }}>
              {(
                [
                  { key: 'economy', label: 'Economy ($0.04)', val: stats.tierCounts.economy, color: 'var(--ink-muted)' },
                  { key: 'balanced', label: 'Balanced ($0.13)', val: stats.tierCounts.balanced, color: 'var(--accent-verdigris)' },
                  { key: 'masterpiece', label: 'Masterpiece ($0.18)', val: stats.tierCounts.masterpiece, color: 'var(--accent-brass)' },
                ] as const
              ).map((row, idx) => {
                const y = 24 + idx * 52;
                const barW = Math.max(8, (row.val / maxTier) * 230);
                return (
                  <g key={row.key}>
                    <text
                      x={4}
                      y={y + 18}
                      fill="var(--ink-secondary)"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.label}
                    </text>
                    <rect
                      x={160}
                      y={y + 4}
                      width={230}
                      height={20}
                      rx={3}
                      fill="var(--bg-void)"
                      stroke="var(--border-hairline)"
                    />
                    <rect x={160} y={y + 4} width={barW} height={20} rx={3} fill={row.color} />
                    <text
                      x={400}
                      y={y + 18}
                      textAnchor="end"
                      fill="var(--ink-primary)"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {row.val}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Top Recurring Lexicon Motifs */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Stylistic Fingerprint</div>
              <h2 className="panel-title">Most Invoked Lexicon Motifs</h2>
            </div>
          </div>
          <div className="panel-body stack-sm">
            {stats.topVocab.map((v) => {
              const pct = Math.round((v.usageCount / maxVocabUse) * 100);
              return (
                <div key={v.id}>
                  <div className="row-between" style={{ fontSize: 12.5, marginBottom: 4 }}>
                    <span>{v.term}</span>
                    <span className="font-mono muted">{v.usageCount}×</span>
                  </div>
                  <div className="meter-track">
                    <div className="meter-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Provider Mix & Recurring Tags */}
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Engine Utilization</div>
              <h2 className="panel-title">Ledger Events by Provider</h2>
            </div>
          </div>
          <div className="panel-body stack-sm">
            {stats.providerEntries.length === 0 ? (
              <p className="muted">No provider ledger records yet.</p>
            ) : (
              stats.providerEntries.map(([provider, count]) => (
                <div key={provider} className="row-between">
                  <span className="font-mono" style={{ fontSize: 12.5 }}>
                    {provider}
                  </span>
                  <span className="badge badge-brass">{count} events</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-eyebrow">Archive Taxonomy</div>
              <h2 className="panel-title">Top Curatorial Tags</h2>
            </div>
          </div>
          <div className="panel-body">
            {stats.topTags.length === 0 ? (
              <p className="muted">Add tags to plates in the Gallery to surface motif clusters.</p>
            ) : (
              <div className="row wrap" style={{ gap: 8 }}>
                {stats.topTags.map(([tag, count]) => (
                  <span key={tag} className="badge badge-brass" style={{ padding: '6px 10px' }}>
                    #{tag} · {count}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
