import type { ReactNode } from "react";

export interface LedgerRow {
  label: ReactNode;
  values: ReactNode[];
  diff?: { text: ReactNode; good?: boolean | null };
}

/** Side-by-side comparison with units and an explicit statement of what is held equal. */
export default function Ledger(p: { title: ReactNode; columns: ReactNode[]; rows: LedgerRow[]; diffLabel?: ReactNode; foot?: ReactNode }) {
  const hasDiff = p.rows.some((r) => r.diff);
  return (
    <div className="ledger">
      <h4>{p.title}</h4>
      <table>
        <thead>
          <tr>
            <th scope="col">Quantity</th>
            {p.columns.map((c, i) => (
              <th scope="col" key={i}>
                {c}
              </th>
            ))}
            {hasDiff && <th scope="col">{p.diffLabel ?? "Difference"}</th>}
          </tr>
        </thead>
        <tbody>
          {p.rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">{r.label}</th>
              {r.values.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
              {hasDiff && <td className={r.diff?.good === true ? "diff-good" : r.diff?.good === false ? "diff-bad" : undefined}>{r.diff?.text ?? ""}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {p.foot && <div className="foot">{p.foot}</div>}
    </div>
  );
}
