import { useMemo, useState } from "react";
import { useData } from "../data/load";
import PageGate from "../components/PageGate";
import EChart from "../charts/EChart";
import { grid, pctAxis, tooltipAxis, zeroLine, dot, esc } from "../charts/helpers";
import { MODELS, POLICIES, COLORS, COHORT_2015, DECISION_MODELS } from "../data/registry";
import { fmtB, fmtInt, fmtM, fmtPct, fmtRet } from "../data/format";
import type { FixedVolumeRow, FrontierPoint, ModelId, PairedRow, PolicyId, SensitivityRow } from "../data/types";
import { CohortBadge, InfoBadge, Segmented, Takeaways } from "../components/ui";
import { Analyst } from "../components/ui";

const STATIONS = [
  { k: "Applications", sub: "29.9M records", href: "#/underwriting?s=rq1-data-scope", rq: "RQ1" },
  { k: "Underwriting", sub: "2.26M originated", href: "#/underwriting?s=rq1-boundaries", rq: "RQ1" },
  { k: "Mature loans", sub: "621k resolved, 36m", href: "#/default-risk?s=rq2-outcome-funnel", rq: "RQ2" },
  { k: "PD models", sub: "2015 AUC 0.652–0.686", href: "#/models?s=rq2-model-leaderboard", rq: "RQ2" },
  { k: "Portfolio selection", sub: "volume · capital · appetite", href: "#/risk-lab", rq: "RQ3" },
  { k: "Economic outcomes", sub: "NPV · break-even PD", href: "#/profit-lab", rq: "RQ4" },
];

function FlowDiagram() {
  const groupLabel = ["RQ1 · Underwriting", "RQ1 · Underwriting", "RQ2 · Default risk", "RQ2 · Default risk", "RQ3 · Selection", "RQ4 · Economics"];
  return (
    <nav className="flow" aria-label="Research path: applications to economic outcomes">
      <ol>
        {STATIONS.map((s, i) => (
          <li key={s.k}>
            <span className={`rq ${i > 0 && groupLabel[i] === groupLabel[i - 1] ? "cont" : ""}`} aria-hidden="true">
              {groupLabel[i]}
            </span>
            <a href={s.href}>
              <b>{s.k}</b>
              <span>{s.sub}</span>
              <span className="sr-only"> ({s.rq})</span>
            </a>
          </li>
        ))}
      </ol>
      <p>Each station opens its chapter. Records are not unique applicants; rejected applicants have no repayment outcomes.</p>
    </nav>
  );
}

const COMMON = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

export default function Overview() {
  const q = useData("rq1.data_scope", "rq1.boundaries", "rq2.final_2015", "rq3.fixed_volume", "rq3.paired", "rq3.population", "rq4.volume_frontier", "rq4.sensitivity");
  return <PageGate q={q}>{(d) => <Inner d={d} />}</PageGate>;
}

