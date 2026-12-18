/**
 * Illustrative regression transformation (rq2-odds-calculator).
 * o = p/(1−p); o' = o·exp(β·Δ); p' = o'/(1+o').
 * Holds every other model variable fixed. Not an average marginal effect, not personal underwriting.
 */
export function toOdds(p: number): number {
  if (!(p > 0 && p < 1)) throw new Error("baseline probability must be strictly between 0 and 1");
  return p / (1 - p);
}

export function shiftProbability(p: number, beta: number, delta: number): { odds: number; newOdds: number; newP: number; oddsRatio: number } {
  const odds = toOdds(p);
  const oddsRatio = Math.exp(beta * delta);
  const newOdds = odds * oddsRatio;
  return { odds, newOdds, newP: newOdds / (1 + newOdds), oddsRatio };
}

/** Coefficients from the explanatory logit (notebook cell 30), per stated unit. */
export const LOGIT_TERMS = [
  { key: "fico_10", label: "FICO score", unit: 10, unitLabel: "points", beta: -0.1137, step: 10, min: -100, max: 100 },
  { key: "dti_5", label: "Debt-to-income", unit: 5, unitLabel: "pp", beta: 0.0631, step: 1, min: -20, max: 20 },
  { key: "lti_10", label: "Loan-to-income", unit: 10, unitLabel: "pp", beta: 0.1631, step: 1, min: -20, max: 30 },
  { key: "inq_last_6mths", label: "Inquiries (6 months)", unit: 1, unitLabel: "inquiries", beta: 0.1679, step: 1, min: -3, max: 6 },
  { key: "log_income", label: "Annual income", unit: 1, unitLabel: "log-units (×2.718)", beta: -0.3045, step: 0.1, min: -1, max: 1 },
] as const;

export type LogitKey = (typeof LOGIT_TERMS)[number]["key"];

/** β per natural unit (e.g. per FICO point) from β per reported unit (e.g. per 10 points). */
export function betaPerNatural(key: LogitKey): number {
  const t = LOGIT_TERMS.find((x) => x.key === key)!;
  return t.beta / t.unit;
}
