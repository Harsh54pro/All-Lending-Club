import { useId, useState, type ReactNode } from "react";
import { useApp } from "../app/context";
import { INFO_CLASS, INFO_LABEL, MODELS, type InfoSet } from "../data/registry";
import type { ModelId } from "../data/types";
import { GLOSSARY } from "../data/glossary";

/* ---------------------------------------------------------------- controls */

export function Segmented<T extends string | number>(p: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; disabled?: boolean; title?: string }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <span className="ctl-label" id={id}>
        {p.label}
      </span>
      <div className="seg" role="group" aria-labelledby={id}>
        {p.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === p.value}
            disabled={o.disabled}
            title={o.title}
            onClick={() => p.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A slider that can only land on computed scenarios. */
export function SnapSlider(p: { label: string; values: number[]; value: number; onChange: (v: number) => void; fmt: (v: number) => string; note?: string }) {
  const id = useId();
  const idx = Math.max(0, p.values.findIndex((v) => Math.abs(v - p.value) < 1e-9));
  return (
    <div className="ctl snap">
      <label className="ctl-label" htmlFor={id}>
        {p.label}: <span style={{ color: "var(--ink)" }}>{p.fmt(p.values[idx])}</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={p.values.length - 1}
        step={1}
        value={idx}
        aria-valuetext={p.fmt(p.values[idx])}
        onChange={(e) => p.onChange(p.values[Number(e.target.value)])}
      />
      <div className="snap-ticks" aria-hidden="true">
        {p.values.map((v) => (
          <span key={v}>{p.fmt(v).replace("%", "")}</span>
        ))}
      </div>
      <small className="muted">{p.note ?? "Computed scenarios only: the slider snaps to evaluated points."}</small>
    </div>
  );
}

export function Select<T extends string>(p: { label: string; value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="ctl">
      <label className="ctl-label" htmlFor={id}>
        {p.label}
      </label>
      <select id={id} value={p.value} onChange={(e) => p.onChange(e.target.value as T)}>
        {p.options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SeriesToggles(p: {
  label: string;
  items: { id: string; label: string; color: string; dashed?: boolean }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <span className="ctl-label" id={id}>
        {p.label}
      </span>
      <div className="checks" role="group" aria-labelledby={id}>
        {p.items.map((it) => {
          const on = p.selected.includes(it.id);
          return (
            <label className="chip" key={it.id}>
              <input
                type="checkbox"
                checked={on}
                onChange={() => p.onChange(on ? p.selected.filter((x) => x !== it.id) : [...p.selected, it.id])}
              />
              <span className={`sw ${it.dashed ? "dashed" : ""}`} style={{ background: it.color, color: it.color }} aria-hidden="true" />
              {it.label}
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- reading mode */

export function ModeToggle() {
  const { mode, setMode } = useApp();
  return (
    <div className="mode-toggle" role="group" aria-label="Reading mode">
      <button type="button" aria-pressed={mode === "story"} onClick={() => setMode("story")}>
        Story
      </button>
      <button type="button" aria-pressed={mode === "analyst"} onClick={() => setMode("analyst")}>
        Analyst
      </button>
    </div>
  );
}

/** Supporting material: collapsed in Story mode, open in Analyst mode. Always in the DOM. */
export function Analyst({ summary, children }: { summary: string; children: ReactNode }) {
  const { mode } = useApp();
  return (
    <details className="analyst" open={mode === "analyst"} key={mode}>
      <summary>
        {summary}
        <span className="analyst-tag">analyst detail</span>
      </summary>
      <div style={{ marginTop: 8 }}>{children}</div>
    </details>
  );
}

/* ---------------------------------------------------------------- badges */

export function InfoBadge({ info }: { info: InfoSet }) {
  return <span className={`badge ${INFO_CLASS[info]}`}>{INFO_LABEL[info]}</span>;
}

export function ModelName({ id, badge = true }: { id: ModelId; badge?: boolean }) {
  const m = MODELS[id];
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <span aria-hidden="true" style={{ width: 14, height: 3, background: m.color, display: "inline-block", borderRadius: 2, opacity: m.line === "solid" ? 1 : 0.7 }} />
      {m.short}
      {badge && <InfoBadge info={m.info} />}
    </span>
  );
}

export function Illustrative({ text = "Illustrative — not observed data" }: { text?: string }) {
  return <span className="badge illus">{text}</span>;
}

export function CohortBadge({ children }: { children: ReactNode }) {
  return (
    <span className="cohort-badge">
      <span className="sr-only">Cohort: </span>
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- prose blocks */

export function Section(p: { id: string; kicker?: string; title: string; children: ReactNode; intro?: ReactNode }) {
  return (
    <section className="chapter-section" id={p.id} aria-labelledby={`${p.id}-h`}>
      <header>
        {p.kicker && <div className="section-kicker">{p.kicker}</div>}
        <h2 id={`${p.id}-h`}>{p.title}</h2>
        {p.intro}
      </header>
      {p.children}
    </section>
  );
}

export function Takeaways({ items }: { items: ReactNode[] }) {
  return (
    <ol className="takeaways">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ol>
  );
}

export function Synthesis(p: { title: string; children: ReactNode; next?: { href: string; label: string } }) {
  return (
    <aside className="synthesis" aria-label="Chapter synthesis">
      <div className="eyebrow" style={{ color: "#8fd3d5" }}>
        Closing insight
      </div>
      <h2>{p.title}</h2>
      {p.children}
      {p.next && (
        <a className="btn" href={p.next.href}>
          {p.next.label} →
        </a>
      )}
    </aside>
  );
}

export function Unavailable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="unavailable" role="note">
      <b>{title}</b>
      <div style={{ marginTop: 6 }}>{children}</div>
    </div>
  );
}

/** Inline definition: keyboard-focusable, opens on click/tap (never hover-only). */
export function Term({ k, children }: { k: keyof typeof GLOSSARY | string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const def = GLOSSARY[k as keyof typeof GLOSSARY];
  const id = useId();
  if (!def) return <>{children ?? k}</>;
  return (
    <span style={{ position: "relative" }}>
      <button
        type="button"
        className="term"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        style={{ border: 0, background: "none", padding: 0, font: "inherit", color: "inherit", borderBottom: "1px dotted var(--accent)", cursor: "help" }}
      >
        {children ?? def.term}
      </button>
      <span
        id={id}
        role="tooltip"
        hidden={!open}
        style={{ position: "absolute", left: 0, top: "1.6em", zIndex: 30, width: "min(320px, 80vw)", background: "#fff", border: "1px solid var(--line)", borderRadius: 6, padding: "8px 10px", boxShadow: "var(--shadow)", fontSize: "0.84rem", lineHeight: 1.45 }}
      >
        <b>{def.term}.</b> {def.def}
      </span>
    </span>
  );
}

export function Formula({ children, plain }: { children: ReactNode; plain?: ReactNode }) {
  return (
    <div>
      <div className="formula" role="math" aria-label={typeof plain === "string" ? plain : undefined}>
        {children}
      </div>
      {plain && <p className="small muted" style={{ marginTop: 4 }}>In words: {plain}</p>}
    </div>
  );
}

export function KV({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="kv">
      {items.map(([k, v], i) => (
        <div key={i} style={{ display: "contents" }}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