function Inner({ d }: { d: Record<string, any> }) {
  const [sel, setSel] = useState(0.8);
  const scope = d["rq1.data_scope"].rows as { records: number }[];
  const raw = scope.reduce((s, r) => s + r.records, 0);
  const principal = d["rq3.population"].cohort.original_principal_usd as number;
  const p80 = (d["rq3.paired"].rows as PairedRow[]).find((r) => r.model_id === "contract_lgb_cal" && Math.abs(r.retention - 0.8) < 1e-9)!;
  const base = (d["rq4.sensitivity"].rows as SensitivityRow[]).find((r) => r.scenario === "Base" && r.policy_id === "expected_profit")!;

  const loanMax = (d["rq1.boundaries"].series.loan_amount as { year: number; max: number }[]).map((r) => [String(r.year), r.max]);
  const fin = (d["rq2.final_2015"].rows as { model_id: ModelId; roc_auc: number }[]).filter((r) => DECISION_MODELS.includes(r.model_id)).sort((a, b) => a.roc_auc - b.roc_auc);
  const fv = d["rq3.fixed_volume"].rows as FixedVolumeRow[];
  const vf = d["rq4.volume_frontier"].rows as FrontierPoint[];

  const optCeiling = useMemo(
    () => ({
      grid: grid({ top: 18, bottom: 4 }),
      tooltip: tooltipAxis((p: any) => `${p[0].axisValue}: observed maximum issued amount <b>$${p[0].value[1].toLocaleString()}</b>`),
      xAxis: { type: "category", data: loanMax.map((r) => r[0]), axisLabel: { interval: 0, formatter: (v: string) => `'${v.slice(2)}`, fontSize: 10.5 } },
      yAxis: { type: "value", min: 0, max: 45000, axisLabel: { formatter: (v: number) => `$${v / 1000}k` } },
      series: [{ type: "line", step: "middle", data: loanMax, color: COLORS.accent, symbolSize: 5, name: "Maximum issued amount", label: { show: false } }],
    }),
    [loanMax],
  );

  const optAuc = useMemo(
    () => ({
      grid: grid({ top: 18, bottom: 18, left: 4, right: 40 }),
      tooltip: { trigger: "item", formatter: (p: any) => `${esc(MODELS[p.data.id as ModelId].label)}<br/>2015 ROC-AUC <b>${p.data.value[0].toFixed(5)}</b>` },
      xAxis: { type: "value", min: 0.64, max: 0.7, interval: 0.02, name: "2015 AUC (axis from 0.64)", nameLocation: "middle", nameGap: 24, axisLabel: { formatter: (v: number) => v.toFixed(2) } },
      yAxis: { type: "category", data: fin.map((r) => MODELS[r.model_id].short), axisTick: { show: false } },
      series: [
        {
          type: "scatter",
          symbolSize: 13,
          data: fin.map((r, i) => ({ id: r.model_id, value: [r.roc_auc, i], itemStyle: { color: MODELS[r.model_id].color }, symbol: MODELS[r.model_id].symbol })),
          label: { show: true, position: "right", formatter: (p: any) => p.data.value[0].toFixed(3), color: COLORS.ink, fontSize: 11 },
          markLine: { silent: true, symbol: "none", lineStyle: { color: MODELS.lc_subgrade.color, type: "dashed" }, data: [{ xAxis: fin.find((r) => r.model_id === "lc_subgrade")!.roc_auc }], label: { show: false } },
        },
      ],
    }),
    [fin],
  );

  const near = (a: number, b: number) => Math.abs(a - b) < 0.001;
  const optRisk = useMemo(() => {
    const models: ModelId[] = ["lc_subgrade", "contract_lgb_cal"];
    return {
      grid: grid({ top: 26, bottom: 30 }),
      legend: { top: 0, data: models.map((m) => MODELS[m].short) },
      tooltip: tooltipAxis((ps: any[]) => `Retention ${ps[0].axisValue}<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 3)}</b>`).join("<br/>")),
      xAxis: { type: "category", data: COMMON.map(fmtRet), name: "Loans retained (share of 2015 originations)", nameLocation: "middle", nameGap: 26 },
      yAxis: pctAxis(undefined, 0, { min: 0, max: 0.16 }),
      series: models.map((m) => ({
        id: m,
        name: MODELS[m].short,
        type: "line",
        color: MODELS[m].color,
        lineStyle: { type: MODELS[m].line },
        symbol: MODELS[m].symbol,
        data: COMMON.map((r) => fv.find((x) => x.model_id === m && near(x.requested_retention, r))!.observed_pd),
        markLine: m === "contract_lgb_cal" ? { silent: true, symbol: "none", lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false }, data: [{ xAxis: fmtRet(sel) }] } : undefined,
      })),
    };
  }, [fv, sel]);

  const optNpv = useMemo(() => {
    const pols: PolicyId[] = ["lc_subgrade", "risk_min", "expected_profit"];
    return {
      grid: grid({ top: 52, bottom: 30 }),
      legend: { top: 0, data: pols.map((p) => POLICIES[p].label) },
      tooltip: tooltipAxis((ps: any[]) => `Retention ${ps[0].axisValue}<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtM(p.value * 1e6, 2)}</b>`).join("<br/>")),
      xAxis: { type: "category", data: COMMON.map(fmtRet), name: "Loans retained", nameLocation: "middle", nameGap: 26 },
      yAxis: { type: "value", name: "Approx. realised NPV ($M)", nameLocation: "middle", nameGap: 36 },
      series: pols.map((p, i) => ({
        id: p,
        name: POLICIES[p].label,
        type: "line",
        color: POLICIES[p].color,
        lineStyle: { type: POLICIES[p].line },
        symbol: POLICIES[p].symbol,
        data: COMMON.map((r) => vf.find((x) => x.policy_id === p && near(x.retention!, r))!.approx_npv_usd / 1e6),
        markLine: i === 0 ? { ...zeroLine("no lending = 0"), data: [{ yAxis: 0 }, { xAxis: fmtRet(sel), lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false } }] } : undefined,
      })),
    };
  }, [vf, sel]);

  const riskAt = (m: ModelId) => fv.find((x) => x.model_id === m && near(x.requested_retention, sel))!;
  const npvAt = (p: PolicyId) => vf.find((x) => x.policy_id === p && near(x.retention!, sel))!;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="eyebrow">Lending Club | Credit Risk Research | 2007–2018</div>
        <p className="muted" style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>
          The Economics of Lending Decisions: from underwriting patterns to credit risk, capital allocation and expected profitability.
        </p>
        <h1 id="hero-title">A safer portfolio is not always a more profitable one.</h1>
        <p className="sub">Four research questions, historical lending records, and interactive portfolio simulations connecting creditworthiness to capital allocation.</p>
        <div className="hero-actions">
          <a className="btn primary" href="#/underwriting">
            Start exploring
          </a>
          <a className="btn accent" href="#/risk-lab">
            Open decision lab
          </a>
          <a className="btn" href="#/profit-lab">
            Profit lab
          </a>
        </div>
      </section>

      <FlowDiagram />

      <div className="metrics" role="list" aria-label="Headline results">
        <div className="metric" role="listitem">
          <div className="v">~{(raw / 1e6).toFixed(2)}M</div>
          <div className="l">raw records examined</div>
          <div className="c">{fmtInt(raw)} accepted + rejected records, 2007–2018. Records, not unique applicants.</div>
        </div>
        <div className="metric" role="listitem">
          <div className="v">{fmtB(principal)}</div>
          <div className="l">2015 evaluation portfolio</div>
          <div className="c">283,026 mature 36-month loans, the out-of-time test cohort for RQ3 and RQ4.</div>
        </div>
        <div className="metric" role="listitem">
          <div className="v">
            {fmtInt(p80.net_fewer_defaults)} <small>[{fmtInt(p80.ci_lower)}, {fmtInt(p80.ci_upper)}]</small>
          </div>
          <div className="l">fewer historical defaults than the sub-grade ranking</div>
          <div className="c">Contract-aware model, equal 80% loan retention; paired approximate 95% interval. Historical exclusions, not defaults prevented.</div>
        </div>
        <div className="metric" role="listitem">
          <div className="v">{fmtM(base.improvement_vs_all_usd, 2, true)}</div>
          <div className="l">reconstructed NPV vs accept-all</div>
          <div className="c">Unstressed expected-profit policy, base cost assumptions. An approximate historical valuation, not realised savings.</div>
        </div>
      </div>

      <section aria-labelledby="preview-h" style={{ marginTop: 8 }}>
        <h2 id="preview-h">Evidence at a glance</h2>
        <p className="muted">
          RQ1 finds selection patterns, RQ2 evaluates outcomes, RQ3 sets constraints, RQ4 evaluates economic payoffs. Each panel uses only points that
          were actually evaluated.
        </p>
        <div className="grid-3">
          <a className="card" href="#/underwriting?s=rq1-boundaries" aria-label="RQ1 preview: observed loan ceiling by year. Open the underwriting chapter.">
            <div className="k">RQ1 · Underwriting</div>
            <h3 className="h4">The observed loan ceiling moved $25k → $35k → $40k</h3>
            <EChart option={optCeiling} height={170} label="Step chart of the maximum issued loan amount by origination year: $25,000 through 2010, $35,000 from 2011 to 2015, $40,000 from 2016 to 2018." />
            <p className="small muted">Observed maxima of issued loans, not confirmed policy rules.</p>
          </a>
          <a className="card" href="#/models?s=rq2-model-leaderboard" aria-label="RQ2 preview: 2015 model leaderboard. Open the model lab.">
            <div className="k">RQ2 · Default risk</div>
            <h3 className="h4">Independent ML loses to sub-grade in 2015; hybrids win</h3>
            <EChart option={optAuc} height={170} label={`2015 ROC-AUC by model: ${fin.map((r) => `${MODELS[r.model_id].short} ${r.roc_auc.toFixed(3)}`).join(", ")}.`} />
            <p className="small muted">
              <InfoBadge info="independent" /> <InfoBadge info="uses_subgrade" /> <InfoBadge info="uses_contract" /> All models underpredict 2015 risk.
            </p>
          </a>
          <div className="card">
            <div className="k">RQ3 → RQ4 · Same retention, two questions</div>
            <h3 className="h4">Fewer defaults and more NPV are different goals</h3>
            <Segmented
              label="Shared retention point"
              value={sel}
              options={[0.3, 0.5, 0.7, 0.8, 0.9].map((v) => ({ value: v, label: fmtRet(v) }))}
              onChange={setSel}
            />
            <p className="small" style={{ marginTop: 8 }}>
              At {fmtRet(sel)}: Contract default rate <b>{fmtPct(riskAt("contract_lgb_cal").observed_pd, 2)}</b> vs LC{" "}
              <b>{fmtPct(riskAt("lc_subgrade").observed_pd, 2)}</b>. NPV: risk {fmtM(npvAt("risk_min").approx_npv_usd)}, profit{" "}
              {fmtM(npvAt("expected_profit").approx_npv_usd)}, LC {fmtM(npvAt("lc_subgrade").approx_npv_usd)}.
            </p>
          </div>
        </div>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <div className="card">
            <h3 className="h4">Observed default rate of the retained loans</h3>
            <p className="small muted" style={{ marginBottom: 0 }}>
              {COHORT_2015}. Click a line to open the Risk lab.
            </p>
            <EChart
              option={optRisk}
              height={250}
              label="Observed default rate against retention for the Contract-aware model and LC sub-grade ranking; the Contract model is lower at most retention levels."
              onClick={() => (location.hash = `#/risk-lab?ret=${sel}`)}
            />
          </div>
          <div className="card">
            <h3 className="h4">Approximate realised NPV at equal loan count</h3>
            <p className="small muted" style={{ marginBottom: 0 }}>
              Same cohort, base assumptions. Risk and profit policies use different PD models. Click a line to open the Profit lab.
            </p>
            <EChart
              option={optNpv}
              height={250}
              label="Approximate realised NPV against retention for LC, risk-minimisation and expected-profit rankings; profit rankings lead at low retention, risk ranking at 50–90%."
              onClick={() => (location.hash = `#/profit-lab?s=rq4-policy-frontier`)}
            />
          </div>
        </div>
      </section>

      <section style={{ marginTop: 34 }} aria-labelledby="findings-h">
        <h2 id="findings-h">Four questions, four answers</h2>
        <div className="cards">
          <a className="card" href="#/underwriting">
            <div className="k">RQ1</div>
            <h3 className="h4">What explains historical acceptance?</h3>
            <p>Credit-score floors, amount ceilings and DTI limits are visible in issued loans. Employment length separates the files almost perfectly, but likely through how it was recorded.</p>
            <p className="small muted">Limit: no outcomes for rejected applicants; issued share is not an approval rate.</p>
          </a>
          <a className="card" href="#/default-risk">
            <div className="k">RQ2</div>
            <h3 className="h4">What predicts default?</h3>
            <p>Sub-grade, term, FICO and loan-to-income dominate. Independent LightGBM beat sub-grade in 2014 but lost in 2015 (0.665 vs 0.678); adding sub-grade or contract terms reached 0.684–0.686.</p>
            <p className="small muted">Limit: every model underpredicts the 2015 default rate (12.5–13.4% vs 14.9%).</p>
          </a>
          <a className="card" href="#/risk-lab">
            <div className="k">RQ3</div>
            <h3 className="h4">Can risk fall without losing volume?</h3>
            <p>At 80% retention the Contract model holds 567 fewer historical defaults than LC [381, 752]. Changing the objective at equal capital trades default counts for defaulted principal.</p>
            <p className="small muted">Limit: retrospective selection from originated loans only; greedy capital heuristics.</p>
          </a>
          <a className="card" href="#/profit-lab">
            <div className="k">RQ4</div>
            <h3 className="h4">When does risk-taking pay?</h3>
            <p>Positive-expected-profit selection beats accept-all by about $15.8M of reconstructed NPV, yet risk ranking earns more at most volumes, and the model overstates its own profit by $65.3M.</p>
            <p className="small muted">Limit: approximate NPV from aggregate receipts; funding at 7% makes every policy negative.</p>
          </a>
        </div>
      </section>

      <div className="callout" style={{ marginTop: 22 }}>
        <p>
          <b>Read this first.</b> All results come from the historical accepted population, evaluated retrospectively. Rejected applicants have no
          repayment outcomes, so nothing here estimates what would have happened had they been funded. Profit figures are approximate reconstructions
          under stated cost assumptions, not audited returns or platform profit.
        </p>
      </div>

      <Analyst summary="How to read this site">
        <Takeaways
          items={[
            <>Use <b>Story</b> mode for the central figures, or <b>Analyst</b> mode to expand every supporting table, equation and diagnostic.</>,
            <>Every figure has an <b>Evidence</b> button showing the report section, notebook cell, cohort, units and precision of its data.</>,
            <>Lab controls snap to scenarios that were actually computed. Lines between points are visual guides, not extra results.</>,
            <>Illustrative calculators are labelled as such and never mixed with observed portfolio tables.</>,
          ]}
        />
        <p className="small muted" style={{ marginTop: 10 }}>
          Cohort badge used throughout the labs: <CohortBadge>{COHORT_2015}</CohortBadge>
        </p>
      </Analyst>
    </>
  );
}
