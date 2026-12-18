import { COLORS } from "../data/registry";

/** Shared option fragments so every chart reads as one system. */

export const grid = (o: Partial<{ left: number | string; right: number | string; top: number | string; bottom: number | string }> = {}) => ({
  left: 8,
  right: 18,
  top: 40,
  bottom: 8,
  containLabel: true,
  ...o,
});

export const pctAxis = (name?: string, digits = 0, extra: Record<string, unknown> = {}) => ({
  type: "value",
  name,
  nameLocation: "middle",
  nameGap: 44,
  axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(digits)}%` },
  ...extra,
});

export const usdMAxis = (name?: string, extra: Record<string, unknown> = {}) => ({
  type: "value",
  name,
  nameLocation: "middle",
  nameGap: 50,
  axisLabel: { formatter: (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v / 1e6).toFixed(0)}M` },
  ...extra,
});

export const zeroLine = (label = "0") => ({
  silent: true,
  symbol: "none",
  lineStyle: { color: COLORS.ink, type: "solid", width: 1.2 },
  label: { show: !!label, formatter: label, color: COLORS.slate, fontSize: 11 },
  data: [{ yAxis: 0 }],
});

export const tooltipAxis = (formatter?: (params: any) => string) => ({
  trigger: "axis",
  axisPointer: { type: "line", lineStyle: { color: "#9AA8B8", type: "dashed" } },
  confine: true,
  ...(formatter ? { formatter } : {}),
});

export const tooltipItem = (formatter?: (params: any) => string) => ({
  trigger: "item",
  confine: true,
  ...(formatter ? { formatter } : {}),
});

export const dot = (color: string) =>
  `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${color};margin-right:6px"></span>`;

export const lineType = (l: "solid" | "dashed" | "dotted") => l;

/** Escape text before it is placed in a tooltip's HTML. */
export function esc(s: unknown): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
function luminance(r: number, g: number, b: number): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
export function contrast(l1: number, l2: number): number {
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
/**
 * Background and text colour for a translucent cell drawn on white. The text colour is whichever of white or ink
 * has the higher contrast against the blended background, which is always at least 4.5:1.
 */
export function cellColors(rgb: [number, number, number], alpha: number): { background: string; color: string } {
  const a = Math.max(0, Math.min(1, alpha));
  let mix = rgb.map((c) => Math.round(255 * (1 - a) + c * a)) as [number, number, number];
  const ink = COLORS.ink.replace("#", "");
  const li = luminance(parseInt(ink.slice(0, 2), 16), parseInt(ink.slice(2, 4), 16), parseInt(ink.slice(4, 6), 16));
  let lb = luminance(...mix);
  // Near the crossover neither text colour reaches 4.5:1; shade the cell slightly until white text does.
  while (Math.max(contrast(1, lb), contrast(li, lb)) < 4.5) {
    mix = mix.map((c) => Math.floor(c * 0.96)) as [number, number, number];
    lb = luminance(...mix);
  }
  const color = contrast(1, lb) >= contrast(li, lb) ? "#fff" : COLORS.ink;
  return { background: `rgb(${mix.join(",")})`, color };
}
