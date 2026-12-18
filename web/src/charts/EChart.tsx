import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart, ScatterChart, HeatmapChart, CustomChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  MarkAreaComponent,
  MarkPointComponent,
  VisualMapComponent,
  TitleComponent,
  DatasetComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { COLORS } from "../data/registry";

echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  HeatmapChart,
  CustomChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  MarkAreaComponent,
  MarkPointComponent,
  VisualMapComponent,
  TitleComponent,
  DatasetComponent,
  SVGRenderer,
]);

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

echarts.registerTheme("research", {
  color: ["#087F83", "#64748B", "#2563EB", "#7953B6", "#B45309", "#B42338", "#18724A", "#A16207"],
  backgroundColor: "transparent",
  textStyle: { fontFamily: FONT, color: COLORS.ink },
  title: { textStyle: { fontFamily: FONT, color: COLORS.ink } },
  legend: { textStyle: { color: COLORS.slate, fontSize: 12 }, itemGap: 14, icon: "roundRect", itemWidth: 16, itemHeight: 4 },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#9AA8B8" } },
    axisTick: { lineStyle: { color: "#9AA8B8" } },
    axisLabel: { color: COLORS.slate, fontSize: 11.5 },
    splitLine: { show: false },
    nameTextStyle: { color: COLORS.slate, fontSize: 12 },
  },
  valueAxis: {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: COLORS.slate, fontSize: 11.5 },
    splitLine: { lineStyle: { color: COLORS.grid } },
    nameTextStyle: { color: COLORS.slate, fontSize: 12 },
  },
  logAxis: {
    axisLabel: { color: COLORS.slate, fontSize: 11.5 },
    splitLine: { lineStyle: { color: COLORS.grid } },
    nameTextStyle: { color: COLORS.slate, fontSize: 12 },
  },
  tooltip: {
    backgroundColor: "#ffffff",
    borderColor: "#C9D3DD",
    borderWidth: 1,
    padding: [8, 10],
    textStyle: { color: COLORS.ink, fontSize: 12.5, fontFamily: FONT },
    extraCssText: "box-shadow:0 4px 16px rgba(18,32,56,.12);border-radius:6px;max-width:340px;white-space:normal;",
  },
  line: { symbolSize: 7, lineStyle: { width: 2.2 } },
  bar: { itemStyle: { borderRadius: 0 } },
});

export type EOption = echarts.EChartsCoreOption;

interface Props {
  option: EOption;
  height?: number | string;
  /** Text alternative read by assistive technology. The data table is the full equivalent. */
  label: string;
  group?: string;
  onClick?: (p: { seriesName?: string; seriesId?: string; dataIndex: number; name: string; value: unknown; data: unknown }) => void;
  onAxisHover?: (index: number | null) => void;
  notMerge?: boolean;
  className?: string;
}

/** Minimal ECharts wrapper: one instance per mount, option updates in place, debounced resize. */
export default function EChart({ option, height = 360, label, group, onClick, onAxisHover, notMerge = true, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inst = useRef<echarts.EChartsType | null>(null);
  const clickRef = useRef(onClick);
  const hoverRef = useRef(onAxisHover);
  clickRef.current = onClick;
  hoverRef.current = onAxisHover;

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current, "research", { renderer: "svg" });
    inst.current = chart;
    if (group) {
      chart.group = group;
      echarts.connect(group);
    }
    chart.on("click", (p: any) => clickRef.current?.(p));
    chart.on("updateAxisPointer", (e: any) => {
      const ax = e?.axesInfo?.[0];
      hoverRef.current?.(ax ? ax.value : null);
    });
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => chart.resize());
    });
    ro.observe(ref.current);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      chart.dispose();
      inst.current = null;
    };
  }, [group]);

  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    inst.current?.setOption({ animation: !reduce, animationDuration: 350, ...option }, { notMerge });
  }, [option, notMerge]);

  return <div ref={ref} className={`chart ${className ?? ""}`} style={{ height }} role="img" aria-label={label} />;
}

export { echarts };
