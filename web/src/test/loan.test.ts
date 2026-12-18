import { describe, expect, it } from "vitest";
import { evaluateLoan, expectedNpvAt, monthlyPayment, schedule, segmentBreakEven, segmentReturn, type LoanInputs } from "../labs/loan";

const base: LoanInputs = { amount: 10000, annualRate: 0.12, termMonths: 36, defaultMonth: 18, lgd: 0.9, discountRate: 0.05, upfrontCost: 0.01, recoveryDelay: 6, pd: 0.15 };

describe("amortisation", () => {
  it("matches the standard level payment", () => {
    expect(monthlyPayment(10000, 0.12, 36)).toBeCloseTo(332.1431, 3);
  });
  it("handles a 0% rate exactly", () => {
    expect(monthlyPayment(3600, 0, 36)).toBe(100);
    const s = schedule(3600, 0, 36);
    expect(s[35].balance).toBe(0);
    expect(s.every((r) => r.interest === 0)).toBe(true);
  });
  it("repays the principal exactly by the last month", () => {
    const s = schedule(10000, 0.12, 36);
    expect(s[35].balance).toBe(0);
    expect(s.reduce((a, r) => a + r.principal, 0)).toBeCloseTo(10000, 8);
  });
});

describe("single-loan economics", () => {
  it("default in month 1 exposes the whole amount", () => {
    const r = evaluateLoan({ ...base, defaultMonth: 1 });
    expect(r.exposureAtDefault).toBe(10000);
  });
  it("expected NPV is linear in PD and zero at break-even", () => {
    const r = evaluateLoan(base);
    expect(r.breakEvenPd).not.toBeNull();
    expect(expectedNpvAt(r.breakEvenPd!, r)).toBeCloseTo(0, 6);
    expect(expectedNpvAt(base.pd, r)).toBeCloseTo(r.expectedNpv, 8);
    expect(expectedNpvAt(0, r)).toBeCloseTo(r.goodNpv, 8);
    expect(expectedNpvAt(1, r)).toBeCloseTo(r.defaultNpv, 8);
  });
  it("counts the upfront cost once", () => {
    const a = evaluateLoan({ ...base, upfrontCost: 0 });
    const b = evaluateLoan(base);
    expect(a.goodNpv - b.goodNpv).toBeCloseTo(100, 8);
  });
  it("rejects invalid inputs instead of returning numbers", () => {
    expect(() => evaluateLoan({ ...base, amount: 0 })).toThrow();
    expect(() => evaluateLoan({ ...base, lgd: 1.2 })).toThrow();
    expect(() => evaluateLoan({ ...base, pd: -0.1 })).toThrow();
    expect(() => evaluateLoan({ ...base, termMonths: 2.5 })).toThrow();
  });
});

describe("segment lines", () => {
  it("follows ER = (g − c) − (g − b)·p", () => {
    expect(segmentReturn(0.10654, -0.41014, 0.01, 0)).toBeCloseTo(0.09654, 10);
    const pStar = segmentBreakEven(0.10654, -0.41014, 0.01)!;
    expect(segmentReturn(0.10654, -0.41014, 0.01, pStar)).toBeCloseTo(0, 10);
  });
  it("has no break-even when the default payoff is not worse", () => {
    expect(segmentBreakEven(0.1, 0.2, 0.01)).toBeNull();
  });
});
