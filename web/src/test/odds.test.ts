import { describe, expect, it } from "vitest";
import { LOGIT_TERMS, betaPerNatural, shiftProbability, toOdds } from "../labs/odds";
import econ from "../../public/data/rq2/econ_logit.json";

describe("odds transformation", () => {
  it("round-trips probability through odds", () => {
    const r = shiftProbability(0.2, 0, 1);
    expect(r.newP).toBeCloseTo(0.2, 12);
    expect(toOdds(0.5)).toBe(1);
  });
  it("rejects degenerate baselines", () => {
    expect(() => toOdds(0)).toThrow();
    expect(() => toOdds(1)).toThrow();
  });
  it("uses coefficients consistent with the exported odds ratios", () => {
    const rows = (econ as any).rows as { level: string; odds_ratio: number }[];
    for (const t of LOGIT_TERMS) {
      const r = rows.find((x) => x.level === t.key)!;
      expect(r, t.key).toBeTruthy();
      expect(Math.exp(t.beta)).toBeCloseTo(r.odds_ratio, 3);
    }
    expect(betaPerNatural("fico_10")).toBeCloseTo(-0.01137, 6);
  });
});
