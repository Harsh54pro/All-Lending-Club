import { describe, expect, it } from "vitest";
import fixed from "../../public/data/rq3/fixed_volume.json";
import paired from "../../public/data/rq3/paired.json";
import appetite from "../../public/data/rq3/appetite.json";
import joint from "../../public/data/rq4/joint.json";
import sens from "../../public/data/rq4/sensitivity.json";
import { RETENTION_GRID, appetitePoint, compareVolume, fixedPoint, jointCell, jointHighlights, pairedPoint, realisedBreach, sensitivityScenario, sensitivitySummary, swaps } from "../labs/scenario";
import type { AppetiteRow, FixedVolumeRow, JointRow, PairedRow, SensitivityRow } from "../data/types";

const fv = (fixed as any).rows as FixedVolumeRow[];

describe("RQ3 fixed volume", () => {
  it("reproduces the 80% Contract vs LC comparison from exact counts", () => {
    const c = compareVolume(fv, "contract_lgb_cal", "lc_subgrade", 0.8)!;
    expect(c.model.loans_retained).toBe(226420);
    expect(c.sameCount).toBe(true);
    expect(c.model.actual_defaults).toBe(26441);
    expect(c.benchmark.actual_defaults).toBe(27008);
    expect(c.fewerDefaults).toBe(567);
    expect(c.rateDiffPP).toBeCloseTo(-0.2504, 3);
  });
  it("never interpolates between grid points", () => {
    expect(fixedPoint(fv, "contract_lgb_cal", 0.85)).toBeNull();
    expect(compareVolume(fv, "contract_lgb_cal", "lc_subgrade", 0.75)).toBeNull();
  });
  it("has every model at every grid point", () => {
    for (const m of ["lc_subgrade", "linear_logit", "independent_lgb_cal", "hybrid_subgrade_lgb_cal", "contract_lgb_cal"] as const)
      for (const r of RETENTION_GRID) expect(fixedPoint(fv, m, r), `${m}@${r}`).not.toBeNull();
  });
});

describe("RQ3 paired evidence", () => {
  it("matches the swap arithmetic at 80%", () => {
    const p = pairedPoint((paired as any).rows as PairedRow[], "contract_lgb_cal", 0.8)!;
    const s = swaps(p);
    expect(p.decisions_differ).toBe(40748);
    expect(s.eachWay).toBe(20374);
    expect(p.removed).toBe(4753);
    expect(p.introduced).toBe(4186);
    expect(s.net).toBe(567);
    expect(p.ci_lower).toBe(381);
    expect(p.ci_upper).toBe(752);
  });
});

describe("RQ3 appetite", () => {
  const rows = (appetite as any).rows as AppetiteRow[];
  it("exports 27 of 75 combinations and disables the rest", () => {
    expect(rows.length).toBe(27);
    expect(appetitePoint(rows, "lc_subgrade", 0.125, 1.0)).toBeNull();
  });
  it("stored breach flags agree with observed vs limit", () => {
    for (const r of rows) expect(r.breach).toBe(realisedBreach(r));
  });
});

describe("RQ4 joint optimiser", () => {
  const rows = (joint as any).rows as JointRow[];
  it("separates the best cell from the best compliant cell", () => {
    const h = jointHighlights(rows);
    expect(h.best.approx_npv_usd).toBe(14970400);
    expect(h.best.breach).toBe(true);
    expect(h.best.observed_pd!).toBeCloseTo(0.103664, 5);
    expect(h.bestCompliant.approx_npv_usd).toBe(14475200);
    expect(h.bestCompliant.appetite).toBeCloseTo(0.125, 9);
    expect(h.bestCompliant.breach).toBe(false);
  });
  it("returns null for cells outside the 4×4 grid", () => {
    expect(rows.length).toBe(16);
    expect(jointCell(rows, 0.6, 0.1)).toBeNull();
  });
});

describe("RQ4 sensitivity", () => {
  const rows = (sens as any).rows as SensitivityRow[];
  it("summarises the twelve recomputed scenarios", () => {
    const s = sensitivitySummary(rows);
    expect(s.scenarios).toBe(12);
    expect(s.bothBeatAll).toBe(12);
    expect(s.profitWins + s.riskWins).toBe(12);
    expect([s.profitWins, s.riskWins].sort()).toEqual([5, 7]);
  });
  it("makes every policy negative at 7% funding", () => {
    const m = sensitivityScenario(rows, "Funding 7%");
    for (const p of ["accept_all", "expected_profit", "risk_min"] as const) expect(m[p]!.approx_npv_usd).toBeLessThan(0);
  });
});
