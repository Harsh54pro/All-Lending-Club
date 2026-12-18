import { useMemo, useState } from "react";
import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import ChartFrame from "../components/ChartFrame";
import EChart from "../charts/EChart";
import Ledger from "../components/Ledger";
import { Analyst, CohortBadge, Formula, Illustrative, KV, Section, Segmented, SeriesToggles, Synthesis, Term, Unavailable } from "../components/ui";
import { grid, pctAxis, tooltipAxis, dot, esc, cellColors } from "../charts/helpers";
import { COHORT_2015, COLORS, POLICIES } from "../data/registry";
import { fmtInt, fmtM, fmtNum, fmtPct, fmtPP, fmtRet, fmtUsd } from "../data/format";
import type { FrontierPoint, JointRow, PolicyDetail, PolicyId, SensitivityRow } from "../data/types";
import { replaceParams, useParam, useRoute } from "../app/router";
import { evaluateLoan, expectedNpvAt, segmentBreakEven, segmentReturn, type LoanInputs } from "../labs/loan";
import { jointCell, jointHighlights, sensitivityScenario, sensitivitySummary } from "../labs/scenario";
import { LabBar, numParam } from "./RiskLab";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const RATE_LABEL: Record<string, string> = {
  "[-inf, 8.0)": "<8%",
  "[8.0, 12.0)": "8–12%",
  "[12.0, 16.0)": "12–16%",
  "[16.0, 20.0)": "16–20%",
  "[20.0, 24.0)": "20–24%",
  "[24.0, inf)": "24%+",
};
const AMT_LABEL: Record<string, string> = {
  "[0.0, 5000.0)": "<5k",
  "[5000.0, 10000.0)": "5–10k",
  "[10000.0, 15000.0)": "10–15k",
  "[15000.0, 20000.0)": "15–20k",
  "[20000.0, 25000.0)": "20–25k",
  "[25000.0, 40000.0)": "25–40k",
  "[40000.0, inf)": "40k+",
};
const PERIOD: Record<string, string> = { Training: "Training 2007–13", Validation: "Validation 2014", Testing: "Test 2015" };
const rateLabel = (k: string) => RATE_LABEL[k] ?? k;
const amtLabel = (k: string) => AMT_LABEL[k] ?? k;

export default function ProfitLab() {
  const q = useData(
    "rq4.population",
    "rq4.accounting",
    "rq4.severity",
    "rq4.npv_summary",
    "rq4.payoffs",
    "rq4.break_even",
    "rq4.error_decomposition",
    "rq4.volume_frontier",
    "rq4.capital_frontier",
    "rq4.payoff_window",
    "rq4.joint",
    "rq4.sensitivity",
  );
  return <PageGate q={q}>{(d) => <Lab d={d} />}</PageGate>;
}

function Lab({ d }: { d: Bundle }) {
  return (
    <>
      <PageHead
        eyebrow="Chapter RQ4 · The profit & capital lab"
        title="When does risk-taking actually pay?"
        lede={
          <>
            Start with what one loan is worth, then follow reconstructed cash flows, estimated payoffs and portfolio policies on the same 2015 cohort. Three
            quantities stay separate throughout: <b>recorded payments</b>, <b>approximate realised NPV</b> reconstructed from them, and <b>expected NPV</b>{" "}
            predicted by the model.
          </>
        }
        cohort={<CohortBadge>{COHORT_2015} · base: 5% discount, 1% upfront cost, 6-month recovery delay</CohortBadge>}
      />
      <Mechanics d={d} />
      <Calculator />
      <Payoffs d={d} />
      <Policy d={d} />
      <Frontier d={d} />
      <Robust d={d} />
      <Sensitivity d={d} />
      <Synthesis title="The ranking objective matters, but estimated inputs can be wrong" next={{ href: "#/methodology", label: "Read the synthesis and methodology" }}>
        <p>
          Keeping only loans with positive expected NPV improves on accepting everything by about $15.8M of reconstructed NPV. Yet the model expected $73.2M and
          about $7.9M was reconstructed: roughly half of that gap comes from underpredicted default, half from optimistic payoffs. Risk ranking beats profit
          ranking at most volumes, a more conservative PD helped, and higher funding costs turn every policy negative. Profit maximisation is only as good as
          its PD calibration and payoff estimates.
        </p>
      </Synthesis>
    </>
  );
}

/* ================================================================== 9.1 mechanics */

