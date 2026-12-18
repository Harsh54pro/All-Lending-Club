import { useMemo, useState } from "react";
import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import ChartFrame from "../components/ChartFrame";
import EChart from "../charts/EChart";
import Ledger from "../components/Ledger";
import { Analyst, CohortBadge, Formula, Illustrative, ModelName, Segmented, Select, SeriesToggles, SnapSlider, Synthesis, Term, Unavailable } from "../components/ui";
import { grid, pctAxis, tooltipAxis, dot, esc } from "../charts/helpers";
import { COHORT_2015, COLORS, DECISION_MODELS, MODELS, N_2015, DEFAULTS_2015 } from "../data/registry";
import { fmtInt, fmtM, fmtNum, fmtP, fmtPct, fmtPP, fmtRet, fmtSigned, fmtUsd } from "../data/format";
import type { AppetiteRow, Capital80Row, CapitalFrontierRow, FixedVolumeRow, ModelId, PairedRow } from "../data/types";
import { replaceParams, useParam, useRoute } from "../app/router";
import { APPETITE_GRID, CAPITAL_GRID, PAIRED_GRID, RETENTION_GRID, STRESS_GRID, appetitePoint, compareVolume, fixedPoint, pairedPoint, swaps } from "../labs/scenario";

const MODES = ["fixed", "capital", "appetite", "paired"] as const;
type Mode = (typeof MODES)[number];
const MODEL_IDS = DECISION_MODELS as readonly ModelId[];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function numParam(raw: string | null, allowed: number[], fallback: number): number {
  const v = raw === null ? NaN : Number(raw);
  return allowed.find((a) => near(a, v)) ?? fallback;
}

function modelParam(raw: string | null, fallback: ModelId, allowed: readonly ModelId[] = MODEL_IDS): ModelId {
  return allowed.includes(raw as ModelId) ? (raw as ModelId) : fallback;
}

export default function RiskLab() {
  const q = useData("rq3.population", "rq3.fixed_volume", "rq3.capital_80", "rq3.capital_frontier", "rq3.appetite", "rq3.paired");
  return <PageGate q={q}>{(d) => <Lab d={d} />}</PageGate>;
}

export function LabBar({ children, base }: { children: React.ReactNode; base: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied("Scenario link copied");
    } catch {
      setCopied("Copy unavailable: use the address bar URL");
    }
    setTimeout(() => setCopied(null), 2500);
  };
  const resetAll = () => {
    history.replaceState(history.state, "", base);
    window.dispatchEvent(new Event("lc-route"));
  };
  return (
    <div className="card labbar">
      {children}
      <div style={{ flex: 1 }} />
      <button className="btn" type="button" onClick={copy}>
        Copy scenario link
      </button>
      <button className="btn" type="button" onClick={resetAll}>
        Reset lab
      </button>
      <span role="status" aria-live="polite" className="small muted">
        {copied}
      </span>
    </div>
  );
}

function Lab({ d }: { d: Bundle }) {
  const { params } = useRoute();
  const [mode, setMode] = useParam<Mode>("mode", "fixed", MODES);

  return (
    <>
      <div className="sticky-cohort" aria-hidden="true">
        <CohortBadge>{COHORT_2015}</CohortBadge>
      </div>
      <PageHead
        eyebrow="Chapter RQ3 · The credit risk decision lab"
        title="Even with a fixed PD model, the objective and the constraint choose the portfolio"
        lede={
          <>
            Build hypothetical portfolios from the 283,026 loans actually originated in 2015 using frozen PD scores, and compare them with the Lending
            Club sub-grade ranking. Every number is a precomputed historical scenario from the notebook. Retention means the share of{" "}
            <Term k="retention">historically originated loans kept</Term>, not an approval rate for all applicants.
          </>
        }
        cohort={<CohortBadge>{COHORT_2015} · observed defaults 42,132 (14.8863%)</CohortBadge>}
      />

      <LabBar base="#/risk-lab">
        <Segmented
          label="Lab mode"
          value={mode}
          options={[
            { value: "fixed", label: "Fixed loan volume" },
            { value: "capital", label: "Capital target" },
            { value: "appetite", label: "Risk appetite" },
            { value: "paired", label: "Paired evidence" },
          ]}
          onChange={setMode}
        />
      </LabBar>

      <h2 className="sr-only">
        {{ fixed: "Fixed loan volume", capital: "Capital target", appetite: "Risk appetite", paired: "Paired evidence" }[mode as string] ?? "Lab"} mode
      </h2>

      <Analyst summary="The four lab modes and how exact each one is">
        <div className="table-scroll" role="region" aria-label="Lab modes" tabIndex={0}>
          <table className="data">
            <thead>
              <tr>
                <th>Mode</th>
                <th>Input</th>
                <th>Predicted objective</th>
                <th>Exactness</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Fixed loan volume</th>
                <td>Retention fraction, model</td>
                <td>Minimise Σ PD over exactly K = ⌊r·N⌋ loans</td>
                <td>Exact via sorting with seeded, outcome-independent tie-breaking</td>
              </tr>
              <tr>
                <th scope="row">Capital target</th>
                <td>Target fraction, objective, model</td>
                <td>Minimise expected defaults or expected defaulted principal while deploying at least the target</td>
                <td>Greedy whole-loan approximation of a fractional relaxation; can overshoot slightly</td>
              </tr>
              <tr>
                <th scope="row">Risk appetite</th>
                <td>Mean PD limit, stress multiplier, model</td>
                <td>Maximise count with mean stressed PD ≤ limit</td>
                <td>Exact prefix for fixed scores</td>
              </tr>
              <tr>
                <th scope="row">Paired comparison</th>
                <td>Challenger vs LC, retention</td>
                <td>Historical defaults at the same count</td>
                <td>Conditional approximate inference, not a deployment trial</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Analyst>

      {mode === "fixed" && <FixedMode d={d} params={params} />}
      {mode === "capital" && <CapitalMode d={d} params={params} />}
      {mode === "appetite" && <AppetiteMode d={d} params={params} />}
      {mode === "paired" && <PairedMode d={d} params={params} />}

      <Synthesis title="Risk rank is not a complete economic decision rule" next={{ href: "#/profit-lab", label: "Continue to the Profit lab" }}>
        <p>
          Holding the PD model fixed, the portfolio still depends on whether we fix loan count, capital or average risk, and on whether we count defaults
          or defaulted dollars. A better ranking excludes a few hundred more historical defaults at equal volume, but absolute risk is underpredicted and a
          stress margin trades volume for safety. The Profit lab keeps the same model identities, but its risk and profit policies use different PD models.
        </p>
      </Synthesis>
    </>
  );
}

/* ================================================================== FIXED VOLUME */

