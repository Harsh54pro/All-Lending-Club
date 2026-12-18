import type { ReactNode } from "react";
import { useScrollTarget } from "../app/router";
import type { Bundle, DataState } from "../data/load";

/** Page-level data gate: skeleton while loading, explicit error with retry, never an empty chart. */
export default function PageGate({ q, children }: { q: DataState<Bundle>; children: (d: Bundle) => ReactNode }) {
  useScrollTarget(q.status === "ready");
  if (q.status === "loading")
    return (
      <div aria-busy="true" style={{ paddingTop: 34 }}>
        <span className="sr-only" role="status">
          Loading chapter data
        </span>
        <div className="skeleton" style={{ height: 24, width: 240, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 48, width: "55%", marginBottom: 26 }} />
        <div className="skeleton" style={{ height: 360, marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 300 }} />
      </div>
    );
  if (q.status === "error")
    return (
      <div className="callout" role="alert" style={{ marginTop: 34 }}>
        <p>
          <b>The data for this chapter could not be loaded.</b> {q.error}. Nothing is drawn rather than showing empty or zero values.
        </p>
        <button className="btn primary" onClick={q.retry}>
          Retry
        </button>
      </div>
    );
  return <>{children(q.data)}</>;
}

export function PageHead(p: { eyebrow: string; title: string; lede: ReactNode; cohort?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="eyebrow">{p.eyebrow}</div>
      <h1>{p.title}</h1>
      <p className="lede">{p.lede}</p>
      {p.cohort && <div style={{ marginTop: 6 }}>{p.cohort}</div>}
      {p.children}
    </div>
  );
}
