import { useState } from "react";
import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import ChartFrame from "../components/ChartFrame";
import EChart from "../charts/EChart";
import Ledger from "../components/Ledger";
import { Analyst, CohortBadge, ModelName, Section, Segmented, Synthesis, Takeaways, Term, Unavailable } from "../components/ui";
import { grid, pctAxis, tooltipAxis, dot, esc } from "../charts/helpers";
import { rankBars } from "../charts/builders";
import { COHORT_2015, COLORS, DECISION_MODELS, MODELS } from "../data/registry";
import { fmtInt, fmtNum, fmtPct, fmtPP } from "../data/format";
import type { ModelId } from "../data/types";

const METRICS = {
  roc_auc: { label: "ROC-AUC", better: "higher", digits: 4, term: "auc" },
  average_precision: { label: "Average precision", better: "higher", digits: 4, term: "ap" },
  ks: { label: "KS", better: "higher", digits: 4, term: "ks" },
  brier: { label: "Brier score", better: "lower", digits: 5, term: "brier" },
  log_loss: { label: "Log loss", better: "lower", digits: 5, term: "logloss" },
} as const;
type Metric = keyof typeof METRICS;

const DECILE_NAMES: Record<string, string> = { lc_subgrade: "LC sub-grade", linear_logit: "Linear logit", quadratic_logit: "Quadratic logit", interaction_logit: "Interaction logit" };

export default function Models() {
  const q = useData("rq2.final_2015", "rq2.leaderboard_2014", "rq2.ml_initial", "rq2.ablation", "rq2.tuning", "rq2.calibration_2014", "rq2.deciles_2014", "rq2.shap", "rq2.stability", "meta.models");
  return <PageGate q={q}>{(d) => <Inner d={d} />}</PageGate>;
}

function Inner({ d }: { d: Bundle }) {
  const fin = d["rq2.final_2015"].rows as any[];
  const best = fin.reduce((a, b) => (b.roc_auc > a.roc_auc ? b : a));
  const lc = fin.find((r) => r.model_id === "lc_subgrade");
  return (
    <>
      <PageHead
        eyebrow="Chapter RQ2 · Predictive models"
        title="How well can default be predicted, and with what information?"
        lede={
          <>
            Models are trained on 2007–2013, tuned and calibrated on 2014, and scored once on 2015. The best 2015 ROC-AUC is {fmtNum(best.roc_auc, 4)} ({MODELS[best.model_id as ModelId].short}),
            against {fmtNum(lc.roc_auc, 4)} for Lending Club's own sub-grade. Models differ in what information they may use, so the comparison is about information as much as
            algorithms.
          </>
        }
        cohort={<CohortBadge>{COHORT_2015} · tuning on 2014 validation</CohortBadge>}
      />
      <Takeaways
        items={[
          <>The models that also use the platform's contract terms rank best; a fully independent model trails LC's sub-grade.</>,
          <>Every model underpredicts 2015 default: mean predicted PD 12.1–13.4% vs observed 14.9%.</>,
          <>On the same independent information, gradient boosting adds only about 0.012 AUC over the logit (0.6653 vs 0.6529 in 2015).</>,
        ]}
      />
      <Leaderboard d={d} />
      <Building d={d} />
      <Explain d={d} />
      <Cards d={d} />
      <Synthesis title="Better ranking is modest and comes mostly from information, not algorithms" next={{ href: "#/risk-lab", label: "Use these models in the Risk lab" }}>
        <p>
          Out-of-time AUCs between 0.65 and 0.69 mean every model confuses many defaulters with repaying borrowers. Adding contract and sub-grade information helps more than
          tuning, and all models need recalibration: they predict too few 2015 defaults. RQ3 asks whether this modest ranking advantage still changes which loans a lender keeps.
        </p>
      </Synthesis>
    </>
  );
}

/* ---------------------------------------------------------------- leaderboard + calibration */

