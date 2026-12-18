import type { ReactNode } from "react";
import DataTable, { downloadCsv, type TableSpec } from "./DataTable";
import { useApp, type EvidencePayload } from "../app/context";
import type { Envelope } from "../data/types";
import { REPORT_NAMES } from "./Evidence";

interface Props {
  id: string;
  title: string;
  subtitle: ReactNode;
  envelopes: Envelope<any>[];
  children: ReactNode;
  tells: ReactNode;
  notProve: ReactNode;
  table?: TableSpec;
  tableLabel?: string;
  controls?: ReactNode;
  onReset?: () => void;
  badge?: ReactNode;
  evidence?: Omit<EvidencePayload, "chartId" | "title" | "envelopes">;
  empty?: boolean;
  side?: ReactNode;
  status?: string;
}

/**
 * Every research figure: conclusion-led title, cohort subtitle, chart, interpretation and limitation notes,
 * evidence link, accessible data table and CSV download.
 */
export default function ChartFrame(p: Props) {
  const { openEvidence } = useApp();
  const src = p.envelopes.map((e) => e.source);
  const reports = [...new Set(src.map((s) => s.report_id).filter(Boolean))] as string[];
  const cells = [...new Set(src.flatMap((s) => s.notebook_cells))].sort((a, b) => a - b);
  const open = () => openEvidence({ chartId: p.id, title: p.title, envelopes: p.envelopes, ...p.evidence });
  return (
    <figure className="figure" id={p.id} aria-labelledby={`${p.id}-t`} style={{ margin: undefined }}>
      <div className="figure-head">
        <div className="titles">
          <div className="figure-id">
            {p.id}
            {p.badge ? <> &nbsp;{p.badge}</> : null}
          </div>
          <h3 id={`${p.id}-t`}>{p.title}</h3>
          <p className="figure-sub">{p.subtitle}</p>
        </div>
        <div className="figure-tools">
          {p.onReset && (
            <button type="button" className="btn" onClick={p.onReset}>
              Reset
            </button>
          )}
          <button type="button" className="btn" onClick={open} aria-haspopup="dialog">
            Evidence
          </button>
          {p.table && (
            <button type="button" className="btn" onClick={() => downloadCsv(p.table!, p.id)}>
              CSV
            </button>
          )}
        </div>
      </div>
      {p.controls && <div className="figure-controls">{p.controls}</div>}
      {p.status && (
        <div className="sr-only" aria-live="polite">
          {p.status}
        </div>
      )}
      <div className="figure-body">
        {p.empty ? (
          <div className="state">No observations for this selection.</div>
        ) : p.side ? (
          <div className="figure-grid">
            <div>{p.children}</div>
            <div>{p.side}</div>
          </div>
        ) : (
          p.children
        )}
      </div>
      <div className="figure-notes">
        <div className="note">
          <b>What this tells us</b>
          <div>{p.tells}</div>
        </div>
        <div className="note limit">
          <b>What it does not prove</b>
          <div>{p.notProve}</div>
        </div>
      </div>
      {p.table && (
        <details className="table-details">
          <summary>Data table ({p.table.rows.length} rows)</summary>
          <DataTable spec={p.table} label={p.tableLabel ?? `${p.title}: data table`} />
        </details>
      )}
      <figcaption className="figure-foot">
        <span className="src">
          Source:{" "}
          {reports.length ? reports.map((r) => `${r} ${REPORT_NAMES[r] ?? ""}`).join("; ") : "derived from the datasets listed"}
          {cells.length ? ` · notebook cell${cells.length > 1 ? "s" : ""} ${cells.join(", ")}` : ""} · {p.envelopes[0]?.cohort.label}
        </span>
        <button type="button" className="btn" onClick={open}>
          Open evidence
        </button>
      </figcaption>
    </figure>
  );
}
