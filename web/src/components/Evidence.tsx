import { useEffect, useRef } from "react";
import { useApp } from "../app/context";
import { datasetPath, dataUrl, assetUrl } from "../data/load";

export const REPO = "https://github.com/Harsh54pro/All-Lending-Club";

export const REPORT_NAMES: Record<string, string> = {
  D0: "Initial data audit",
  D1: "RQ1 underwriting findings",
  D2: "RQ1 final",
  D3: "RQ2 exploratory findings",
  D4: "RQ2 econometrics (report not in repository)",
  D5: "RQ2 machine learning",
  D6: "RQ3 default minimisation",
  D7: "RQ4 profit maximisation",
};

const EV_LABEL: Record<string, string> = {
  reported_output: "Reported output",
  exported_from_notebook: "Exported from notebook output",
  derived_exact: "Derived (exact)",
  derived_rounded: "Derived (from rounded values)",
  illustrative: "Illustrative",
  unavailable: "Unavailable",
};

/** Right-hand drawer: original section, cells, dataset, precision, cohort and limitations for one figure. */
export function EvidenceDrawer() {
  const { evidence, closeEvidence } = useApp();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (!evidence) return;
    returnTo.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEvidence();
      if (e.key === "Tab") {
        const root = document.getElementById("evidence-drawer");
        if (!root) return;
        const f = root.querySelectorAll<HTMLElement>('a[href], button, summary, [tabindex="0"]');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      (returnTo.current as HTMLElement | null)?.focus?.();
    };
  }, [evidence, closeEvidence]);

  if (!evidence) return null;
  return (
    <>
      <div className="drawer-backdrop" onClick={closeEvidence} />
      <aside className="drawer" id="evidence-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header>
          <div style={{ flex: 1 }}>
            <div className="figure-id">{evidence.chartId}</div>
            <h2 id="drawer-title">{evidence.title}</h2>
          </div>
          <button ref={closeRef} className="btn" onClick={closeEvidence} aria-label="Close evidence panel">
            Close
          </button>
        </header>
        <div className="body">
          {evidence.method && (
            <>
              <h3>Method</h3>
              <div>{evidence.method}</div>
            </>
          )}
          {evidence.envelopes.map((e) => (
            <section key={e.dataset_id}>
              <h3>{e.title}</h3>
              <dl>
                <dt>Dataset</dt>
                <dd>
                  <code>{e.dataset_id}</code> ·{" "}
                  <a href={dataUrl(datasetPath(e.dataset_id))} download>
                    download JSON
                  </a>
                </dd>
                <dt>Cohort</dt>
                <dd>
                  {e.cohort.label}
                  {typeof e.cohort.population_count === "number" ? ` · n=${e.cohort.population_count.toLocaleString("en-US")}` : ""}
                  {e.cohort.scope ? ` · ${e.cohort.scope}` : ""}
                </dd>
                <dt>Report</dt>
                <dd>
                  {e.source.report_id ? (
                    e.source.report_url ? (
                      <a href={e.source.report_url} target="_blank" rel="noreferrer">
                        {e.source.report_id} {REPORT_NAMES[e.source.report_id]}
                        {e.source.section ? ` §${e.source.section}` : ""}
                      </a>
                    ) : (
                      <span className="warn">
                        {e.source.report_id}: {e.source.report_file} is cited by the project but is not in the repository; values come
                        directly from the notebook output.
                      </span>
                    )
                  ) : (
                    "None (registry)"
                  )}
                </dd>
                <dt>Notebook</dt>
                <dd>
                  {e.source.notebook_cells.length ? (
                    <a href={e.source.notebook_url} target="_blank" rel="noreferrer">
                      cell{e.source.notebook_cells.length > 1 ? "s" : ""} {e.source.notebook_cells.join(", ")} (0-based index)
                    </a>
                  ) : (
                    "N/A"
                  )}
                </dd>
                <dt>Evidence type</dt>
                <dd>{EV_LABEL[e.source.evidence_type] ?? e.source.evidence_type}</dd>
                {e.source.precision_note && (
                  <>
                    <dt>Precision / notes</dt>
                    <dd>{e.source.precision_note}</dd>
                  </>
                )}
                <dt>Units</dt>
                <dd>
                  {Object.entries(e.units).length
                    ? Object.entries(e.units)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join("; ")
                    : "N/A"}
                </dd>
              </dl>
            </section>
          ))}
          {evidence.limitations && (
            <>
              <h3>Limitations</h3>
              <div>{evidence.limitations}</div>
            </>
          )}
          {evidence.figures?.map((f) => (
            <figure className="figure-img" key={f.src} style={{ margin: "14px 0" }}>
              <img src={assetUrl(f.src)} alt={f.caption} loading="lazy" />
              <figcaption>Original notebook figure (supporting evidence, static): {f.caption}</figcaption>
            </figure>
          ))}
          {evidence.extra}
        </div>
      </aside>
    </>
  );
}