function FixedMode({ d, params }: { d: Bundle; params: URLSearchParams }) {
  const rows = d["rq3.fixed_volume"].rows as FixedVolumeRow[];
  const env = d["rq3.fixed_volume"];
  const ret = numParam(params.get("ret"), RETENTION_GRID, 0.8);
  const model = modelParam(params.get("model"), "contract_lgb_cal");
  const cmp = modelParam(params.get("cmp"), "lc_subgrade");
  const [view, setView] = useParam<"level" | "pp" | "rel">("view", "level", ["level", "pp", "rel"]);
  const [measure, setMeasure] = useParam<"observed" | "predicted">("measure", "observed", ["observed", "predicted"]);
  const [shown, setShown] = useState<string[]>([...MODEL_IDS]);
  const set = (k: string, v: string | null) => replaceParams({ [k]: v });
  const c = compareVolume(rows, model, cmp, ret)!;
  const all = fixedPoint(rows, model, 1.0)!;

  const frontier = useMemo(() => {
    const valueOf = (r: FixedVolumeRow) => (measure === "observed" ? r.observed_pd : r.mean_predicted_pd);
    const series: any[] = MODEL_IDS.filter((m) => shown.includes(m)).map((m) => ({
      id: m,
      name: MODELS[m].short,
      type: "line",
      color: MODELS[m].color,
      symbol: MODELS[m].symbol,
      symbolSize: m === model ? 9 : 6,
      lineStyle: { type: MODELS[m].line, width: m === model ? 3 : 1.8 },
      z: m === model ? 5 : 2,
      data: RETENTION_GRID.map((r) => {
        const a = fixedPoint(rows, m, r)!;
        const b = fixedPoint(rows, cmp, r)!;
        let y = valueOf(a);
        if (view === "pp") y = (valueOf(a) - valueOf(b)) * 100;
        if (view === "rel") y = valueOf(b) ? valueOf(a) / valueOf(b) - 1 : 0;
        return [r, y, a.loans_retained, a.actual_defaults, a.expected_defaults];
      }),
    }));
    const yAxis =
      view === "level"
        ? pctAxis(measure === "observed" ? "Observed default rate of retained loans" : "Mean predicted PD of retained loans", 0, { min: 0, max: 0.16 })
        : view === "pp"
          ? { type: "value", name: `Difference vs ${MODELS[cmp].short} (percentage points)`, nameLocation: "middle", nameGap: 44 }
          : pctAxis(`Relative difference vs ${MODELS[cmp].short}`, 0);
    if (series.length)
      series[0].markLine = {
        silent: true,
        symbol: "none",
        data: [
          { xAxis: ret, lineStyle: { color: COLORS.ink, type: "solid", width: 1.4 }, label: { formatter: fmtRet(ret), color: COLORS.ink } },
          ...(view === "level" && measure === "observed"
            ? [{ yAxis: DEFAULTS_2015 / N_2015, lineStyle: { color: COLORS.loss, type: "dotted" }, label: { formatter: "accept all 14.89%", position: "insideStartTop", color: COLORS.loss } }]
            : view !== "level"
              ? [{ yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false } }]
              : []),
        ],
      };
    return {
      grid: grid({ top: 36, bottom: 34 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => {
        const head = `<b>Retention ${fmtRet(ps[0].value[0])}</b> · K = ${fmtInt(ps[0].value[2])} loans<br/>`;
        return (
          head +
          ps
            .map((p) => {
              const [, y, , act, exp] = p.value;
              const v = view === "level" ? fmtPct(y, 3) : view === "pp" ? fmtPP(y, 3) : fmtPct(y, 2);
              return `${dot(p.color)}${esc(p.seriesName)}: <b>${v}</b> · actual ${fmtInt(act)} · expected ${fmtNum(exp, 0)}`;
            })
            .join("<br/>")
        );
      }),
      xAxis: { type: "value", min: 0.1, max: 1, name: "Retention of 2015 originated loans (lowest PD first)", nameLocation: "middle", nameGap: 28, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
      yAxis,
      series,
    };
  }, [rows, shown, view, measure, cmp, ret, model]);

  const exclusion = useMemo(
    () => ({
      grid: grid({ top: 50, bottom: 34 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => `<b>Retention ${fmtRet(ps[0].value[0])}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value[1], 2)}</b>`).join("<br/>")),
      xAxis: { type: "value", min: 0.1, max: 1, name: "Loans retained", nameLocation: "middle", nameGap: 28, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
      yAxis: pctAxis("Share of the 42,132 historical defaults excluded", 0, { min: 0, max: 1 }),
      series: [
        ...MODEL_IDS.filter((m) => shown.includes(m)).map((m) => ({
          name: MODELS[m].short,
          type: "line",
          color: MODELS[m].color,
          symbol: MODELS[m].symbol,
          lineStyle: { type: MODELS[m].line },
          data: RETENTION_GRID.map((r) => [r, fixedPoint(rows, m, r)!.share_defaults_excluded]),
        })),
        { name: "Random selection (expectation)", type: "line", color: "#9AA8B8", symbol: "none", lineStyle: { type: "dashed" }, data: [[0.1, 0.9], [1, 0]] },
      ],
    }),
    [rows, shown],
  );

  const capital = useMemo(
    () => ({
      grid: grid({ top: 50, bottom: 34 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => `<b>Retention ${fmtRet(ps[0].value[0])}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value[1], 2)}</b>${p.value[2] ? ` · ${fmtM(p.value[2], 1)}` : ""}`).join("<br/>")),
      xAxis: { type: "value", min: 0.1, max: 1, name: "Loans retained (share of count)", nameLocation: "middle", nameGap: 28, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
      yAxis: pctAxis("Share of $3.624B principal retained", 0, { min: 0, max: 1 }),
      series: [
        ...MODEL_IDS.filter((m) => shown.includes(m)).map((m) => ({
          name: MODELS[m].short,
          type: "line",
          color: MODELS[m].color,
          symbol: MODELS[m].symbol,
          lineStyle: { type: MODELS[m].line },
          data: RETENTION_GRID.map((r) => {
            const p = fixedPoint(rows, m, r)!;
            return [r, p.capital_retained, p.capital_deployed_usd];
          }),
        })),
        { name: "Equal count and dollar share", type: "line", color: "#9AA8B8", symbol: "none", lineStyle: { type: "dashed" }, data: [[0.1, 0.1], [1, 1]] },
      ],
    }),
    [rows, shown],
  );

  const controls = (
    <>
      <SnapSlider label="Retention" values={RETENTION_GRID} value={ret} onChange={(v) => set("ret", near(v, 0.8) ? null : String(v))} fmt={fmtRet} />
      <Select label="Selected model" value={model} options={MODEL_IDS.map((m) => ({ value: m, label: MODELS[m].short }))} onChange={(v) => set("model", v === "contract_lgb_cal" ? null : v)} />
      <Select label="Compare with" value={cmp} options={MODEL_IDS.map((m) => ({ value: m, label: MODELS[m].short }))} onChange={(v) => set("cmp", v === "lc_subgrade" ? null : v)} />
    </>
  );

  const fvTable = {
    columns: [
      { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
      { key: "requested_retention", label: "Retention", fmt: fmtRet, num: true, unit: "fraction" },
      { key: "loans_retained", label: "Loans retained", fmt: fmtInt, num: true, unit: "count" },
      { key: "actual_defaults", label: "Actual defaults", fmt: fmtInt, num: true, unit: "count" },
      { key: "expected_defaults", label: "Expected defaults", fmt: (v: number) => fmtNum(v, 1), num: true, unit: "sum of PD" },
      { key: "observed_pd", label: "Observed rate", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
      { key: "mean_predicted_pd", label: "Mean predicted PD", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
      { key: "historical_defaults_excluded", label: "Defaults excluded", fmt: fmtInt, num: true, unit: "count" },
      { key: "nondefault_loans_excluded", label: "Non-defaults excluded", fmt: fmtInt, num: true, unit: "count" },
      { key: "capital_deployed_usd", label: "Capital deployed", fmt: (v: number) => fmtM(v, 3), num: true, unit: "USD" },
      { key: "capital_retained", label: "Capital share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
      { key: "calibration_gap_pp", label: "Underprediction (pp)", fmt: (v: number) => fmtPP(v, 3, false), num: true, unit: "pp observed − predicted" },
    ],
    rows,
    highlight: (r: FixedVolumeRow) => near(r.requested_retention, ret) && (r.model_id === model || r.model_id === cmp),
  };

  const statusText = `${MODELS[model].short} at ${fmtRet(ret)}: ${fmtInt(c.model.actual_defaults)} actual defaults among ${fmtInt(c.model.loans_retained)} loans, ${fmtSigned(c.fewerDefaults)} fewer than ${MODELS[cmp].short}.`;
  const title =
    model === cmp
      ? `Select a different comparison model to see an equal-volume difference`
      : `At ${fmtRet(ret)} retention, ${MODELS[model].short} retains ${c.fewerDefaults >= 0 ? `${fmtInt(c.fewerDefaults)} fewer` : `${fmtInt(-c.fewerDefaults)} more`} historical ${Math.abs(c.fewerDefaults) === 1 ? "default" : "defaults"} than ${MODELS[cmp].short} at equal loan count`;

  return (
    <>
      <ChartFrame
        id="rq3-volume-frontier"
        title={title}
        subtitle={`${COHORT_2015}. Lowest-PD K loans per model, K = ⌊retention × N⌋; seeded random tie-breaking independent of outcomes. Grid: 10–90%, 95%, 100%.`}
        envelopes={[env, d["rq3.population"]]}
        status={statusText}
        controls={
          <>
            {controls}
            <Segmented label="Show" value={view} options={[{ value: "level", label: "Levels" }, { value: "pp", label: "Δ vs comparison (pp)" }, { value: "rel", label: "Δ relative (%)" }]} onChange={setView} />
            <Segmented label="Measure" value={measure} options={[{ value: "observed", label: "Observed" }, { value: "predicted", label: "Predicted" }]} onChange={setMeasure} />
            <SeriesToggles
              label="Models"
              items={MODEL_IDS.map((m) => ({ id: m, label: MODELS[m].short, color: MODELS[m].color, dashed: MODELS[m].line === "dashed" }))}
              selected={shown}
              onChange={setShown}
            />
          </>
        }
        onReset={() => {
          replaceParams({ ret: null, model: null, cmp: null, view: null, measure: null });
          setShown([...MODEL_IDS]);
        }}
        side={
          <Ledger
            title={`Equal-volume comparison at ${fmtRet(ret)} (K = ${fmtInt(c.model.loans_retained)})`}
            columns={[<ModelName id={model} badge={false} />, <ModelName id={cmp} badge={false} />]}
            diffLabel="Selected − comparison"
            rows={[
              { label: "Actual defaults", values: [fmtInt(c.model.actual_defaults), fmtInt(c.benchmark.actual_defaults)], diff: { text: fmtSigned(-c.fewerDefaults), good: c.fewerDefaults > 0 ? true : c.fewerDefaults < 0 ? false : null } },
              { label: "Observed rate", values: [fmtPct(c.model.observed_pd, 3), fmtPct(c.benchmark.observed_pd, 3)], diff: { text: fmtPP(c.rateDiffPP, 3), good: c.rateDiffPP < 0 ? true : c.rateDiffPP > 0 ? false : null } },
              { label: "Relative change in defaults", values: ["", ""], diff: { text: fmtPct(-c.relativeReduction, 2) } },
              { label: "Expected defaults (Σ PD)", values: [fmtNum(c.model.expected_defaults, 0), fmtNum(c.benchmark.expected_defaults, 0)] },
              { label: "Capital deployed", values: [fmtM(c.model.capital_deployed_usd, 2), fmtM(c.benchmark.capital_deployed_usd, 2)], diff: { text: fmtM(c.capitalDiff, 2, true) } },
            ]}
            foot={
              <>
                Held equal: loan count ({c.sameCount ? "identical" : "differs"}). Not held equal: capital. Versus accepting every loan,{" "}
                {MODELS[model].short}'s rate here is {fmtPct(c.model.relative_rate_reduction_vs_all, 2)} lower; that is the effect of excluding loans at all,
                not the incremental gain over {MODELS[cmp].short}.
              </>
            }
          />
        }
        tells={
          <p>
            Every ranking lowers the default rate as it excludes loans; better rankings do so more steeply. At 80% the Contract-aware model holds 567 fewer
            defaults than LC (11.678% vs 11.928%, −0.250 pp, 2.10% relative). Switch to “Predicted” to see every model's mean PD sit below the observed rate.
          </p>
        }
        notProve={
          <p>
            These are historical defaults excluded from loans that were actually originated, not defaults prevented in the real world. The 21.55% reduction
            versus accept-all at 80% comes from excluding loans at all, not from ML. Lines between grid points are visual guides only.
          </p>
        }
        table={fvTable}
        evidence={{
          method: (
            <Formula plain="choose exactly K loans to minimise the sum of predicted PDs; sorting by PD is exact">
              {"min Σ aᵢ·pᵢ  s.t.  Σ aᵢ = K = ⌊r·N⌋,  aᵢ ∈ {0,1}\nties broken by seeded uniform draws independent of outcomes"}
            </Formula>
          ),
          figures: [{ src: "evidence/fig23_cell45_approval_volume_tradeoffs.png", caption: "Approval volume trade-offs (notebook cell 45)" }],
        }}
      >
        <EChart option={frontier} height={400} label={`Default-rate frontier for ${shown.length} models against retention; selected point ${fmtRet(ret)}. ${statusText}`} />
      </ChartFrame>

      <ChartFrame
        id="rq3-selection-ledger"
        title="What a stricter ranking gives up: defaults, good loans and capital, side by side"
        subtitle={`${COHORT_2015}. Selected retention ${fmtRet(ret)}. Baseline = all 283,026 loans; model columns compared at equal loan count.`}
        envelopes={[env]}
        controls={controls}
        tells={
          <p>
            Excluding loans removes defaults and good loans together. At 80% the Contract portfolio leaves out 15,691 historical defaults but also 40,915 loans
            that repaid: about 2.6 good loans per default avoided.
          </p>
        }
        notProve={<p>Excluded good loans are lost business only if those loans were profitable; the Profit lab examines that directly.</p>}
        table={{ ...fvTable, rows: rows.filter((r) => near(r.requested_retention, ret)) }}
      >
        <div className="grid-2">
          <Ledger
            title="Four quantities at the selected point"
            columns={["All loans", MODELS[cmp].short, MODELS[model].short]}
            rows={[
              { label: "Loans retained", values: [fmtInt(N_2015), fmtInt(c.benchmark.loans_retained), fmtInt(c.model.loans_retained)] },
              { label: "Historical defaults excluded", values: ["0", fmtInt(c.benchmark.historical_defaults_excluded), fmtInt(c.model.historical_defaults_excluded)] },
              { label: "Non-defaulting loans excluded", values: ["0", fmtInt(c.benchmark.nondefault_loans_excluded), fmtInt(c.model.nondefault_loans_excluded)] },
              { label: "Capital deployed", values: [fmtM(all.capital_deployed_usd, 2), fmtM(c.benchmark.capital_deployed_usd, 2), fmtM(c.model.capital_deployed_usd, 2)] },
            ]}
            foot="Counts are loan observations, not necessarily unique people. Capital = original principal of retained loans."
          />
          <EChart
            height={250}
            label={`Stacked composition: ${MODELS[model].short} keeps ${fmtInt(c.model.actual_defaults)} defaults and excludes ${fmtInt(c.model.historical_defaults_excluded)}; ${MODELS[cmp].short} keeps ${fmtInt(c.benchmark.actual_defaults)} and excludes ${fmtInt(c.benchmark.historical_defaults_excluded)}.`}
            option={{
              grid: grid({ top: 52, bottom: 8 }),
              legend: { top: 0, itemWidth: 12, itemHeight: 10 },
              tooltip: { trigger: "item", formatter: (p: any) => `${esc(p.name)} · ${esc(p.seriesName)}: <b>${fmtInt(p.value)}</b>` },
              yAxis: { type: "category", data: [MODELS[cmp].short, MODELS[model].short], axisTick: { show: false } },
              xAxis: { type: "value", axisLabel: { formatter: (v: number) => `${v / 1000}k` }, max: N_2015 },
              series: [
                { name: "Defaults kept", type: "bar", stack: "a", color: COLORS.loss, data: [c.benchmark.actual_defaults, c.model.actual_defaults] },
                { name: "Good loans kept", type: "bar", stack: "a", color: "#8FB8BA", data: [c.benchmark.loans_retained - c.benchmark.actual_defaults, c.model.loans_retained - c.model.actual_defaults] },
                { name: "Defaults excluded", type: "bar", stack: "a", color: "#E7A9B2", data: [c.benchmark.historical_defaults_excluded, c.model.historical_defaults_excluded] },
                { name: "Good loans excluded", type: "bar", stack: "a", color: "#C9D3DD", data: [c.benchmark.nondefault_loans_excluded, c.model.nondefault_loans_excluded] },
              ],
            }}
          />
        </div>
      </ChartFrame>

      <ChartFrame
        id="rq3-default-exclusion"
        title="Good rankings exclude defaults far faster than random selection would"
        subtitle={`${COHORT_2015}. Share of the 42,132 historical defaults left out, against the share of loans retained.`}
        envelopes={[env]}
        tells={<p>At 80% retention a random 20% exclusion would be expected to drop about 20% of defaults; the Contract ranking drops 37.2% and LC 35.9%.</p>}
        notProve={<p>The random line is a mathematical expectation, not a measured policy, and nothing here says which excluded loans would have been profitable.</p>}
        table={{
          columns: [
            { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
            { key: "requested_retention", label: "Retention", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "share_defaults_excluded", label: "Share of defaults excluded", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows,
        }}
      >
        <EChart option={exclusion} height={340} label="Share of historical defaults excluded against retention for each model, with a dashed random-selection reference line." />
      </ChartFrame>

      <ChartFrame
        id="rq3-capital-volume"
        title="Equal loan counts do not mean equal dollars: low-PD rankings keep slightly larger loans"
        subtitle={`${COHORT_2015}. Share of the $3,624.30M original principal retained, against the share of loans retained.`}
        envelopes={[env]}
        side={
          <Ledger
            title={`Calibration gap at ${fmtRet(ret)}`}
            columns={["Observed", "Predicted", "Gap"]}
            rows={MODEL_IDS.map((m) => {
              const p = fixedPoint(rows, m, ret)!;
              return { label: MODELS[m].short, values: [fmtPct(p.observed_pd, 2), fmtPct(p.mean_predicted_pd, 2), fmtPP(p.calibration_gap_pp, 2, false)] };
            })}
            foot="Gap = observed − mean predicted, in percentage points. Positive means the model underpredicts the retained portfolio's default rate."
          />
        }
        tells={<p>Points above the diagonal mean the retained loans are larger than average. That is why RQ3 also compares policies at equal capital.</p>}
        notProve={<p>Larger retained principal is not more profit or less loss; it is only more money at risk.</p>}
        table={{
          columns: [
            { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
            { key: "requested_retention", label: "Retention", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "capital_retained", label: "Capital share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "capital_deployed_usd", label: "Capital deployed", fmt: (v: number) => fmtM(v, 3), num: true, unit: "USD" },
          ],
          rows,
        }}
      >
        <EChart option={capital} height={340} label="Share of principal retained against share of loans retained for each model, with an equal-share diagonal." />
      </ChartFrame>
    </>
  );
}

/* ================================================================== CAPITAL */

function CapitalMode({ d, params }: { d: Bundle; params: URLSearchParams }) {
  const c80 = d["rq3.capital_80"].rows as Capital80Row[];
  const fr = d["rq3.capital_frontier"].rows as CapitalFrontierRow[];
  const cap = numParam(params.get("cap"), CAPITAL_GRID, 0.8);
  const model = modelParam(params.get("model"), "contract_lgb_cal");
  const [obj, setObj] = useParam<"count" | "principal">("obj", "principal", ["count", "principal"]);
  const set = (k: string, v: string | null) => replaceParams({ [k]: v });
  const get = (m: ModelId, o: "count" | "principal") => c80.find((r) => r.model_id === m && r.objective === (o === "count" ? "min_expected_defaults" : "min_expected_defaulted_principal"))!;
  const A = get(model, "count"), B = get(model, "principal");
  const lcB = get("lc_subgrade", "principal");
  const ctB = get("contract_lgb_cal", "principal");

  const dumbbell = useMemo(() => {
    const cats = MODEL_IDS.map((m) => MODELS[m].short);
    const val = (m: ModelId, key: "actual_defaults" | "observed_defaulted_principal_usd", o: "count" | "principal") => get(m, o)[key] / (key === "actual_defaults" ? 1 : 1e6);
    const panel = (key: "actual_defaults" | "observed_defaulted_principal_usd", gi: number) => [
      {
        type: "custom",
        xAxisIndex: gi,
        yAxisIndex: gi,
        silent: true,
        renderItem: (_: any, api: any) => {
          const a = api.coord([api.value(0), api.value(2)]);
          const b = api.coord([api.value(1), api.value(2)]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: "#9AA8B8", lineWidth: 2 } };
        },
        encode: { x: [0, 1], y: 2 },
        data: MODEL_IDS.map((m, i) => [val(m, key, "count"), val(m, key, "principal"), i]),
      },
      { name: "Objective A · expected defaults", type: "scatter", xAxisIndex: gi, yAxisIndex: gi, symbol: "circle", symbolSize: 11, color: COLORS.slate, data: MODEL_IDS.map((m, i) => [val(m, key, "count"), i]) },
      { name: "Objective B · expected defaulted principal", type: "scatter", xAxisIndex: gi, yAxisIndex: gi, symbol: "diamond", symbolSize: 13, color: COLORS.accent, data: MODEL_IDS.map((m, i) => [val(m, key, "principal"), i]) },
    ];
    return {
      legend: { top: 0, data: ["Objective A · expected defaults", "Objective B · expected defaulted principal"] },
      tooltip: {
        trigger: "item",
        formatter: (p: any) => (p.seriesType === "scatter" ? `${esc(cats[p.value[1]])} · ${esc(p.seriesName)}: <b>${p.seriesIndex < 3 ? fmtInt(p.value[0]) : `$${p.value[0].toFixed(4)}M`}</b>` : ""),
      },
      grid: [grid({ top: 46, left: 8, right: "53%", bottom: 30 }), grid({ top: 46, left: "52%", right: 14, bottom: 30 })],
      xAxis: [
        { type: "value", gridIndex: 0, min: 19000, max: 27000, name: "Actual defaults (count)", nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => `${v / 1000}k` } },
        { type: "value", gridIndex: 1, min: 310, max: 380, name: "Defaulted original principal ($M)", nameLocation: "middle", nameGap: 26 },
      ],
      yAxis: [
        { type: "category", gridIndex: 0, data: cats, axisTick: { show: false } },
        { type: "category", gridIndex: 1, data: cats, axisTick: { show: false }, axisLabel: { show: false } },
      ],
      series: [...panel("actual_defaults", 0), ...panel("observed_defaulted_principal_usd", 1)],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c80]);

  const frontier = useMemo(
    () => ({
      grid: grid({ top: 36, bottom: 34 }),
      legend: { top: 0 },
      tooltip: tooltipAxis((ps: any[]) => `<b>Capital target ${fmtRet(ps[0].value[0])}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value[1], 3)}</b>`).join("<br/>")),
      xAxis: { type: "value", min: 0.3, max: 1, name: "Minimum capital deployed (share of $3.624B)", nameLocation: "middle", nameGap: 28, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
      yAxis: pctAxis("Capital-weighted observed default rate", 0, { min: 0.04, max: 0.16 }),
      series: MODEL_IDS.map((m, i) => ({
        name: MODELS[m].short,
        type: "line",
        color: MODELS[m].color,
        symbol: MODELS[m].symbol,
        lineStyle: { type: MODELS[m].line, width: m === model ? 3 : 1.8 },
        data: CAPITAL_GRID.map((t) => [t, fr.find((r) => r.model_id === m && near(r.capital_target, t))!.capital_weighted_observed_pd]),
        markLine: i === 0 ? { silent: true, symbol: "none", data: [{ xAxis: cap, lineStyle: { color: COLORS.ink, type: "solid" }, label: { formatter: fmtRet(cap) } }] } : undefined,
      })),
    }),
    [fr, cap, model],
  );

  return (
    <>
      <ChartFrame
        id="rq3-objective-switch"
        title="The same capital can produce different default exposures"
        subtitle={`${COHORT_2015}. At least 80% of 2015 principal deployed (target ~$2,899.44M). Greedy whole-loan selection under each objective.`}
        envelopes={[d["rq3.capital_80"]]}
        controls={
          <>
            <Select label="Model" value={model} options={MODEL_IDS.map((m) => ({ value: m, label: MODELS[m].short }))} onChange={(v) => set("model", v === "contract_lgb_cal" ? null : v)} />
            <Segmented label="Highlight objective in table" value={obj} options={[{ value: "count", label: "A · Σ a·p" }, { value: "principal", label: "B · Σ a·p·L" }]} onChange={setObj} />
          </>
        }
        side={
          <Ledger
            title={`${MODELS[model].short} at 80% capital: objective A vs B`}
            columns={["A · defaults", "B · principal"]}
            diffLabel="B − A"
            rows={[
              { label: "Capital deployed", values: [fmtM(A.capital_deployed_usd, 2), fmtM(B.capital_deployed_usd, 2)] },
              { label: "Overshoot of target", values: [fmtUsd(A.overshoot_usd, 0), fmtUsd(B.overshoot_usd, 0)] },
              { label: "Loans", values: [fmtInt(A.loans), fmtInt(B.loans)], diff: { text: fmtSigned(B.loans - A.loans) } },
              { label: "Average loan", values: [fmtUsd(A.average_loan_usd), fmtUsd(B.average_loan_usd)] },
              { label: "Actual defaults", values: [fmtInt(A.actual_defaults), fmtInt(B.actual_defaults)], diff: { text: fmtSigned(B.actual_defaults - A.actual_defaults), good: B.actual_defaults < A.actual_defaults } },
              { label: "Observed default rate", values: [fmtPct(A.observed_pd, 3), fmtPct(B.observed_pd, 3)] },
              { label: "Predicted defaulted principal", values: [fmtM(A.expected_defaulted_principal_usd, 2), fmtM(B.expected_defaulted_principal_usd, 2)] },
              { label: "Observed defaulted principal", values: [fmtM(A.observed_defaulted_principal_usd, 4), fmtM(B.observed_defaulted_principal_usd, 4)], diff: { text: fmtM(B.observed_defaulted_principal_usd - A.observed_defaulted_principal_usd, 4, true), good: B.observed_defaulted_principal_usd < A.observed_defaulted_principal_usd } },
              { label: "Capital-weighted default rate", values: [fmtPct(A.capital_weighted_pd, 3), fmtPct(B.capital_weighted_pd, 3)] },
            ]}
            foot={
              <>
                Exposure proxy: defaulted original principal is not EAD, LGD or credit loss. Under objective B, LC's observed defaulted principal is{" "}
                {fmtM(lcB.observed_defaulted_principal_usd, 4)} vs Contract {fmtM(ctB.observed_defaulted_principal_usd, 4)}.
              </>
            }
          />
        }
        tells={
          <p>
            For the Contract model, objective A keeps 176,903 mostly larger loans with 20,259 defaults; objective B keeps 220,271 loans with 25,052 defaults
            (+4,793) but $36.40M less original principal tied to defaults. The objective, not the model, moves the portfolio.
          </p>
        }
        notProve={<p>Neither objective measures money lost: defaulted original principal ignores repayments before default and recoveries. Greedy selection is not proven optimal.</p>}
        table={{
          columns: [
            { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
            { key: "objective", label: "Objective", fmt: (v: string) => (v === "min_expected_defaults" ? "A · expected defaults" : "B · defaulted principal") },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "capital_deployed_usd", label: "Capital", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "actual_defaults", label: "Actual defaults", fmt: fmtInt, num: true, unit: "count" },
            { key: "observed_pd", label: "Observed rate", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "observed_defaulted_principal_usd", label: "Observed defaulted principal", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "capital_weighted_pd", label: "Capital-weighted rate", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          ],
          rows: c80,
          highlight: (r: Capital80Row) => r.model_id === model && r.objective === (obj === "count" ? "min_expected_defaults" : "min_expected_defaulted_principal"),
        }}
        evidence={{
          method: (
            <Formula plain="A minimises the expected number of defaults, ranking loans by PD per dollar; B minimises expected defaulted dollars, ranking by PD. Both must deploy at least the target capital.">
              {"A: min Σ aᵢ·pᵢ       s.t. Σ aᵢ·Lᵢ ≥ H   → fractional score pᵢ/Lᵢ\nB: min Σ aᵢ·pᵢ·Lᵢ    s.t. Σ aᵢ·Lᵢ ≥ H   → fractional score pᵢ\naᵢ ∈ {0,1}; greedy whole loans, small overshoot of H"}
            </Formula>
          ),
        }}
      >
        <EChart option={dumbbell} height={300} label="Paired dot chart at 80% capital: for every model, objective A has fewer defaults but more defaulted principal than objective B." />
        <TwoLoans />
      </ChartFrame>

      <ChartFrame
        id="rq3-capital-frontier"
        title="Under objective B, better rankings keep the capital-weighted default rate lower at every capital target"
        subtitle={`${COHORT_2015}. Objective B (expected defaulted principal). Capital-weighted observed rate = defaulted original principal / deployed principal.`}
        envelopes={[d["rq3.capital_frontier"]]}
        controls={<SnapSlider label="Capital target" values={CAPITAL_GRID} value={cap} onChange={(v) => set("cap", near(v, 0.8) ? null : String(v))} fmt={fmtRet} />}
        side={
          <div className="stack">
            <Ledger
              title={`Capital-weighted observed rate at ${fmtRet(cap)}`}
              columns={["Rate"]}
              rows={MODEL_IDS.map((m) => ({ label: MODELS[m].short, values: [fmtPct(fr.find((r) => r.model_id === m && near(r.capital_target, cap))!.capital_weighted_observed_pd, 3)] }))}
              foot="At 100% every model deploys everything, so all equal 14.4707%."
            />
            {!near(cap, 0.8) && (
              <Unavailable title="Full ledger exported at 80% only">
                Loan counts, defaults and objective-A results were printed only for the 80% target. Objective-A frontier points need an export of{" "}
                <code>capital_policy_df</code> (export request <code>capital_objective_a_frontier</code>).
              </Unavailable>
            )}
          </div>
        }
        tells={<p>The ordering mirrors RQ2: Contract and Hybrid lowest, then LC, Independent and Logit. The gap narrows as the target approaches 100%.</p>}
        notProve={<p>A capital-weighted default rate is an exposure ratio, not a loss rate.</p>}
        table={{
          columns: [
            { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
            { key: "capital_target", label: "Capital target", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "capital_weighted_observed_pd", label: "Capital-weighted observed rate", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          ],
          rows: fr,
        }}
      >
        <EChart option={frontier} height={340} label="Capital-weighted observed default rate against capital target for five models under objective B." />
      </ChartFrame>
    </>
  );
}

function TwoLoans() {
  return (
    <div className="card" style={{ margin: "10px 8px 6px", boxShadow: "none" }}>
      <Illustrative text="Illustrative two-loan example — synthetic numbers" />
      <p style={{ marginTop: 8 }}>
        Suppose we must deploy $25,000 and can fund either one <b>$25k loan at 10% PD</b> or five <b>$5k loans at 5% PD</b> each.
      </p>
      <div className="grid-2">
        <div>
          <svg viewBox="0 0 260 60" style={{ width: "100%", maxWidth: 300 }} role="img" aria-label="One large loan block of $25k with 10% PD">
            <rect x="0" y="10" width="250" height="40" fill="#E3F2F2" stroke="#087F83" />
            <text x="10" y="35" fontSize="13" fill="#122038">
              $25k · PD 10%
            </text>
          </svg>
          <p className="small">Expected defaults 0.10 · expected defaulted principal $2,500. Objective A prefers this (0.10 &lt; 0.25).</p>
        </div>
        <div>
          <svg viewBox="0 0 260 60" style={{ width: "100%", maxWidth: 300 }} role="img" aria-label="Five small loan blocks of $5k each with 5% PD">
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <rect x={i * 52} y="10" width="46" height="40" fill="#EEF1F5" stroke="#64748B" />
                <text x={i * 52 + 6} y="35" fontSize="11" fill="#122038">
                  $5k
                </text>
              </g>
            ))}
          </svg>
          <p className="small">Expected defaults 5 × 0.05 = 0.25 · expected defaulted principal $1,250. Objective B prefers this.</p>
        </div>
      </div>
      <p className="small muted" style={{ marginBottom: 0 }}>
        Counting defaults favours concentrating capital in large loans; counting dollars favours many low-PD loans. Neither is “the” risk.
      </p>
    </div>
  );
}

/* ================================================================== APPETITE */

function AppetiteMode({ d, params }: { d: Bundle; params: URLSearchParams }) {
  const rows = d["rq3.appetite"].rows as AppetiteRow[];
  const model = modelParam(params.get("model"), "contract_lgb_cal");
  const app = numParam(params.get("app"), APPETITE_GRID, 0.1);
  const stress = numParam(params.get("stress"), STRESS_GRID, 1.0);
  const set = (k: string, v: string | null) => replaceParams({ [k]: v });
  const supported = (a: number, s: number) => !!appetitePoint(rows, model, a, s);
  const pt = appetitePoint(rows, model, app, stress);
  const contract = rows.filter((r) => r.model_id === "contract_lgb_cal");
  const at10 = rows.filter((r) => near(r.appetite, 0.1) && near(r.stress, stress));

  const bullet = pt
    ? {
        grid: grid({ top: 10, bottom: 30, left: 8, right: 60 }),
        tooltip: { trigger: "item", formatter: (p: any) => `${esc(p.name)}: <b>${fmtPct(p.value, 3)}</b>` },
        xAxis: pctAxis("Mean PD / default rate of the selected loans", 0, { min: 0, max: 0.16, nameGap: 26 }),
        yAxis: { type: "category", data: ["Observed default rate", "Original predicted PD", `Stressed predicted PD (×${stress.toFixed(1)})`], axisTick: { show: false } },
        series: [
          {
            type: "bar",
            barWidth: 18,
            data: [
              { value: pt.observed_pd, name: "Observed default rate", itemStyle: { color: pt.breach ? COLORS.loss : COLORS.positive } },
              { value: pt.original_mean_pd, name: "Original predicted PD", itemStyle: { color: "#9AA8B8" } },
              { value: pt.stressed_mean_pd, name: "Stressed predicted PD", itemStyle: { color: MODELS[model].color } },
            ],
            label: { show: true, position: "right", formatter: (p: any) => `${fmtPct(p.value, 2)}${p.dataIndex === 0 ? (pt.breach ? " ✕ breach" : " ✓ within") : ""}`, color: COLORS.ink },
            markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink, width: 2 }, label: { formatter: `limit ${fmtPct(app, 1)}`, position: "end" }, data: [{ xAxis: app }] },
          },
        ],
      }
    : null;

  return (
    <ChartFrame
      id="rq3-appetite"
      title={pt ? (pt.breach ? `Meeting the ${fmtPct(app, 1)} limit on predictions did not keep the realised rate below it` : `This scenario met its ${fmtPct(app, 1)} limit in realised defaults too`) : "This combination was not exported"}
      subtitle={`${COHORT_2015}. Keep the largest lowest-PD prefix whose mean stressed PD ≤ limit. Stress multiplies each PD (clipped at 1); it does not add percentage points.`}
      envelopes={[d["rq3.appetite"]]}
      controls={
        <>
          <Select label="Model" value={model} options={MODEL_IDS.map((m) => ({ value: m, label: MODELS[m].short }))} onChange={(v) => replaceParams({ model: v === "contract_lgb_cal" ? null : v, app: null })} />
          <Segmented
            label="Mean PD limit"
            value={app}
            options={APPETITE_GRID.map((a) => ({ value: a, label: fmtPct(a, 1), disabled: !supported(a, stress), title: supported(a, stress) ? undefined : "Not exported for this model: only Contract was run at every limit" }))}
            onChange={(v) => set("app", near(v, 0.1) ? null : String(v))}
          />
          <Segmented label="PD stress" value={stress} options={STRESS_GRID.map((s) => ({ value: s, label: `×${s.toFixed(1)}`, disabled: !supported(app, s) }))} onChange={(v) => set("stress", near(v, 1) ? null : String(v))} />
        </>
      }
      side={
        pt ? (
          <Ledger
            title={`${MODELS[model].short} · limit ${fmtPct(app, 1)} · stress ×${stress.toFixed(1)}`}
            columns={["Value"]}
            rows={[
              { label: "Loans selected", values: [fmtInt(pt.loans)] },
              { label: "Retention", values: [fmtPct(pt.approval_rate, 2)] },
              { label: "Capital deployed", values: [fmtM(pt.capital_deployed_usd, 2)] },
              { label: "Original mean PD", values: [fmtPct(pt.original_mean_pd, 3)] },
              { label: "Stressed mean PD", values: [fmtPct(pt.stressed_mean_pd, 3)] },
              { label: "Observed default rate", values: [fmtPct(pt.observed_pd, 3)] },
              { label: "Realised breach", values: [pt.breach ? <span className="badge breach">✕ breach</span> : <span className="badge ok">✓ within limit</span>] },
            ]}
            foot="The selection constraint is on predicted PD; the realised check uses observed defaults after the fact."
          />
        ) : null
      }
      tells={
        <p>
          Without stress, every model fills its 10% limit exactly on predictions and every one breaches it in reality (Contract 11.68%). A ×1.2 margin brings
          Contract to 9.76% while keeping 64.51% of loans; LC at ×1.2 keeps only 55.14%.
        </p>
      }
      notProve={<p>The multiplier is a hypothetical safety margin chosen after seeing one cohort, not a fitted calibration adjustment; ×1.2 is not a universal optimum.</p>}
      table={{
        columns: [
          { key: "model_id", label: "Model", fmt: (v: ModelId) => MODELS[v].short },
          { key: "appetite", label: "Limit", fmt: (v: number) => fmtPct(v, 1), num: true, unit: "fraction" },
          { key: "stress", label: "Stress", fmt: (v: number) => `×${v.toFixed(1)}`, num: true, unit: "multiplier" },
          { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
          { key: "approval_rate", label: "Retention", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          { key: "stressed_mean_pd", label: "Stressed mean PD", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          { key: "observed_pd", label: "Observed rate", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
          { key: "capital_deployed_usd", label: "Capital", fmt: (v: number) => fmtM(v, 2), num: true, unit: "USD" },
          { key: "breach", label: "Realised breach", fmt: (v: boolean) => (v ? "yes" : "no") },
        ],
        rows,
        highlight: (r: AppetiteRow) => r === pt,
      }}
      evidence={{
        method: <Formula plain="sort by PD and keep the longest prefix whose average stressed PD stays within the limit">{"max K  s.t.  (1/K) Σ_{i≤K} min(1, s·p₍ᵢ₎) ≤ τ"}</Formula>,
        limitations: <p>Only 27 of the 75 model × limit × stress combinations were printed: all five models at 10%, and Contract at every limit. Other selections are disabled rather than estimated.</p>,
      }}
    >
      {bullet ? (
        <EChart option={bullet} height={190} label={`Bullet chart: limit ${fmtPct(app, 1)}, stressed PD ${fmtPct(pt!.stressed_mean_pd, 2)}, observed ${fmtPct(pt!.observed_pd, 2)}.`} />
      ) : (
        <Unavailable title="Not exported">This model was only evaluated at the 10% limit.</Unavailable>
      )}
      <h4 style={{ margin: "14px 6px 6px" }}>Every Contract scenario (select a cell)</h4>
      <div className="heat" style={{ gridTemplateColumns: `76px repeat(${APPETITE_GRID.length}, minmax(0, 1fr))`, padding: "0 6px" }} role="group" aria-label="Contract-aware scenarios by limit and stress">
        <div className="hlab">Stress \ limit</div>
        {APPETITE_GRID.map((a) => (
          <div key={a} className="hlab">
            {fmtPct(a, 1)}
          </div>
        ))}
        {STRESS_GRID.map((s) => (
          <div key={s} style={{ display: "contents" }}>
            <div className="hlab">×{s.toFixed(1)}</div>
            {APPETITE_GRID.map((a) => {
              const r = contract.find((x) => near(x.appetite, a) && near(x.stress, s))!;
              const on = model === "contract_lgb_cal" && near(a, app) && near(s, stress);
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Limit ${fmtPct(a, 1)}, stress ${s}: retention ${fmtPct(r.approval_rate, 1)}, observed ${fmtPct(r.observed_pd, 2)}, ${r.breach ? "breach" : "within limit"}`}
                  onClick={() => replaceParams({ model: null, app: near(a, 0.1) ? null : String(a), stress: near(s, 1) ? null : String(s) })}
                  style={{ background: r.breach ? "#FBEAEC" : "#E6F3EC", color: COLORS.ink }}
                >
                  <span className="breach-mark" aria-hidden="true">
                    {r.breach ? "✕" : "✓"}
                  </span>
                  {fmtPct(r.approval_rate, 1)}
                  <br />
                  <span style={{ fontWeight: 400 }}>obs {fmtPct(r.observed_pd, 2)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="small muted" style={{ padding: "6px 6px 0" }}>
        Cell = retention of loans and realised default rate; ✕ marks a realised breach (observed rate above the limit), ✓ within it.
      </p>
      <Analyst summary={`All five models at the 10% limit, stress ×${stress.toFixed(1)}`}>
        <Ledger
          title="Same limit, different models"
          columns={["Retention", "Capital", "Observed", "Breach"]}
          rows={MODEL_IDS.map((m) => {
            const r = at10.find((x) => x.model_id === m)!;
            return { label: MODELS[m].short, values: [fmtPct(r.approval_rate, 2), fmtM(r.capital_deployed_usd, 2), fmtPct(r.observed_pd, 3), r.breach ? "✕ yes" : "✓ no"] };
          })}
          foot="At ×1.2, Contract deploys about $377.84M more principal than LC, but not at equal realised risk."
        />
      </Analyst>
    </ChartFrame>
  );
}

/* ================================================================== PAIRED */

function PairedMode({ d, params }: { d: Bundle; params: URLSearchParams }) {
  const rows = d["rq3.paired"].rows as PairedRow[];
  const challengers = MODEL_IDS.filter((m) => m !== "lc_subgrade");
  const [shown, setShown] = useState<string[]>([...challengers]);
  const ret = numParam(params.get("pret"), PAIRED_GRID, 0.8);
  const ch = modelParam(params.get("ch"), "contract_lgb_cal", challengers);
  const p = pairedPoint(rows, ch, ret)!;
  const sw = swaps(p);

  const data: { m: ModelId; x: PairedRow }[] = [];
  const cats: string[] = [];
  PAIRED_GRID.forEach((r) =>
    challengers
      .filter((m) => shown.includes(m))
      .forEach((m) => {
        cats.push(`${fmtRet(r)} · ${MODELS[m].short}`);
        data.push({ m, x: pairedPoint(rows, m, r)! });
      }),
  );
  const forest = {
    grid: grid({ top: 14, bottom: 34, left: 8, right: 24 }),
    tooltip: {
      trigger: "item",
      formatter: (q: any) => {
        const x = data[q.dataIndex]?.x;
        if (!x) return "";
        return `<b>${esc(MODELS[x.model_id].short)} vs LC at ${fmtRet(x.retention)}</b><br/>Net fewer defaults: <b>${fmtSigned(x.net_fewer_defaults)}</b> [${fmtSigned(x.ci_lower)}, ${fmtSigned(x.ci_upper)}]<br/>Holm-adjusted ${fmtP(x.holm_p_value, x.holm_p_value_bound)}<br/>LC ${fmtInt(x.lc_defaults)} vs challenger ${fmtInt(x.challenger_defaults)} defaults`;
      },
    },
    xAxis: { type: "value", name: "Net historical defaults excluded vs LC at equal count (positive = challenger better)", nameLocation: "middle", nameGap: 26 },
    yAxis: { type: "category", data: cats, inverse: true, axisTick: { show: false }, axisLabel: { fontSize: 11 } },
    series: [
      {
        type: "custom",
        renderItem: (_: any, api: any) => {
          const y = api.value(2);
          const a = api.coord([api.value(0), y]);
          const b = api.coord([api.value(1), y]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: api.visual("color"), lineWidth: 2.2 } };
        },
        encode: { x: [0, 1], y: 2 },
        data: data.map((r, i) => ({ value: [r.x.ci_lower, r.x.ci_upper, i], itemStyle: { color: MODELS[r.m].color } })),
      },
      {
        type: "scatter",
        symbolSize: 10,
        data: data.map((r, i) => ({ value: [r.x.net_fewer_defaults, i], symbol: MODELS[r.m].symbol, itemStyle: { color: MODELS[r.m].color } })),
        markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.ink, type: "solid" }, label: { formatter: "no difference" }, data: [{ xAxis: 0 }] },
      },
    ],
  };

  return (
    <>
      <ChartFrame
        id="rq3-paired-ci"
        title="Both hybrid models beat LC with evidence at 70–95% retention; independent models do worse everywhere"
        subtitle={`${COHORT_2015}. Equal-count portfolios; paired 10,000-draw bootstrap 95% intervals; exact binomial test on discordant defaults; Holm adjustment over 20 tests.`}
        envelopes={[d["rq3.paired"]]}
        controls={<SeriesToggles label="Challengers" items={challengers.map((m) => ({ id: m, label: MODELS[m].short, color: MODELS[m].color }))} selected={shown} onChange={setShown} />}
        tells={
          <p>
            Contract at 80%: +567 net fewer defaults, interval [381, 752], Holm-adjusted p printed as 0 (below 0.000005). At 50% neither hybrid is
            distinguishable from LC under this test.
          </p>
        }
        notProve={
          <p>
            The inference conditions on one cohort and fixed scores: no model refitting, no re-estimation of quota thresholds, no macro dependence between loans.
            It is not a deployment trial, and no AUC significance test was run.
          </p>
        }
        empty={!data.length}
        table={{
          columns: [
            { key: "model_id", label: "Challenger", fmt: (v: ModelId) => MODELS[v].short },
            { key: "retention", label: "Retention", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "lc_defaults", label: "LC defaults", fmt: fmtInt, num: true, unit: "count" },
            { key: "challenger_defaults", label: "Challenger defaults", fmt: fmtInt, num: true, unit: "count" },
            { key: "net_fewer_defaults", label: "Net fewer", fmt: (v: number) => fmtSigned(v), num: true, unit: "count" },
            { key: "ci_lower", label: "CI lower", fmt: (v: number) => fmtSigned(v), num: true, unit: "count" },
            { key: "ci_upper", label: "CI upper", fmt: (v: number) => fmtSigned(v), num: true, unit: "count" },
            { key: "p_value", label: "Paired p", fmt: (v: number, r: PairedRow) => fmtP(v, r.p_value_bound), raw: (r: PairedRow) => r.p_value ?? r.p_value_bound },
            { key: "holm_p_value", label: "Holm p", fmt: (v: number, r: PairedRow) => fmtP(v, r.holm_p_value_bound), raw: (r: PairedRow) => r.holm_p_value ?? r.holm_p_value_bound },
          ],
          rows,
        }}
      >
        <EChart option={forest} height={Math.max(260, 24 * cats.length + 70)} label="Forest plot of net fewer defaults versus LC with 95% intervals, by retention and challenger." />
      </ChartFrame>

      <ChartFrame
        id="rq3-swaps"
        title={`At ${fmtRet(ret)}, ${MODELS[ch].short} and LC disagree on ${fmtInt(p.decisions_differ)} loans; the net gain is the difference of two large swaps`}
        subtitle={`${COHORT_2015}. Two portfolios of exactly ${fmtInt(Math.floor(N_2015 * ret))} loans each.`}
        envelopes={[d["rq3.paired"]]}
        controls={
          <>
            <Segmented label="Retention" value={ret} options={PAIRED_GRID.map((r) => ({ value: r, label: fmtRet(r) }))} onChange={(v) => replaceParams({ pret: near(v, 0.8) ? null : String(v) })} />
            <Select label="Challenger" value={ch} options={challengers.map((m) => ({ value: m, label: MODELS[m].short }))} onChange={(v) => replaceParams({ ch: v === "contract_lgb_cal" ? null : v })} />
          </>
        }
        tells={
          <p>
            {MODELS[ch].short} swaps {fmtInt(sw.eachWay)} loans each way. It drops {fmtInt(p.removed)} historical defaults that LC kept and takes in{" "}
            {fmtInt(p.introduced)} that LC excluded: net {fmtSigned(sw.net)}.
          </p>
        }
        notProve={<p>Which loans switch is specific to the 2015 outcomes; a new cohort would swap different loans and the net could shrink.</p>}
      >
        <SwapDiagram K={Math.floor(N_2015 * ret)} p={p} model={ch} />
      </ChartFrame>
    </>
  );
}

function SwapDiagram({ K, p, model }: { K: number; p: PairedRow; model: ModelId }) {
  const each = p.decisions_differ / 2;
  const shared = K - each;
  const W = 720;
  const scale = (n: number) => (n / K) * (W - 20);
  const col = MODELS[model].color;
  return (
    <svg
      viewBox={`0 0 ${W} 190`}
      style={{ width: "100%" }}
      role="img"
      aria-label={`Both portfolios share ${fmtInt(shared)} loans. LC alone keeps ${fmtInt(each)} loans including ${fmtInt(p.removed)} defaults; ${MODELS[model].short} alone keeps ${fmtInt(each)} loans including ${fmtInt(p.introduced)} defaults.`}
    >
      <text x="10" y="22" fontSize="13" fontWeight="600" fill={COLORS.ink}>
        LC sub-grade portfolio
      </text>
      <rect x="10" y="30" width={scale(shared)} height="34" fill="#EEF1F5" stroke="#9AA8B8" />
      <rect x={10 + scale(shared)} y="30" width={scale(each)} height="34" fill="#C9D3DD" stroke={COLORS.slate} />
      <text x={14} y="52" fontSize="12" fill={COLORS.ink}>
        shared {fmtInt(shared)} loans
      </text>
      <text x={W - 10} y="82" fontSize="12" textAnchor="end" fill={COLORS.loss}>
        LC-only {fmtInt(each)} loans · {fmtInt(p.removed)} defaults
      </text>
      <text x="10" y="112" fontSize="13" fontWeight="600" fill={COLORS.ink}>
        {MODELS[model].short} portfolio
      </text>
      <rect x="10" y="120" width={scale(shared)} height="34" fill="#EEF1F5" stroke="#9AA8B8" />
      <rect x={10 + scale(shared)} y="120" width={scale(each)} height="34" fill={col} opacity={0.35} stroke={col} />
      <text x={14} y="142" fontSize="12" fill={COLORS.ink}>
        shared {fmtInt(shared)} loans
      </text>
      <text x={W - 10} y="174" fontSize="12" textAnchor="end" fill={COLORS.loss}>
        {MODELS[model].short}-only {fmtInt(each)} loans · {fmtInt(p.introduced)} defaults
      </text>
    </svg>
  );
}