function Mechanics({ d }: { d: Bundle }) {
  const acc = d["rq4.accounting"];
  const rec = acc.rows as any[];
  const sev = d["rq4.severity"];
  const stat = Object.fromEntries((sev.rows as any[]).map((r) => [r.measure, r]));
  const cash = acc.cash_summary as any[];
  const trainDef = cash.find((r) => r.period === "Training" && r.outcome === "Default");
  const npv = d["rq4.npv_summary"].rows as any[];
  const [period, setPeriod] = useState<"Training" | "Validation" | "Testing">("Testing");
  const vint = sev.vintage as any[];
  const withRec = rec.find((r) => r.reconstruction === "payment_with_recoveries");
  const without = rec.find((r) => r.reconstruction === "payment_without_recoveries");

  const funded = trainDef.mean_funded_usd as number;
  const ead = stat.ead_proxy.mean as number;
  const netRec = stat.net_recoveries.mean as number;
  const loss = stat.net_principal_loss_proxy.mean as number;
  const waterfall = {
    grid: grid({ top: 24, bottom: 46 }),
    tooltip: { trigger: "item", formatter: (p: any) => (p.seriesIndex === 1 ? `${esc(p.name)}: <b>${fmtUsd(p.data.v, 2)}</b>` : "") },
    xAxis: {
      type: "category",
      data: ["Funded principal", "Repaid before default", "Remaining exposure (EAD proxy)", "Net recovery", "Net principal loss"],
      axisLabel: { interval: 0, width: 100, overflow: "break", fontSize: 11 },
    },
    yAxis: { type: "value", axisLabel: { formatter: (v: number) => `$${(v / 1000).toFixed(0)}k` }, name: "Mean $ per defaulted loan", nameLocation: "middle", nameGap: 44 },
    series: [
      { type: "bar", stack: "w", silent: true, itemStyle: { color: "transparent" }, data: [0, ead, 0, loss, 0] },
      {
        type: "bar",
        stack: "w",
        label: { show: true, position: "top", formatter: (p: any) => fmtUsd(p.data.v), color: COLORS.ink, fontSize: 11 },
        data: [
          { value: funded, v: funded, itemStyle: { color: "#9AA8B8" } },
          { value: funded - ead, v: -(funded - ead), itemStyle: { color: COLORS.positive } },
          { value: ead, v: ead, itemStyle: { color: "#C98B3F" } },
          { value: netRec, v: -netRec, itemStyle: { color: COLORS.positive } },
          { value: loss, v: loss, itemStyle: { color: COLORS.loss } },
        ],
      },
    ],
  };
  const ratios = [
    { k: "ead_to_original_principal", l: "Exposure / funded principal" },
    { k: "lgd_proxy", l: "LGD proxy (share of exposure lost)" },
    { k: "recovery_rate_proxy", l: "Recovery rate (share of exposure)" },
    { k: "loss_to_original_principal", l: "Net loss / funded principal" },
  ];

  const periodRows = npv.filter((r) => r.period === period);
  const cashRows = cash.filter((r) => r.period === period);
  const vintOpt = {
    grid: grid({ top: 52, bottom: 30 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 1)}</b>`).join("<br/>")),
    xAxis: { type: "category", data: vint.map((r) => String(r.year)) },
    yAxis: pctAxis(undefined, 0, { min: 0, max: 1 }),
    series: [
      { name: "Defaults with any recorded recovery", type: "line", color: COLORS.uncertain, data: vint.map((r) => r.share_with_recoveries) },
      { name: "Exposure-weighted LGD proxy", type: "line", color: COLORS.loss, data: vint.map((r) => r.ead_weighted_lgd) },
      { name: "Exposure / funded principal", type: "line", color: COLORS.slate, lineStyle: { type: "dashed" }, data: vint.map((r) => r.exposure_ratio) },
    ],
  };
  const nonDefNeg = npv.find((r) => r.period === "Testing" && r.outcome === "0")!;
  const defNeg = npv.find((r) => r.period === "Testing" && r.outcome === "1")!;
  const byOutcome = (o: string, k: string) => periodRows.find((r) => r.outcome === o)?.[k];

  return (
    <Section id="mechanics" kicker="9.1" title="What is a loan worth? The mechanics of a loan">
      <ChartFrame
        id="rq4-cashflow-identity"
        title="Recorded payments reconcile almost to the cent once recoveries are counted, so recoveries must not be added twice"
        subtitle="All 621,022 resolved 36-month loans, 2007–2015. Lending Club's total payment field against its components."
        envelopes={[acc, d["rq4.population"]]}
        tells={
          <p>
            Principal + interest + late fees + recoveries reproduces total payments (mean absolute error {fmtUsd(withRec.mae_usd, 4)}, {fmtPct(withRec.within_1, 2)}{" "}
            within $1). Leaving recoveries out gives an MAE of {fmtUsd(without.mae_usd, 2)}: total payments already include them.
          </p>
        }
        notProve={<p>Reconciling a field identity does not validate the timing of cash flows, and this is whole-loan investor economics, not Lending Club's platform revenue.</p>}
        table={{
          columns: [
            { key: "reconstruction", label: "Reconstruction", fmt: (v: string) => v.replace(/_/g, " ") },
            { key: "mae_usd", label: "Mean abs. error", fmt: (v: number) => fmtUsd(v, 4), num: true, unit: "USD" },
            { key: "p99_abs_usd", label: "P99 abs. error", fmt: (v: number) => fmtUsd(v, 2), num: true, unit: "USD" },
            { key: "within_1", label: "Within $1", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "within_10", label: "Within $10", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: rec,
        }}
      >
        <div className="grid-2" style={{ padding: "4px 8px" }}>
          <div>
            <Formula plain="principal received plus interest plus late fees plus recoveries equals total recorded payments; the investor then pays the collection fee once">
              {"total_pymnt = principal + interest + late fees + recoveries\nnet cash    = total_pymnt − collection fee\ngross surplus = net cash − funded principal"}
            </Formula>
            <p className="small muted" style={{ marginTop: 8 }}>
              Funded amount is the whole-loan initial capital. 873 earlier-cohort loans have issued ≠ funded (≈$4.106M in aggregate).
            </p>
          </div>
          <Ledger
            title="Reconciliation of total payments"
            columns={["MAE", "Within $1"]}
            rows={[
              { label: "Without recoveries", values: [fmtUsd(without.mae_usd, 4), fmtPct(without.within_1, 2)] },
              { label: "With recoveries", values: [fmtUsd(withRec.mae_usd, 4), fmtPct(withRec.within_1, 2)] },
            ]}
          />
        </div>
      </ChartFrame>

      <ChartFrame
        id="rq4-loss-waterfall"
        title="A defaulted loan had repaid about 41% of its principal, and recoveries returned only about $680 of the rest"
        subtitle="22,157 defaulted training loans (36-month, 2007–2013). Snapshot proxies: EAD = funded − principal received; net recovery = recoveries − collection fee."
        envelopes={[sev, acc]}
        side={
          <Ledger
            title="Mean ratios (separate averages, different denominators)"
            columns={["Mean", "Median"]}
            rows={ratios.map((r) => ({ label: r.l, values: [fmtPct(stat[r.k].mean, 2), fmtPct(stat[r.k].median, 2)] }))}
            foot="Means of ratios do not multiply into the mean loss. 50 loans have negative loss (recoveries above the exposure proxy)."
          />
        }
        tells={
          <p>
            On average a defaulted loan left {fmtUsd(ead)} exposed, recovered {fmtUsd(netRec)} net of fees and lost {fmtUsd(loss)} of principal: default is
            costly but not total.
          </p>
        }
        notProve={<p>EAD and LGD here are proxies from final snapshot fields, not balances at the default date, and recoveries may still be arriving for recent vintages.</p>}
        table={{
          columns: [
            { key: "measure", label: "Measure" },
            { key: "count", label: "n", fmt: fmtInt, num: true, unit: "count" },
            { key: "mean", label: "Mean", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "median", label: "Median", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "p05", label: "P05", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "p95", label: "P95", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "min", label: "Min", fmt: (v: number) => fmtNum(v, 4), num: true },
            { key: "max", label: "Max", fmt: (v: number) => fmtNum(v, 4), num: true },
          ],
          rows: sev.rows,
        }}
        evidence={{ figures: [{ src: "evidence/fig25_cell51_loss_severity_distribution.png", caption: "Loss severity distribution (notebook cell 51)" }] }}
      >
        <EChart option={waterfall} height={320} label={`Waterfall of mean dollars per defaulted loan: funded ${fmtUsd(funded)}, exposure ${fmtUsd(ead)}, net recovery ${fmtUsd(netRec)}, net loss ${fmtUsd(loss)}.`} />
      </ChartFrame>

      <ChartFrame
        id="rq4-vintage-economics"
        title="Positive gross cash can turn negative after discounting and costs, and default is not the same as loss"
        subtitle="Resolved 36-month loans by period. Approximate NPV at 5% annual discount, 1% upfront cost, 6-month recovery delay, uniform receipt timing."
        envelopes={[d["rq4.npv_summary"], acc, sev]}
        controls={<Segmented label="Period" value={period} options={(["Training", "Validation", "Testing"] as const).map((p) => ({ value: p, label: PERIOD[p] }))} onChange={setPeriod} />}
        side={
          <Ledger
            title={`${PERIOD[period]}: by outcome`}
            columns={["All", "Repaid", "Defaulted"]}
            rows={[
              { label: "Loans", values: ["All", "0", "1"].map((o) => fmtInt(byOutcome(o, "loans"))) },
              { label: "Net cash surplus", values: ["All", "0", "1"].map((o) => fmtM(byOutcome(o, "net_cash_surplus_usd"), 1)) },
              { label: "Approx. NPV", values: ["All", "0", "1"].map((o) => fmtM(byOutcome(o, "approx_npv_usd"), 1)) },
              { label: "NPV return", values: ["All", "0", "1"].map((o) => fmtPct(byOutcome(o, "npv_return"), 2)) },
              { label: "Share with negative NPV", values: ["All", "0", "1"].map((o) => fmtPct(byOutcome(o, "share_negative"), 2)) },
              { label: "Gross cash return", values: ["—", ...["Non-default", "Default"].map((o) => fmtPct(cashRows.find((r) => r.outcome === o)?.capital_weighted_gross_return, 2))] },
            ]}
            foot={`In 2015, ${fmtPct(nonDefNeg.share_negative, 2)} of repaid loans had negative approximate NPV and ${fmtPct(1 - defNeg.share_negative, 2)} of defaulted loans did not.`}
          />
        }
        tells={<p>The share of defaults with any recorded recovery falls sharply for later vintages, which looks like collection still in progress at the data snapshot.</p>}
        notProve={<p>The falling recovery share may be censoring, not proof of worse collection. NPV is approximate: receipts are spread evenly to the last payment month, not observed monthly cash flows.</p>}
        table={{
          columns: [
            { key: "period", label: "Period" },
            { key: "outcome", label: "Outcome", fmt: (v: string) => (v === "0" ? "Repaid" : v === "1" ? "Defaulted" : "All") },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "funded_usd", label: "Funded", fmt: (v: number) => fmtM(v, 1), num: true, unit: "USD" },
            { key: "net_cash_surplus_usd", label: "Net cash surplus", fmt: (v: number) => fmtM(v, 1), num: true, unit: "USD" },
            { key: "approx_npv_usd", label: "Approx. NPV", fmt: (v: number) => fmtM(v, 1), num: true, unit: "USD" },
            { key: "npv_return", label: "NPV return", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "share_negative", label: "Share negative", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: npv,
        }}
        evidence={{
          method: (
            <Formula plain="spread ordinary receipts evenly over the observed payment months, discount them monthly, add the discounted net recovery after a delay, and subtract funded principal and the upfront cost">
              {"d = (1 + 5%)^(1/12) − 1\nPV ordinary = (receipts / n) · Σ_{t=1..n} (1+d)^(−t)\nPV recovery = (recoveries − fee) / (1+d)^(n + delay)\nNPV ≈ PV ordinary + PV recovery − funded − upfront cost"}
            </Formula>
          ),
          figures: [{ src: "evidence/fig24_cell50_historical_gross_cash_return_by_loan_outcome.png", caption: "Gross cash return by loan outcome (notebook cell 50)" }],
        }}
      >
        <h4 style={{ margin: "4px 8px" }}>Recovery and severity by training vintage</h4>
        <EChart option={vintOpt} height={280} label="Lines by origination year 2007–2013: share of defaults with any recovery, exposure-weighted LGD proxy and exposure ratio." />
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.2 calculator */

const DEFAULT_LOAN: LoanInputs = { amount: 10000, annualRate: 0.12, termMonths: 36, defaultMonth: 18, lgd: 0.9, discountRate: 0.05, upfrontCost: 0.01, recoveryDelay: 6, pd: 0.15 };

function NumField(p: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; suffix?: string; scale?: number }) {
  const s = p.scale ?? 1;
  return (
    <label className="ctl" style={{ minWidth: 120 }}>
      <span className="ctl-label">{p.label}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <input
          type="number"
          inputMode="decimal"
          value={Number((p.value * s).toFixed(4))}
          min={p.min}
          max={p.max}
          step={p.step}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(v)) p.onChange(Math.min(p.max, Math.max(p.min, v)) / s);
          }}
          style={{ width: 96 }}
        />
        {p.suffix && <span className="small muted">{p.suffix}</span>}
      </span>
    </label>
  );
}

function Calculator() {
  const [x, setX] = useState<LoanInputs>(DEFAULT_LOAN);
  const upd = (k: keyof LoanInputs) => (v: number) => setX((o) => ({ ...o, [k]: v }));
  let r: ReturnType<typeof evaluateLoan> | null = null;
  let err: string | null = null;
  try {
    r = evaluateLoan(x);
  } catch (e) {
    err = (e as Error).message;
  }
  const dm = Math.round(x.defaultMonth);
  const payoff = r
    ? {
        grid: grid({ top: 20, bottom: 34, right: 20 }),
        tooltip: tooltipAxis((ps: any[]) => `PD ${fmtPct(ps[0].value[0], 0)}: expected NPV <b>${fmtUsd(ps[0].value[1])}</b>`),
        xAxis: { type: "value", min: 0, max: 1, name: "Probability of default (illustrative)", nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
        yAxis: { type: "value", name: "Expected NPV ($)", nameLocation: "middle", nameGap: 50 },
        series: [
          {
            type: "line",
            symbol: "none",
            color: COLORS.accent,
            data: Array.from({ length: 21 }, (_, i) => [i / 20, expectedNpvAt(i / 20, r!)]),
            markLine: {
              silent: true,
              symbol: "none",
              data: [
                { yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false } },
                ...(r.breakEvenPd !== null ? [{ xAxis: r.breakEvenPd, lineStyle: { color: COLORS.uncertain, type: "dashed" }, label: { formatter: `break-even ${fmtPct(r.breakEvenPd, 1)}` } }] : []),
              ],
            },
            markPoint: { symbol: "circle", symbolSize: 10, itemStyle: { color: COLORS.ink }, label: { show: false }, data: [{ coord: [x.pd, r.expectedNpv] }] },
          },
        ],
      }
    : null;
  const balance = r
    ? {
        grid: grid({ top: 20, bottom: 34, right: 20 }),
        tooltip: tooltipAxis((ps: any[]) => `Month ${ps[0].value[0]}: balance <b>${fmtUsd(ps[0].value[1])}</b>`),
        xAxis: { type: "value", min: 0, max: x.termMonths, name: "Month", nameLocation: "middle", nameGap: 26 },
        yAxis: { type: "value", name: "Outstanding principal ($)", nameLocation: "middle", nameGap: 50 },
        series: [
          {
            type: "line",
            step: "end",
            symbol: "none",
            color: COLORS.slate,
            areaStyle: { color: "rgba(100,116,139,.12)" },
            data: [[0, x.amount], ...r.schedule.map((s) => [s.month, s.balance])],
            markLine: { silent: true, symbol: "none", lineStyle: { color: COLORS.loss, type: "dashed" }, label: { formatter: `default in month ${dm}` }, data: [{ xAxis: dm }] },
          },
        ],
      }
    : null;
  return (
    <Section id="calculator" kicker="9.2" title="A hands-on loan economics calculator">
      <ChartFrame
        id="rq4-single-loan-calculator"
        title="Higher rates buy a cushion, but one mid-term default wipes out the profit of many repaid loans"
        subtitle="Synthetic inputs only. Level-payment amortisation, monthly discounting, receipts at month end, cost paid once at origination."
        badge={<Illustrative text="Illustrative assumptions — not a fitted borrower prediction" />}
        envelopes={[]}
        onReset={() => setX(DEFAULT_LOAN)}
        controls={
          <>
            <NumField label="Funded amount" value={x.amount} onChange={upd("amount")} min={500} max={40000} step={500} suffix="$" />
            <NumField label="Contract rate" value={x.annualRate} onChange={upd("annualRate")} min={0} max={40} step={0.5} suffix="%/yr" scale={100} />
            <NumField label="Default month" value={x.defaultMonth} onChange={upd("defaultMonth")} min={1} max={36} step={1} />
            <NumField label="LGD of balance" value={x.lgd} onChange={upd("lgd")} min={0} max={100} step={5} suffix="%" scale={100} />
            <NumField label="Discount rate" value={x.discountRate} onChange={upd("discountRate")} min={0} max={20} step={0.5} suffix="%/yr" scale={100} />
            <NumField label="Upfront cost" value={x.upfrontCost} onChange={upd("upfrontCost")} min={0} max={10} step={0.5} suffix="%" scale={100} />
            <NumField label="Recovery delay" value={x.recoveryDelay} onChange={upd("recoveryDelay")} min={0} max={36} step={1} suffix="mo" />
            <NumField label="PD" value={x.pd} onChange={upd("pd")} min={0} max={100} step={1} suffix="%" scale={100} />
          </>
        }
        side={
          r ? (
            <div className="card" style={{ boxShadow: "none" }}>
              <KV
                items={[
                  ["Monthly payment", fmtUsd(r.payment, 2)],
                  ["Scheduled total", fmtUsd(r.scheduledTotal, 2)],
                  ["NPV if repaid", fmtUsd(r.goodNpv, 2)],
                  [`Exposure at default (month ${dm})`, fmtUsd(r.exposureAtDefault, 2)],
                  ["Net recovery", fmtUsd(r.recovery, 2)],
                  ["NPV if it defaults", fmtUsd(r.defaultNpv, 2)],
                  ["Upfront cost", fmtUsd(r.upfront, 2)],
                  [`Expected NPV at PD ${fmtPct(x.pd, 0)}`, <span className={r.expectedNpv >= 0 ? "pos" : "neg"}>{fmtUsd(r.expectedNpv, 2)}</span>],
                  ["Break-even PD", r.breakEvenPd === null ? "Not defined" : fmtPct(r.breakEvenPd, 2)],
                ]}
              />
              <p className="small muted" style={{ marginTop: 8, marginBottom: 0 }}>
                Inputs stay in your browser; nothing is stored, sent or exported.
              </p>
            </div>
          ) : null
        }
        tells={<p>Expected NPV is a straight line in PD: (1 − p)·G + p·B − C. It crosses zero at the break-even PD p* = (G − C)/(G − B).</p>}
        notProve={<p>This is arithmetic on invented numbers. The empirical model below uses segment-average payoffs estimated from 2007–2013 loans, not this schedule.</p>}
        evidence={{
          method: (
            <Formula plain="default in month m means installments 1 to m−1 were paid; the balance after them is the exposure; recovery = (1 − LGD) × exposure, received after the delay">
              {"PMT = A·r / (1 − (1+r)^−n),  r = rate/12\nG = Σ_{t≤n} PMT·(1+d)^−t − A\nB = Σ_{t<m} PMT·(1+d)^−t + (1−LGD)·Bal_{m−1}·(1+d)^−(m+delay) − A\nEP = (1−p)·G + p·B − C,   p* = (G − C)/(G − B)"}
            </Formula>
          ),
        }}
      >
        {err && (
          <div className="callout" role="alert">
            {err}
          </div>
        )}
        {payoff && balance && (
          <div className="grid-2">
            <EChart option={balance} height={250} label="Outstanding principal by month for the illustrative loan, with the chosen default month marked." />
            <EChart option={payoff} height={250} label={`Expected NPV against PD; break-even PD ${r!.breakEvenPd === null ? "not defined" : fmtPct(r!.breakEvenPd, 1)}.`} />
          </div>
        )}
        {r && (
          <details className="table-details" style={{ margin: "6px 8px 0" }}>
            <summary>Amortisation schedule ({x.termMonths} months)</summary>
            <div className="table-scroll" role="region" aria-label="Amortisation schedule" tabIndex={0} style={{ maxHeight: 320 }}>
              <table className="data">
                <thead>
                  <tr>
                    <th className="num">Month</th>
                    <th className="num">Payment</th>
                    <th className="num">Interest</th>
                    <th className="num">Principal</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {r.schedule.map((s) => (
                    <tr key={s.month} className={s.month === dm ? "sel" : undefined}>
                      <td className="num">{s.month}</td>
                      <td className="num">{fmtUsd(s.payment, 2)}</td>
                      <td className="num">{fmtUsd(s.interest, 2)}</td>
                      <td className="num">{fmtUsd(s.principal, 2)}</td>
                      <td className="num">{fmtUsd(s.balance, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.3 payoffs */

function Payoffs({ d }: { d: Bundle }) {
  const pay = d["rq4.payoffs"];
  const rows = pay.rows as any[];
  const glob = pay.global as { good: number; default: number };
  const be = d["rq4.break_even"];
  const beRows = be.rows as any[];
  const dist = Object.fromEntries((be.distribution as any[]).map((r) => [r.measure, r]));
  const [outcome, setOutcome] = useState<0 | 1>(0);
  const [shrunk, setShrunk] = useState(true);
  const rates = Object.keys(RATE_LABEL);
  const amts = Object.keys(AMT_LABEL);

  const pairs = useMemo(() => {
    const keys = new Map<string, { g?: any; b?: any }>();
    rows.forEach((r) => {
      const k = `${r.rate_band}|${r.amount_band}`;
      const o = keys.get(k) ?? {};
      if (r.default === 0) o.g = r;
      else o.b = r;
      keys.set(k, o);
    });
    const list = [...keys.entries()]
      .filter(([, v]) => v.g && v.b)
      .map(([k, v]) => {
        const [rb, ab] = k.split("|");
        return { id: k, label: `${rateLabel(rb)} rate · ${amtLabel(ab)}`, g: v.g.shrunk_payoff as number, b: v.b.shrunk_payoff as number, ng: v.g.observations as number | null, nb: v.b.observations as number | null };
      });
    return [{ id: "global", label: "Global means (all segments)", g: glob.good, b: glob.default, ng: null, nb: null }, ...list];
  }, [rows, glob]);
  const [seg, setSeg] = useState("global");
  const [cost, setCost] = useState(0.01);
  const sp = pairs.find((p) => p.id === seg) ?? pairs[0];
  const beSeg = segmentBreakEven(sp.g, sp.b, cost);

  const beOpt = {
    grid: grid({ top: 50, bottom: 34 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b> (n=${fmtInt(beRows[ps[0].dataIndex].loans)})<br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtPct(p.value, 2)}</b>`).join("<br/>")),
    xAxis: { type: "category", data: beRows.map((r) => rateLabel(r.rate_band)), name: "Contract interest-rate band", nameLocation: "middle", nameGap: 26 },
    yAxis: pctAxis(undefined, 0, { min: 0, max: 0.9 }),
    series: [
      { name: "Mean predicted PD", type: "bar", color: COLORS.loss, data: beRows.map((r) => r.mean_pd) },
      { name: "Mean break-even PD", type: "bar", color: COLORS.positive, data: beRows.map((r) => r.mean_break_even_pd) },
      { name: "Share with positive expected profit", type: "line", color: COLORS.ink, symbol: "diamond", symbolSize: 9, data: beRows.map((r) => r.positive_ep_share) },
    ],
  };
  const lineOpt = {
    grid: grid({ top: 20, bottom: 34, right: 20 }),
    tooltip: tooltipAxis((ps: any[]) => `PD ${fmtPct(ps[0].value[0], 0)}: expected return <b>${fmtPct(ps[0].value[1], 2)}</b>`),
    xAxis: { type: "value", min: 0, max: 0.6, name: "PD", nameLocation: "middle", nameGap: 26, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
    yAxis: pctAxis("Expected return per funded $", 0),
    series: [
      {
        type: "line",
        symbol: "none",
        color: POLICIES.expected_profit.color,
        data: Array.from({ length: 13 }, (_, i) => [i * 0.05, segmentReturn(sp.g, sp.b, cost, i * 0.05)]),
        markLine: {
          silent: true,
          symbol: "none",
          data: [
            { yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false } },
            ...(beSeg !== null && beSeg <= 0.6 ? [{ xAxis: beSeg, lineStyle: { color: COLORS.uncertain, type: "dashed" }, label: { formatter: `break-even ${fmtPct(beSeg, 1)}` } }] : []),
          ],
        },
      },
    ],
  };

  return (
    <Section id="payoffs" kicker="9.3" title="Empirical payoffs and break-even PD">
      <ChartFrame
        id="rq4-payoff-heatmap"
        title={`Only ${pay.exported_rows} of ${pay.total_segment_rows} segment payoffs were printed; the grid shows them and marks the rest as not exported`}
        subtitle="Training 2007–2013, 36-month loans. Payoff ratio = approximate NPV before upfront cost / funded principal, by rate × amount band and outcome."
        badge={<span className="badge partial">Partial export</span>}
        envelopes={[pay]}
        controls={
          <>
            <Segmented label="Outcome" value={outcome} options={[{ value: 0 as 0 | 1, label: "Repaid" }, { value: 1 as 0 | 1, label: "Defaulted" }]} onChange={setOutcome} />
            <Segmented label="Estimate" value={shrunk ? "s" : "r"} options={[{ value: "s", label: "Shrunk mean" }, { value: "r", label: "Raw mean" }]} onChange={(v) => setShrunk(v === "s")} />
          </>
        }
        tells={
          <p>
            Global loan-weighted payoff ratios are {fmtPct(glob.good, 3)} for repaid and {fmtPct(glob.default, 3)} for defaulted loans. Cells with few loans are
            pulled strongly toward those global means.
          </p>
        }
        notProve={<p>Segment payoffs are historical averages, not the known future cash flows of a borrower. Missing cells were never exported and are not estimated here.</p>}
        table={{
          columns: [
            { key: "rate_band", label: "Rate band", fmt: rateLabel },
            { key: "amount_band", label: "Amount band", fmt: amtLabel },
            { key: "default", label: "Outcome", fmt: (v: number) => (v ? "Defaulted" : "Repaid") },
            { key: "observations", label: "n", fmt: fmtInt, num: true, unit: "count" },
            { key: "mean_payoff", label: "Raw mean", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "shrunk_payoff", label: "Shrunk", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows,
        }}
        evidence={{
          method: <Formula plain="each segment mean is pulled toward the global mean with the weight of 100 pseudo-loans">{"m̂_jy = (n_jy · m̄_jy + 100 · m̄_y) / (n_jy + 100)"}</Formula>,
          figures: [{ src: "evidence/fig26_cell53_historical_conditional_payoff_heatmap.png", caption: "Historical conditional payoff heatmap (notebook cell 53, static)" }],
          limitations: (
            <p>
              Export request <code>payoff_segments_full</code>: all rows of <code>segment_payoffs</code>.
            </p>
          ),
        }}
      >
        <div className="heat" style={{ gridTemplateColumns: `64px repeat(${amts.length}, minmax(0, 1fr))`, padding: "4px 8px" }} role="table" aria-label="Payoff ratio by rate band (rows) and amount band (columns)">
          <div role="row" style={{ display: "contents" }}>
            <div className="hlab" role="columnheader">
              Rate \ amt
            </div>
            {amts.map((a) => (
              <div key={a} className="hlab" role="columnheader">
                {AMT_LABEL[a]}
              </div>
            ))}
          </div>
          {rates.map((rb) => (
            <div key={rb} style={{ display: "contents" }} role="row">
              <div className="hlab" role="rowheader">
                {RATE_LABEL[rb]}
              </div>
              {amts.map((ab) => {
                const c = rows.find((r) => r.rate_band === rb && r.amount_band === ab && r.default === outcome);
                if (!c)
                  return (
                    <div key={ab} role="cell" className="heat-na" aria-label="not exported">
                      n/e
                    </div>
                  );
                const v = shrunk ? c.shrunk_payoff : c.mean_payoff;
                const strength = Math.min(1, Math.abs(v) / (outcome ? 0.5 : 0.15));
                const cc = cellColors(v >= 0 ? [24, 114, 74] : [180, 35, 56], 0.12 + 0.6 * strength);
                return (
                  <div key={ab} role="cell" className="heat-cell" style={cc}>
                    {fmtPct(v, 1)}
                    <span>
                      n={fmtInt(c.observations)}
                      {c.observations < 100 ? " ⚠" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <p className="small muted" style={{ padding: "4px 8px" }}>
          n/e = not exported from the notebook output. ⚠ = fewer than 100 training loans, so the shrinkage weight outweighs the data.
        </p>
      </ChartFrame>

      <ChartFrame
        id="rq4-break-even"
        title="Break-even PD rises with the contract rate, but in the 24%+ band predicted risk overtakes it"
        subtitle={`${COHORT_2015}. Mean predicted PD (calibrated Independent + sub-grade) vs mean loan-specific break-even PD, by rate band.`}
        envelopes={[be]}
        tells={
          <p>
            Loan-level break-even PD ranges {fmtPct(dist.break_even_pd.min, 2)}–{fmtPct(dist.break_even_pd.max, 2)} (median {fmtPct(dist.break_even_pd.median, 2)}).
            In 16–20% the mean PD sits well below break-even; in 24%+ it is above, so most of those loans have negative expected return.
          </p>
        }
        notProve={<p>Raising a borrower's interest rate would not necessarily make the loan profitable: rates and risk were set together, and the 24%+ estimates are heavily shrunk.</p>}
        table={{
          columns: [
            { key: "rate_band", label: "Rate band", fmt: rateLabel },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "mean_pd", label: "Mean PD", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "mean_break_even_pd", label: "Mean break-even PD", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "mean_expected_return", label: "Mean expected return", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "positive_ep_share", label: "Positive-EP share", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: beRows,
        }}
      >
        <EChart option={beOpt} height={330} label="Grouped bars of mean predicted PD and mean break-even PD per rate band, with the share of loans having positive expected profit." />
      </ChartFrame>

      <ChartFrame
        id="rq4-profit-v-risk"
        title="Within a payoff segment, expected return falls in a straight line as PD rises"
        subtitle="Lines calculated from the exported shrunk payoff ratios: ER = (g − c) − (g − b)·PD. Not an empirical scatter."
        badge={<span className="badge partial">Formula lines from exported g and b</span>}
        envelopes={[pay]}
        controls={
          <>
            <label className="ctl">
              <span className="ctl-label">Payoff segment</span>
              <select value={sp.id} onChange={(e) => setSeg(e.target.value)}>
                {pairs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <Segmented label="Upfront cost c" value={cost} options={[0, 0.01, 0.02].map((c) => ({ value: c, label: fmtPct(c, 0) }))} onChange={setCost} />
          </>
        }
        side={
          <Ledger
            title="Segment payoffs"
            columns={["Value"]}
            rows={[
              { label: "g (repaid payoff ratio)", values: [fmtPct(sp.g, 2)] },
              { label: "b (default payoff ratio)", values: [fmtPct(sp.b, 2)] },
              { label: "Training loans (repaid / defaulted)", values: [sp.ng === null ? "all" : `${fmtInt(sp.ng)} / ${fmtInt(sp.nb)}`] },
              { label: "Break-even PD", values: [beSeg === null ? "Not defined" : fmtPct(beSeg, 2)] },
            ]}
            foot="Only segments with both outcomes exported can be drawn. The notebook scatter is in Evidence as static supporting material."
          />
        }
        tells={<p>The downward bands in the original expected-return scatter follow from this formula: loans in one segment share g and b, so they lie on one line ordered by PD.</p>}
        notProve={<p>The bands come from the grouped payoff estimator; they are not independent evidence that interest rates cause returns.</p>}
        evidence={{ figures: [{ src: "evidence/fig27_cell54_credit_risk_vs_expected_economic_return.png", caption: "Credit risk vs expected economic return (notebook cell 54)" }] }}
      >
        <EChart option={lineOpt} height={280} label={`Expected return line for ${sp.label}; break-even PD ${beSeg === null ? "undefined" : fmtPct(beSeg, 1)}.`} />
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.4 policy + error */

function Policy({ d }: { d: Bundle }) {
  const be = d["rq4.break_even"];
  const pol = be.policy as any[];
  const all = pol.find((p) => p.policy_id === "accept_all");
  const ep = pol.find((p) => p.policy_id === "expected_profit");
  const ed = d["rq4.error_decomposition"];
  const er = ed.rows as any[];
  const [port, setPort] = useState<"sel" | "all">("sel");
  const row = er.find((r) => (port === "sel" ? r.portfolio !== "Accept All" : r.portfolio === "Accept All"));
  const byRate = ed.by_rate as any[];

  const E = row.expected_usd / 1e6,
    O = row.outcome_conditioned_usd / 1e6,
    N = row.approx_npv_usd / 1e6;
  const wf = {
    grid: grid({ top: 24, bottom: 46 }),
    tooltip: { trigger: "item", formatter: (p: any) => (p.seriesIndex === 1 ? `${esc(p.name)}: <b>${fmtM(p.data.v * 1e6, 4)}</b>` : "") },
    xAxis: { type: "category", data: ["Expected NPV", "PD / outcome component", "Outcome-conditioned NPV", "Payoff component", "Approx. realised NPV"], axisLabel: { interval: 0, width: 100, overflow: "break", fontSize: 11 } },
    yAxis: { type: "value", name: "$M", nameLocation: "middle", nameGap: 36 },
    series: [
      { type: "bar", stack: "w", silent: true, itemStyle: { color: "transparent" }, data: [0, O, 0, Math.min(N, O) < 0 ? 0 : Math.min(N, O), 0] },
      {
        type: "bar",
        stack: "w",
        label: { show: true, position: "top", formatter: (p: any) => fmtM(p.data.v * 1e6, 2), color: COLORS.ink, fontSize: 11 },
        data: [
          { value: E, v: E, itemStyle: { color: POLICIES.expected_profit.color } },
          { value: E - O, v: -(E - O), itemStyle: { color: COLORS.loss } },
          { value: O, v: O, itemStyle: { color: "#9AA8B8" } },
          { value: N < 0 ? O : O - N, v: -(O - N), itemStyle: { color: COLORS.uncertain } },
          { value: N, v: N, itemStyle: { color: N >= 0 ? COLORS.positive : COLORS.loss } },
        ],
        markLine: { silent: true, symbol: "none", data: [{ yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { show: false } }] },
      },
      // the negative part of the payoff bar when realised NPV is below zero
      { type: "bar", stack: "neg", silent: true, itemStyle: { color: COLORS.uncertain }, data: [0, 0, 0, N < 0 ? N : 0, 0] },
    ],
  };
  const rateOpt = {
    grid: grid({ top: 36, bottom: 30 }),
    legend: { top: 0 },
    tooltip: tooltipAxis((ps: any[]) => `<b>${ps[0].axisValue}</b><br/>` + ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${p.value === null ? "N/A" : fmtPP(p.value, 2)}</b>`).join("<br/>")),
    xAxis: { type: "category", data: Object.values(RATE_LABEL) },
    yAxis: { type: "value", name: "Return overestimation (pp)", nameLocation: "middle", nameGap: 40 },
    series: [0, 1].map((o) => ({
      name: o ? "Defaulted loans" : "Repaid loans",
      type: "bar",
      color: o ? COLORS.loss : COLORS.positive,
      data: Object.keys(RATE_LABEL).map((rb) => byRate.find((r) => r.rate_band === rb && r.default === o)?.overestimation_pp ?? null),
    })),
  };

  return (
    <Section id="policy" kicker="9.4" title="The unconstrained profit policy and an honest forecast audit">
      <ChartFrame
        id="rq4-profit-policy"
        title="Keeping only positive-expected-profit loans beats accepting all by $15.8M of reconstructed NPV, not by $73.2M"
        subtitle={`${COHORT_2015}. Expected profit uses calibrated Independent + sub-grade PDs and training-period segment payoffs; base cost assumptions.`}
        envelopes={[be]}
        tells={
          <p>
            The filter keeps {fmtInt(ep.loans)} of {fmtInt(all.loans)} loans ({fmtPct(ep.retention, 2)}), funds {fmtM(ep.funded_usd, 2)} instead of {fmtM(all.funded_usd, 2)},
            and lowers the observed default rate from {fmtPct(all.observed_pd, 2)} to {fmtPct(ep.observed_pd, 2)}.
          </p>
        }
        notProve={<p>Expected NPV is a forecast: the $73.2M was never realised. A negative expected NPV does not mean each excluded loan lost money, and unspent capital earns zero by assumption.</p>}
        table={{
          columns: [
            { key: "policy_id", label: "Policy", fmt: (v: PolicyId) => POLICIES[v]?.label ?? v },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "funded_usd", label: "Funded", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "expected_npv_usd", label: "Expected NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "approx_npv_usd", label: "Approx. realised NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "observed_pd", label: "Observed default", fmt: (v: number) => fmtPct(v, 4), num: true, unit: "fraction" },
          ],
          rows: pol,
        }}
        evidence={{
          method: (
            <Formula plain="expected profit is the repaid payoff weighted by survival plus the default payoff weighted by PD, minus the upfront cost; keep a loan when its PD is below its own break-even">
              {"EPᵢ = (1 − pᵢ)·Gᵢ + pᵢ·Bᵢ − Cᵢ\nkeep i  ⇔  EPᵢ > 0  ⇔  pᵢ < pᵢ* = (Gᵢ − Cᵢ)/(Gᵢ − Bᵢ)   (Gᵢ > Bᵢ)"}
            </Formula>
          ),
        }}
      >
        <div className="grid-2" style={{ padding: "4px 8px" }}>
          <Ledger
            title="Expected (model forecast)"
            columns={["Accept all", "Positive EP"]}
            rows={[
              { label: "Loans", values: [fmtInt(all.loans), fmtInt(ep.loans)] },
              { label: "Funded principal", values: [fmtM(all.funded_usd, 2), fmtM(ep.funded_usd, 2)] },
              { label: "Expected NPV", values: [fmtM(all.expected_npv_usd, 4), fmtM(ep.expected_npv_usd, 4)] },
            ]}
          />
          <Ledger
            title="Approximate realised (historical reconstruction)"
            columns={["Accept all", "Positive EP"]}
            diffLabel="Difference"
            rows={[
              { label: "Observed default rate", values: [fmtPct(all.observed_pd, 4), fmtPct(ep.observed_pd, 4)] },
              { label: "Approx. realised NPV", values: [fmtM(all.approx_npv_usd, 4), fmtM(ep.approx_npv_usd, 4)], diff: { text: fmtM(ep.approx_npv_usd - all.approx_npv_usd, 4, true), good: true } },
            ]}
            foot="Same cohort, same cost assumptions. Not realised savings or platform profit."
          />
        </div>
      </ChartFrame>

      <ChartFrame
        id="rq4-error-decomposition"
        title={`The model overstated ${port === "sel" ? "its selected portfolio's" : "the full cohort's"} NPV by ${fmtM(row.total_error_usd, 1)}: about half from default risk, half from payoffs`}
        subtitle={`${COHORT_2015}. Accounting bridge from expected to outcome-conditioned to approximate realised NPV. Realised outcomes are used for diagnosis only.`}
        envelopes={[ed]}
        controls={<Segmented label="Portfolio" value={port} options={[{ value: "sel", label: "Positive expected profit" }, { value: "all", label: "Accept all" }]} onChange={setPort} />}
        side={
          <Ledger
            title="Forecast gap"
            columns={["$M", "Share"]}
            rows={[
              { label: "PD / outcome component", values: [fmtM(row.pd_error_usd, 4), fmtPct(row.pd_share, 1)] },
              { label: "Conditional payoff component", values: [fmtM(row.payoff_error_usd, 4), fmtPct(row.payoff_share, 1)] },
              { label: "Total", values: [fmtM(row.total_error_usd, 4), "100%"] },
            ]}
            foot="Σᵢ (yᵢ − pᵢ)(Gᵢ − Bᵢ) is the PD component; the remainder is payoff error."
          />
        }
        tells={
          <p>
            {port === "sel" ? "Selected portfolio" : "All loans"}: {fmtM(row.expected_usd, 2)} expected → {fmtM(row.outcome_conditioned_usd, 2)} once each loan's actual
            outcome is plugged in → {fmtM(row.approx_npv_usd, 2)} reconstructed.
          </p>
        }
        notProve={<p>This is an accounting identity, not a causal split, and the PD component mixes calibration error with outcome randomness.</p>}
        table={{
          columns: [
            { key: "rate_band", label: "Rate band", fmt: rateLabel },
            { key: "default", label: "Outcome", fmt: (v: number) => (v ? "Defaulted" : "Repaid") },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "estimated_return", label: "Estimated return", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "realized_return", label: "Realised return", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "overestimation_pp", label: "Overestimation", fmt: (v: number) => fmtPP(v, 2), num: true, unit: "pp" },
          ],
          rows: byRate,
        }}
        evidence={{
          method: <Formula plain="expected minus realised equals the PD component plus the payoff component">{"EP − NPV = Σ (yᵢ − pᵢ)(Gᵢ − Bᵢ)  +  (EP_y − NPV)"}</Formula>,
          figures: [{ src: "evidence/fig28_cell55_sources_of_expected_profit_estimation_error.png", caption: "Sources of expected profit estimation error (notebook cell 55)" }],
        }}
      >
        <EChart option={wf} height={300} label={`Waterfall from expected NPV ${fmtM(row.expected_usd, 2)} to approximate realised NPV ${fmtM(row.approx_npv_usd, 2)}.`} />
        <h4 style={{ margin: "8px" }}>Conditional payoff error by rate band and outcome (positive = overestimated)</h4>
        <EChart option={rateOpt} height={260} label="Signed bars of return overestimation in percentage points by rate band, separately for repaid and defaulted loans." />
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.5 frontier */

const FRONTIER_POLICIES: PolicyId[] = ["lc_subgrade", "risk_min", "expected_profit", "expected_return"];

function Frontier({ d }: { d: Bundle }) {
  const { params } = useRoute();
  const [basis] = useParam<"count" | "budget">("basis", "count", ["count", "budget"]);
  const vf = d["rq4.volume_frontier"];
  const cf = d["rq4.capital_frontier"];
  const pts = (basis === "count" ? vf.rows : cf.rows) as FrontierPoint[];
  const xOf = (p: FrontierPoint) => (basis === "count" ? p.retention! : p.budget!);
  const xs = [...new Set(pts.map(xOf))].sort((a, b) => a - b);
  const def = basis === "count" ? (xs.find((x) => near(x, 0.719429)) ?? 0.8) : 0.8;
  const sel = numParam(params.get("pt"), xs, def);
  const [shown, setShown] = useState<string[]>([...FRONTIER_POLICIES]);
  const [showBest, setShowBest] = useState(false);
  const details = (basis === "count" ? vf.detail_at_positive_ep_count : cf.details) as PolicyDetail[];
  const hasDetail = (x: number) => details.some((r) => (basis === "count" ? near(r.retention, x) : near(r.budget!, x)));
  const atSel = FRONTIER_POLICIES.map((pid) => details.find((r) => r.policy_id === pid && (basis === "count" ? near(r.retention, sel) : near(r.budget!, sel)))).filter(Boolean) as PolicyDetail[];
  const best = Object.fromEntries(FRONTIER_POLICIES.map((pid) => [pid, pts.filter((p) => p.policy_id === pid).reduce((a, b) => (b.approx_npv_usd > a.approx_npv_usd ? b : a))]));
  const atSelPts = FRONTIER_POLICIES.map((pid) => pts.find((p) => p.policy_id === pid && near(xOf(p), sel)));

  const opt = {
    grid: grid({ top: 50, bottom: 36 }),
    legend: { top: 0 },
    tooltip: tooltipAxis(
      (ps: any[]) =>
        `<b>${basis === "count" ? "Retention" : "Capital budget"} ${fmtRet(ps[0].value[0])}</b><br/>` +
        ps.map((p) => `${dot(p.color)}${esc(p.seriesName)}: <b>${fmtM(p.value[1] * 1e6, 4)}</b>`).join("<br/>") +
        `<br/><span style="color:#526176">5% funding, 1% upfront, 6-month recovery delay</span>`,
    ),
    xAxis: {
      type: "value",
      min: 0.1,
      max: 1,
      name: basis === "count" ? "Loans retained (equal count across policies)" : "Upper capital budget (share of $3.624B)",
      nameLocation: "middle",
      nameGap: 28,
      axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` },
    },
    yAxis: { type: "value", name: "Approx. realised NPV ($M)", nameLocation: "middle", nameGap: 40 },
    series: FRONTIER_POLICIES.filter((p) => shown.includes(p)).map((pid, i) => ({
      name: POLICIES[pid].label,
      type: "line",
      color: POLICIES[pid].color,
      symbol: POLICIES[pid].symbol,
      symbolSize: 7,
      lineStyle: { type: POLICIES[pid].line, width: 2.2 },
      data: pts
        .filter((p) => p.policy_id === pid)
        .map((p) => [xOf(p), p.approx_npv_usd / 1e6])
        .sort((a, b) => a[0] - b[0]),
      markLine:
        i === 0
          ? {
              silent: true,
              symbol: "none",
              data: [
                { yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { formatter: "no lending = 0", position: "insideStartTop" } },
                { xAxis: sel, lineStyle: { color: COLORS.ink, type: "dashed" }, label: { formatter: fmtRet(sel) } },
              ],
            }
          : undefined,
      markPoint: showBest ? { symbol: "pin", symbolSize: 34, label: { formatter: "best", fontSize: 9 }, data: [{ coord: [xOf(best[pid]), best[pid].approx_npv_usd / 1e6] }] } : undefined,
    })),
  };

  return (
    <Section id="frontier" kicker="9.5" title="The policy frontier">
      <LabBar base="#/profit-lab?s=frontier">
        <Segmented
          label="Comparison basis"
          value={basis}
          options={[
            { value: "count", label: "Equal retained loans" },
            { value: "budget", label: "Common upper capital budget" },
          ]}
          onChange={(v) => replaceParams({ basis: v === "count" ? null : v, pt: null })}
        />
      </LabBar>
      <ChartFrame
        id="rq4-policy-frontier"
        title={basis === "count" ? "Profit rankings win at low volume; risk ranking wins from 50% to 90% of loans" : "Under a common budget ceiling, risk ranking earns most from 50% upward while profit policies stop spending"}
        subtitle={`${COHORT_2015}. ${basis === "count" ? "Grid 10–100% plus the positive-profit volume 203,617 / 283,026 = 71.94%." : "Budget grid 10–100%; greedy knapsack; profit policies skip non-positive EP and may leave capital unused."} Risk = calibrated Contract PD; profit/return = calibrated Independent + sub-grade PD.`}
        envelopes={[basis === "count" ? vf : cf]}
        controls={
          <>
            <label className="ctl">
              <span className="ctl-label">{basis === "count" ? "Retention point" : "Budget point"}</span>
              <select value={String(sel)} onChange={(e) => replaceParams({ pt: e.target.value })}>
                {xs.map((x) => (
                  <option key={x} value={String(x)}>
                    {fmtRet(x)}
                    {hasDetail(x) ? " · full ledger" : ""}
                  </option>
                ))}
              </select>
            </label>
            <SeriesToggles
              label="Policies"
              items={FRONTIER_POLICIES.map((p) => ({ id: p, label: POLICIES[p].label, color: POLICIES[p].color, dashed: POLICIES[p].line === "dashed" }))}
              selected={shown}
              onChange={setShown}
            />
            <label className="chip" style={{ alignSelf: "flex-end" }}>
              <input type="checkbox" checked={showBest} onChange={(e) => setShowBest(e.target.checked)} /> Mark retrospective best points
            </label>
          </>
        }
        onReset={() => {
          replaceParams({ pt: null });
          setShown([...FRONTIER_POLICIES]);
          setShowBest(false);
        }}
        side={
          <div className="stack">
            <Ledger
              title={`Approx. realised NPV at ${fmtRet(sel)}`}
              columns={["NPV"]}
              rows={FRONTIER_POLICIES.map((pid, i) => ({ label: POLICIES[pid].label, values: [fmtM(atSelPts[i]?.approx_npv_usd, 4)] }))}
              foot={basis === "count" ? "Held equal: loan count. Not held equal: capital deployed." : "Held equal: the upper budget only. Deployed capital can differ."}
            />
            {atSel.length ? (
              <Ledger
                title="Full ledger at this point"
                columns={atSel.map((r) => POLICIES[r.policy_id].label.replace(" ranking", "").replace("Risk minimisation", "Risk").replace("Expected ", "E. "))}
                rows={[
                  { label: "Loans", values: atSel.map((r) => fmtInt(r.loans)) },
                  { label: "Capital deployed", values: atSel.map((r) => fmtM(r.capital_deployed_usd, 2)) },
                  ...(basis === "budget"
                    ? [
                        { label: "Utilisation", values: atSel.map((r) => fmtPct(r.utilization, 2)) },
                        { label: "Unused budget", values: atSel.map((r) => fmtM(r.unused_usd, 2)) },
                      ]
                    : []),
                  { label: "Observed default", values: atSel.map((r) => fmtPct(r.observed_pd, 2)) },
                  { label: "Expected NPV", values: atSel.map((r) => fmtM(r.expected_npv_usd, 2)) },
                  { label: "Realised return", values: atSel.map((r) => fmtPct(r.realized_return, 3)) },
                ]}
              />
            ) : (
              <Unavailable title="Only realised NPV was exported at this point">
                Expected NPV, loan counts, capital and default rates exist only at {basis === "count" ? "71.94%" : "60% and 80%"}. Export request <code>rq4_frontier_ledgers</code>.
              </Unavailable>
            )}
          </div>
        }
        tells={
          basis === "count" ? (
            <p>
              At 71.94% retention: risk {fmtM(14820400, 2)}, profit and return {fmtM(7878100, 2)}, LC {fmtM(7049000, 2)}. At 30%, expected return reaches {fmtM(10440100, 2)} vs
              risk {fmtM(5505800, 2)}.
            </p>
          ) : (
            <p>
              At a 60% budget all four deploy about $2,174.58M: risk {fmtM(13101000, 2)}, return {fmtM(10196300, 2)}, profit {fmtM(9432000, 2)}, LC {fmtM(7034900, 2)}. At 80% the
              profit policies deploy only $2,770.48M and leave about $128.96M unused.
            </p>
          )
        }
        notProve={
          <p>
            Risk and profit policies use different PD models, so this is not a pure objective effect. Marked maxima are retrospective best evaluated points, not
            validated optima, and greedy whole-loan portfolios are not proven optimal.
          </p>
        }
        table={{
          columns: [
            { key: "policy_id", label: "Policy", fmt: (v: PolicyId) => POLICIES[v]?.label ?? v },
            { key: basis === "count" ? "retention" : "budget", label: basis === "count" ? "Retention" : "Budget", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "approx_npv_usd", label: "Approx. realised NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
          ],
          rows: pts,
        }}
        evidence={{
          method: (
            <Formula plain="at equal count rank by the policy score; under a budget, solve a 0–1 knapsack greedily by expected profit per dollar">
              {"count:  max Σ aᵢ·scoreᵢ  s.t. Σ aᵢ = K\nbudget: max Σ aᵢ·EPᵢ  s.t. Σ aᵢ·Fᵢ ≤ H  (greedy by EPᵢ/Fᵢ, then fill residual)"}
            </Formula>
          ),
          figures: [
            { src: "evidence/fig29_cell56_fixed_volume_economic_policy_comparison.png", caption: "Fixed-volume economic policy comparison (notebook cell 56)" },
            { src: "evidence/fig30_cell57_capital_profit_frontier.png", caption: "Capital profit frontier (notebook cell 57)" },
          ],
        }}
      >
        <EChart option={opt} height={400} label={`Approximate realised NPV frontier by ${basis === "count" ? "retention" : "capital budget"} for ${shown.length} policies; selected point ${fmtRet(sel)}.`} />
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.6 robust */

const BUDGETS = [0.3, 0.5, 0.7, 0.9];
const APPS = [0.075, 0.1, 0.125, 0.15];

function Robust({ d }: { d: Bundle }) {
  const pw = d["rq4.payoff_window"].rows as any[];
  const windows = [...new Set(pw.map((r) => r.window as string))];
  const [cell, setCell] = useState<[string, number]>([windows[0], 1.0]);
  const cur = pw.find((r) => r.window === cell[0] && near(r.stress, cell[1]))!;
  const base = pw.find((r) => r.window === windows[0] && near(r.stress, 1))!;
  const origRow = (s: number) => pw.find((r) => r.window === windows[0] && near(r.stress, s))!;

  const { params } = useRoute();
  const jo = d["rq4.joint"].rows as JointRow[];
  const jb = numParam(params.get("jb"), BUDGETS, 0.5);
  const ja = numParam(params.get("ja"), APPS, 0.1);
  const [jview, setJview] = useState<"real" | "exp">("real");
  const jc = jointCell(jo, jb, ja)!;
  const hl = jointHighlights(jo);
  const strict = jointCell(jo, 0.3, 0.1)!;
  const maxV = Math.max(...jo.map((r) => (jview === "real" ? r.approx_npv_usd : r.expected_npv_usd)));

  return (
    <Section id="robust" kicker="9.6" title="Robust optimisation: more conservative decisions">
      <ChartFrame
        id="rq4-recalibration-stress"
        title="Stressing PD by 1.2× nearly doubled reconstructed NPV; using more recent payoffs alone did not help"
        subtitle={`${COHORT_2015}. Positive-expected-profit policy under three payoff estimation windows and three PD multipliers.`}
        envelopes={[d["rq4.payoff_window"]]}
        side={
          <Ledger
            title={`${cur.window} · PD ×${cur.stress.toFixed(1)}`}
            columns={["Selected", "Base"]}
            rows={[
              { label: "Loans", values: [fmtInt(cur.loans), fmtInt(base.loans)] },
              { label: "Retention", values: [fmtPct(cur.retention, 2), fmtPct(base.retention, 2)] },
              { label: "Capital", values: [fmtM(cur.capital_deployed_usd, 2), fmtM(base.capital_deployed_usd, 2)] },
              { label: "Expected NPV (selected)", values: [fmtM(cur.selected_expected_usd, 2), fmtM(base.selected_expected_usd, 2)] },
              { label: "Approx. realised NPV", values: [fmtM(cur.approx_npv_usd, 4), fmtM(base.approx_npv_usd, 4)] },
              { label: "Observed default", values: [fmtPct(cur.observed_pd, 2), fmtPct(base.observed_pd, 2)] },
            ]}
          />
        }
        tells={
          <p>
            With the original payoff window, reconstructed NPV goes {fmtM(origRow(1).approx_npv_usd, 2)} → {fmtM(origRow(1.1).approx_npv_usd, 2)} →{" "}
            {fmtM(origRow(1.2).approx_npv_usd, 2)} as stress rises, while retention falls {fmtPct(origRow(1).retention, 2)} → {fmtPct(origRow(1.1).retention, 2)} →{" "}
            {fmtPct(origRow(1.2).retention, 2)}.
          </p>
        }
        notProve={<p>The 2012–2014 window uses lifetime 2014 outcomes that would not exist at 2015 origination, so this grid is a retrospective diagnostic, not a deployable estimator.</p>}
        table={{
          columns: [
            { key: "window", label: "Payoff window" },
            { key: "stress", label: "PD stress", fmt: (v: number) => `×${v.toFixed(1)}`, num: true, unit: "multiplier" },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "retention", label: "Retention", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "selected_expected_usd", label: "Expected NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "approx_npv_usd", label: "Approx. NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "observed_pd", label: "Observed default", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
          ],
          rows: pw,
        }}
      >
        <div className="heat" style={{ gridTemplateColumns: `150px repeat(3, minmax(0, 1fr))`, padding: "4px 8px" }} role="group" aria-label="Payoff window by PD stress; cells show approximate realised NPV">
          <div className="hlab">Window \ PD stress</div>
          {[1, 1.1, 1.2].map((s) => (
            <div key={s} className="hlab">
              ×{s.toFixed(1)}
            </div>
          ))}
          {windows.map((w) => (
            <div key={w} style={{ display: "contents" }}>
              <div className="hlab">{w}</div>
              {[1, 1.1, 1.2].map((s) => {
                const r = pw.find((x) => x.window === w && near(x.stress, s))!;
                const t = Math.min(1, Math.max(0, r.approx_npv_usd / 15e6));
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={cell[0] === w && near(cell[1], s)}
                    onClick={() => setCell([w, s])}
                    style={cellColors([24, 114, 74], 0.12 + 0.6 * t)}
                    aria-label={`${w}, stress ${s}: approximate NPV ${fmtM(r.approx_npv_usd, 2)}`}
                  >
                    {fmtM(r.approx_npv_usd, 2)}
                    <br />
                    <span style={{ fontWeight: 400 }}>{fmtPct(r.retention, 1)} kept</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </ChartFrame>

      <ChartFrame
        id="rq4-joint-optimizer"
        title="The highest joint NPV breaches its own realised risk limit; the best compliant cell earns slightly less"
        subtitle={`${COHORT_2015}. Expected-profit selection with PD × 1.2, an upper capital budget and a mean stressed-PD limit; greedy penalty search.`}
        envelopes={[d["rq4.joint"]]}
        controls={<Segmented label="Cell value" value={jview} options={[{ value: "real", label: "Approx. realised NPV" }, { value: "exp", label: "Expected NPV" }]} onChange={setJview} />}
        side={
          <Ledger
            title={`Budget ${fmtRet(jb)} · limit ${fmtPct(ja, 1)}`}
            columns={["Value"]}
            rows={[
              { label: "Selected penalty", values: [fmtInt(jc.penalty)] },
              { label: "Loans", values: [fmtInt(jc.loans)] },
              { label: "Capital utilisation", values: [fmtPct(jc.utilization, 2)] },
              { label: "Stressed predicted PD", values: [fmtPct(jc.stressed_mean_pd, 3)] },
              { label: "Observed default rate", values: [fmtPct(jc.observed_pd, 3)] },
              { label: "Expected NPV", values: [fmtM(jc.expected_npv_usd, 4)] },
              { label: "Approx. realised NPV", values: [fmtM(jc.approx_npv_usd, 4)] },
              { label: "Realised return", values: [fmtPct(jc.realized_return, 3)] },
              { label: "Realised limit", values: [jc.breach ? <span className="badge breach">✕ breached</span> : <span className="badge ok">✓ met</span>] },
            ]}
            foot="A feasible greedy heuristic, not a globally solved mixed-integer programme. Skipped loans are not reconsidered."
          />
        }
        tells={
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>
              {fmtRet(hl.best.budget)} budget, {fmtPct(hl.best.appetite, 1)} limit: {fmtM(hl.best.approx_npv_usd, 4)}, observed {fmtPct(hl.best.observed_pd, 4)}. Highest evaluated, but a
              realised breach.
            </li>
            <li>
              {fmtRet(hl.bestCompliant.budget)} budget, {fmtPct(hl.bestCompliant.appetite, 1)} limit: {fmtM(hl.bestCompliant.approx_npv_usd, 4)}, observed{" "}
              {fmtPct(hl.bestCompliant.observed_pd, 4)}. Highest among cells that met their own limit.
            </li>
            <li>
              30% budget, 10% limit: {fmtM(strict.approx_npv_usd, 4)}, observed {fmtPct(strict.observed_pd, 4)}. A compliant option at the strict limit.
            </li>
          </ul>
        }
        notProve={<p>Cells with different risk limits are not equivalent choices, none is a validated deployment choice, and a non-binding budget reveals no shadow price in this heuristic.</p>}
        table={{
          columns: [
            { key: "budget", label: "Budget", fmt: fmtRet, num: true, unit: "fraction" },
            { key: "appetite", label: "Limit", fmt: (v: number) => fmtPct(v, 1), num: true, unit: "fraction" },
            { key: "penalty", label: "Penalty", fmt: fmtInt, num: true },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "utilization", label: "Utilisation", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "stressed_mean_pd", label: "Stressed PD", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "observed_pd", label: "Observed", fmt: (v: number) => fmtPct(v, 3), num: true, unit: "fraction" },
            { key: "expected_npv_usd", label: "Expected NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "approx_npv_usd", label: "Approx. NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "breach", label: "Breach", fmt: (v: boolean) => (v ? "yes" : "no") },
          ],
          rows: jo,
          highlight: (r: JointRow) => r === jc,
        }}
        evidence={{
          method: (
            <Formula plain="maximise expected profit with a capital ceiling and an average stressed-PD ceiling, using a penalty on PD above the limit">
              {"max Σ aᵢ·EPᵢ\ns.t. Σ aᵢ·Fᵢ ≤ budget\n     Σ aᵢ·(1.2·pᵢ − τ) ≤ 0"}
            </Formula>
          ),
        }}
      >
        <div className="heat" style={{ gridTemplateColumns: `80px repeat(${APPS.length}, minmax(0, 1fr))`, padding: "4px 8px" }} role="group" aria-label="Capital budget by risk limit; select a cell to update the ledger">
          <div className="hlab">Budget \ limit</div>
          {APPS.map((a) => (
            <div key={a} className="hlab">
              {fmtPct(a, 1)}
            </div>
          ))}
          {BUDGETS.map((b) => (
            <div key={b} style={{ display: "contents" }}>
              <div className="hlab">{fmtRet(b)}</div>
              {APPS.map((a) => {
                const r = jointCell(jo, b, a)!;
                const v = jview === "real" ? r.approx_npv_usd : r.expected_npv_usd;
                const t = Math.max(0, v / maxV);
                const hi = r === hl.best ? "highest" : r === hl.bestCompliant ? "best compliant" : r === strict ? "strict" : null;
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={near(b, jb) && near(a, ja)}
                    onClick={() => replaceParams({ jb: near(b, 0.5) ? null : String(b), ja: near(a, 0.1) ? null : String(a) })}
                    aria-label={`Budget ${fmtRet(b)}, limit ${fmtPct(a, 1)}: ${fmtM(v, 2)}, ${r.breach ? "realised breach" : "limit met"}${hi ? `, ${hi}` : ""}`}
                    style={{
                      ...cellColors([121, 83, 182], 0.1 + 0.6 * t),
                      backgroundImage: r.breach ? "repeating-linear-gradient(135deg, transparent 0 7px, rgba(180,35,56,.30) 7px 9px)" : undefined,
                      boxShadow: hi ? `inset 0 0 0 2px ${COLORS.ink}` : undefined,
                    }}
                  >
                    <span className="breach-mark" aria-hidden="true">
                      {r.breach ? "✕" : "✓"}
                    </span>
                    {fmtM(v, 2)}
                    <br />
                    <span style={{ fontWeight: 400 }}>obs {fmtPct(r.observed_pd, 2)}</span>
                    {hi && <span style={{ display: "block", fontWeight: 600, fontSize: "0.66rem" }}>{hi}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className="small muted" style={{ padding: "4px 8px" }}>
          Hatched cells with ✕ breached their limit in realised defaults; ✓ met it. Colour intensity = the chosen NPV measure. Outlined cells are the three discussed in the text.
        </p>
      </ChartFrame>
    </Section>
  );
}

/* ================================================================== 9.7 sensitivity */

function Sensitivity({ d }: { d: Bundle }) {
  const rows = d["rq4.sensitivity"].rows as SensitivityRow[];
  const scen = [...new Set(rows.map((r) => r.scenario))];
  const [s, setS] = useState("Base");
  const [sort, setSort] = useState<"order" | "profit" | "gap">("order");
  const sum = sensitivitySummary(rows);
  const m = sensitivityScenario(rows, s);
  const npvOf = (x: string, p: PolicyId) => sensitivityScenario(rows, x)[p]!.approx_npv_usd;
  const ordered = sort === "order" ? scen : [...scen].sort((a, b) => (sort === "profit" ? npvOf(b, "expected_profit") - npvOf(a, "expected_profit") : npvOf(b, "expected_profit") - npvOf(b, "risk_min") - (npvOf(a, "expected_profit") - npvOf(a, "risk_min"))));
  const funding = ["Funding 3%", "Base", "Funding 7%", "Funding 9%"].filter((f) => scen.includes(f));
  const fundLabel = funding.map((f) => fmtPct(sensitivityScenario(rows, f).accept_all!.funding_rate, 0));
  const pols: PolicyId[] = ["accept_all", "expected_profit", "risk_min"];
  const adverse = scen.find((x) => /adverse/i.test(x));
  const adv = adverse ? sensitivityScenario(rows, adverse) : null;
  const fundOpt = {
    legend: { top: 0 },
    tooltip: { trigger: "item", formatter: (p: any) => `${esc(p.seriesName)} · funding ${esc(p.name)}: <b>${p.seriesType === "line" ? fmtM(p.value * 1e6, 2) : fmtPct(p.value, 2)}</b>` },
    grid: [grid({ top: 50, left: 8, right: "53%", bottom: 34 }), grid({ top: 50, left: "52%", right: 14, bottom: 34 })],
    xAxis: [
      { type: "category", gridIndex: 0, data: fundLabel, name: "Annual funding / discount rate", nameLocation: "middle", nameGap: 26 },
      { type: "category", gridIndex: 1, data: fundLabel, name: "Annual funding / discount rate", nameLocation: "middle", nameGap: 26 },
    ],
    yAxis: [
      { type: "value", gridIndex: 0, name: "Approx. NPV ($M)", nameLocation: "middle", nameGap: 40 },
      { type: "value", gridIndex: 1, min: 0, max: 1, name: "Share of loans retained", nameLocation: "middle", nameGap: 40, axisLabel: { formatter: (v: number) => `${Math.round(v * 100)}%` } },
    ],
    series: [
      ...pols.map((p, i) => ({
        name: POLICIES[p].label,
        type: "line",
        xAxisIndex: 0,
        yAxisIndex: 0,
        color: POLICIES[p].color,
        lineStyle: { type: POLICIES[p].line },
        symbol: POLICIES[p].symbol === "none" ? "circle" : POLICIES[p].symbol,
        symbolSize: 8,
        data: funding.map((f) => npvOf(f, p) / 1e6),
        markLine: i === 0 ? { silent: true, symbol: "none", data: [{ yAxis: 0, lineStyle: { color: COLORS.ink, type: "solid" }, label: { formatter: "no lending = 0", position: "insideStartTop" } }] } : undefined,
      })),
      ...(["expected_profit", "risk_min"] as PolicyId[]).map((p) => ({
        name: POLICIES[p].label,
        type: "bar",
        xAxisIndex: 1,
        yAxisIndex: 1,
        color: POLICIES[p].color,
        data: funding.map((f) => sensitivityScenario(rows, f)[p]!.retention),
      })),
    ],
  };

  return (
    <Section id="sensitivity" kicker="9.7" title="The scenario stress lab">
      <ChartFrame
        id="rq4-sensitivity"
        title={`Both selection policies beat accept-all in ${sum.bothBeatAll} of ${sum.scenarios} scenarios; profit beats risk in ${sum.profitWins}, risk wins ${sum.riskWins}`}
        subtitle={`${COHORT_2015}. One-at-a-time scenarios plus one combined adverse case, not a factorial grid. Payoffs and approximate values recomputed in each scenario.`}
        envelopes={[d["rq4.sensitivity"]]}
        controls={
          <>
            <label className="ctl">
              <span className="ctl-label">Scenario</span>
              <select value={s} onChange={(e) => setS(e.target.value)}>
                {scen.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Segmented
              label="Sort matrix"
              value={sort}
              options={[
                { value: "order", label: "Report order" },
                { value: "profit", label: "Profit NPV" },
                { value: "gap", label: "Profit − risk" },
              ]}
              onChange={setSort}
            />
          </>
        }
        onReset={() => {
          setS("Base");
          setSort("order");
        }}
        side={
          <Ledger
            title={`${s}: funding ${fmtPct(m.accept_all!.funding_rate, 0)}, cost ${fmtPct(m.accept_all!.upfront_cost, 0)}, delay ${m.accept_all!.recovery_delay_months} mo, PD ×${m.accept_all!.pd_stress.toFixed(1)}`}
            columns={["All", "Profit", "Risk"]}
            rows={[
              { label: "Loans", values: pols.map((p) => fmtInt(m[p]!.loans)) },
              { label: "Retention", values: pols.map((p) => fmtPct(m[p]!.retention, 2)) },
              { label: "Capital", values: pols.map((p) => fmtM(m[p]!.capital_deployed_usd, 1)) },
              { label: "Default rate", values: pols.map((p) => fmtPct(m[p]!.observed_pd, 2)) },
              { label: "Expected NPV", values: pols.map((p) => fmtM(m[p]!.expected_npv_usd, 2)) },
              { label: "Approx. NPV", values: pols.map((p) => <span className={m[p]!.approx_npv_usd >= 0 ? "pos" : "neg"}>{fmtM(m[p]!.approx_npv_usd, 4)}</span>) },
              { label: "vs accept-all", values: pols.map((p) => fmtM(m[p]!.improvement_vs_all_usd, 2, true)) },
            ]}
            foot="Profit vs risk is compared at equal loan count within each scenario, not equal capital. Reducing a deficit is not a profit."
          />
        }
        tells={
          <p>
            Profit selection has positive approximate NPV in {sum.profitPositive} of {sum.scenarios} scenarios and risk selection in {sum.riskPositive}. At 7% and 9% funding every
            policy is negative.
            {adv ? ` The ${adverse} case improves on accept-all by ${fmtM(adv.expected_profit!.improvement_vs_all_usd, 2)} yet still loses ${fmtM(-adv.expected_profit!.approx_npv_usd, 2)}.` : ""}
          </p>
        }
        notProve={<p>The same 2015 cohort is reused, so these are not {sum.scenarios} independent tests. PD stress changes which loans are selected, not observed cash flows.</p>}
        table={{
          columns: [
            { key: "scenario", label: "Scenario" },
            { key: "policy_id", label: "Policy", fmt: (v: PolicyId) => POLICIES[v]?.label ?? v },
            { key: "loans", label: "Loans", fmt: fmtInt, num: true, unit: "count" },
            { key: "capital_deployed_usd", label: "Capital", fmt: (v: number) => fmtM(v, 2), num: true, unit: "USD" },
            { key: "observed_pd", label: "Default", fmt: (v: number) => fmtPct(v, 2), num: true, unit: "fraction" },
            { key: "expected_npv_usd", label: "Expected NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "approx_npv_usd", label: "Approx. NPV", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
            { key: "improvement_vs_all_usd", label: "vs all", fmt: (v: number) => fmtM(v, 4), num: true, unit: "USD" },
          ],
          rows,
        }}
      >
        <div className="table-scroll" role="region" aria-label="Approximate NPV matrix by scenario" tabIndex={0} style={{ margin: "4px 8px 14px" }}>
          <table className="data">
            <thead>
              <tr>
                <th>Scenario</th>
                <th className="num">Accept all</th>
                <th className="num">Expected profit</th>
                <th className="num">Risk min.</th>
                <th>Higher</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((x) => {
                const r = sensitivityScenario(rows, x);
                const pv = r.expected_profit!.approx_npv_usd,
                  rv = r.risk_min!.approx_npv_usd;
                return (
                  <tr key={x} className={x === s ? "sel" : undefined}>
                    <th scope="row" style={{ fontWeight: 500 }}>
                      <button type="button" className="linkbtn" aria-pressed={x === s} onClick={() => setS(x)}>
                        {x}
                      </button>
                    </th>
                    {[r.accept_all!, r.expected_profit!, r.risk_min!].map((c, i) => (
                      <td key={i} className={`num ${c.approx_npv_usd < 0 ? "neg" : "pos"}`}>
                        {fmtM(c.approx_npv_usd, 2)}
                      </td>
                    ))}
                    <td>{pv > rv ? "Profit" : "Risk"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <h4 style={{ margin: "4px 8px" }}>Funding cost: NPV and retention in aligned panels</h4>
        <EChart option={fundOpt} height={300} label="Approximate NPV of three policies by funding rate 3–9%, and the share of loans each selection policy retains." />
      </ChartFrame>
      <Analyst summary="Why can't I pick any combination of assumptions?">
        <p>
          Only these scenarios were recomputed on the historical cohort. Arbitrary combinations would require re-running payoff estimation and policy selection offline.
          To experiment with your own numbers, use the <a href="#/profit-lab?s=rq4-single-loan-calculator">illustrative loan calculator</a>.
        </p>
        <p className="small muted">
          <Term k="npv">NPV</Term> here uses the funding rate as the discount rate; no separate capital charge is subtracted.
        </p>
      </Analyst>
    </Section>
  );
}
