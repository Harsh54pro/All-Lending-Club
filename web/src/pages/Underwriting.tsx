import { useMemo, useState } from "react";
import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import ChartFrame from "../components/ChartFrame";
import EChart from "../charts/EChart";
import Ledger from "../components/Ledger";
import { Analyst, CohortBadge, Section, Segmented, Synthesis, Takeaways, Term } from "../components/ui";
import { grid, pctAxis, tooltipAxis, dot, esc } from "../charts/helpers";
import { forestOption } from "../charts/builders";
import { COLORS } from "../data/registry";
import { bandLabel, fmtInt, fmtNum, fmtP, fmtPct } from "../data/format";

const SERIES = {
  loan_amount: { label: "Issued loan amount", unit: "$", fmt: (v: number) => `$${v.toLocaleString("en-US")}` },
  fico_midpoint: { label: "FICO midpoint", unit: "points", fmt: (v: number) => v.toFixed(0) },
  dti: { label: "Debt-to-income (%)", unit: "%", fmt: (v: number) => `${v.toFixed(1)}%` },
} as const;
type SeriesKey = keyof typeof SERIES;

export default function Underwriting() {
  const q = useData("rq1.data_scope", "rq1.annual_records", "rq1.feature_audit", "rq1.boundaries", "rq1.rejected_diagnostics", "rq1.selection_bands", "rq1.glm", "rq1.employment_ablation");
  return <PageGate q={q}>{(d) => <Inner d={d} />}</PageGate>;
}

function Inner({ d }: { d: Bundle }) {
  const scope = d["rq1.data_scope"].rows as any[];
  const acc = scope.find((r) => r.dataset === "accepted");
  const rej = scope.find((r) => r.dataset === "rejected");
  const total = acc.records + rej.records;
  return (
    <>
      <PageHead
        eyebrow="Chapter RQ1 · Underwriting"
        title="What can the public records say about who got a loan?"
        lede={
          <>
            Lending Club published {fmtInt(total)} application and loan records for 2007–2018: {fmtInt(acc.records)} issued loans and {fmtInt(rej.records)} rejected
            applications. The two files record different things, so this chapter describes the observable boundaries of issued loans rather than reconstructing the
            real underwriting rule.
          </>
        }
        cohort={<CohortBadge>Raw accepted + rejected files, 2007–2018Q4 · records are not unique applicants</CohortBadge>}
      />
      <Takeaways
        items={[
          <>Only about {fmtPct(acc.records / total, 1)} of all public records are issued loans; rejected records cannot be linked to accepted ones.</>,
          <>Issued loans sit inside visible boundaries: a FICO floor near 660 and loan ceilings that rose from $25k to $35k to $40k.</>,
          <>Employment length looks like a strong acceptance signal, but mostly because the two files record it differently.</>,
        ]}
      />
      <Scope d={d} />
      <Boundaries d={d} />
      <Selection d={d} />
      <Synthesis title="Visible boundaries, not the hidden underwriting rule" next={{ href: "#/default-risk", label: "Continue to RQ2: default risk" }}>
        <p>
          The public files show where issued loans lie (FICO floor, amount ceilings, DTI ranges) and how acceptance shares differ across bands. They do not reveal the
          platform's decision rule: the rejected file lacks most credit fields, uses different definitions, and cannot be joined to issued loans. RQ2 therefore turns to
          the question the data can answer well: which issued loans defaulted.
        </p>
      </Synthesis>
    </>
  );
}

/* ---------------------------------------------------------------- scope + audit */