function Leaderboard({ d }: { d: Bundle }) {
  const fin = d["rq2.final_2015"];
  const rows = fin.rows as any[];
  const [metric, setMetric] = useState<Metric>("roc_auc");
  const [variant, setVariant] = useState<"cal" | "all">("cal");
  const m = METRICS[metric];
  const shown = rows.filter((r) => variant === "all" || DECISION_MODELS.includes(r.model_id)).sort((a, b) => (m.better === "higher" ? a[metric] - b[metric] : b[metric] - a[metric]));
  const vals = shown.map((r) => r[metric]);
  const span = Math.max(...vals) - Math.min(...vals);
  const opt = {
    grid: grid({ top: 10, bottom: 38, left: 8, right: 70 }),
    tooltip: { trigger: "item", formatter: (p: any) => `${esc(MODELS[shown[p.dataIndex].model_id as ModelId].label)}<br/>${m.label}: <b>${fmtNum(p.value[0], m.digits)}</b>` },
    xAxis: { type: "value", min: Math.min(...vals) - span * 0.25, max: Math.max(...vals) + span * 0.25, name: `2015 ${m.label} (${m.better} is better; axis does not start at 0)`, nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => v.toFixed(m.digits - 1) } },
    yAxis: { type: "category", data: shown.map((r) => MODELS[r.model_id as ModelId].short), axisTick: { show: false } },
    series: [
      {
        type: "scatter",
        symbolSize: 14,
        data: shown.map((r) => ({ value: [r[metric], MODELS[r.model_id as ModelId].short], symbol: MODELS[r.model_id as ModelId].symbol, itemStyle: { color: MODELS[r.model_id as ModelId].color } })),
        label: { show: true, position: "right", formatter: (p: any) => fmtNum(p.value[0], m.digits), fontSize: 11, color: COLORS.ink },
      },
    ],
  };

  const dec = shown.filter((r) => DECISION_MODELS.includes(r.model_id) || variant === "all");
  const calOpt = {
    grid: grid({ top: 40, bottom: 30, left: 8, right: 20 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${esc(ps[0].axisValue)}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 2)}</b>`).join("<br/>")),
    yAxis: { type: "category", data: dec.map((r) => MODELS[r.model_id as ModelId].short), axisTick: { show: false } },
    xAxis: pctAxis("Default rate, 2015", 0, { min: 0.1, max: 0.16 }),
    series: [
      { name: "Mean predicted PD", type: "bar", color: "#9AA8B8", data: dec.map((r) => r.mean_predicted_pd) },
      {
        name: "Observed default rate",
        type: "line",
        symbol: "none",
        color: COLORS.loss,
        data: dec.map((r) => r.observed_pd),
        markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.loss, type: "dashed", width: 2 }, label: { formatter: `observed ${fmtPct(dec[0]?.observed_pd, 2)}` }, data: [{ xAxis: dec[0]?.observed_pd }] },
        lineStyle: { opacity: 0 },
      },
    ],
  };

  const lb = d["rq2.leaderboard_2014"];
  const cal14: any = d["rq2.calibration_2014"];

  return (
    <Section id="leaderboard" kicker="RQ2.4" title="The 2015 out-of-time scorecard">
      <ChartFrame
        id="rq2-model-leaderboard"
        title={metric === "roc_auc" ? "Contract and Hybrid rank 2015 loans best; the independent models trail LC's own sub-grade" : `2015 ${m.label} by model`}
        subtitle={`${COHORT_2015}. Scored once after all choices were made on 2014. Calibration does not change ranking, so raw and calibrated AUCs are identical.`}
        envelopes={[fin, lb]}
        controls={
          <>
            <Segmented label="Metric" value={metric} options={(Object.keys(METRICS) as Metric[]).map((k) => ({ value: k, label: METRICS[k].label }))} onChange={setMetric} />
            <Segmented label="Models" value={variant} options={[{ value: "cal", label: "Five decision models" }, { value: "all", label: "Include raw variants" }]} onChange={setVariant} />
          </>
        }
        side={
          <Ledger
            title="2014 validation leaderboard (model selection)"
            columns={["AUC", "AP", "Brier"]}
            rows={(lb.rows as any[]).map((r) => ({ label: `${MODELS[r.model_id as ModelId]?.short ?? r.model_id}${r.variant !== "benchmark" ? ` · ${r.variant}` : ""}`, values: [fmtNum(r.roc_auc, 4), fmtNum(r.average_precision, 4), fmtNum(r.brier, 4)] }))}
            foot="Constant baseline AUC 0.5 and AP = prevalence; these are the floors for comparison."
          />
        }
        tells={
          <p>
            <Term k={m.term}>{m.label}</Term>: the gaps between the top models are in the third decimal place. Precision–recall has a no-skill floor equal to the default
            rate (about 0.149), not 0.5.
          </p>
        }
        notProve={<p>No significance test was run on AUC differences, and a single test year cannot show that the ordering would hold in other years. Decision consequences are in the Risk lab.</p>}
        table={{
          columns: [
            { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v]?.label ?? v },
            { key: "roc_auc", label: "ROC-AUC", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "gini", label: "Gini", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "average_precision", label: "AP", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "ks", label: "KS", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "brier", label: "Brier", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "log_loss", label: "Log loss", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "mean_predicted_pd", label: "Mean PD", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "observed_pd", label: "Observed", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          ],
          rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig22_cell42_2015_out_of_time_roc_and_calibration.png", caption: "2015 out-of-time ROC and calibration (notebook cell 42)" }] }}
      >
        <EChart option={opt} height={Math.max(240, shown.length * 34 + 60)} label={`Dot plot of 2015 ${m.label} for ${shown.length} models.`} />
      </ChartFrame>

      <ChartFrame
        id="rq2-calibration-gap"
        title="Every model predicts fewer 2015 defaults than occurred, even after calibration on 2014"
        subtitle={`${COHORT_2015}. Mean predicted PD vs observed default rate (14.89%). Calibration methods were chosen on half of 2014.`}
        envelopes={[fin, cal14]}
        side={
          <Ledger
            title="Underprediction, 2015"
            columns={["Gap (pp)", "Expected defaults"]}
            rows={dec.map((r) => ({ label: MODELS[r.model_id as ModelId].short, values: [fmtPP(r.underprediction_pp, 2, false), fmtInt(r.expected_defaults_approx)] }))}
            foot={`Observed: 42,132 defaults. Chosen methods: ${Object.entries(cal14.selected as Record<string, string>).map(([k, v]) => `${k} → ${v}`).join("; ")}.`}
          />
        }
        tells={<p>Default rates rose from 2014 to 2015, and a model calibrated on the past cannot anticipate that. This underprediction carries through to RQ3 and RQ4.</p>}
        notProve={<p>A bin-by-bin 2015 calibration curve was not exported, so this shows only the overall level; the static calibration figure is in Evidence.</p>}
        table={{
          columns: [
            { key: "model", label: "Model (2014 calibration half)" },
            { key: "method", label: "Method" },
            { key: "brier", label: "Brier", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "log_loss", label: "Log loss", fmt: (v: number) => fmtNum(v, 5), num: true },
            { key: "predicted_pd", label: "Mean PD", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "observed_pd", label: "Observed", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          ],
          rows: cal14.rows,
        }}
        evidence={{
          figures: [
            { src: "evidence/fig14_cell33_2014_validation_probability_calibration.png", caption: "2014 validation calibration (notebook cell 33)" },
            { src: "evidence/fig22_cell42_2015_out_of_time_roc_and_calibration.png", caption: "2015 ROC and calibration (notebook cell 42)" },
          ],
        }}
      >
        <EChart option={calOpt} height={Math.max(220, dec.length * 34 + 60)} label="Bars of mean predicted PD per model against the observed 2015 default rate line." />
      </ChartFrame>

      <ChartFrame
        id="rq2-roc-pr"
        title="ROC and precision–recall curves are available only as the original figure"
        subtitle={`${COHORT_2015}. Curve coordinates were not exported from the notebook.`}
        badge={<span className="badge partial">Figure only</span>}
        envelopes={[fin]}
        tells={<p>The curves in the original figure overlap closely, consistent with AUC differences of a few thousandths.</p>}
        notProve={<p>Interactive curves would need the exported FPR/TPR and precision/recall arrays; none are drawn or interpolated here.</p>}
        evidence={{
          figures: [
            { src: "evidence/fig22_cell42_2015_out_of_time_roc_and_calibration.png", caption: "2015 out-of-time ROC and calibration (notebook cell 42)" },
            { src: "evidence/fig13_cell31_2014_validation_roc_comparison.png", caption: "2014 validation ROC comparison (notebook cell 31)" },
          ],
          limitations: (
            <p>
              Export requests <code>roc_pr_2015</code> and <code>calibration_bins_2015</code>.
            </p>
          ),
        }}
      >
        <figure style={{ margin: "4px 8px" }}>
          <img src="evidence/fig22_cell42_2015_out_of_time_roc_and_calibration.png" alt="Original notebook figure: 2015 out-of-time ROC curves and calibration plot for the final models." style={{ width: "100%", height: "auto", border: "1px solid var(--grid)", borderRadius: 4 }} loading="lazy" />
          <figcaption className="small muted">Static notebook output (cell 42). Values cannot be read interactively.</figcaption>
        </figure>
      </ChartFrame>

      <DecilesChart d={d} />
    </Section>
  );
}

function DecilesChart({ d }: { d: Bundle }) {
  const dec: any = d["rq2.deciles_2014"];
  const [k, setK] = useState(Object.keys(dec.tables)[0]);
  const t = dec.tables[k] as any[];
  const opt = {
    grid: grid({ top: 40, bottom: 34, right: 50 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => {
      const r = t[ps[0].dataIndex];
      return `<b>Risk group ${r.rank + 1}</b> ${esc(r.risk_group)} · ${fmtInt(r.loans)} loans<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 2)}</b>`).join("<br/>") + `<br/>Lift ${fmtNum(r.lift, 2)}`;
    }),
    xAxis: { type: "category", data: t.map((r) => String(r.rank + 1)), name: "Risk group (1 = lowest predicted PD)", nameLocation: "middle", nameGap: 26 },
    yAxis: [pctAxis("Default rate", 0, { min: 0 }), { type: "value", min: 0, max: 0.3, position: "right", axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` }, splitLine: { show: false } }],
    series: [
      { name: "Observed", type: "bar", color: COLORS.accent, data: t.map((r) => r.observed_pd) },
      { name: "Predicted", type: "line", color: COLORS.ink, symbol: "circle", data: t.map((r) => r.predicted_pd) },
      { name: "Share of all defaults", type: "line", yAxisIndex: 1, color: COLORS.uncertain, lineStyle: { type: "dashed" }, data: t.map((r) => r.share_of_defaults) },
    ],
  };
  const top = t[t.length - 1];
  return (
    <ChartFrame
      id="rq2-deciles"
      title={`The riskiest group holds ${fmtPct(top.share_of_defaults, 1)} of all 2014 defaults with a lift of ${fmtNum(top.lift, 2)}`}
      subtitle="2014 validation, 36-month mature loans. Loans grouped by predicted PD; groups are unequal where scores tie (LC sub-grade)."
      envelopes={[dec]}
      controls={<Segmented label="Model" value={k} options={Object.keys(dec.tables).map((x) => ({ value: x, label: DECILE_NAMES[x] ?? x }))} onChange={setK} />}
      tells={<p>Observed default rates rise across groups and predicted PDs follow them closely in 2014, which is what a usable ranking and calibration look like in-sample.</p>}
      notProve={<p>These are 2014 tables for the benchmark and logit models only; decile tables for the boosted models were not exported.</p>}
      table={{
        columns: [
          { key: "rank", label: "Group", fmt: (v: number) => String(v + 1), num: true },
          { key: "risk_group", label: "PD interval" },
          { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
          { key: "defaults", label: "Defaults", fmt: fmtInt, num: true, unit: "count" },
          { key: "predicted_pd", label: "Predicted", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          { key: "observed_pd", label: "Observed", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          { key: "lift", label: "Lift", fmt: (v: number) => fmtNum(v, 3), num: true },
          { key: "share_of_defaults", label: "Share of defaults", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
        ],
        rows: t,
      }}
      evidence={{ figures: [{ src: "evidence/fig15_cell33_default_concentration_across_risk_groups.png", caption: "Default concentration across risk groups (notebook cell 33)" }] }}
    >
      <EChart option={opt} height={320} label={`Observed and predicted default rate by risk group for ${DECILE_NAMES[k] ?? k}.`} />
    </ChartFrame>
  );
}

/* ---------------------------------------------------------------- model building */

function Building({ d }: { d: Bundle }) {
  const ab: any = d["rq2.ablation"];
  const rows = ab.rows as any[];
  const abOpt = {
    grid: grid({ top: 14, bottom: 38, left: 8, right: 70 }),
    tooltip: { trigger: "item", formatter: (p: any) => { const r = rows[p.dataIndex]; return `<b>Set ${r.set}: ${esc(r.label)}</b><br/>${r.features} features<br/>2014 AUC <b>${fmtNum(r.roc_auc, 4)}</b> (${r.auc_delta_vs_a >= 0 ? "+" : ""}${fmtNum(r.auc_delta_vs_a, 4)} vs A)`; } },
    xAxis: { type: "value", min: 0.65, max: 0.685, name: "2014 validation ROC-AUC (axis from 0.65)", nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "category", inverse: true, data: rows.map((r) => `${r.set} · ${r.label}`), axisTick: { show: false }, axisLabel: { fontSize: 11, width: 210, overflow: "truncate" } },
    series: [
      {
        type: "bar",
        barMaxWidth: 16,
        data: rows.map((r) => ({ value: r.roc_auc, itemStyle: { color: /contract|sub-?grade/i.test(r.label) ? COLORS.accent : "#2563EB" } })),
        label: { show: true, position: "right", formatter: (p: any) => fmtNum(p.value, 4), fontSize: 11 },
      },
    ],
  };
  const tu: any = d["rq2.tuning"];
  const tRows = tu.rows as any[];
  const tuOpt = {
    grid: grid({ top: 40, bottom: 38, right: 20 }),
    legend: { top: 0 },
    tooltip: { trigger: "item", formatter: (p: any) => { const r = p.data.r; return `<b>${esc(r.information_set)} · ${esc(r.configuration)}</b><br/>train ${fmtNum(r.train_auc, 4)} · validation <b>${fmtNum(r.roc_auc, 4)}</b><br/>gap ${fmtNum(r.gap, 4)} · ${r.best_iteration} trees`; } },
    xAxis: { type: "value", min: 0.66, max: 0.76, name: "Training AUC", nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "value", min: 0.655, max: 0.685, name: "2014 validation AUC", nameLocation: "middle", nameGap: 44 },
    series: ["Contract-Aware", "Independent"].map((s) => ({
      name: s,
      type: "scatter",
      symbolSize: 12,
      color: s === "Contract-Aware" ? MODELS.contract_lgb_cal.color : MODELS.independent_lgb_cal.color,
      data: tRows.filter((r) => r.information_set === s).map((r) => ({ value: [r.train_auc, r.roc_auc], r, symbol: tu.selected[s] === r.configuration ? "diamond" : "circle", symbolSize: tu.selected[s] === r.configuration ? 18 : 11 })),
    })),
  };
  const ml = d["rq2.ml_initial"].rows as any[];
  return (
    <Section id="building" kicker="RQ2.5" title="What improved the models: information, algorithm or tuning?">
      <ChartFrame
        id="rq2-ablation"
        title={`Adding information sets moves 2014 AUC from ${fmtNum(rows[0].roc_auc, 3)} to ${fmtNum(Math.max(...rows.map((r) => r.roc_auc)), 3)}; contract and sub-grade fields add the most`}
        subtitle="2014 validation, LightGBM with fixed hyperparameters. Each set adds features to the previous ones."
        envelopes={[ab]}
        side={
          <Ledger
            title="Algorithm comparison (same features)"
            columns={["Val. AUC", "Train−val"]}
            rows={ml.map((r) => ({ label: r.model, values: [fmtNum(r.roc_auc, 4), fmtNum(r.auc_gap, 4)] }))}
            foot="LightGBM and XGBoost reach almost the same validation AUC; XGBoost overfits more."
          />
        }
        tells={<p>The jump from independent borrower data to contract terms (rate, grade, term) is larger than any tuning gain: the platform's own pricing contains information about risk.</p>}
        notProve={<p>Models using sub-grade or contract terms are not independent of Lending Club's underwriting, so their advantage is partly the platform's own risk assessment.</p>}
        table={{
          columns: [
            { key: "set", label: "Set" },
            { key: "label", label: "Information" },
            { key: "features", label: "Features", num: true, unit: "count" },
            { key: "roc_auc", label: "Val. AUC", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "auc_delta_vs_a", label: "Δ vs A", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "average_precision", label: "AP", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "brier", label: "Brier", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig16_cell37_incremental_predictive_value_of_information.png", caption: "Incremental predictive value of information (notebook cell 37)" }] }}
      >
        <EChart option={abOpt} height={Math.max(260, rows.length * 32 + 60)} label="Bars of 2014 validation AUC for nested information sets A to G." />
      </ChartFrame>

      <ChartFrame
        id="rq2-tuning"
        title="Hyperparameter tuning changed validation AUC by about a thousandth; the chosen settings mainly reduce overfitting"
        subtitle="2014 validation. Each point is a configuration; diamonds mark the selected one per information set."
        envelopes={[tu]}
        tells={<p>Points further right with the same height overfit more: higher training AUC without better validation AUC.</p>}
        notProve={<p>A small configuration grid was searched; other settings might do slightly better, but not by enough to change the conclusions.</p>}
        table={{
          columns: [
            { key: "information_set", label: "Information" },
            { key: "configuration", label: "Configuration" },
            { key: "best_iteration", label: "Trees", num: true },
            { key: "train_auc", label: "Train AUC", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "roc_auc", label: "Val. AUC", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "gap", label: "Gap", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: tRows,
        }}
      >
        <EChart option={tuOpt} height={320} label="Scatter of training AUC against validation AUC for each tuning configuration." />
      </ChartFrame>
    </Section>
  );
}

/* ---------------------------------------------------------------- explanation + stability */

function Explain({ d }: { d: Bundle }) {
  const sh: any = d["rq2.shap"];
  const [n, setN] = useState(12);
  const rows = [...(sh.rows as any[])].sort((a, b) => Math.max(b.independent_share ?? 0, b.contract_share ?? 0) - Math.max(a.independent_share ?? 0, a.contract_share ?? 0)).slice(0, n);
  const shOpt = {
    grid: grid({ top: 36, bottom: 34, left: 8, right: 20 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${esc(ps[0].axisValue)}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${p.value === null ? "not in model" : fmtPct(p.value, 1)}</b>`).join("<br/>")),
    yAxis: { type: "category", inverse: true, data: rows.map((r) => r.feature), axisTick: { show: false }, axisLabel: { fontSize: 11 } },
    xAxis: pctAxis("Share of total mean |SHAP|", 0, { min: 0 }),
    series: [
      { name: "Independent model", type: "bar", color: MODELS.independent_lgb_cal.color, data: rows.map((r) => r.independent_share ?? null) },
      { name: "Contract-aware model", type: "bar", color: MODELS.contract_lgb_cal.color, data: rows.map((r) => r.contract_share ?? null) },
    ],
  };
  const all = sh.rows as any[];
  const topInd = all.reduce((a, b) => ((b.independent_share ?? 0) > (a.independent_share ?? 0) ? b : a));
  const topCon = all.reduce((a, b) => ((b.contract_share ?? 0) > (a.contract_share ?? 0) ? b : a));
  const st: any = d["rq2.stability"];
  const stRows = st.rows as any[];
  const stOpt = rankBars(
    stRows.map((r) => ({ label: r.feature, value: r.csi, color: r.csi >= st.thresholds.moderate ? COLORS.loss : r.csi >= st.thresholds.stable ? COLORS.uncertain : COLORS.accent })),
    { xName: "Characteristic stability index, training vs 2014", fmt: (v) => fmtNum(v, 3), marks: [{ x: st.thresholds.stable, label: "0.10" }, { x: st.thresholds.moderate, label: "0.25", color: COLORS.loss }], min: 0 },
  );
  return (
    <Section id="explain" kicker="RQ2.6" title="What the models rely on, and whether inputs were stable">
      <ChartFrame
        id="rq2-shap"
        title={`The independent model leans most on ${topInd.feature}; the contract-aware model leans most on ${topCon.feature}`}
        subtitle="2014 validation. Share of each model's total mean absolute SHAP value (log-odds contributions)."
        envelopes={[sh]}
        controls={<Segmented label="Features shown" value={n} options={[{ value: 12, label: "Top 12" }, { value: 29, label: "All" }]} onChange={setN} />}
        tells={<p>Mean |SHAP| shows how much a feature moves predictions on average, which explains how the model uses each information set.</p>}
        notProve={<p>SHAP is a description of the model, not of borrowers: it carries no direction or causal meaning, and correlated features share credit unpredictably.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "independent_mean_abs", label: "Indep. mean |SHAP|", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "independent_share", label: "Indep. share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "contract_mean_abs", label: "Contract mean |SHAP|", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "contract_share", label: "Contract share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: sh.rows,
        }}
        evidence={{
          figures: [
            { src: "evidence/fig18_cell39_shap_beeswarm_independent_model.png", caption: "SHAP beeswarm, independent model (notebook cell 39)" },
            { src: "evidence/fig20_cell39_shap_beeswarm_contract_model.png", caption: "SHAP beeswarm, contract-aware model (notebook cell 39)" },
          ],
          limitations: (
            <p>
              Per-loan SHAP values were not exported, so beeswarm and dependence plots are static figures only (export request <code>shap_dependence_bins</code>).
            </p>
          ),
        }}
      >
        <EChart option={shOpt} height={Math.max(300, rows.length * 30 + 60)} label="Paired bars of SHAP importance share for the independent and contract-aware models." />
      </ChartFrame>

      <ChartFrame
        id="rq2-stability"
        title="Most inputs were stable between training and 2014; two show moderate shifts"
        subtitle="Characteristic stability index (CSI) per feature and population stability index (PSI) of model scores, training vs 2014 validation."
        envelopes={[st]}
        side={<Ledger title="Score stability (PSI)" columns={["PSI"]} rows={(st.score_psi as any[]).map((r) => ({ label: r.model, values: [fmtNum(r.psi, 4)] }))} foot="Below 0.10 is conventionally stable." />}
        tells={<p>Stable inputs and scores mean the 2014 tuning was done on comparable data; the 2015 underprediction therefore comes mostly from a change in default rates, not in borrower mix.</p>}
        notProve={<p>Stability between training and 2014 does not guarantee stability into 2015, which was not checked with CSI.</p>}
        table={{
          columns: [
            { key: "feature", label: "Feature" },
            { key: "csi", label: "CSI", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "status", label: "Status" },
          ],
          rows: stRows,
        }}
        evidence={{ figures: [{ src: "evidence/fig21_cell40_characteristic_stability_training_vs_2014.png", caption: "Characteristic stability (notebook cell 40)" }] }}
      >
        <EChart option={stOpt} height={Math.max(300, stRows.length * 20 + 60)} label="Characteristic stability index by feature with thresholds at 0.10 and 0.25." />
      </ChartFrame>
    </Section>
  );
}

/* ---------------------------------------------------------------- model cards */

function Cards({ d }: { d: Bundle }) {
  const fin = d["rq2.final_2015"].rows as any[];
  const notes: Record<string, string> = {
    lc_subgrade: "Historical default rate of each sub-grade (A1–G5) from training years. The platform's own risk assessment; the benchmark everything is compared with.",
    linear_logit: "Logistic regression on independent borrower features with banding and a missing-indicator design. Interpretable, but the weakest ranking.",
    independent_lgb_cal: "LightGBM on borrower information only, with no grade, rate or term. Intercept-calibrated on 2014.",
    hybrid_subgrade_lgb_cal: "LightGBM on borrower information plus LC's sub-grade. Platt-calibrated on 2014. Not independent of underwriting.",
    contract_lgb_cal: "LightGBM using borrower information and contract terms (rate, grade, term, instalment). Platt-calibrated. Best 2015 AUC; depends on underwriting outputs.",
  };
  return (
    <Section id="cards" kicker="RQ2.7" title="Model cards">
      <div className="grid-3">
        {DECISION_MODELS.map((id) => {
          const r = fin.find((x) => x.model_id === id);
          return (
            <article key={id} className="card" aria-labelledby={`card-${id}`}>
              <h3 id={`card-${id}`} style={{ marginTop: 0 }}>
                <ModelName id={id} />
              </h3>
              <p className="small">{notes[id]}</p>
              <dl className="kv">
                <dt>2015 AUC</dt>
                <dd>{fmtNum(r.roc_auc, 4)}</dd>
                <dt>2015 AP</dt>
                <dd>{fmtNum(r.average_precision, 4)}</dd>
                <dt>Mean PD vs observed</dt>
                <dd>
                  {fmtPct(r.mean_predicted_pd, 2)} vs {fmtPct(r.observed_pd, 2)}
                </dd>
              </dl>
            </article>
          );
        })}
      </div>
      <Analyst summary="What these cards leave out">
        <Unavailable title="Not included">
          Fairness or disparate-impact checks, monitoring plans and production approval were outside the notebook's scope. These are research models evaluated on historical
          data, not deployable credit models.
        </Unavailable>
      </Analyst>
    </Section>
  );
}
