import { describe, expect, it } from "vitest";
import { cellColors, contrast } from "../charts/helpers";

function lum(css: string): number {
  const m = css.startsWith("#") ? [1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)) : css.match(/\d+/g)!.slice(0, 3).map(Number);
  const c = m.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const WHITE = "#ffffff";

describe("heat-cell text contrast", () => {
  it("meets WCAG AA (4.5:1) for every base colour and opacity used on the site", () => {
    const bases: [number, number, number][] = [[8, 127, 131], [24, 114, 74], [180, 35, 56], [121, 83, 182]];
    for (const b of bases)
      for (let a = 0; a <= 1.0001; a += 0.02) {
        const c = cellColors(b, a);
        const fg = c.color === "#fff" ? WHITE : c.color;
        expect(contrast(lum(fg), lum(c.background)), `${b} @ ${a.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
      }
  });
});
