import { describe, expect, it } from "vitest";
import { bandLabel, fmtInt, fmtM, fmtP, fmtPP, fmtPct, fmtRet, fmtSigned, fmtUsd } from "../data/format";

describe("formatters", () => {
  it("uses the Unicode minus and thousands separators", () => {
    expect(fmtInt(-1234567)).toBe("−1,234,567");
    expect(fmtSigned(567)).toBe("+567");
    expect(fmtSigned(-12)).toBe("−12");
    expect(fmtM(-7934300, 4)).toBe("−$7.9343M");
    expect(fmtM(15812400, 2, true)).toBe("+$15.81M");
  });
  it("keeps fractions and percentage points distinct", () => {
    expect(fmtPct(0.148863, 2)).toBe("14.89%");
    expect(fmtPP(-0.25, 3)).toBe("−0.250 pp");
    expect(fmtPP(1.59065, 2, false)).toBe("1.59 pp");
  });
  it("renders missing values as N/A, never zero", () => {
    expect(fmtPct(null)).toBe("N/A");
    expect(fmtUsd(undefined)).toBe("N/A");
    expect(fmtInt(Number.NaN)).toBe("N/A");
  });
  it("formats retention grid points and bounded p-values", () => {
    expect(fmtRet(0.8)).toBe("80%");
    expect(fmtRet(0.719429)).toBe("71.94%");
    expect(fmtP(0, "<0.000005")).toBe("p < 0.000005");
    expect(fmtP(0.0205)).toBe("p = 0.0205");
  });
  it("labels interval bands", () => {
    expect(bandLabel("[500.0, 5000.0)", "usd")).toBe("$500 – <$5k");
    expect(bandLabel("[-inf, 8.0)", "pct")).toBe("< 8%");
    expect(bandLabel("[100.0, inf)", "pct")).toBe("≥ 100%");
    expect(bandLabel("10+ years")).toBe("10+ years");
  });
});
