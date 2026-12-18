/**
 * Illustrative single-loan economics (rq4-single-loan-calculator).
 * Pure functions; every input is synthetic. Not the empirical segmented payoff model.
 *
 * Conventions
 *  - Level monthly payment amortisation at the annual contract rate / 12 (0% handled exactly).
 *  - Discounting: monthly rate d = (1 + annual)^(1/12) − 1, receipts at the end of month t.
 *  - Default in month m (1..n): installments for months 1..m−1 are received; nothing from month m on.
 *    The exposure is the balance after m−1 payments. Net recovery = (1 − LGD) × exposure,
 *    received at month m + recovery delay. m = n means default on the last installment.
 *  - Upfront cost = cost rate × funded amount, paid once at t = 0. The discount rate is the
 *    cost of capital, so no further capital charge is subtracted.
 */

export interface LoanInputs {
  amount: number;
  annualRate: number;
  termMonths: number;
  defaultMonth: number;
  lgd: number;
  discountRate: number;
  upfrontCost: number;
  recoveryDelay: number;
  pd: number;
}

export interface ScheduleRow {
  month: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
}

export function monthlyPayment(amount: number, annualRate: number, n: number): number {
  if (n <= 0) throw new Error("term must be positive");
  const r = annualRate / 12;
  if (Math.abs(r) < 1e-12) return amount / n;
  return (amount * r) / (1 - Math.pow(1 + r, -n));
}

export function schedule(amount: number, annualRate: number, n: number): ScheduleRow[] {
  const pmt = monthlyPayment(amount, annualRate, n);
  const r = annualRate / 12;
  const rows: ScheduleRow[] = [];
  let bal = amount;
  for (let t = 1; t <= n; t++) {
    const interest = bal * r;
    let principal = pmt - interest;
    if (t === n) principal = bal; // close rounding drift exactly
    bal = Math.max(0, bal - principal);
    rows.push({ month: t, payment: t === n ? principal + interest : pmt, interest, principal, balance: bal });
  }
  return rows;
}

export function monthlyDiscount(annual: number): number {
  return Math.pow(1 + annual, 1 / 12) - 1;
}

export interface LoanResult {
  payment: number;
  schedule: ScheduleRow[];
  scheduledTotal: number;
  goodNpv: number;
  exposureAtDefault: number;
  recovery: number;
  defaultNpv: number;
  upfront: number;
  expectedNpv: number;
  breakEvenPd: number | null;
  goodReturn: number;
  defaultReturn: number;
}

export function evaluateLoan(i: LoanInputs): LoanResult {
  validate(i);
  const n = i.termMonths;
  const sch = schedule(i.amount, i.annualRate, n);
  const d = monthlyDiscount(i.discountRate);
  const df = (t: number) => Math.pow(1 + d, -t);
  const upfront = i.upfrontCost * i.amount;

  let pvGood = 0;
  for (const r of sch) pvGood += r.payment * df(r.month);
  const goodNpv = pvGood - i.amount - upfront;

  const m = Math.min(Math.max(1, Math.round(i.defaultMonth)), n);
  let pvDef = 0;
  for (const r of sch) if (r.month < m) pvDef += r.payment * df(r.month);
  const ead = m === 1 ? i.amount : sch[m - 2].balance;
  const recovery = (1 - i.lgd) * ead;
  pvDef += recovery * df(m + i.recoveryDelay);
  const defaultNpv = pvDef - i.amount - upfront;

  const G = goodNpv + upfront; // payoff before upfront cost
  const B = defaultNpv + upfront;
  const C = upfront;
  const expectedNpv = (1 - i.pd) * G + i.pd * B - C;
  const breakEvenPd = G > B ? clamp01((G - C) / (G - B)) : null;
  return {
    payment: sch[0]?.payment ?? 0,
    schedule: sch,
    scheduledTotal: sch.reduce((s, r) => s + r.payment, 0),
    goodNpv,
    exposureAtDefault: ead,
    recovery,
    defaultNpv,
    upfront,
    expectedNpv,
    breakEvenPd,
    goodReturn: goodNpv / i.amount,
    defaultReturn: defaultNpv / i.amount,
  };
}

/** Expected-NPV line against PD for the payoff chart: EP(p) = (1−p)G + pB − C. */
export function expectedNpvAt(pd: number, r: LoanResult): number {
  const G = r.goodNpv + r.upfront;
  const B = r.defaultNpv + r.upfront;
  return (1 - pd) * G + pd * B - r.upfront;
}

/**
 * Empirical segment line (rq4-profit-v-risk): expected return per funded dollar
 * ER(p) = (g − c) − (g − b)·p with g, b the shrunk conditional payoff ratios and c the upfront cost rate.
 */
export function segmentReturn(g: number, b: number, c: number, p: number): number {
  return g - c - (g - b) * p;
}
export function segmentBreakEven(g: number, b: number, c: number): number | null {
  if (!(g > b)) return null;
  return clamp01((g - c) / (g - b));
}

function clamp01(x: number) {
  return Math.min(1, Math.max(0, x));
}

function validate(i: LoanInputs) {
  const bad = (m: string) => {
    throw new Error(m);
  };
  if (!(i.amount > 0)) bad("amount must be positive");
  if (!(i.annualRate >= 0 && i.annualRate < 1)) bad("rate must be in [0, 1)");
  if (!(i.termMonths >= 1 && Number.isInteger(i.termMonths))) bad("term must be a positive integer");
  if (!(i.lgd >= 0 && i.lgd <= 1)) bad("LGD must be in [0, 1]");
  if (!(i.pd >= 0 && i.pd <= 1)) bad("PD must be in [0, 1]");
  if (!(i.discountRate > -1)) bad("discount rate must exceed −100%");
  if (!(i.upfrontCost >= 0)) bad("cost must be non-negative");
  if (!(i.recoveryDelay >= 0)) bad("delay must be non-negative");
}