function Scope({ d }: { d: Bundle }) {
  const yr = d["rq1.annual_records"].rows as any[];
  const scope = d["rq1.data_scope"];
  const audit = d["rq1.feature_audit"].rows as any[];
  const [view, setView] = useState<"count" | "share">("count");
  const opt = {
    grid: grid({ top: 40, bottom: 30, right: 50 }),
    legend: { top: 0 },
    tooltip: tooltipAxis(
      (ps: any[]) =>
        `<b>${ps[0].axisValue}</b><br/>` +
        ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${p.seriesName.includes("share") || view === "share" ? fmtPct(p.value, 2) : fmtInt(p.value)}</b>`).join("<br/>"),
    ),
    xAxis: { type: "category", data: yr.map((r) => String(r.year)) },
    yAxis:
      view === "count"
        ? [
            { type: "value", name: "Records", axisLabel: { formatter: (v: number) => (v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}k`) } },
            { type: "value", min: 0, max: 0.2, position: "right", axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` }, splitLine: { show: false } },
          ]
        : [pctAxis("Issued-record share", 0, { min: 0, max: 0.2 })],
    series:
      view === "count"
        ? [
            { name: "Rejected applications", type: "bar", stack: "r", color: "#C9D3DD", data: yr.map((r) => r.rejected) },
            { name: "Issued loans", type: "bar", stack: "r", color: COLORS.accent, data: yr.map((r) => r.accepted) },
            { name: "Issued-record share", type: "line", yAxisIndex: 1, color: COLORS.ink, symbol: "circle", data: yr.map((r) => r.issued_record_share) },
          ]
        : [{ name: "Issued-record share", type: "line", color: COLORS.ink, symbol: "circle", data: yr.map((r) => r.issued_record_share), label: { show: true, formatter: (p: any) => fmtPct(p.value, 1), fontSize: 10 } }],
  };
  const max = yr.reduce((a, b) => (b.rejected > a.rejected ? b : a));
  return (
    <Section id="scope" kicker="RQ1.1" title="What the public files contain">
      <ChartFrame
        id="rq1-data-scope"
        title={`Rejected applications outnumber issued loans in every year; the issued share peaks at ${fmtPct(Math.max(...yr.map((r) => r.issued_record_share)), 1)}`}
        subtitle="Raw records by year. Accepted file: issue date. Rejected file: application date. Records, not unique applicants."
        envelopes={[d["rq1.annual_records"], scope]}
        controls={<Segmented label="Show" value={view} options={[{ value: "count", label: "Record counts" }, { value: "share", label: "Issued share only" }]} onChange={setView} />}
        side={
          <Ledger
            title="Data scope"
            columns={["Accepted", "Rejected"]}
            rows={[
              { label: "Records", values: (scope.rows as any[]).map((r) => fmtInt(r.records)) },
              { label: "Fields", values: (scope.rows as any[]).map((r) => fmtInt(r.fields)) },
              { label: "Share of all records", values: (scope.rows as any[]).map((r) => fmtPct(r.share, 2)) },
              { label: "Probable metadata rows", values: (scope.rows as any[]).map((r) => fmtInt(r.probable_metadata_rows)) },
            ]}
            foot={(scope.notes as string[]).join(" ")}
          />
        }
        tells={<p>The {max.year} rejected file alone has {fmtInt(max.rejected)} records. Application volume grew much faster than issuance.</p>}
        notProve={<p>The issued share is not an approval rate: one person can apply several times, and withdrawn or incomplete applications are not separated out.</p>}
        table={{
          columns: [
            { key: "year", label: "Year" },
            { key: "accepted", label: "Issued", fmt: fmtInt, num: true, unit: "count" },
            { key: "rejected", label: "Rejected", fmt: fmtInt, num: true, unit: "count" },
            { key: "total", label: "Total", fmt: fmtInt, num: true, unit: "count" },
            { key: "issued_record_share", label: "Issued share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: yr,
        }}
        evidence={{ figures: [{ src: "evidence/fig01_cell04_accepted_vs_rejected_records__historical_acceptance_share.png", caption: "Accepted vs rejected records (notebook cell 4)" }] }}
      >
        <EChart option={opt} height={330} label="Stacked bars of rejected and issued records by year 2007–2018 with the issued-record share as a line." />
      </ChartFrame>

      <ChartFrame
        id="rq1-feature-audit"
        title="Only eight fields appear in both files, and several of them mean different things"
        subtitle="Field-by-field comparison of the accepted and rejected files."
        envelopes={[d["rq1.feature_audit"]]}
        tells={<p>Policy code perfectly separates the two files, so it is leakage and was excluded. Employment length is benchmarked but flagged as suspect.</p>}
        notProve={<p>Matching column names does not make the quantities comparable: issued amount is not requested amount, and issuance month is not application date.</p>}
        table={{
          columns: [
            { key: "accepted_feature", label: "Accepted field" },
            { key: "rejected_feature", label: "Rejected field" },
            { key: "accepted_missing", label: "Missing (acc.)", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "rejected_missing", label: "Missing (rej.)", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "caveat", label: "Caveat" },
            { key: "rq1_model_use", label: "Use in RQ1" },
          ],
          rows: audit,
        }}
      >
        <div className="table-scroll" role="region" aria-label="Shared-field audit" tabIndex={0} style={{ margin: "4px 8px" }}>
          <table className="data">
            <thead>
              <tr>
                <th>Accepted file</th>
                <th>Rejected file</th>
                <th>Caveat</th>
                <th>Use in RQ1</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((r) => (
                <tr key={r.accepted_feature}>
                  <th scope="row">
                    <code>{r.accepted_feature}</code>
                  </th>
                  <td>{r.rejected_feature}</td>
                  <td className="small">{r.caveat}</td>
                  <td>
                    <span className={`badge ${/excluded|not used/.test(r.rq1_model_use) ? "breach" : /suspect/.test(r.rq1_model_use) ? "partial" : "ok"}`}>{r.rq1_model_use}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartFrame>
    </Section>
  );
}

/* ---------------------------------------------------------------- boundaries */

function Boundaries({ d }: { d: Bundle }) {
  const b: any = d["rq1.boundaries"];
  const [k, setK] = useState<SeriesKey>("loan_amount");
  const s = b.series[k] as any[];
  const ann = (b.annotations as any[]).filter((a) => a.series === k);
  const cfg = SERIES[k];
  const clipDti = k === "dti";
  const [clip, setClip] = useState(true);
  const yMax = clipDti && clip ? 100 : undefined;
  const opt = useMemo(() => {
    const yrs = s.map((r) => String(r.year));
    const line = (key: string, name: string, color: string, type: string, width = 1.5) => ({
      name,
      type: "line",
      color,
      symbol: key === "median" ? "circle" : "none",
      lineStyle: { type, width },
      step: k === "loan_amount" && (key === "max" || key === "min") ? "middle" : undefined,
      data: s.map((r) => (yMax !== undefined && r[key] > yMax ? null : r[key])),
    });
    return {
      grid: grid({ top: 40, bottom: 30, right: 20 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => {
        const r = s[ps[0].dataIndex];
        return `<b>${r.year}</b><br/>max ${cfg.fmt(r.max)} · p99 ${cfg.fmt(r.p99)} · p95 ${cfg.fmt(r.p95)}<br/>median <b>${cfg.fmt(r.median)}</b><br/>p05 ${cfg.fmt(r.p05)} · p01 ${cfg.fmt(r.p01)} · min ${cfg.fmt(r.min)}`;
      }),
      xAxis: { type: "category", data: yrs },
      yAxis: { type: "value", name: cfg.label, max: yMax, min: k === "fico_midpoint" ? 600 : 0, nameLocation: "middle", nameGap: 52 },
      series: [
        { name: "p05–p95 band", type: "line", stack: "band", symbol: "none", lineStyle: { opacity: 0 }, data: s.map((r) => r.p05), tooltip: { show: false } },
        { name: "p05–p95 band", type: "line", stack: "band", symbol: "none", lineStyle: { opacity: 0 }, areaStyle: { color: "rgba(8,127,131,.16)" }, data: s.map((r) => (yMax !== undefined && r.p95 > yMax ? null : r.p95 - r.p05)) },
        line("max", "Maximum", COLORS.ink, "solid", 2.2),
        line("p99", "99th pct", COLORS.slate, "dashed"),
        line("median", "Median", COLORS.accent, "solid", 2.4),
        line("p01", "1st pct", COLORS.slate, "dotted"),
        line("min", "Minimum", COLORS.loss, "solid", 2),
      ],
    };
  }, [s, k, yMax, cfg]);
  return (
    <Section id="boundaries" kicker="RQ1.2" title="Observable boundaries of issued loans">
      <ChartFrame
        id="rq1-boundaries"
        title={k === "loan_amount" ? "The loan ceiling moved twice: $25k to $35k in 2011, then $40k in 2016" : k === "fico_midpoint" ? "From 2009 no issued loan had a FICO midpoint below 662" : "Most DTI values sit below 40%, but a few extreme values are suspect"}
        subtitle="Originated loans 2007–2018, distribution by issue year. Shaded band = 5th to 95th percentile."
        envelopes={[b]}
        controls={
          <>
            <Segmented label="Variable" value={k} options={(Object.keys(SERIES) as SeriesKey[]).map((x) => ({ value: x, label: SERIES[x].label }))} onChange={setK} />
            {clipDti && <Segmented label="DTI axis" value={clip ? "c" : "f"} options={[{ value: "c", label: "Clip at 100%" }, { value: "f", label: "Full range" }]} onChange={(v) => setClip(v === "c")} />}
          </>
        }
        side={
          <div className="stack">
            {ann.map((a, i) => (
              <div key={i} className={a.kind === "data_quality" ? "callout" : "card"} style={{ boxShadow: "none" }}>
                <span className={`badge ${a.kind === "data_quality" ? "partial" : "ok"}`}>{a.kind === "data_quality" ? "Data quality" : "Observed"}</span>
                <p style={{ margin: "6px 0 0" }}>
                  <b>{a.year ?? `${a.from}–${a.to}`}</b>: {a.text}
                </p>
              </div>
            ))}
          </div>
        }
        tells={<p>Hard floors and ceilings that hold year after year are consistent with platform policy limits, and they explain why issued loans never span the full applicant range.</p>}
        notProve={<p>An observed maximum or minimum is not a documented policy: it could also reflect demand or a few edge cases. The rule itself is not in the data.</p>}
        table={{
          columns: [
            { key: "year", label: "Year" },
            ...["min", "p01", "p05", "median", "p95", "p99", "max"].map((c) => ({ key: c, label: c, fmt: (v: number) => fmtNum(v, 2), num: true, unit: cfg.unit })),
          ],
          rows: s,
        }}
      >
        <EChart option={opt} height={340} label={`${cfg.label} by issue year: minimum, percentiles, median and maximum.`} />
      </ChartFrame>
      <RejectedDiag d={d} />
    </Section>
  );
}

const DIAG_LABEL: Record<string, string> = {
  risk_score_missing: "Risk score missing",
  risk_score_zero: "Risk score = 0",
  risk_score_below_300: "Risk score < 300",
  risk_score_above_850: "Risk score > 850",
  employment_below_1: "Employment '< 1 year'",
  employment_5_years: "Employment '5 years'",
  employment_missing: "Employment missing",
  negative_dti: "Negative DTI",
  dti_above_100: "DTI > 100%",
  amount_above_40k: "Amount > $40k",
  amount_below_500: "Amount < $500",
};

function RejectedDiag({ d }: { d: Bundle }) {
  const env = d["rq1.rejected_diagnostics"];
  const rows = env.rows as { metric: string; values: Record<string, number> }[];
  const [sel, setSel] = useState<string[]>(["risk_score_missing", "employment_below_1", "employment_5_years"]);
  const years = Object.keys(rows[0].values);
  const palette = [COLORS.loss, COLORS.accent, "#7953B6", COLORS.uncertain, COLORS.slate, "#2563EB"];
  const opt = {
    grid: grid({ top: 50, bottom: 30 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 2)}</b>`).join("<br/>")),
    xAxis: { type: "category", data: years },
    yAxis: pctAxis("Share of rejected records", 0, { min: 0, max: 1 }),
    series: rows
      .filter((r) => sel.includes(r.metric))
      .map((r, i) => ({ name: DIAG_LABEL[r.metric] ?? r.metric, type: "line", color: palette[i % palette.length], data: years.map((y) => r.values[y]) })),
  };
  return (
    <ChartFrame
      id="rq1-rejected-diagnostics"
      title="The rejected file changes its recording practice over time, which limits any accepted-vs-rejected comparison"
      subtitle="Rejected applications by application year: share of records with suspect or missing values."
      envelopes={[env]}
      controls={
        <div className="ctl">
          <span className="ctl-label">Diagnostics</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {rows.map((r) => (
              <label key={r.metric} className="chip">
                <input type="checkbox" checked={sel.includes(r.metric)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, r.metric] : s.filter((x) => x !== r.metric)))} />
                {DIAG_LABEL[r.metric] ?? r.metric}
              </label>
            ))}
          </div>
        </div>
      }
      tells={<p>The risk score goes from mostly present to mostly missing after 2014, and employment length piles up in two values. Both point to how the file was recorded, not to applicants.</p>}
      notProve={<p>These shares describe data quality in the rejected file; they say nothing about why an application was rejected.</p>}
      table={{
        columns: [{ key: "metric", label: "Metric", fmt: (v: string) => DIAG_LABEL[v] ?? v }, ...years.map((y) => ({ key: `v${y}`, label: y, fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" }))],
        rows: rows.map((r) => ({ metric: r.metric, ...Object.fromEntries(years.map((y) => [`v${y}`, r.values[y]])) })),
      }}
      empty={!sel.length}
    >
      <EChart option={opt} height={300} label="Share of rejected records with selected data-quality issues by application year." />
    </ChartFrame>
  );
}

/* ---------------------------------------------------------------- selection */

/** Sort key for band or category levels: interval lower bound, leading number, or a large value for "Missing". */
function levelKey(level: string): number {
  if (/missing/i.test(level)) return 1e12;
  const m = level.match(/^\[\s*(-?inf|-?[\d.]+)/);
  if (m) return m[1].includes("inf") ? -1e12 : Number(m[1]);
  if (/^</.test(level.trim())) return -1;
  const n = level.match(/(\d+)/);
  return n ? Number(n[1]) : 0;
}

const GLM_GROUPS = { amount: "Loan amount band", dti: "DTI band", employment: "Employment length", year: "Year" } as const;

function Selection({ d }: { d: Bundle }) {
  const sb = d["rq1.selection_bands"];
  const rows = sb.rows as any[];
  const [feat, setFeat] = useState<"loan_amount" | "dti" | "employment">("loan_amount");
  const fr = rows.filter((r) => r.feature === feat);
  const unit = feat === "loan_amount" ? "usd" : feat === "dti" ? "pct" : "plain";
  const bands = {
    grid: grid({ top: 20, bottom: 54, right: 20 }),
    tooltip: { trigger: "item", formatter: (p: any) => `<b>${esc(p.name)}</b><br/>Issued-record share <b>${fmtPct(p.value, 2)}</b><br/>${fmtInt(fr[p.dataIndex].accepted)} issued of ${fmtInt(fr[p.dataIndex].total)} records` },
    xAxis: { type: "category", data: fr.map((r) => bandLabel(r.band, unit)), axisLabel: { interval: 0, rotate: 30, fontSize: 10.5 } },
    yAxis: pctAxis("Issued-record share", 0, { min: 0, max: 1 }),
    series: [
      {
        type: "bar",
        barMaxWidth: 38,
        data: fr.map((r) => ({ value: r.issued_record_share, itemStyle: { color: r.total < 1000 ? "#9AA8B8" : COLORS.accent } })),
        label: { show: true, position: "top", formatter: (p: any) => fmtPct(p.value, 0), fontSize: 10, color: COLORS.ink },
      },
    ],
  };

  const glm: any = d["rq1.glm"];
  const g = glm.rows as any[];
  const [grp, setGrp] = useState<keyof typeof GLM_GROUPS>("dti");
  const gr = g.filter((r) => r.group === grp).sort((a, b) => levelKey(a.level) - levelKey(b.level));
  const plot = gr.filter((r) => !r.separation_warning && r.odds_ratio > 0 && r.ci_lower > 0);
  const flagged = gr.filter((r) => !plot.includes(r));
  const forest = forestOption(
    plot.map((r) => ({ label: grp === "amount" ? bandLabel(r.level, "usd") : grp === "dti" ? bandLabel(r.level, "pct") : r.level, or: r.odds_ratio, lo: r.ci_lower, hi: r.ci_upper, p: fmtP(r.p_value, r.p_value_rounded_zero ? "<0.00005" : null) })),
    { xName: `Odds of an issued record vs reference (${glm.references[grp]})` },
  );

  const ab: any = d["rq1.employment_ablation"];
  const [w, wo] = [(ab.rows as any[]).find((r) => r.with_employment), (ab.rows as any[]).find((r) => !r.with_employment)];

  return (
    <Section id="selection" kicker="RQ1.3" title="Which observable characteristics go with an issued record?">
      <ChartFrame
        id="rq1-selection-bands"
        title={feat === "employment" ? "Two employment values hold almost all rejected records, so the issued share collapses there" : feat === "dti" ? "The issued share falls steeply once DTI passes about 35%" : "Very small and very large requests are rarely issued"}
        subtitle="Raw accepted + rejected records, pooled 2007–2018. Issued share = issued / (issued + rejected) in each band. Grey bars: fewer than 1,000 records."
        envelopes={[sb]}
        controls={<Segmented label="Characteristic" value={feat} options={[{ value: "loan_amount", label: "Loan amount" }, { value: "dti", label: "DTI" }, { value: "employment", label: "Employment length" }]} onChange={setFeat} />}
        tells={<p>Shares differ sharply across bands. Some differences are plausible policy edges (DTI above 40%); others reflect how the rejected file was recorded (employment).</p>}
        notProve={<p>A band's issued share pools 12 years and mixes repeat applications; it is not the probability that a given applicant would be approved.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "band", label: "Band" },
            { key: "accepted", label: "Issued", fmt: fmtInt, num: true, unit: "count" },
            { key: "rejected", label: "Rejected", fmt: fmtInt, num: true, unit: "count" },
            { key: "issued_record_share", label: "Issued share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows,
        }}
        evidence={{
          figures: [
            { src: "evidence/fig02_cell08_acceptance_share_by_loan_amount.png", caption: "Acceptance share by loan amount (notebook cell 8)" },
            { src: "evidence/fig03_cell08_acceptance_share_by_dti.png", caption: "Acceptance share by DTI (notebook cell 8)" },
            { src: "evidence/fig04_cell08_acceptance_share_by_employment_length.png", caption: "Acceptance share by employment length (notebook cell 8)" },
          ],
        }}
      >
        <EChart option={bands} height={320} label={`Issued-record share by ${feat.replace("_", " ")} band.`} />
      </ChartFrame>

      <ChartFrame
        id="rq1-glm-forest"
        title="Holding the other bands fixed, very high DTI and the shortest employment lengths go with far lower odds of an issued record"
        subtitle={`Logistic GLM on a stratified sample (100k issued + 200k rejected, seed 42; n=${fmtInt(glm.n_obs)}). Odds ratios with 95% CIs on a log scale.`}
        envelopes={[glm]}
        controls={<Segmented label="Term group" value={grp} options={(Object.keys(GLM_GROUPS) as (keyof typeof GLM_GROUPS)[]).map((x) => ({ value: x, label: GLM_GROUPS[x] }))} onChange={setGrp} />}
        side={
          <div className="stack">
            <Ledger
              title="Model fit"
              columns={["Value"]}
              rows={[
                { label: "Observations", values: [fmtInt(glm.n_obs)] },
                { label: "Log-likelihood", values: [fmtInt(glm.fit.log_likelihood)] },
                { label: "Pseudo R² (Cox–Snell)", values: [fmtNum(glm.fit.pseudo_r2_cox_snell, 4)] },
                { label: "Reference levels", values: [Object.entries(glm.references as Record<string, string>).map(([k2, v]) => `${k2}: ${v}`).join("; ")] },
              ]}
              foot="Case-control sampling changes the intercept, so odds ratios compare bands; they are not acceptance probabilities."
            />
            {flagged.length > 0 && (
              <div className="callout">
                <b>Not plotted (separation):</b> {flagged.map((r) => `${bandLabel(r.level, "pct")} (OR ${r.odds_ratio.toExponential(2)})`).join(", ")}. These bands are almost entirely in one file, so their estimates are unstable.
              </div>
            )}
          </div>
        }
        tells={<p>Odds ratios below 1 mean fewer issued records than in the reference band, after adjusting for the other bands and the year.</p>}
        notProve={<p>This is a description of the pooled records, not the platform's credit model, and repeat applicants are not accounted for.</p>}
        table={{
          columns: [
            { key: "group", label: "Group" },
            { key: "level", label: "Level" },
            { key: "odds_ratio", label: "Odds ratio", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "ci_lower", label: "CI lower", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "ci_upper", label: "CI upper", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "p_value", label: "p", fmt: (v: number, r: any) => fmtP(v, r.p_value_rounded_zero ? "<0.00005" : null) },
            { key: "separation_warning", label: "Separation", fmt: (v: boolean) => (v ? "yes" : "") },
          ],
          rows: g,
        }}
      >
        <EChart option={forest} height={Math.max(220, 30 * plot.length + 60)} label={`Odds-ratio forest plot for ${GLM_GROUPS[grp]}.`} />
      </ChartFrame>

      <ChartFrame
        id="rq1-employment-ablation"
        title={`Dropping employment length cuts AUC from ${w.roc_auc.toFixed(3)} to ${wo.roc_auc.toFixed(3)}, too large to be credible as a real underwriting effect`}
        subtitle="Same stratified sample, with and without the employment-length bands. Average precision has a no-skill floor equal to the issued share."
        envelopes={[ab]}
        side={
          <Ledger
            title="With vs without employment length"
            columns={["With", "Without"]}
            rows={[
              { label: "ROC-AUC", values: [fmtNum(w.roc_auc, 4), fmtNum(wo.roc_auc, 4)] },
              { label: "Average precision", values: [fmtNum(w.average_precision, 4), fmtNum(wo.average_precision, 4)] },
              { label: "No-skill AP", values: [fmtNum(ab.no_skill_average_precision, 4), fmtNum(ab.no_skill_average_precision, 4)] },
              { label: "Brier score", values: [fmtNum(w.brier, 4), fmtNum(wo.brier, 4)] },
              { label: "Log loss", values: [fmtNum(w.log_loss, 4), fmtNum(wo.log_loss, 4)] },
            ]}
            foot="Rejected records concentrate at '< 1 year' and '5 years', a probable recording difference between the files."
          />
        }
        tells={<p>Most of the apparent discrimination comes from one field whose values are distributed differently in the two files, which is a warning sign rather than a finding.</p>}
        notProve={<p>A high AUC here does not mean employment length drives approval; it may only identify which file a record came from.</p>}
        table={{
          columns: [
            { key: "model", label: "Model" },
            { key: "roc_auc", label: "ROC-AUC", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "average_precision", label: "AP", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "brier", label: "Brier", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "log_loss", label: "Log loss", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: ab.rows,
        }}
      >
        <EChart
          height={220}
          label="Paired bars comparing ROC-AUC and average precision with and without employment length."
          option={{
            grid: grid({ top: 36, bottom: 24 }),
            legend: { top: 0 },
            tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${p.value.toFixed(4)}</b>`).join("<br/>")),
            xAxis: { type: "category", data: ["ROC-AUC", "Average precision"] },
            yAxis: { type: "value", min: 0, max: 1 },
            series: [
              { name: "With employment", type: "bar", color: COLORS.accent, data: [w.roc_auc, w.average_precision] },
              { name: "Without employment", type: "bar", color: "#9AA8B8", data: [wo.roc_auc, wo.average_precision] },
            ],
          }}
        />
      </ChartFrame>
      <Analyst summary="Why not build an approval model from these files?">
        <p>
          A real approval model would need the applicant's full credit file at application time and a link between rejected and accepted records. The rejected file has
          only a handful of fields, a risk score that disappears after 2014 and no identifier. RQ1 therefore stays descriptive; the credit-risk modelling starts in RQ2 with{" "}
          <Term k="pd">probability of default</Term> on issued loans.
        </p>
      </Analyst>
    </Section>
  );
}
