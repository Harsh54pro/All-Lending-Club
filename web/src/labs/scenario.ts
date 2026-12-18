import type { AppetiteRow, FixedVolumeRow, ModelId, PairedRow, SensitivityRow, JointRow, PolicyId } from "../data/types";

/** Selectors over the verified scenario grids. They never interpolate: unsupported keys return null. */

export const RETENTION_GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1.0];
export const CAPITAL_GRID = [0.3, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1.0];
export const APPETITE_GRID = [0.05, 0.075, 0.1, 0.125, 0.15];
export const STRESS_GRID = [1.0, 1.1, 1.2];
export const PAIRED_GRID = [0.5, 0.7, 0.8, 0.9, 0.95];

const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function fixedPoint(rows: FixedVolumeRow[], model: ModelId, retention: number): FixedVolumeRow | null {
  return rows.find((r) => r.model_id === model && eq(r.requested_retention, retention)) ?? null;
}

export interface VolumeComparison {
  model: FixedVolumeRow;
  benchmark: FixedVolumeRow;
  sameCount: boolean;
  fewerDefaults: number;
  rateDiffPP: number;
  relativeReduction: number;
  capitalDiff: number;
}

/** Equal-volume comparison; differences are computed from exact counts, never from rounded rates. */
export function compareVolume(rows: FixedVolumeRow[], model: ModelId, bench: ModelId, retention: number): VolumeComparison | null {
  const a = fixedPoint(rows, model, retention);
  const b = fixedPoint(rows, bench, retention);
  if (!a || !b) return null;
  const fewer = b.actual_defaults - a.actual_defaults;
  return {
    model: a,
    benchmark: b,
    sameCount: a.loans_retained === b.loans_retained,
    fewerDefaults: fewer,
    rateDiffPP: (a.actual_defaults / a.loans_retained - b.actual_defaults / b.loans_retained) * 100,
    relativeReduction: b.actual_defaults ? fewer / b.actual_defaults : 0,
    capitalDiff: a.capital_deployed_usd - b.capital_deployed_usd,
  };
}

export function appetitePoint(rows: AppetiteRow[], model: ModelId, appetite: number, stress: number): AppetiteRow | null {
  return rows.find((r) => r.model_id === model && eq(r.appetite, appetite) && eq(r.stress, stress)) ?? null;
}

export function appetiteSupported(rows: AppetiteRow[], model: ModelId): { appetite: number; stress: number }[] {
  return rows.filter((r) => r.model_id === model).map((r) => ({ appetite: r.appetite, stress: r.stress }));
}

/** Realised breach is evaluated independently of the stored flag (used in tests). */
export function realisedBreach(r: AppetiteRow | JointRow): boolean | null {
  if (r.observed_pd === null) return null;
  return r.observed_pd > r.appetite;
}

export function pairedPoint(rows: PairedRow[], model: ModelId, retention: number): PairedRow | null {
  return rows.find((r) => r.model_id === model && eq(r.retention, retention)) ?? null;
}

/** Swap arithmetic at equal count: each portfolio drops the loans the other keeps. */
export function swaps(p: PairedRow) {
  return { eachWay: p.decisions_differ / 2, removed: p.removed, introduced: p.introduced, net: p.removed - p.introduced };
}

export function sensitivityScenario(rows: SensitivityRow[], scenario: string): Record<PolicyId, SensitivityRow | undefined> {
  const out = {} as Record<PolicyId, SensitivityRow | undefined>;
  rows.filter((r) => r.scenario === scenario).forEach((r) => (out[r.policy_id] = r));
  return out;
}

export function sensitivitySummary(rows: SensitivityRow[]) {
  const scen = [...new Set(rows.map((r) => r.scenario))];
  let bothBeatAll = 0,
    profitWins = 0,
    riskWins = 0,
    profitPositive = 0,
    riskPositive = 0;
  for (const s of scen) {
    const m = sensitivityScenario(rows, s);
    const all = m.accept_all!.approx_npv_usd, p = m.expected_profit!.approx_npv_usd, r = m.risk_min!.approx_npv_usd;
    if (p > all && r > all) bothBeatAll++;
    if (p > r) profitWins++;
    else riskWins++;
    if (p > 0) profitPositive++;
    if (r > 0) riskPositive++;
  }
  return { scenarios: scen.length, bothBeatAll, profitWins, riskWins, profitPositive, riskPositive };
}

export function jointCell(rows: JointRow[], budget: number, appetite: number): JointRow | null {
  return rows.find((r) => eq(r.budget, budget) && eq(r.appetite, appetite)) ?? null;
}

/** Highest realised NPV overall and among cells that satisfy their own realised limit. Retrospective, not a recommendation. */
export function jointHighlights(rows: JointRow[]) {
  const best = rows.reduce((a, b) => (b.approx_npv_usd > a.approx_npv_usd ? b : a));
  const compliant = rows.filter((r) => !r.breach);
  const bestCompliant = compliant.reduce((a, b) => (b.approx_npv_usd > a.approx_npv_usd ? b : a));
  return { best, bestCompliant };
}
