import { useData, type Bundle } from "../data/load";
import PageGate, { PageHead } from "../components/PageGate";
import { Analyst, Formula, Section } from "../components/ui";
import { GLOSSARY } from "../data/glossary";
import { REPO } from "../components/Evidence";
import { fmtInt, fmtM, fmtNum, fmtPct, fmtSigned } from "../data/format";
import { MODELS } from "../data/registry";
import type { ModelId, PairedRow, SensitivityRow } from "../data/types";
import { sensitivitySummary } from "../labs/scenario";

export default function Methodology() {
  const q = useData("rq1.data_scope", "rq2.cohort", "rq2.final_2015", "rq3.paired", "rq4.break_even", "rq4.sensitivity", "rq4.error_decomposition");
  return <PageGate q={q}>{(d) => <Inner d={d} />}</PageGate>;
}

const CHECKLIST: { done: boolean | null; text: string }[] = [
  { done: true, text: "Out-of-time evaluation: train 2007–2013, tune 2014, test once on 2015." },
  { done: true, text: "Only mature vintages used, so still-repaying loans are not counted as good." },
  { done: true, text: "Post-origination fields (payments, recoveries) excluded from PD features." },
  { done: true, text: "Calibration chosen on validation data and its 2015 failure reported, not hidden." },
  { done: true, text: "Paired, multiplicity-adjusted comparison against the platform's own sub-grade." },
  { done: false, text: "Reject inference: rejected applicants have no outcomes, so every result is conditional on past approval." },
  { done: false, text: "Fairness and disparate-impact testing across protected groups." },
  { done: false, text: "Monthly cash flows; NPV uses evenly spread receipts and snapshot recovery fields." },
  { done: false, text: "Validation across several test years and macro conditions; 2015 is a single cohort." },
  { done: false, text: "Monitoring, drift alerts, governance sign-off and regulatory model documentation." },
  { done: null, text: "Profit policies and risk policies use different PD models, so policy comparisons are not pure objective effects." },
];

