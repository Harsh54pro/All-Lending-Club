/** Display formatting only. Data stay in canonical units (fractions, whole dollars, counts). */

const MINUS = "−";

function sign(n: number, s: string): string {
  return n < 0 ? MINUS + s : s;
}

export function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Integer count with thousands separators. */
export function fmtInt(v: number | null | undefined): string {
  if (!isNum(v)) return "N/A";
  return sign(v, Math.round(Math.abs(v)).toLocaleString("en-US"));
}

/** Fraction -> percent string. */
export function fmtPct(v: number | null | undefined, digits = 2): string {
  if (!isNum(v)) return "N/A";
  return sign(v, `${(Math.abs(v) * 100).toFixed(digits)}%`);
}

/** Signed percentage-point difference from two fractions or a pp value. */
export function fmtPP(pp: number | null | undefined, digits = 3, signed = true): string {
  if (!isNum(pp)) return "N/A";
  const s = `${Math.abs(pp).toFixed(digits)} pp`;
  if (!signed) return sign(pp, s);
  return pp > 0 ? `+${s}` : pp < 0 ? MINUS + s : s;
}

/** Whole dollars -> $M with fixed decimals (sources are mostly reported in $M at 4 dp). */
export function fmtM(usd: number | null | undefined, digits = 2, signed = false): string {
  if (!isNum(usd)) return "N/A";
  const m = Math.abs(usd) / 1e6;
  const s = `$${m.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}M`;
  if (signed && usd > 0) return `+${s}`;
  return sign(usd, s);
}

export function fmtB(usd: number | null | undefined, digits = 3): string {
  if (!isNum(usd)) return "N/A";
  return sign(usd, `$${(Math.abs(usd) / 1e9).toFixed(digits)}B`);
}

/** Compact currency for axes: $3.6B / $250M / $12k. */
export function fmtUsdShort(usd: number | null | undefined): string {
  if (!isNum(usd)) return "N/A";
  const a = Math.abs(usd);
  let s: string;
  if (a >= 1e9) s = `$${(a / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  else if (a >= 1e6) s = `$${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1)}M`;
  else if (a >= 1e3) s = `$${(a / 1e3).toFixed(a >= 1e5 ? 0 : 1)}k`;
  else s = `$${a.toFixed(0)}`;
  return sign(usd, s);
}

export function fmtUsd(usd: number | null | undefined, digits = 0): string {
  if (!isNum(usd)) return "N/A";
  return sign(usd, `$${Math.abs(usd).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`);
}

export function fmtNum(v: number | null | undefined, digits = 4): string {
  if (!isNum(v)) return "N/A";
  return sign(v, Math.abs(v).toFixed(digits));
}

export function fmtSigned(v: number | null | undefined, digits = 0): string {
  if (!isNum(v)) return "N/A";
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return v > 0 ? `+${s}` : v < 0 ? MINUS + s : s;
}

export function fmtP(p: number | null | undefined, bound?: string | null): string {
  if (bound) return `p ${bound.replace("<", "< ")}`;
  if (!isNum(p)) return "N/A";
  if (p < 0.0001) return "p < 0.0001";
  return `p = ${p.toFixed(p < 0.01 ? 5 : 4)}`;
}

/** Retention label: 0.8 -> "80%", 0.719429 -> "71.94%". */
export function fmtRet(f: number): string {
  const p = f * 100;
  return Math.abs(p - Math.round(p)) < 1e-6 ? `${Math.round(p)}%` : `${p.toFixed(2)}%`;
}

export function close(a: number, b: number, tol = 1e-6): boolean {
  return Math.abs(a - b) <= tol;
}

/** "[500.0, 5000.0)" → "$500–$5,000" etc. Labels that are not intervals pass through. */
export function bandLabel(band: string, unit: "usd" | "pct" | "plain" = "plain"): string {
  const m = band.match(/^\[\s*(-?inf|-?[\d.]+)\s*,\s*(-?inf|-?[\d.]+)\s*\)$/);
  if (!m) return band;
  const f = (s: string) => {
    if (s.includes("inf")) return null;
    const v = Number(s);
    if (unit === "usd") return v >= 1000 ? `$${(v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `$${v}`;
    if (unit === "pct") return `${v}%`;
    return v.toLocaleString("en-US");
  };
  const a = f(m[1]),
    b = f(m[2]);
  if (a === null) return `< ${b}`;
  if (b === null) return `≥ ${a}`;
  return `${a} – <${b}`;
}
