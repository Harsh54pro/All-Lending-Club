# Verification record

What was checked before publishing the site, how, and what is still open. Results are from the local build on 2026-12-18 unless marked as CI.

## 1. Data reconciliation

`python scripts/validate_web_data.py` checks every exported dataset against numbers quoted in the research reports (the fixtures from brief §12.1), plus units, row counts, nulls and SHA-256 hashes against `manifest.json`.

| Check | Result |
|---|---|
| Fixture, unit, schema and hash checks | **6,880 passed, 0 failed** |
| Export reproducibility (re-run `export_web_data.py`, diff with committed data) | byte-identical |
| Missing sources | D4 econometrics report not in repository; its figures use notebook output (cell 30) and are labelled so |

Key fixtures the site must reproduce, and does (also unit-tested in `web/src/test/scenario.test.ts`):

| Quantity | Report value | Site |
|---|---|---|
| RQ3 80% retention, loans retained | 226,420 | 226,420 |
| Contract vs LC actual defaults at 80% | 26,441 vs 27,008, net 567 | same, computed from counts |
| Paired 95% interval for net fewer defaults | [381, 752] | same |
| Decisions that differ at 80% | 40,748 (20,374 each way) | same |
| Appetite combinations exported | 27 of 75 | 27; other cells disabled |
| RQ4 joint 50% budget / 10% limit | $14.9704M, observed 10.37% (breach) | shown as breach, not compliant |
| RQ4 best compliant joint cell | $14.4752M at 12.5% limit | same |
| Sensitivity: both policies beat accept-all | 12 of 12 | 12 of 12 |
| Funding 7%: all policies | negative NPV | negative |

## 2. Automated tests

| Suite | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | pass |
| Unit tests (Vitest) | `npm test` | **34 passed** (formatters, loan calculator incl. 0% rate and boundary inputs, odds, scenario selectors vs data, registry ↔ manifest ↔ pages, WCAG contrast of heat cells) |
| Production build | `npx vite build` | pass |
| Browser e2e (Playwright, desktop 1440 + mobile 390, served under `/All-Lending-Club/`) | `npx playwright test` | **CI** (first run: 42 passed, 2 failed on 360 px header overflow, since fixed). Not run locally: Playwright browsers are not installed on the authoring machine |

## 3. Manual browser checks on the production build (served under `/All-Lending-Club/`)

- All 11 routes and lab modes render, with no console errors, no `NaN`/`undefined` text and no requests to any third-party host.
- All 49 registered chart ids are present on their pages.
- Deep links (`#/risk-lab?ret=0.5&model=…`) restore state; unsupported values (`ret=0.85`) fall back to a computed grid point rather than interpolating.
- Corrupt JSON and HTTP 500 responses show an error with **Retry** and draw nothing.
- CSV export contains raw canonical units in the header (for example `Retention [fraction]`, `Capital deployed [USD]`).
- **Responsive:** no horizontal page overflow at 360, 375, 768 and 1024 px. Three overflow bugs were found and fixed: grid columns that could not shrink, a long no-wrap badge, and (caught by the CI 360 px test) the header title, which now truncates.
- **Accessibility sweep on every route:** all images have alt text, all inputs have labels, heading levels never skip, one `h1` per page, no duplicate ids, and all text meets WCAG AA contrast. Fixed during QA: kicker grey (4.27 → 5.5:1), heat-cell text colour now computed from the blended background, heading skips on Overview and Risk lab.

## 4. Performance (local, unthrottled desktop; not a throttled mobile run)

| Measure | Value |
|---|---|
| First route (Overview) JS + CSS, gzip | ≈ 315 KB (app 80 KB, ECharts 220 KB, page 5 KB, CSS 6 KB) |
| First route data | 8 JSON files, ≈ 76 KB uncompressed |
| Largest contentful paint | 104 ms |
| Other chapters | lazy-loaded, 5–19 KB gzip each plus their own JSON |

The brief's target (< 500 KB initial, < 2.5 s LCP on throttled mobile) was met for size. **LCP on throttled mobile has not been measured.**

## 5. Known limitations and open items

- Not exported from the notebook, so shown as partial or as the original figure: ROC/PR arrays, 2015 calibration bins, per-loan SHAP, full payoff segments (10 of 72 rows), RQ4 frontier ledgers away from the detail points, the capital objective A frontier, 48 of 75 appetite combinations, and full correlation matrices. See `docs/evidence-manifest.md` § Export requests.
- D4 (econometrics report) is missing from the repository.
- The odds calculator and the single-loan calculator are illustrative and labelled so. They never use or store personal data.

## 6. Deployment

- Live at **https://harsh54pro.github.io/All-Lending-Club/**, deployed by `.github/workflows/deploy.yml` (run 50264008967, commit `c20ae0f`): build, all tests and the live smoke test passed.
- Checked on the live site: all 11 routes and lab modes render; all 49 chart ids present; all 30 evidence figures load; a fresh deep link (`#/profit-lab?s=rq4-joint-optimizer`) opens on the right chart; no console errors and no requests to any other host.
