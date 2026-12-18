import { COLORS } from "../data/registry";
import { esc, grid } from "./helpers";

export interface ForestRow {
  label: string;
  or: number;
  lo: number;
  hi: number;
  p?: string;
  color?: string;
}

/** Horizontal odds-ratio forest on a log axis with a reference line at 1. Rows must have finite positive values. */
export function forestOption(rows: ForestRow[], o: { xName: string; min?: number; max?: number }) {
  return {
    grid: grid({ top: 10, bottom: 38, left: 8, right: 24 }),
    tooltip: {
      trigger: "item",
      formatter: (q: any) => {
        const r = rows[q.dataIndex];
        if (!r) return "";
        return `<b>${esc(r.label)}</b><br/>Odds ratio <b>${r.or.toFixed(4)}</b><br/>95% CI [${r.lo.toFixed(4)}, ${r.hi.toFixed(4)}]${r.p ? `<br/>${esc(r.p)}` : ""}`;
      },
    },
    xAxis: { type: "log", logBase: 10, min: o.min, max: o.max, name: o.xName, nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => (v >= 1 ? v.toFixed(v < 10 ? 1 : 0) : v.toPrecision(2)) } },
    yAxis: { type: "category", data: rows.map((r) => r.label), inverse: true, axisTick: { show: false }, axisLabel: { fontSize: 11, width: 170, overflow: "truncate" } },
    series: [
      {
        type: "custom",
        silent: true,
        encode: { x: [0, 1], y: 2 },
        renderItem: (_: any, api: any) => {
          const a = api.coord([api.value(0), api.value(2)]);
          const b = api.coord([api.value(1), api.value(2)]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: api.visual("color"), lineWidth: 2 } };
        },
        data: rows.map((r, i) => ({ value: [r.lo, r.hi, i], itemStyle: { color: r.color ?? COLORS.slate } })),
      },
      {
        type: "scatter",
        symbol: "diamond",
        symbolSize: 10,
        data: rows.map((r, i) => ({ value: [r.or, i], itemStyle: { color: r.color ?? (r.or > 1 ? COLORS.loss : COLORS.accent) } })),
        markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false }, data: [{ xAxis: 1 }] },
      },
    ],
  };
}

/** Horizontal bar ranking (e.g. IV, VIF, SMD, CSI). */
export function rankBars(rows: { label: string; value: number; color?: string }[], o: { xName: string; fmt: (v: number) => string; marks?: { x: number; label: string; color?: string }[]; min?: number; max?: number }) {
  return {
    grid: grid({ top: 10, bottom: 38, left: 8, right: 56 }),
    tooltip: { trigger: "item", formatter: (q: any) => `${esc(q.name)}: <b>${o.fmt(q.value)}</b>` },
    xAxis: { type: "value", min: o.min, max: o.max, name: o.xName, nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "category", data: rows.map((r) => r.label), inverse: true, axisTick: { show: false }, axisLabel: { fontSize: 11 } },
    series: [
      {
        type: "bar",
        barMaxWidth: 16,
        data: rows.map((r) => ({ value: r.value, name: r.label, itemStyle: { color: r.color ?? COLORS.accent } })),
        label: { show: true, position: "right", formatter: (q: any) => o.fmt(q.value), color: COLORS.ink, fontSize: 10.5 },
        markLine: o.marks?.length
          ? { silent: true, symbol: "none", data: o.marks.map((m) => ({ xAxis: m.x, lineStyle: { color: m.color ?? COLORS.uncertain, type: "dashed" }, label: { formatter: m.label, position: "end", fontSize: 10 } })) }
          : undefined,
      },
    ],
  };
}
