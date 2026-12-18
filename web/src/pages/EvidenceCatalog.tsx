import { useMemo, useState } from "react";
import { useManifest } from "../data/load";
import { PageHead } from "../components/PageGate";
import { Section, Segmented } from "../components/ui";
import { CHARTS, COVERAGE_LABEL, FIGURES, REPORTS, type Coverage } from "../data/charts";
import { REPO } from "../components/Evidence";
import { fmtInt } from "../data/format";
import { useScrollTarget } from "../app/router";

const COVER_CLASS: Record<Coverage, string> = { interactive: "ok", partial: "partial", figure_only: "breach", illustrative: "illus" };
const ROUTE_LABEL: Record<string, string> = { underwriting: "RQ1 Underwriting", "default-risk": "RQ2 Default risk", models: "RQ2 Models", "risk-lab": "RQ3 Risk lab", "profit-lab": "RQ4 Profit lab" };
const SECTION_LABEL: Record<string, string> = {
  "01_rq1_underwriting": "RQ1 underwriting",
  "02_rq2_exploratory": "RQ2 exploratory",
  "03_rq2_modelling": "RQ2 modelling",
  "04_rq3_default_min": "RQ3 default minimisation",
  "05_rq4_profit": "RQ4 profit",
};

export default function EvidenceCatalog() {
  const m = useManifest();
  useScrollTarget(m.status === "ready");
  const [filter, setFilter] = useState<"all" | Coverage>("all");
  const charts = useMemo(() => CHARTS.filter((c) => filter === "all" || c.coverage === filter), [filter]);
  const counts = useMemo(() => {
    const o: Record<string, number> = {};
    CHARTS.forEach((c) => (o[c.coverage] = (o[c.coverage] ?? 0) + 1));
    return o;
  }, []);

  return (
    <>
      <PageHead
        eyebrow="Evidence catalog"
        title="Every chart, every dataset, and what was not exported"
        lede={
          <>
            Each figure on this site is drawn from a versioned JSON dataset exported from the notebook's printed tables, with a hash recorded in the manifest. Where the notebook
            did not export the data a figure needs, the site shows the original static image or an explicit “not exported” state instead of estimating values.
          </>
        }
      />

      <Section id="charts" kicker="Coverage" title={`${CHARTS.length} interactive figures`}>
        <div className="grid-3" style={{ marginBottom: 14 }}>
          {(Object.keys(COVERAGE_LABEL) as Coverage[]).map((c) => (
            <div key={c} className="metric">
              <div className="v">{counts[c] ?? 0}</div>
              <div className="l">
                <span className={`badge ${COVER_CLASS[c]}`}>{COVERAGE_LABEL[c]}</span>
              </div>
            </div>
          ))}
        </div>
        <Segmented
          label="Show"
          value={filter}
          options={[{ value: "all" as const, label: "All" }, ...(Object.keys(COVERAGE_LABEL) as Coverage[]).map((c) => ({ value: c, label: COVERAGE_LABEL[c] }))]}
          onChange={setFilter}
        />
        <div className="table-scroll" role="region" aria-label="Chart registry" tabIndex={0} style={{ marginTop: 12 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Figure</th>
                <th>Chapter</th>
                <th>Coverage</th>
                <th>Datasets</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {charts.map((c) => (
                <tr key={c.id}>
                  <th scope="row" style={{ fontWeight: 500 }}>
                    <a href={`#/${c.route}${c.route.includes("?") ? "&" : "?"}s=${c.id}`}>{c.title}</a>
                    <div className="small muted">
                      <code>{c.id}</code>
                    </div>
                  </th>
                  <td>{ROUTE_LABEL[c.route.split("?")[0]]}</td>
                  <td>
                    <span className={`badge ${COVER_CLASS[c.coverage]}`}>{COVERAGE_LABEL[c.coverage]}</span>
                  </td>
                  <td className="small">{c.datasets.length ? c.datasets.map((x) => <code key={x} style={{ display: "block" }}>{x}</code>) : "none (synthetic)"}</td>
                  <td className="small">{c.note ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="datasets" kicker="Manifest" title="Exported datasets">
        {m.status === "loading" && <div className="skeleton" style={{ height: 200 }} aria-busy="true" />}
        {m.status === "error" && (
          <div className="callout" role="alert">
            The manifest could not be loaded: {m.error}.{" "}
            <button className="btn" onClick={m.retry}>
              Retry
            </button>
          </div>
        )}
        {m.status === "ready" && (
          <>
            <p className="small muted">
              {m.data.datasets.length} datasets · schema version {m.data.schema_version}. Hashes are the first 16 hex characters of SHA-256 of each file, checked by{" "}
              <code>scripts/validate_web_data.py</code> before every build. <a href="data/manifest.json">Download manifest.json</a>
            </p>
            <div className="table-scroll" role="region" aria-label="Dataset manifest" tabIndex={0}>
              <table className="data">
                <thead>
                  <tr>
                    <th>Dataset</th>
                    <th>Source</th>
                    <th className="num">Rows</th>
                    <th>Evidence type</th>
                    <th>SHA-256 (16)</th>
                    <th>File</th>
                  </tr>
                </thead>
                <tbody>
                  {m.data.datasets.map((x) => (
                    <tr key={x.dataset_id}>
                      <th scope="row" style={{ fontWeight: 500 }}>
                        <code>{x.dataset_id}</code>
                        <div className="small muted">{x.title}</div>
                      </th>
                      <td className="small">
                        {x.report_id ?? "registry"}
                        {x.section ? ` §${x.section}` : ""}
                        {x.notebook_cells.length ? ` · cells ${x.notebook_cells.join(", ")}` : ""}
                      </td>
                      <td className="num">{fmtInt(x.rows)}</td>
                      <td className="small">{x.evidence_type.replace(/_/g, " ")}</td>
                      <td>
                        <code className="small">{x.sha256}</code>
                      </td>
                      <td>
                        <a href={`data/${x.path}`} download>
                          JSON
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>

      <Section id="gaps" kicker="Known gaps" title="Missing sources and export requests">
        {m.status === "ready" && (
          <>
            {m.data.missing_sources.map((s) => (
              <div key={s} className="callout">
                {s}
              </div>
            ))}
            <p>These figures would become fully interactive if the notebook exported the following. Until then they are shown as partial or as the original image.</p>
            <div className="table-scroll" role="region" aria-label="Export requests" tabIndex={0}>
              <table className="data">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Needed input</th>
                    <th>Task</th>
                    <th>For</th>
                  </tr>
                </thead>
                <tbody>
                  {m.data.export_requests.map((r) => (
                    <tr key={r.id}>
                      <th scope="row">
                        <code>{r.id}</code>
                      </th>
                      <td className="small">{r.needs}</td>
                      <td className="small">{r.task}</td>
                      <td className="small">{r.for.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>

      <Section id="reports" kicker="Sources" title="Research reports and notebook">
        <ul className="plain-list">
          {REPORTS.map((r) => (
            <li key={r.id}>
              <b>{r.id}</b>{" "}
              {r.file ? (
                <a href={`${REPO}/blob/main/${r.file}`} rel="noopener" target="_blank">
                  {r.title}
                </a>
              ) : (
                <span className="warn">{r.title}</span>
              )}
            </li>
          ))}
          <li>
            <b>NB</b>{" "}
            <a href={`${REPO}/blob/main/notebooks/all-lending-club-reboot.ipynb`} rel="noopener" target="_blank">
              Full notebook (all-lending-club-reboot.ipynb)
            </a>
          </li>
        </ul>
      </Section>

      <Section id="figures" kicker="Static" title={`${FIGURES.length} original notebook figures`}>
        <p className="small muted">Read-only images exactly as the notebook produced them, kept for audit. Interactive charts above are rebuilt from exported tables, not traced from these images.</p>
        <div className="gallery">
          {FIGURES.map((f) => (
            <figure key={f.file} className="card" style={{ margin: 0, boxShadow: "none" }}>
              <a href={`evidence/${f.file}`} target="_blank" rel="noopener">
                <img src={`evidence/${f.file}`} alt={`Notebook figure: ${f.title}`} loading="lazy" style={{ width: "100%", height: 160, objectFit: "contain", background: "#fff" }} />
              </a>
              <figcaption className="small">
                <b>{f.title}</b>
                <div className="muted">
                  {SECTION_LABEL[f.section] ?? f.section} · cell {f.cell}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </>
  );
}
