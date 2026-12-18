import type { ReactNode } from "react";

export interface Column<R = any> {
  key: string;
  label: string;
  /** Display formatter. CSV always exports the raw canonical value. */
  fmt?: (v: any, row: R) => ReactNode;
  num?: boolean;
  /** Unit for the CSV header, e.g. "fraction" or "USD". */
  unit?: string;
  raw?: (row: R) => unknown;
}

export interface TableSpec<R = any> {
  columns: Column<R>[];
  rows: R[];
  caption?: string;
  highlight?: (row: R) => boolean;
}

export function toCsv(spec: TableSpec): string {
  const q = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = spec.columns.map((c) => q(c.unit ? `${c.label} [${c.unit}]` : c.label)).join(",");
  const body = spec.rows.map((r: any) => spec.columns.map((c) => q(c.raw ? c.raw(r) : r[c.key])).join(","));
  return [head, ...body].join("\n") + "\n";
}

export function downloadCsv(spec: TableSpec, name: string) {
  const blob = new Blob([toCsv(spec)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DataTable({ spec, label }: { spec: TableSpec; label: string }) {
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="data">
        {spec.caption && <caption>{spec.caption}</caption>}
        <thead>
          <tr>
            {spec.columns.map((c) => (
              <th key={c.key} scope="col" className={c.num ? "num" : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((r: any, i) => (
            <tr key={i} className={spec.highlight?.(r) ? "sel" : undefined}>
              {spec.columns.map((c, j) => {
                const v = r[c.key];
                const out = c.fmt ? c.fmt(v, r) : v === null || v === undefined ? "N/A" : String(v);
                return j === 0 ? (
                  <th key={c.key} scope="row" className={c.num ? "num" : undefined} style={{ fontWeight: 500 }}>
                    {out}
                  </th>
                ) : (
                  <td key={c.key} className={c.num ? "num" : undefined}>
                    {out}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
