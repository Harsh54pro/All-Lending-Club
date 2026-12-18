import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useRoute } from "./router";
import { EvidenceDrawer, REPO } from "../components/Evidence";
import { ModeToggle } from "../components/ui";

const Overview = lazy(() => import("../pages/Overview"));
const Underwriting = lazy(() => import("../pages/Underwriting"));
const DefaultRisk = lazy(() => import("../pages/DefaultRisk"));
const Models = lazy(() => import("../pages/Models"));
const RiskLab = lazy(() => import("../pages/RiskLab"));
const ProfitLab = lazy(() => import("../pages/ProfitLab"));
const EvidencePage = lazy(() => import("../pages/EvidenceCatalog"));
const Methodology = lazy(() => import("../pages/Methodology"));

export const CHAPTERS = [
  { path: "/", k: "00", t: "Overview", d: "The whole project in one minute", el: Overview, title: "Overview" },
  { path: "/underwriting", k: "RQ1", t: "Underwriting", d: "What explains historical acceptance?", el: Underwriting, title: "RQ1 Underwriting" },
  { path: "/default-risk", k: "RQ2a", t: "Default risk", d: "Cohort, economic evidence, econometrics", el: DefaultRisk, title: "RQ2 Default risk" },
  { path: "/models", k: "RQ2b", t: "Model lab", d: "ML, validation, calibration", el: Models, title: "RQ2 Models" },
  { path: "/risk-lab", k: "RQ3", t: "Risk lab", d: "Portfolios under volume, capital and appetite limits", el: RiskLab, title: "RQ3 Risk lab" },
  { path: "/profit-lab", k: "RQ4", t: "Profit lab", d: "When does risk-taking pay?", el: ProfitLab, title: "RQ4 Profit lab" },
  { path: "/evidence", k: "EV", t: "Evidence", d: "Datasets, figures and coverage", el: EvidencePage, title: "Evidence catalog" },
  { path: "/methodology", k: "M", t: "Methodology", d: "Synthesis, glossary, model cards", el: Methodology, title: "Methodology" },
] as const;

class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error)
      return (
        <div className="callout" role="alert" style={{ marginTop: 30 }}>
          <p>
            <b>This chapter could not be displayed.</b> {this.state.error.message}
          </p>
          <button className="btn" onClick={() => location.reload()}>
            Reload page
          </button>
        </div>
      );
    return this.props.children;
  }
}

function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading chapter" style={{ paddingTop: 34 }}>
      <div className="skeleton" style={{ height: 22, width: 220, marginBottom: 14 }} />
      <div className="skeleton" style={{ height: 44, width: "60%", marginBottom: 24 }} />
      <div className="skeleton" style={{ height: 380 }} />
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const chapter = CHAPTERS.find((c) => c.path === route.path) ?? null;
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setMenu(false);
    document.title = `${chapter ? chapter.title + " · " : ""}The Economics of Lending Decisions`;
  }, [route.path, chapter]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);

  const Page = chapter?.el;
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>
        Skip to content
      </a>
      <header className="topbar">
        <button className="btn menu-btn" aria-expanded={menu} aria-controls="chapter-nav" onClick={() => setMenu((m) => !m)}>
          {menu ? "Close" : "Menu"}
        </button>
        <a className="brand" href="#/">
          <b>The Economics of Lending Decisions</b>
          <span>Lending Club | Credit Risk Research | 2007–2018</span>
        </a>
        <div className="spacer" />
        <ModeToggle />
        <nav className="toplinks" aria-label="Site">
          <a className="hide-xs" href="#/methodology" aria-current={route.path === "/methodology" ? "page" : undefined}>
            Methodology
          </a>
          <a className="hide-sm" href="#/evidence" aria-current={route.path === "/evidence" ? "page" : undefined}>
            Evidence
          </a>
          <a className="hide-sm" href={REPO} target="_blank" rel="noreferrer">
            Repository
          </a>
        </nav>
      </header>
      <div className="layout">
        <nav className={`rail ${menu ? "open" : ""}`} id="chapter-nav" aria-label="Chapters">
          <ol>
            {CHAPTERS.map((c) => (
              <li key={c.path}>
                <a href={`#${c.path}`} aria-current={route.path === c.path ? "page" : undefined}>
                  <span className="k">{c.k}</span>
                  <span className="t">{c.t}</span>
                  <span className="d">{c.d}</span>
                </a>
              </li>
            ))}
          </ol>
          <div className="rail-foot">
            Independent research, not affiliated with Lending Club. Historical, retrospective analysis; not lending advice.
            <br />
            <a href={REPO} target="_blank" rel="noreferrer">
              Source code and reports
            </a>
          </div>
        </nav>
        <main id="main" tabIndex={-1}>
          <ErrorBoundary resetKey={route.path}>
            <Suspense fallback={<PageSkeleton />}>
              {Page ? (
                <Page />
              ) : (
                <div style={{ paddingTop: 40 }}>
                  <h1>Page not found</h1>
                  <p>
                    There is no chapter at <code>{route.path}</code>. <a href="#/">Return to the overview</a>.
                  </p>
                </div>
              )}
            </Suspense>
          </ErrorBoundary>
          <footer className="footer">
            <p>
              Independent research project using the public Lending Club loan data (2007–2018Q4; Kaggle dataset “All Lending Club loan data”,
              CC0). Not affiliated with or endorsed by Lending Club. Results are retrospective and historical: no real-time credit decisions,
              no lending to rejected applicants, no audited returns. Charts are built from aggregated, published notebook outputs; no
              borrower-level records are served by this site.
            </p>
          </footer>
        </main>
      </div>
      <EvidenceDrawer />
    </>
  );
}
