import type {
  ProviderId,
  QualityTier,
  UsageLedgerEntry,
  UsageSettings,
} from '../types/atelier';

export const FREE_PROVIDERS: ProviderId[] = ['atelier-darkroom', 'local-sd'];

export function isFreeProvider(provider: ProviderId): boolean {
  return FREE_PROVIDERS.includes(provider);
}

export function getTodayUsageCount(ledger: UsageLedgerEntry[]): number {
  const today = new Date().toISOString().slice(0, 10);
  return ledger.filter(
    (entry) =>
      entry.timestamp.slice(0, 10) === today &&
      (entry.status === 'completed' || entry.status === 'simulated'),
  ).length;
}

export function getCurrentMonthSpendUsd(ledger: UsageLedgerEntry[]): number {
  const monthPrefix = new Date().toISOString().slice(0, 7);
  return ledger
    .filter((entry) => entry.timestamp.slice(0, 7) === monthPrefix && entry.status === 'completed')
    .reduce((sum, entry) => sum + (entry.actualCostUsd || 0), 0);
}

export function getTotalSimulatedSavingsUsd(ledger: UsageLedgerEntry[]): number {
  return ledger
    .filter((entry) => entry.status === 'simulated' || entry.status === 'blocked')
    .reduce((sum, entry) => sum + (entry.estimatedCostUsd || 0), 0);
}

export interface BudgetGuardResult {
  allowed: boolean;
  isFree: boolean;
  estimatedUnitCostUsd: number;
  projectedActualCostUsd: number;
  todayCount: number;
  dailyLimit: number;
  monthSpendUsd: number;
  monthlyBudgetUsd: number;
  blockReason?: string;
  warnings: string[];
}

export function evaluateBudgetGuard(
  provider: ProviderId,
  tier: QualityTier,
  count: number,
  settings: UsageSettings,
  ledger: UsageLedgerEntry[],
): BudgetGuardResult {
  const isFree = isFreeProvider(provider);
  const estimatedUnitCostUsd = settings.estimatedCostPerImage[tier] ?? 0.13;
  const projectedActualCostUsd = isFree ? 0 : Number((estimatedUnitCostUsd * count).toFixed(4));
  const todayCount = getTodayUsageCount(ledger);
  const monthSpendUsd = getCurrentMonthSpendUsd(ledger);
  const warnings: string[] = [];

  if (todayCount + count > settings.dailyRequestLimit) {
    return {
      allowed: false,
      isFree,
      estimatedUnitCostUsd,
      projectedActualCostUsd,
      todayCount,
      dailyLimit: settings.dailyRequestLimit,
      monthSpendUsd,
      monthlyBudgetUsd: settings.monthlyBudgetUsd,
      blockReason: `Daily request limit reached (${todayCount}/${settings.dailyRequestLimit} used today; requested +${count}). Increase the daily limit in Ledger & Guardrails or wait until tomorrow.`,
      warnings,
    };
  }

  if (!isFree) {
    if (settings.zeroPaidSpendingMode) {
      return {
        allowed: false,
        isFree,
        estimatedUnitCostUsd,
        projectedActualCostUsd,
        todayCount,
        dailyLimit: settings.dailyRequestLimit,
        monthSpendUsd,
        monthlyBudgetUsd: settings.monthlyBudgetUsd,
        blockReason:
          'Zero-Paid Spending Mode is active. Paid cloud providers are hard-blocked ($0.00 policy). Switch to Atelier Darkroom or Local SD, or disengage Zero-Paid Mode in Guardrails.',
        warnings,
      };
    }

    if (settings.spendingLockEngaged) {
      return {
        allowed: false,
        isFree,
        estimatedUnitCostUsd,
        projectedActualCostUsd,
        todayCount,
        dailyLimit: settings.dailyRequestLimit,
        monthSpendUsd,
        monthlyBudgetUsd: settings.monthlyBudgetUsd,
        blockReason:
          'Spending Lock is engaged. Unlock the Spending Lock explicitly before dispatching paid API requests.',
        warnings,
      };
    }

    if (monthSpendUsd + projectedActualCostUsd > settings.monthlyBudgetUsd) {
      return {
        allowed: false,
        isFree,
        estimatedUnitCostUsd,
        projectedActualCostUsd,
        todayCount,
        dailyLimit: settings.dailyRequestLimit,
        monthSpendUsd,
        monthlyBudgetUsd: settings.monthlyBudgetUsd,
        blockReason: `Monthly budget ceiling exceeded ($${monthSpendUsd.toFixed(2)} spent + $${projectedActualCostUsd.toFixed(2)} projected > $${settings.monthlyBudgetUsd.toFixed(2)} limit).`,
        warnings,
      };
    }

    if (
      settings.monthlyBudgetUsd > 0 &&
      (monthSpendUsd + projectedActualCostUsd) / settings.monthlyBudgetUsd >= 0.8
    ) {
      warnings.push('This request will exceed 80% of your monthly budget.');
    }
  }

  if (todayCount + count === settings.dailyRequestLimit) {
    warnings.push('This run will consume your final remaining daily request slot.');
  }

  return {
    allowed: true,
    isFree,
    estimatedUnitCostUsd,
    projectedActualCostUsd,
    todayCount,
    dailyLimit: settings.dailyRequestLimit,
    monthSpendUsd,
    monthlyBudgetUsd: settings.monthlyBudgetUsd,
    warnings,
  };
}
