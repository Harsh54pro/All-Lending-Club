import { useMemo, useState } from "react";
import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import ChartFrame from "../components/ChartFrame";
import EChart from "../charts/EChart";
import Ledger from "../components/Ledger";
import { Analyst, CohortBadge, Formula, Illustrative, KV, Section, Segmented, Synthesis, Takeaways, Term, Unavailable } from "../components/ui";
import { grid, pctAxis, tooltipAxis, dot, esc, cellColors } from "../charts/helpers";
import { forestOption, rankBars } from "../charts/builders";
import { COLORS } from "../data/registry";
import { bandLabel, fmtB, fmtInt, fmtNum, fmtP, fmtPct, fmtPP } from "../data/format";
import { LOGIT_TERMS, shiftProbability, type LogitKey } from "../labs/odds";

export default function DefaultRisk() {
  const q = useData(
    "rq2.status",
    "rq2.vintage_status",
    "rq2.maturity",
    "rq2.cohort",
    "rq2.vintage_risk",
    "rq2.missingness",
    "rq2.smd",
    "rq2.risk_bands",
    "rq2.engineered",
    "rq2.correlated_pairs",
    "rq2.iv",
    "rq2.vif",
    "rq2.preprocessing",
    "rq2.econ_logit",
    "rq2.specification",
  );
  return <PageGate q={q}>{(d) => <Inner d={d} />}</PageGate>;
}

function Inner({ d }: { d: Bundle }) {
  const coh = d["rq2.cohort"].rows as any[];
  const mature = coh.find((r) => r.population === "Mature Known Outcomes");
  return (
    <>
      <PageHead
        eyebrow="Chapter RQ2 · Default risk"
        title="Which issued loans defaulted, and what did borrowers look like beforehand?"
        lede={
          <>
            Default can only be measured on loans whose outcome is known. Of 2.26M issued loans, {fmtInt(mature.total)} mature loans have a final outcome, with an observed
            default rate of {fmtPct(mature.observed_pd, 2)}. This chapter defines the outcome, shows which characteristics separate defaulters, and explains the
            econometric model; <a href="#/models">the next chapter</a> compares predictive models.
          </>
        }
        cohort={<CohortBadge>Mature resolved loans: 36-month through 2015, 60-month through 2013</CohortBadge>}
      />
      <Takeaways
        items={[
          <>About 39% of issued loans were still current at the data snapshot, so recent vintages cannot be scored fairly.</>,
          <>Interest rate, FICO, term and DTI separate defaulters most clearly, but even the largest standardised gap is only 0.58.</>,
          <>Holding other variables fixed, +10 FICO points lowers default odds by about 11%; +1 recent inquiry raises them by about 18%.</>,
        ]}
      />
      <Outcome d={d} />
      <Features d={d} />
      <Econometrics d={d} />
      <Synthesis title="Default is measurable only on mature loans, and no single feature is decisive" next={{ href: "#/models", label: "Continue to RQ2: predictive models" }}>
        <p>
          Restricting to resolved vintages avoids counting still-repaying loans as good. Within that population, default risk rises with the interest rate, loan-to-income
          and recent inquiries and falls with FICO and income, but the overlap between defaulters and non-defaulters is large. That is why the predictive models in the next
          chapter reach AUCs of only about 0.65–0.69.
        </p>
      </Synthesis>
    </>
  );
}

/* ---------------------------------------------------------------- outcome definition */