function Inner({ d }: { d: Bundle }) {
  const raw = (d["rq1.data_scope"].rows as any[]).reduce((s, r) => s + r.records, 0);
  const mature = (d["rq2.cohort"].rows as any[]).find((r) => r.population === "Mature Known Outcomes");
  const fin = d["rq2.final_2015"].rows as any[];
  const best = fin.reduce((a, b) => (b.roc_auc > a.roc_auc ? b : a));
  const lc = fin.find((r) => r.model_id === "lc_subgrade");
  const p80 = (d["rq3.paired"].rows as PairedRow[]).find((r) => r.model_id === "contract_lgb_cal" && Math.abs(r.retention - 0.8) < 1e-9)!;
  const pol = (d["rq4.break_even"] as any).policy as any[];
  const all = pol.find((p) => p.policy_id === "accept_all");
  const ep = pol.find((p) => p.policy_id === "expected_profit");
  const sens = d["rq4.sensitivity"].rows as SensitivityRow[];
  const sum = sensitivitySummary(sens);
  const err = (d["rq4.error_decomposition"].rows as any[]).find((r) => r.portfolio !== "Accept All");

  return (
    <>
      <PageHead
        eyebrow="Methodology"
        title="What this research shows, how it was done, and where it stops"
        lede={
          <>
            A retrospective study of {fmtInt(raw)} public Lending Club records (2007–2018): who received loans, which loans defaulted, and what those patterns mean for
            hypothetical portfolio decisions. Everything is historical and descriptive of one platform; nothing here is a live credit decision.
          </>
        }
      />

      <Section id="synthesis" kicker="Synthesis" title="Four questions, four answers">
        <div className="grid-2">
          <article className="card">
            <h3>RQ1 · Who got a loan?</h3>
            <p>
              Issued loans sit inside visible boundaries (a FICO floor near 660, rising amount ceilings). The rejected file is too different and too thin to reconstruct the
              underwriting rule. <a href="#/underwriting">Read the chapter</a>
            </p>
          </article>
          <article className="card">
            <h3>RQ2 · Which loans defaulted?</h3>
            <p>
              On {fmtInt(mature.total)} mature loans the default rate is {fmtPct(mature.observed_pd, 2)}. The best 2015 AUC is {fmtNum(best.roc_auc, 4)} ({MODELS[best.model_id as ModelId].short})
              vs {fmtNum(lc.roc_auc, 4)} for LC's sub-grade, and every model underpredicts 2015 default. <a href="#/models">Read the chapter</a>
            </p>
          </article>
          <article className="card">
            <h3>RQ3 · Does a better ranking change the portfolio?</h3>
            <p>
              At 80% retention the Contract-aware model keeps {fmtSigned(p80.net_fewer_defaults)} fewer historical defaults than LC (95% interval [{fmtInt(p80.ci_lower)},{" "}
              {fmtInt(p80.ci_upper)}]). The objective and constraint matter as much as the model. <a href="#/risk-lab">Open the Risk lab</a>
            </p>
          </article>
          <article className="card">
            <h3>RQ4 · Does it pay?</h3>
            <p>
              Keeping positive-expected-profit loans improves reconstructed NPV by {fmtM(ep.approx_npv_usd - all.approx_npv_usd, 2)} over accepting all, but the model expected{" "}
              {fmtM(ep.expected_npv_usd, 1)} and {fmtM(ep.approx_npv_usd, 2)} was reconstructed. Both selection policies beat accept-all in {sum.bothBeatAll} of {sum.scenarios}{" "}
              scenarios. <a href="#/profit-lab">Open the Profit lab</a>
            </p>
          </article>
        </div>
      </Section>

      <Section id="design" kicker="Design" title="Research design">
        <ul>
          <li>
            <b>Data.</b> Kaggle “All Lending Club loan data” (accepted and rejected files, 2007–2018Q4). Records are not unique applicants; the two files cannot be joined.
          </li>
          <li>
            <b>Outcome.</b> Default = charged off or default status. Only mature vintages are scored: 36-month loans issued through 2015 and 60-month loans through 2013.
          </li>
          <li>
            <b>Split.</b> Train 2007–2013, validation 2014 (tuning and calibration), test 2015 (scored once). Decision labs use the frozen 2015 scores of five models.
          </li>
          <li>
            <b>Economics.</b> Whole-loan investor view: funded principal out, recorded payments and net recoveries in, 5% annual discount, 1% upfront cost, 6-month recovery delay.
          </li>
        </ul>
        <Formula plain="expected profit of a loan, and its break-even probability of default">{"EP = (1 − p)·G + p·B − C        p* = (G − C)/(G − B)"}</Formula>
        <Analyst summary="Forecast audit of the profit model">
          <p>
            For the positive-expected-profit portfolio the model overstated NPV by {fmtM(err.total_error_usd, 2)}: {fmtPct(err.pd_share, 1)} from default risk and{" "}
            {fmtPct(err.payoff_share, 1)} from conditional payoffs. See <a href="#/profit-lab?s=rq4-error-decomposition">the decomposition</a>.
          </p>
        </Analyst>
      </Section>

      <Section id="checklist" kicker="Readiness" title="What a production credit model would still need">
        <ul className="checklist">
          {CHECKLIST.map((c, i) => (
            <li key={i}>
              <span className={`mark ${c.done === true ? "pos" : c.done === false ? "neg" : "warn"}`} aria-label={c.done === true ? "done in this research" : c.done === false ? "not done" : "caveat"}>
                {c.done === true ? "✓" : c.done === false ? "✕" : "!"}
              </span>
              <span>{c.text}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="limitations" kicker="Limits" title="Limitations and claims this site does not make">
        <ul>
          <li>Excluded historical defaults are not “defaults prevented”: the loans were issued and their outcomes are known only because they were.</li>
          <li>Approximate NPV is a reconstruction from snapshot fields, not realised profit, and is not Lending Club's platform revenue.</li>
          <li>Expected NPV is a model forecast; it was never realised.</li>
          <li>Greedy portfolio selections are feasible heuristics, not proven optima. “Best” points are retrospective.</li>
          <li>A cell that meets its risk limit on predictions may breach it in realised defaults; breaches are marked, never relabelled as compliant.</li>
          <li>Several notebook tables were not exported (ROC/PR arrays, full payoff segments, frontier ledgers). The site shows them as unavailable rather than estimating them. See the <a href="#/evidence">Evidence catalog</a>.</li>
          <li>The econometrics report (D4) is not in the repository; those figures come straight from notebook output.</li>
        </ul>
      </Section>

      <Section id="reproduce" kicker="Reproducibility" title="Rebuild the site data">
        <p>The site reads only static JSON generated from the notebook's exported tables. Every build validates the data against the research fixtures first.</p>
        <pre className="cmd">
          {`python scripts/export_web_data.py --tables results/tables --reports reports --out web/public/data
python scripts/validate_web_data.py web/public/data
cd web && npm ci && npm test && npm run build`}
        </pre>
        <p className="small muted">
          Source: <a href={REPO}>{REPO.replace("https://", "")}</a>. No server, login, API key or tracking is used; inputs typed into calculators stay in the browser.
        </p>
      </Section>

      <Section id="glossary" kicker="Glossary" title="Terms used on this site">
        <dl className="glossary-list">
          {Object.entries(GLOSSARY).map(([k, g]) => (
            <div key={k} id={`g-${k}`} className="card" style={{ boxShadow: "none" }}>
              <dt>{g.term}</dt>
              <dd>
                {g.def}
                {"formula" in g && g.formula ? (
                  <>
                    <br />
                    <code>{g.formula as string}</code>
                  </>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="licence" kicker="Licence" title="Data licence and independence">
        <p>
          Data: “All Lending Club loan data” on Kaggle, released under CC0 1.0 (public domain). This site and its analysis are independent research, not affiliated with or
          endorsed by Lending Club. No personal identifiers, free-text descriptions, employer titles, ZIP codes or individual loan records are published here; every dataset
          is an aggregate.
        </p>
      </Section>
    </>
  );
}