function Outcome({ d }: { d: Bundle }) {
  const st: any = d["rq2.status"];
  const coh: any = d["rq2.cohort"];
  const mat: any = d["rq2.maturity"];
  const vr: any = d["rq2.vintage_risk"];
  const vs = d["rq2.vintage_status"].rows as any[];
  const [vsView, setVsView] = useState<"count" | "share">("share");

  const funnelRows = ["All Originated Loans", "All Known Outcomes", "Combined Mature Population", "Mature Known Outcomes"].map((p) => coh.rows.find((r: any) => r.population === p));
  const funnel = {
    grid: grid({ top: 34, bottom: 24, left: 8, right: 80 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${esc(ps[0].axisValue)}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtInt(p.value)}</b>`).join("<br/>")),
    yAxis: { type: "category", inverse: true, data: funnelRows.map((r) => r.population), axisTick: { show: false }, axisLabel: { width: 150, overflow: "break" } },
    xAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v / 1e6}M` } },
    series: [
      { name: "Non-default", type: "bar", stack: "f", color: COLORS.positive, data: funnelRows.map((r) => r.non_default) },
      { name: "Default", type: "bar", stack: "f", color: COLORS.loss, data: funnelRows.map((r) => r.default) },
      { name: "Unresolved", type: "bar", stack: "f", color: "#C9D3DD", data: funnelRows.map((r) => r.unresolved), label: { show: true, position: "right", formatter: (p: any) => `PD ${fmtPct(funnelRows[p.dataIndex].observed_pd, 2)}`, color: COLORS.ink, fontSize: 11 } },
    ],
  };

  const vsOpt = useMemo(() => {
    const keys = [
      ["non_default", "Non-default", COLORS.positive],
      ["default", "Default", COLORS.loss],
      ["current", "Current", "#C9D3DD"],
      ["grace", "In grace", "#E3C58F"],
      ["late_16_30", "Late 16–30", "#D69E5A"],
      ["late_31_120", "Late 31–120", "#B9773A"],
    ] as const;
    const tot = vs.map((r) => keys.reduce((s, [k]) => s + (r[k] ?? 0), 0));
    return {
      grid: grid({ top: 50, bottom: 30 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${vsView === "share" ? fmtPct(p.value, 1) : fmtInt(p.value)}</b>`).join("<br/>")),
      xAxis: { type: "category", data: vs.map((r) => String(r.year)) },
      yAxis: vsView === "share" ? pctAxis(undefined, 0, { min: 0, max: 1 }) : { type: "value", axisLabel: { formatter: (v: number) => `${v / 1000}k` } },
      series: keys.map(([k, name, color]) => ({ name, type: "bar", stack: "s", color, data: vs.map((r, i) => (vsView === "share" ? (r[k] ?? 0) / tot[i] : r[k] ?? 0)) })),
    };
  }, [vs, vsView]);

  const years = [...new Set((mat.rows as any[]).map((r) => r.year))].sort();
  const split = coh.split as any[];
  const v36 = (vr.rows as any[]).filter((r) => r.term_months === 36);
  const v60 = (vr.rows as any[]).filter((r) => r.term_months === 60);
  const role = (y: number) => (y <= 2013 ? "train" : y === 2014 ? "validation" : y === 2015 ? "holdout" : null);
  const timeline = {
    grid: grid({ top: 40, bottom: 30 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b>${role(Number(ps[0].axisValue)) ? ` · ${role(Number(ps[0].axisValue))}` : ""}<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${p.value === null ? "—" : fmtPct(p.value, 2)}</b>`).join("<br/>")),
    xAxis: { type: "category", data: v36.map((r) => String(r.year)) },
    yAxis: pctAxis("Observed default rate", 0, { min: 0, max: 0.3 }),
    series: [
      {
        name: "36-month",
        type: "line",
        color: COLORS.accent,
        symbol: "circle",
        data: v36.map((r) => r.observed_pd),
        markArea: {
          silent: true,
          label: { position: "insideTop", color: COLORS.slate, fontSize: 11 },
          data: [
            [{ name: "Train 2007–13", xAxis: "2007", itemStyle: { color: "rgba(8,127,131,.06)" } }, { xAxis: "2013" }],
            [{ name: "Valid. 2014", xAxis: "2014", itemStyle: { color: "rgba(161,98,7,.10)" } }, { xAxis: "2014" }],
            [{ name: "Test 2015", xAxis: "2015", itemStyle: { color: "rgba(121,83,182,.12)" } }, { xAxis: "2015" }],
          ],
        },
      },
      { name: "60-month (train only)", type: "line", color: COLORS.uncertain, lineStyle: { type: "dashed" }, data: v36.map((r) => v60.find((x) => x.year === r.year)?.observed_pd ?? null) },
    ],
  };

  return (
    <Section id="outcome" kicker="RQ2.1" title="Defining default without biasing it">
      <ChartFrame
        id="rq2-outcome-funnel"
        title={`From 2.26M issued loans to ${fmtInt(funnelRows[3].total)} mature loans with a known outcome`}
        subtitle="Originated loans 2007–2018. Default = charged off or default status; unresolved = current, in grace or late at the snapshot."
        envelopes={[coh, st]}
        side={
          <Ledger
            title="Loan status at the snapshot"
            columns={["Loans", "Share", "Label"]}
            rows={(st.rows as any[]).map((r) => ({ label: r.status, values: [fmtInt(r.count), fmtPct(r.share, 2), st.label_map[r.status] === 1 ? "default" : st.label_map[r.status] === 0 ? "good" : "excluded"] }))}
            foot={`${fmtInt(coh.metadata_rows_excluded)} metadata rows excluded from ${fmtInt(coh.raw_accepted_records)} raw records.`}
          />
        }
        tells={<p>Among all known outcomes the default rate is {fmtPct(funnelRows[1].observed_pd, 2)}; among mature loans it is {fmtPct(funnelRows[3].observed_pd, 2)}. The difference is the bias that comes from early defaults in young vintages.</p>}
        notProve={<p>“Default” here is the platform's charge-off status, not a regulatory default definition, and the snapshot date is inferred (spring 2019), not documented.</p>}
        table={{
          columns: [
            { key: "population", label: "Population" },
            { key: "total", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "non_default", label: "Non-default", fmt: fmtInt, num: true, unit: "count" },
            { key: "default", label: "Default", fmt: fmtInt, num: true, unit: "count" },
            { key: "unresolved", label: "Unresolved", fmt: fmtInt, num: true, unit: "count" },
            { key: "observed_pd", label: "Default rate", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "originated_usd", label: "Originated", fmt: (v: number) => fmtB(v, 2), num: true, unit: "USD" },
          ],
          rows: coh.rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig05_cell15_distribution_of_loan_outcomes.png", caption: "Distribution of loan outcomes (notebook cell 15)" }] }}
      >
        <EChart option={funnel} height={260} label="Stacked bars of non-default, default and unresolved loans for four populations, from all originated loans to mature known outcomes." />
      </ChartFrame>

      <ChartFrame
        id="rq2-vintage-status"
        title="Recent vintages are mostly still current, which is why they are excluded"
        subtitle="Originated loans by issue year and status at the snapshot."
        envelopes={[d["rq2.vintage_status"]]}
        controls={<Segmented label="Show" value={vsView} options={[{ value: "share", label: "Share" }, { value: "count", label: "Count" }]} onChange={setVsView} />}
        tells={<p>Loans issued from 2016 onward had not had time to finish their term; counting only their early outcomes would understate or distort default rates.</p>}
        notProve={<p>Current status at the snapshot says nothing about whether these loans will eventually default.</p>}
        table={{
          columns: [
            { key: "year", label: "Year" },
            ...["non_default", "default", "current", "grace", "late_16_30", "late_31_120"].map((k) => ({ key: k, label: k.replace(/_/g, " "), fmt: fmtInt, num: true, unit: "count" })),
          ],
          rows: vs,
        }}
        evidence={{ figures: [{ src: "evidence/fig06_cell16_loan_outcome_composition_by_origination_year.png", caption: "Outcome composition by origination year (notebook cell 16)" }] }}
      >
        <EChart option={vsOpt} height={320} label="Stacked bars of loan status by origination year 2007–2018." />
      </ChartFrame>

      <ChartFrame
        id="rq2-maturity-matrix"
        title={`A vintage counts as mature only when its term has ended: 36-month loans through ${mat.maturity_rule["36"]}, 60-month loans through ${mat.maturity_rule["60"]}`}
        subtitle="Share of loans with a resolved outcome, by issue year and term."
        envelopes={[mat]}
        tells={<p>Mature vintages are almost fully resolved; vintages after the cut-off are only partly resolved, and those resolved early are disproportionately defaults or prepayments.</p>}
        notProve={<p>{mat.snapshot_note}</p>}
        table={{
          columns: [
            { key: "year", label: "Year" },
            { key: "term_months", label: "Term", num: true, unit: "months" },
            { key: "total", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "resolved", label: "Resolved", fmt: fmtInt, num: true, unit: "count" },
            { key: "resolved_share", label: "Resolved share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: mat.rows,
        }}
      >
        <div className="heat" style={{ gridTemplateColumns: `70px repeat(${years.length}, minmax(0, 1fr))`, padding: "4px 8px" }} role="table" aria-label="Resolved share by term (rows) and issue year (columns)">
          <div role="row" style={{ display: "contents" }}>
            <div className="hlab" role="columnheader">
              Term
            </div>
            {years.map((y) => (
              <div key={y} className="hlab" role="columnheader">
                '{String(y).slice(2)}
              </div>
            ))}
          </div>
          {[36, 60].map((t) => (
            <div key={t} role="row" style={{ display: "contents" }}>
              <div className="hlab" role="rowheader">
                {t}m
              </div>
              {years.map((y) => {
                const r = (mat.rows as any[]).find((x) => x.year === y && x.term_months === t);
                if (!r)
                  return (
                    <div key={y} role="cell" className="heat-na">
                      —
                    </div>
                  );
                const matureYear = y <= mat.maturity_rule[String(t)];
                return (
                  <div key={y} role="cell" className="heat-cell" style={{ ...cellColors([8, 127, 131], 0.08 + 0.7 * r.resolved_share), outline: matureYear ? `2px solid ${COLORS.ink}` : undefined, outlineOffset: -2 }}>
                    {fmtPct(r.resolved_share, 0)}
                    <span>{matureYear ? "mature" : ""}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <p className="small muted" style={{ padding: "4px 8px" }}>
          Outlined cells are used in modelling. 60-month loans were issued from 2010.
        </p>
      </ChartFrame>

      <ChartFrame
        id="rq2-split-timeline"
        title="Models train on 2007–2013, tune on 2014 and are tested once on 2015, and default rates rise across those years"
        subtitle="Observed default rate of mature loans by issue year and term. Out-of-time split; the test year is never used for fitting or tuning."
        envelopes={[vr, coh]}
        side={
          <Ledger
            title="Modelling split (36-month loans)"
            columns={["Years", "Loans", "Defaults", "Rate"]}
            rows={split.map((s) => ({ label: s.split, values: [s.years, fmtInt(s.loans), fmtInt(s.defaults), fmtPct(s.observed_pd, 2)] }))}
            foot="Training also uses 60-month loans for descriptive work (IV, VIF); predictive models use 36-month loans."
          />
        }
        tells={<p>The test year's default rate ({fmtPct(split.find((s) => s.split === "holdout").observed_pd, 2)}) is higher than training ({fmtPct(split.find((s) => s.split === "train").observed_pd, 2)}), so models calibrated on the past will tend to underpredict 2015.</p>}
        notProve={<p>A rising default rate across vintages could reflect credit expansion, policy changes or the economy; this chart does not separate them.</p>}
        table={{
          columns: [
            { key: "year", label: "Year" },
            { key: "term_months", label: "Term", num: true, unit: "months" },
            { key: "known", label: "Known", fmt: fmtInt, num: true, unit: "count" },
            { key: "defaults", label: "Defaults", fmt: fmtInt, num: true, unit: "count" },
            { key: "observed_pd", label: "Default rate", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "average_loan_usd", label: "Avg loan", fmt: (v: number) => `$${fmtInt(v)}`, num: true, unit: "USD" },
            { key: "coverage", label: "Coverage", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: vr.rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig07_cell19_observed_default_rate_across_mature_loan_vintages.png", caption: "Observed default rate across mature vintages (notebook cell 19)" }] }}
      >
        <EChart option={timeline} height={300} label="Observed default rate by issue year for 36-month and 60-month loans, with train, validation and test years shaded." />
      </ChartFrame>
    </Section>
  );
}

/* ---------------------------------------------------------------- features */

const BAND_FEATURES: Record<string, { label: string; unit: "usd" | "pct" | "plain" }> = {
  fico_range_low: { label: "FICO (lower bound)", unit: "plain" },
  annual_inc: { label: "Annual income", unit: "usd" },
  dti: { label: "Debt-to-income", unit: "pct" },
  loan_amnt: { label: "Loan amount", unit: "usd" },
  revol_util: { label: "Revolving utilisation", unit: "pct" },
  inq_last_6mths: { label: "Inquiries (6 months)", unit: "plain" },
};

function Features({ d }: { d: Bundle }) {
  const rb: any = d["rq2.risk_bands"];
  const [feat, setFeat] = useState("fico_range_low");
  const fr = (rb.rows as any[]).filter((r) => r.feature === feat).sort((a, b) => a.order - b.order);
  const bandOpt = {
    grid: grid({ top: 24, bottom: 54, right: 20 }),
    tooltip: { trigger: "item", formatter: (p: any) => `<b>${esc(p.name)}</b><br/>Default rate <b>${fmtPct(p.value, 2)}</b><br/>${fmtInt(fr[p.dataIndex].defaults)} of ${fmtInt(fr[p.dataIndex].loans)} loans${fr[p.dataIndex].small_sample ? "<br/>small sample" : ""}` },
    xAxis: { type: "category", data: fr.map((r) => bandLabel(r.band, BAND_FEATURES[feat].unit)), axisLabel: { interval: 0, rotate: 30, fontSize: 10.5 } },
    yAxis: pctAxis("Observed default rate", 0, { min: 0 }),
    series: [
      {
        type: "bar",
        barMaxWidth: 40,
        data: fr.map((r) => ({ value: r.observed_pd, itemStyle: { color: r.small_sample ? "#C9D3DD" : r.observed_pd > rb.baseline_pd ? COLORS.loss : COLORS.accent } })),
        label: { show: true, position: "top", formatter: (p: any) => fmtPct(p.value, 1), fontSize: 10, color: COLORS.ink },
        markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink, type: "dashed" }, label: { formatter: `all mature ${fmtPct(rb.baseline_pd, 2)}`, position: "insideEndTop" }, data: [{ yAxis: rb.baseline_pd }] },
      },
    ],
  };

  const smd: any = d["rq2.smd"];
  const smdRows = [...(smd.rows as any[])].sort((a, b) => Math.abs(b.smd) - Math.abs(a.smd));
  const smdOpt = rankBars(
    smdRows.map((r) => ({ label: r.feature, value: r.smd, color: r.smd > 0 ? COLORS.loss : COLORS.accent })),
    { xName: "Standardised mean difference (default − non-default)", fmt: (v) => fmtNum(v, 3), marks: [{ x: 0.2, label: "0.2" }, { x: -0.2, label: "−0.2" }] },
  );

  const miss: any = d["rq2.missingness"];
  const missRows = (miss.rows as any[]).filter((r) => r.missing_share > 0.001).slice(0, 14);

  const iv: any = d["rq2.iv"];
  const ivRows = iv.rows as any[];
  const [woeFeat, setWoeFeat] = useState(Object.keys(iv.woe_tables)[0]);
  const ivBand = (v: number) => (iv.heuristics as [number, number | null, string][]).find(([lo, hi]) => v >= lo && (hi === null || v < hi))?.[2] ?? "";
  const ivOpt = rankBars(
    ivRows.map((r) => ({ label: r.feature, value: r.information_value, color: r.information_value >= 0.1 ? COLORS.accent : "#9AA8B8" })),
    { xName: "Information value (training 2007–2013)", fmt: (v) => fmtNum(v, 3), marks: [{ x: 0.02, label: "0.02" }, { x: 0.1, label: "0.1" }, { x: 0.3, label: "0.3" }] },
  );
  const vif: any = d["rq2.vif"];
  const vifOpt = rankBars(
    (vif.rows as any[]).map((r) => ({ label: r.feature, value: r.vif, color: r.vif >= 5 ? COLORS.loss : COLORS.accent })),
    { xName: "Variance inflation factor", fmt: (v) => fmtNum(v, 2), marks: [{ x: 5, label: "5", color: COLORS.loss }], min: 0 },
  );
  const woe = (iv.woe_tables[woeFeat] as any[]) ?? [];

  const cp: any = d["rq2.correlated_pairs"];
  const eng: any = d["rq2.engineered"];

  return (
    <Section id="features" kicker="RQ2.2" title="What separated defaulters before the loan was made?">
      <ChartFrame
        id="rq2-risk-by-band"
        title={feat === "fico_range_low" ? "Default rates fall steadily as FICO rises" : feat === "inq_last_6mths" ? "More recent credit inquiries go with higher default rates" : `Default rate by ${BAND_FEATURES[feat].label.toLowerCase()} band`}
        subtitle="Mature resolved loans. Bars above the dashed line exceed the all-mature default rate. Grey bars: small samples."
        envelopes={[rb]}
        controls={<Segmented label="Characteristic" value={feat} options={Object.entries(BAND_FEATURES).map(([k, v]) => ({ value: k, label: v.label }))} onChange={setFeat} />}
        tells={<p>Monotone patterns, like FICO and inquiries, are what a credit model can exploit; non-monotone ones need banding or flexible models.</p>}
        notProve={<p>Each bar is a raw, one-variable comparison. Many features move together (low FICO and high rates), so a band's default rate is not its isolated effect.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "band", label: "Band" },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "defaults", label: "Defaults", fmt: fmtInt, num: true, unit: "count" },
            { key: "observed_pd", label: "Default rate", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "small_sample", label: "Small sample", fmt: (v: boolean) => (v ? "yes" : "") },
          ],
          rows: rb.rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig09_cell23_default_rate_by_feature_band.png", caption: "Default rate by feature band (notebook cell 23)" }] }}
      >
        <EChart option={bandOpt} height={320} label={`Observed default rate by ${BAND_FEATURES[feat].label} band.`} />
      </ChartFrame>

      <ChartFrame
        id="rq2-smd"
        title={`${smdRows[0].feature} differs most between defaulters and non-defaulters, yet the largest standardised gap is only ${fmtNum(smdRows[0].smd, 2)}`}
        subtitle={`Mature resolved loans: ${fmtInt(smd.population_counts.default)} defaults vs ${fmtInt(smd.population_counts.non_default)} non-defaults. Sign: default minus non-default.`}
        envelopes={[smd]}
        tells={<p>Values around 0.2 are conventionally “small” and 0.5 “medium”: the two groups overlap heavily on every single feature.</p>}
        notProve={<p>Interest rate is set by the platform after assessing risk, so its large gap partly re-expresses Lending Club's own risk grade rather than an independent borrower trait.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "mean_non_default", label: "Mean (non-default)", fmt: (v: number) => fmtNum(v, 3), num: true },
            { key: "mean_default", label: "Mean (default)", fmt: (v: number) => fmtNum(v, 3), num: true },
            { key: "mean_difference", label: "Difference", fmt: (v: number) => fmtNum(v, 3), num: true },
            { key: "smd", label: "SMD", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: smd.rows,
        }}
        evidence={{
          method: <Formula plain="difference in means divided by the pooled standard deviation">{"SMD = (x̄_default − x̄_non-default) / √((s²_d + s²_n)/2)"}</Formula>,
          figures: [{ src: "evidence/fig08_cell22_economic_characteristics_of_defaulters_vs_non_defaulters.png", caption: "Defaulters vs non-defaulters (notebook cell 22)" }],
        }}
      >
        <EChart option={smdOpt} height={Math.max(260, smdRows.length * 24 + 50)} label="Standardised mean difference by feature, sorted by absolute size." />
      </ChartFrame>

      <ChartFrame
        id="rq2-missingness"
        title="Missing values are informative: a missing bankruptcy or employment field goes with a higher default rate"
        subtitle="Mature resolved loans. Default rate when the field is missing vs observed; fields with more than 0.1% missing."
        envelopes={[miss]}
        side={
          <div className="callout">
            <b>Excluded as post-origination (leakage):</b> {(miss.post_origination_fields as string[]).map((f) => f).join(", ")}. These are only known after the loan is made.
          </div>
        }
        tells={<p>Where missingness and default are linked, imputing a median and discarding the missing flag would throw information away.</p>}
        notProve={<p>A field being missing reflects how and when it was collected (some fields were introduced later), not a borrower choice.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "missing_share", label: "Missing", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "pd_missing", label: "PD if missing", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "pd_observed", label: "PD if observed", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "gap_pp", label: "Gap (pp)", fmt: (v: number) => fmtPP(v, 2), num: true, unit: "pp" },
          ],
          rows: miss.rows,
        }}
      >
        <EChart
          height={Math.max(260, missRows.length * 26 + 60)}
          label="Paired default rates for loans with the field missing vs observed."
          option={{
            grid: grid({ top: 36, bottom: 30, left: 8, right: 20 }),
            legend: { top: 0 },
            tooltip: tooltipAxis((ps: any[]) => {
              const r = missRows[ps[0].dataIndex];
              return `<b>${esc(r.feature)}</b> · ${fmtPct(r.missing_share, 2)} missing<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 2)}</b>`).join("<br/>");
            }),
            yAxis: { type: "category", inverse: true, data: missRows.map((r) => r.feature), axisTick: { show: false }, axisLabel: { fontSize: 11 } },
            xAxis: pctAxis("Default rate", 0, { min: 0 }),
            series: [
              { name: "Field missing", type: "bar", color: COLORS.uncertain, data: missRows.map((r) => r.pd_missing) },
              { name: "Field observed", type: "bar", color: "#9AA8B8", data: missRows.map((r) => r.pd_observed) },
            ],
          }}
        />
      </ChartFrame>

      <ChartFrame
        id="rq2-vif-iv"
        title="Sub-grade and grade carry the most information, and no retained predictor is badly collinear"
        subtitle="Training years 2007–2013, pooled 36m + 60m mature loans. Information value from weight-of-evidence bins; VIF on complete cases."
        envelopes={[iv, vif]}
        controls={
          <div className="ctl">
            <label className="ctl-label" htmlFor="woe-sel">
              WoE table
            </label>
            <select id="woe-sel" value={woeFeat} onChange={(e) => setWoeFeat(e.target.value)}>
              {Object.keys(iv.woe_tables).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        }
        tells={
          <p>
            IV ranks how well each variable separates good from bad loans on its own: {ivRows[0].feature} = {fmtNum(ivRows[0].information_value, 3)} ({ivBand(ivRows[0].information_value)}).
            The highest VIF is {fmtNum(Math.max(...(vif.rows as any[]).map((r) => r.vif)), 2)}, well below the usual 5–10 warning level.
          </p>
        }
        notProve={<p>IV is univariate and depends on the binning; sub-grade's high IV reflects the platform's own risk assessment, which is why models are compared with and without it.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "information_value", label: "IV", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: ivRows,
        }}
        evidence={{
          method: <Formula plain="weight of evidence is the log ratio of the good and bad distributions in a bin; IV sums the difference times the WoE">{"WoE_b = ln(dist_good_b / dist_bad_b)\nIV = Σ_b (dist_good_b − dist_bad_b) · WoE_b"}</Formula>,
          figures: [
            { src: "evidence/fig11_cell27_information_value_training_population.png", caption: "Information value (notebook cell 27)" },
            { src: "evidence/fig12_cell28_multicollinearity_diagnostics.png", caption: "Multicollinearity diagnostics (notebook cell 28)" },
          ],
        }}
      >
        <div className="grid-2">
          <div>
            <h4 style={{ margin: "4px 8px" }}>
              <Term k="iv">Information value</Term>
            </h4>
            <EChart option={ivOpt} height={Math.max(300, ivRows.length * 22 + 50)} label="Information value by feature with heuristic thresholds 0.02, 0.1 and 0.3." />
          </div>
          <div>
            <h4 style={{ margin: "4px 8px" }}>
              <Term k="vif">VIF</Term> (complete-case coverage {fmtPct(vif.complete_case_coverage, 2)})
            </h4>
            <EChart option={vifOpt} height={Math.max(300, (vif.rows as any[]).length * 22 + 50)} label="Variance inflation factor by feature with a reference line at 5." />
          </div>
        </div>
        <details className="table-details" style={{ margin: "8px" }}>
          <summary>Weight-of-evidence table: {woeFeat}</summary>
          <div className="table-scroll" role="region" aria-label={`WoE table for ${woeFeat}`} tabIndex={0}>
            <table className="data">
              <thead>
                <tr>
                  <th>Group</th>
                  <th className="num">Loans</th>
                  <th className="num">Default rate</th>
                  <th className="num">WoE</th>
                  <th className="num">IV part</th>
                </tr>
              </thead>
              <tbody>
                {woe.map((r) => (
                  <tr key={r.group}>
                    <td>{r.group}</td>
                    <td className="num">{fmtInt(r.loans)}</td>
                    <td className="num">{fmtPct(r.observed_pd, 2)}</td>
                    <td className={`num ${r.woe < 0 ? "neg" : ""}`}>{fmtNum(r.woe, 3)}</td>
                    <td className="num">{fmtNum(r.iv_component, 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </ChartFrame>

      <ChartFrame
        id="rq2-correlation"
        title="Several engineered features nearly duplicate raw ones, so only one of each pair is kept"
        subtitle="Mature resolved loans. Strongly correlated pairs (Pearson) and notable rank correlations (Spearman, read from the report)."
        badge={<span className="badge partial">Pairs only</span>}
        envelopes={[cp, eng]}
        side={
          <Unavailable title="Full correlation matrix not exported">
            The notebook drew the full Spearman heatmap but did not export the matrix. The static figure is in Evidence; export request <code>correlation_matrices</code>.
          </Unavailable>
        }
        tells={<p>FICO low/high bounds and their midpoint are identical information; loan amount and instalment correlate at {fmtNum((cp.rows as any[]).find((r) => r.feature_1 === "loan_amnt")?.pearson, 3)}.</p>}
        notProve={<p>Correlation between predictors says nothing about which one causes default. {cp.spearman_precision_note}</p>}
        table={{
          columns: [
            { key: "feature_1", label: "Feature 1" },
            { key: "feature_2", label: "Feature 2" },
            { key: "pearson", label: "Pearson r", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: cp.rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig10_cell25_spearman_rank_correlation_matrix.png", caption: "Spearman rank correlation matrix (notebook cell 25)" }] }}
      >
        <div className="grid-2" style={{ padding: "4px 8px" }}>
          <Ledger title="Near-duplicate pairs (Pearson)" columns={["r"]} rows={(cp.rows as any[]).map((r) => ({ label: `${r.feature_1} · ${r.feature_2}`, values: [fmtNum(r.pearson, 3)] }))} />
          <Ledger title="Rank correlations (Spearman, 2 dp)" columns={["ρ"]} rows={(cp.spearman_pairs_from_report as any[]).map((r) => ({ label: `${r.feature_1} · ${r.feature_2}`, values: [fmtNum(r.spearman, 2)] }))} />
        </div>
        <Analyst summary="Engineered features: distribution summary">
          <div className="table-scroll" role="region" aria-label="Engineered features" tabIndex={0}>
            <table className="data">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th className="num">n</th>
                  <th className="num">Mean</th>
                  <th className="num">p01</th>
                  <th className="num">Median</th>
                  <th className="num">p99</th>
                  <th className="num">Max</th>
                </tr>
              </thead>
              <tbody>
                {(eng.rows as any[]).map((r) => (
                  <tr key={r.feature}>
                    <td>
                      <code>{r.feature}</code>
                    </td>
                    <td className="num">{fmtInt(r.count)}</td>
                    <td className="num">{fmtNum(r.mean, 3)}</td>
                    <td className="num">{fmtNum(r.p01, 3)}</td>
                    <td className="num">{fmtNum(r.median, 3)}</td>
                    <td className="num">{fmtNum(r.p99, 3)}</td>
                    <td className="num">{fmtNum(r.max, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Analyst>
      </ChartFrame>
    </Section>
  );
}

/* ---------------------------------------------------------------- econometrics */

function Econometrics({ d }: { d: Bundle }) {
  const el: any = d["rq2.econ_logit"];
  const num = (el.rows as any[]).filter((r) => r.group === "numeric");
  const derived = (el.derived as any[])[0];
  const forest = forestOption(
    num.map((r) => ({ label: r.unit ?? r.level, or: r.odds_ratio, lo: r.ci_lower, hi: r.ci_upper, p: fmtP(r.p_value, r.p_value_rounded_zero ? "<0.00005" : null) })),
    { xName: "Odds ratio for the stated change (95% CI, log scale)", min: 0.6, max: 1.4 },
  );
  const sp: any = d["rq2.specification"];
  const pre: any = d["rq2.preprocessing"];

  const [base, setBase] = useState(0.15);
  const [term, setTerm] = useState<LogitKey>("fico_10");
  const t = LOGIT_TERMS.find((x) => x.key === term)!;
  const [delta, setDelta] = useState<number>(t.unit);
  let res: ReturnType<typeof shiftProbability> | null = null;
  let err: string | null = null;
  try {
    res = shiftProbability(base, t.beta / t.unit, delta);
  } catch (e) {
    err = (e as Error).message;
  }

  return (
    <Section id="econometrics" kicker="RQ2.3" title="An interpretable model: which characteristics move default odds?">
      <ChartFrame
        id="rq2-odds-forest"
        title="Holding the other variables fixed, higher FICO and income lower default odds; more inquiries and higher loan-to-income raise them"
        subtitle="Explanatory logistic regression on training 2007–2013, 36-month mature loans. Odds ratios per stated change with 95% CIs. Categorical terms in the data table."
        envelopes={[el]}
        side={
          <Ledger
            title="Reference categories"
            columns={["Reference"]}
            rows={[
              ...Object.entries(el.references as Record<string, string>).map(([k, v]) => ({ label: k, values: [v] })),
              { label: derived.label, values: [`OR ${fmtNum(derived.odds_ratio, 4)}`] },
            ]}
            foot={derived.note}
          />
        }
        tells={<p>+10 FICO points: OR {fmtNum(num.find((r) => r.level === "fico_10")?.odds_ratio, 4)}. +1 inquiry in six months: OR {fmtNum(num.find((r) => r.level === "inq_last_6mths")?.odds_ratio, 4)}.</p>}
        notProve={<p>Odds ratios are conditional associations in historical data, not causal effects: improving a borrower's FICO would not necessarily reduce their risk by this amount.</p>}
        table={{
          columns: [
            { key: "group", label: "Group" },
            { key: "level", label: "Term" },
            { key: "unit", label: "Unit" },
            { key: "odds_ratio", label: "OR", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "ci_lower", label: "CI lower", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "ci_upper", label: "CI upper", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "p_value", label: "p", fmt: (v: number, r: any) => fmtP(v, r.p_value_rounded_zero ? "<0.00005" : null) },
          ],
          rows: el.rows,
        }}
        evidence={{
          method: <Formula plain="the log odds of default is a linear function of the predictors; an odds ratio is exp of the coefficient times the stated change">{"logit(pᵢ) = β₀ + Σ βₖ·xᵢₖ\nOR(Δ) = exp(βₖ·Δ)"}</Formula>,
          limitations: <p>The econometrics report (D4) is not in the repository; these values come directly from notebook cells 27–33.</p>,
        }}
      >
        <EChart option={forest} height={Math.max(280, num.length * 28 + 60)} label="Forest plot of odds ratios for numeric predictors in the explanatory logit." />
      </ChartFrame>

      <ChartFrame
        id="rq2-odds-calculator"
        title="How an odds ratio changes a probability depends on where you start"
        subtitle="Applies one fitted coefficient to a baseline PD you choose, holding every other variable fixed."
        badge={<Illustrative text="Illustrative transformation — not a personal credit assessment" />}
        envelopes={[el]}
        onReset={() => {
          setBase(0.15);
          setTerm("fico_10");
          setDelta(10);
        }}
        controls={
          <>
            <label className="ctl">
              <span className="ctl-label">Baseline PD (%)</span>
              <input type="number" min={0.5} max={99.5} step={0.5} value={Number((base * 100).toFixed(2))} onChange={(e) => e.target.value !== "" && setBase(Math.min(0.995, Math.max(0.005, Number(e.target.value) / 100)))} style={{ width: 90 }} />
            </label>
            <div className="ctl">
              <label className="ctl-label" htmlFor="odds-term">
                Predictor
              </label>
              <select
                id="odds-term"
                value={term}
                onChange={(e) => {
                  const k = e.target.value as LogitKey;
                  setTerm(k);
                  setDelta(LOGIT_TERMS.find((x) => x.key === k)!.unit);
                }}
              >
                {LOGIT_TERMS.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="ctl">
              <span className="ctl-label">
                Change ({t.unitLabel}): {delta > 0 ? "+" : ""}
                {delta}
              </span>
              <input type="range" min={t.min} max={t.max} step={t.step} value={delta} onChange={(e) => setDelta(Number(e.target.value))} aria-valuetext={`${delta} ${t.unitLabel}`} />
            </label>
          </>
        }
        side={
          res ? (
            <div className="card" style={{ boxShadow: "none" }}>
              <KV
                items={[
                  ["Baseline odds", fmtNum(res.odds, 4)],
                  ["Odds ratio for this change", fmtNum(res.oddsRatio, 4)],
                  ["New odds", fmtNum(res.newOdds, 4)],
                  ["New PD", <b>{fmtPct(res.newP, 2)}</b>],
                  ["Change in PD", fmtPP((res.newP - base) * 100, 2)],
                ]}
              />
              <p className="small muted" style={{ margin: "8px 0 0" }}>
                Nothing you enter is stored or sent.
              </p>
            </div>
          ) : null
        }
        tells={<p>The same odds ratio moves a 5% PD by far fewer percentage points than a 30% PD. That is why odds ratios should not be read as changes in probability.</p>}
        notProve={<p>A single coefficient, everything else held fixed: not an average marginal effect, not a prediction for any real borrower.</p>}
        evidence={{ method: <Formula plain="convert probability to odds, multiply by the odds ratio, convert back">{"o = p/(1−p)\no' = o · exp(β·Δ)\np' = o'/(1+o')"}</Formula> }}
      >
        {err && (
          <div className="callout" role="alert">
            {err}
          </div>
        )}
        {res && (
          <EChart
            height={200}
            label={`Baseline PD ${fmtPct(base, 1)} changes to ${fmtPct(res.newP, 2)}.`}
            option={{
              grid: grid({ top: 10, bottom: 30, left: 8, right: 60 }),
              xAxis: pctAxis("Probability of default", 0, { min: 0, max: Math.min(1, Math.max(base, res.newP) * 1.4) }),
              yAxis: { type: "category", data: ["Baseline", "After change"], axisTick: { show: false } },
              series: [
                {
                  type: "bar",
                  barWidth: 22,
                  data: [
                    { value: base, itemStyle: { color: "#9AA8B8" } },
                    { value: res.newP, itemStyle: { color: res.newP > base ? COLORS.loss : COLORS.accent } },
                  ],
                  label: { show: true, position: "right", formatter: (p: any) => fmtPct(p.value, 2) },
                },
              ],
            }}
          />
        )}
      </ChartFrame>

      <ChartFrame
        id="rq2-specification"
        title="Adding non-linear and interaction terms improves fit significantly, but barely changes 2014 ranking"
        subtitle="Three logistic specifications fitted on training data and scored on 2014 validation (36-month mature loans)."
        envelopes={[sp, pre]}
        side={<Ledger title="Likelihood-ratio tests" columns={["LR", "df", "p"]} rows={(sp.lr_tests as any[]).map((r) => ({ label: r.comparison, values: [fmtNum(r.lr_statistic, 1), String(r.df), fmtP(r.p_value, r.p_value === 0 ? "<0.0000005" : null)] }))} />}
        tells={<p>Statistical significance with hundreds of thousands of loans is easy to get; the validation AUC moves only in the third decimal across the three specifications.</p>}
        notProve={<p>In-sample fit statistics (AIC, BIC, LR) do not guarantee out-of-time performance.</p>}
        table={{
          columns: [
            { key: "model", label: "Specification" },
            { key: "parameters", label: "Parameters", num: true },
            { key: "aic", label: "AIC", fmt: (v: number) => fmtNum(v, 1), num: true },
            { key: "bic", label: "BIC", fmt: (v: number) => fmtNum(v, 1), num: true },
            { key: "mcfadden_r2", label: "McFadden R²", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "roc_auc", label: "2014 AUC", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "brier", label: "Brier", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: sp.rows,
        }}
      >
        <div className="table-scroll" role="region" aria-label="Specification comparison" tabIndex={0} style={{ margin: "4px 8px" }}>
          <table className="data">
            <thead>
              <tr>
                <th>Specification</th>
                <th className="num">Params</th>
                <th className="num">BIC</th>
                <th className="num">McFadden R²</th>
                <th className="num">2014 AUC</th>
                <th className="num">AP</th>
                <th className="num">Brier</th>
              </tr>
            </thead>
            <tbody>
              {[...(sp.rows as any[]), ...(sp.benchmarks as any[])].map((r) => (
                <tr key={r.model}>
                  <th scope="row" style={{ fontWeight: 500 }}>
                    {r.model}
                  </th>
                  <td className="num">{r.parameters ?? "—"}</td>
                  <td className="num">{r.bic ? fmtNum(r.bic, 0) : "—"}</td>
                  <td className="num">{r.mcfadden_r2 !== undefined ? fmtNum(r.mcfadden_r2, 4) : "—"}</td>
                  <td className="num">{fmtNum(r.roc_auc, 4)}</td>
                  <td className="num">{fmtNum(r.average_precision, 4)}</td>
                  <td className="num">{fmtNum(r.brier, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartFrame>
    </Section>
  );
}
