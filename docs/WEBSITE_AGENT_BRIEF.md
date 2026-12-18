# Build brief: Lending Club — The Economics of Lending Decisions

**Audience:** AI coding/design agents working in the project repository  
**Deliverable:** A polished, public, interactive research website and reproducible static-data pipeline, deployed through GitHub Pages.  
**Project:** Lending Club credit-risk research, RQ1–RQ4; all 48 notebook cells completed.  
**Site subtitle:** From underwriting patterns to credit risk, capital allocation and expected profitability.  
**Priority:** Scientific fidelity, interactive exploration, outstanding visual design, and effortless navigation. The site must be useful without opening a notebook or downloading a dataset.

---

## 1. The mission (read this before writing code)

Build an interactive research publication, not a generic business dashboard, a slide deck pasted into HTML, or a collection of notebook screenshots. Tell the story of a lending decision from application screening to ultimate economic value. A visitor should understand what was learned, why it matters, how it was measured, and where it stops being reliable.

The site should answer four questions in sequence:

| Chapter | Research question | Main experience |
|---|---|---|
| RQ1 — Underwriting | What explains historical acceptance and rejection? | Explore historical eligibility boundaries, observed selection patterns and data quality traps. |
| RQ2 — Default risk | What predicts default, and does ML improve on historical underwriting information? | Follow cohort construction, economic evidence, regression, ML, explainability, calibration and stability. |
| RQ3 — Portfolio selection | How can credit risk be reduced while maintaining lending volume or capital? | Build hypothetical portfolios and compare risk, volume, principal exposure and uncertainty. |
| RQ4 — Economics | When does risk-taking actually pay? | Explore cash flows, borrower-specific break-even PD, alternative profit policies, constraints and stress scenarios. |

A risk analyst should be able to audit the evidence in depth. A hiring manager should understand the research in 60 seconds. A curious nontechnical visitor should be able to explore the trade-offs without knowing Python or logistic regression.

**Central narrative:** Prediction is not a lending decision. An accurate ranking can still be poorly calibrated; a low-default portfolio can still be unprofitable; an optimizer can maximize the wrong estimated objective. The project is about connecting these distinctions with real historical data.

### Non-negotiable outcomes

- Every main result must have an accessible interactive visual, an explanation, a sample/cohort definition and a source reference. Supporting results can live in an expandable technical drawer or the evidence catalog rather than being forced into the main narrative.
- Build real charts, tables, controls and calculations. Do not substitute images for interactive charts. Original plots may be shown only as clearly marked supporting evidence if underlying chart data are unavailable.
- Render both favorable and unfavorable findings. Do not turn the project into an advertisement for ML. In particular, independent ML loses to the sub-grade benchmark in 2015; profit-based selection does not always beat risk-based selection; all models underpredict aggregate 2015 default risk.
- Treat the eight Markdown reports and actual saved notebook outputs as the source of truth. Never fabricate datapoints, model scores, raw borrower records, p-values, charts or missing simulation results.
- The browser must not need to load the 27.65-million-row rejected data or the full accepted data. No login, server, notebook, paid service, API key or GPU should be needed by a site visitor.
- This is a historical research demonstration, not a real-time underwriting service, live lender recommendation, audited investment return or application approval system.

## 2. Evidence inventory and agent workflow

### 2.1 Required inputs

Find these files in the repository or provided materials before implementing the website. Preserve the original reports and notebooks. Do not overwrite research results to fit the UI.

| ID | File | Purpose |
|---|---|---|
| D0 | `lending_club_initial_audit.md` | Raw dataset structure, missingness, status and basic sanity checks |
| D1 | `lending_club_underwriting_findings.md` | RQ1 early diagnostics, candidate eligibility rules |
| D2 | `lending_club_rq1_final.md` | RQ1 final tables, weighted GLM, temporal benchmark, caveats |
| D3 | `lending_club_rq2_exploratory_findings.md` | RQ2 cells 1–12: target, maturity, missingness, SMD, bands, engineering and correlation |
| D4 | `lending_club_rq2_econometrics_final.md` | Cells 13–21: WOE/IV, VIF, logistic models, odds ratios, tests, deciles |
| D5 | `lending_club_rq2_machine_learning_final.md` | Cells 22–30: model training, ablation, tuning, SHAP, CSI/PSI, calibration, holdout |
| D6 | `lending_club_rq3_final.md` | Cells 31–36: fixed-volume, capital, risk appetite, paired comparison |
| D7 | `lending_club_rq4_final.md` | Cells 37–48: cash flows, payoffs, profit and robust optimization, sensitivity |

Also inspect the IPYNB files (actual filenames may differ), persisted chart figures, and any saved CSV/Parquet outputs. If there is an ML report figure ZIP, extract the report image only if needed for evidence, not as a substitute for charts.

Known Kaggle paths (development/export only, never client fetch URLs):

```text
/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/accepted.parquet
/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/rejected.parquet
/kaggle/working/acceptance_sample.parquet
/kaggle/working/credit_risk_models/credit_risk_models.joblib
/kaggle/working/credit_risk_models/final_evaluation.csv
/kaggle/working/credit_risk_models/decision_population_2015.parquet
```

The decision population was reported as 283,026 rows × 49 columns. The actual binary files are not supplied by this brief. Verify which are available. Preserve the separation between notebooks and web application.

### 2.2 Evidence-first implementation sequence

1. Inventory files and notebook outputs. Build `docs/evidence-manifest.md` mapping each site visual to the exact report section, notebook cell, data artifact, cohort, denominator and units. Mark missing or conflicting evidence explicitly.
2. Extract verified report tables into typed JSON/CSV using a reproducible script. Check against notebook outputs when available. Prefer unrounded notebook outputs; retain report precision if that is the only source.
3. Export aggregate chart data from existing notebook variables where possible. Do not retrain models merely to build the website. If an output does not exist, record a narrowly scoped export task for the project owner; implement the documented-table version in the meantime.
4. Build the public data layer, validation tests, routes and design system. Then implement the narrative and laboratories chapter by chapter.
5. Run numerical, accessibility, responsive and browser tests. Build and deploy static files only. Record the deployment status truthfully.

If two reports disagree, prefer the final notebook output when verifiable; document the discrepancy and correction. Do not silently infer raw counts from rounded rates, and do not invent confidence intervals from p-values. Label approximate derived numbers as such.

## 3. Creative direction and visual language

### 3.1 Concept: an analyst's research journal meets a decision laboratory

Use the working title **The Economics of Lending Decisions** with a small label **Lending Club | Credit Risk Research | 2007–2018**. The visual tone is editorial, quantitative, restrained and distinctive: inspired by high-quality financial research terminals and modern data journalism, not a template with dozens of colored KPI tiles.

The experience should feel like opening an interactive paper. A flowing visual path connects **Applications → Underwriting → Mature loans → PD models → Portfolio selection → Economic outcomes**. Chapter transitions explain why the previous question is insufficient. Use scroll-driven reveals sparingly and never hijack scrolling.

Suggested brand system (agent may refine while preserving contrast and semantic consistency):

| Role | Color / treatment |
|---|---|
| Main background | warm paper `#F7F8FA`; white panels `#FFFFFF` |
| Ink / deep navigation | midnight navy `#122038` |
| Secondary text | slate `#526176` |
| Accent / active control | deep teal `#087F83` |
| Grid and borders | muted blue-gray `#DCE3EA` |
| Baseline / LC | slate blue `#64748B`, dashed when appropriate |
| Linear logistic | muted orange `#B45309` |
| Independent ML | blue `#2563EB` |
| Sub-grade hybrid | violet `#7953B6` |
| Contract-aware ML | deep teal `#087F83` |
| Adverse outcome / loss | dark red `#B42338` |
| Positive economic result | forest `#18724A` |
| Uncertain / diagnostic | amber `#A16207` |

Use a separate policy palette for RQ4 with an explicit legend (accept-all gray, LC slate, risk selection teal, profit violet, return blue). Keep a given series color consistent across every chart where it appears. Use markers, patterns and line styles in addition to color; verify actual WCAG AA contrast. Do not use red/green alone to encode success and failure.

Typography: a readable sans-serif for body, a distinctive editorial display face for headings, tabular numerals for KPIs, monospace for code. Local/system fonts are acceptable; keep the initial load light. No gratuitous gradients, neon glows, spinning counters, faux 3D charts or excessive rounded cards. Show financial negatives with a minus sign; use consistent $M/$B notation.

### 3.2 Layout and chart anatomy

Desktop: sticky slim left chapter rail or top navigation, central reading area, optional right evidence/definition drawer. Use a 12-column grid and generous whitespace. Place graphs beside explanations on wide screens; stack on mobile. Chart height generally 300–450px desktop, responsive on mobile. A large simulator may occupy the full width.

Every figure has:

1. A conclusion-led title (e.g., “The same capital can produce different default exposures”).
2. A subtitle specifying cohort, dates, denominator and method.
3. Clear axis labels and units; visible legend with selectable series; zero line for NPV; diagonal for calibration/ROC where relevant.
4. Tooltips with exact value, sample count or denominator where known, and definitions of nonstandard metrics.
5. A short **What this tells us** annotation, a **What it does not prove** note, and an evidence link.
6. A keyboard-accessible data table and CSV download for the displayed data. Provide reset for filters and zoom; show active filters.

No dual axis unless unavoidable and clearly justified; use small multiples instead. Do not hide extreme values without labeling exclusions. For skewed income/amount distributions, allow log-scaled positive values only and explicitly handle zeros. Use bars for categories and lines for ordered years/operating points, not a line joining unrelated categories. Avoid false visual precision (e.g., 99.998900% when the source is rounded). Do not force all figures into the same chart type.

### 3.3 Navigation and presentation hierarchy

Proposed routes (hash routing or static relative-page routes so GitHub Pages refresh works):

```text
/#/                       Overview / research story
/#/underwriting           RQ1 historical selection
/#/default-risk           RQ2 economic analysis and econometrics
/#/models                 RQ2 machine learning & validation
/#/risk-lab               RQ3 risk and capital simulator
/#/profit-lab             RQ4 economics and profit simulator
/#/evidence               searchable data/figures/method catalog
/#/methodology            definitions, reproducibility, limitations
```

Combine adjacent sections where helpful, but preserve chapter anchors and direct links. Top right: Repository, Methodology, and Evidence. A “Start exploring” action opens the underwriting chapter; “Open decision lab” jumps directly to RQ3/RQ4. Each chapter ends with a short synthesis and next-chapter link. Provide an always-visible cohort badge (e.g., `2015 · 36-month originated loans · n=283,026`). On mobile, navigation collapses into a keyboard-accessible menu; use vertically stacked controls and full-width charts, not a desktop screenshot squeezed into a phone.

Offer **Story** and **Analyst** reading modes. Story shows central figures, explanation and three or four key takeaways. Analyst reveals all supporting tables, definitions, equations and diagnostics. Both use the same data and URLs; technical content is not hidden from search or accessibility. Provide reduced-motion and optional dark mode only if tested; focus first on a polished light theme.

## 4. Opening experience: the entire project in one minute

### Hero

One strong headline: **A safer portfolio is not always a more profitable one.** Subheadline: “Four research questions, historical lending records, and interactive portfolio simulations connecting creditworthiness to capital allocation.” Use a bespoke SVG flow diagram or chart composition, not generic stock finance imagery. Show RQ1–RQ4 as clickable stations.

Above the fold: four carefully chosen metrics with context, not disconnected numbers.

| Metric | Exact claim / label |
|---|---|
| ~29.91M | Raw accepted + rejected records examined; not unique applicants |
| $3.624B | 2015 evaluation portfolio, 283,026 mature 36-month loans |
| 567 | Fewer historical defaults versus the sub-grade ranking at equal 80% loan retention; paired approximate 95% interval [381, 752] |
| +$15.81M | Improvement in reconstructed NPV versus accept-all under base cost assumptions, unstressed profit policy; not realized savings |

A compact three-panel preview under the hero:

- RQ1: historical observed loan ceiling $25k → $35k → $40k (documented origination-year ranges).
- RQ2: 2015 model leaderboard, showing the independent vs benchmark reversal and hybrid gain.
- RQ3/RQ4: linked preview of default-rate and NPV frontiers with a shared selected retention point. Use only common evaluated points; clicking a series takes the visitor to the relevant lab.

Use an **Evidence at a glance** narrative: RQ1 finds selection patterns, RQ2 evaluates outcomes, RQ3 sets constraints, RQ4 evaluates economic payoffs. Make limitations visible from the start: historical accepted population, retrospective evaluation, not observed outcomes for rejected applicants. No claim of lending to rejected applicants.

## 5. Chapter RQ1 — Reverse-engineering historical underwriting

**Sources:** D0, D1, D2. This chapter is about observed dataset selection, not default prediction. Use issued-record share rather than “true approval rate” throughout unless the denominator is explicitly verified.

### 5.1 Data scale and audit: “What do we actually observe?”

Visual `rq1-data-scope`: proportional horizontal bars for 2,260,701 accepted raw records and 27,648,741 rejected raw records. Show 151 vs 9 fields. Accepted observed record share ~7.56%; separate 33 probable metadata rows; 157,954 identical rejected rows are not proven duplicate applications. Add toggle to inspect raw counts vs percentages. Show no cross-dataset identifiers to join records.

Visual `rq1-feature-audit`: interactive comparable-feature matrix with accepted/rejected definitions, missing counts, data types and eligibility for modeling. Show score equivalence unverified, issued vs requested amount, different date events, employment recording concerns, policy code perfect separation/leakage. Tooltip on 66.90% missing rejected Risk_Score. Highlight why score comparison and policy-code model would be misleading. Missingness charts must show null as its own state; never coerce null to zero.

### 5.2 Historical underwriting boundaries

Visual `rq1-boundaries`: synchronized year charts (2007–2018) for minimum accepted FICO midpoint, minimum/maximum issued amount, and max/P99 DTI where reported. Year hover highlights all panels. A step chart for FICO and amounts, with annotations for product expansion and eligibility evidence. Display FICO midpoint 662 = lower bound 660 (2009–2018); observed ceiling $25k through 2010, $35k 2011–2015, $40k 2016–2018. DTI observed max ~25%, 30%, 35%, 40% through 2014; 999 afterward is a suspect value, not an actual confirmed policy ceiling. For P99 only plot values actually supplied; export full annual series if available. Distinguish observed boundary vs inferred screening threshold using solid vs dashed labels.

Visual `rq1-year-shift`: rejected score missingness, zero-score frequency, negative DTI and employment concentrations by year. Annotate the 2014 score convention break and 2018 93.17% missingness. Allow metric toggles. Explain why apparent policy change can be recording change. If annual record-volume data are available, add year-by-year observed share, with 2013 ~15.05% and 2018 ~4.96% as anchors; don't invent intervening points.

### 5.3 The underwriting explorer

Visual `rq1-selection-bands`: a selector (loan amount / DTI / employment) drives an ordered bar or line chart of observed accepted-record share. Show band counts where reported, optionally separate accepted/rejected counts in an adjoining table. Annotate inverted U: amount $15k–<20k 12.47%, DTI 15–<20% 13.97%; DTI 35–<40% 3.73%, 40–<50% 0.68%. Employment <1 year 0.82%, 5 years 5.77%, 10+ years 64.24%. Let users inspect unusual discontinuities. Do not simulate a personal applicant approval probability from these univariate rates.

Visual `rq1-glm-forest`: weighted categorical logit odds ratios with 95% intervals on a log x-axis and OR=1 line. Filter amount/DTI/employment/year effects. Reference category displayed prominently ($15–20k, DTI 15–20%, 10+ years, 2007); n=298,621. Show sampling diagram 100k accepted + 200k rejected, inverse sampling weights ~22.60701/~138.243705. Separate missing/negative DTI coefficients with separation warning, do not plot their unreliable intervals on the main axis. Show approximate inference caveat. OR is not probability ratio or causal effect.

Visual `rq1-employment-ablation`: side-by-side model metrics, with/without employment; temporal split 2007–16 vs 2017–18. AUC 0.9403 vs 0.7392; AP 0.5870 vs 0.1134; Brier, log loss and predicted-vs-observed share also available. Explain the striking improvement as potentially source-specific recording signal, not demonstrated borrower creditworthiness. Do not claim RQ1 predicts defaults or use its AUC in the RQ2 leaderboard.

**Closing insight:** The historical gatekeeping mechanism is partly recoverable from records, but data collection and genuine eligibility are entangled. Acceptance and repayment are different conditional probabilities.

## 6. Chapter RQ2A — From originated loans to economic risk

**Sources:** D3, D4. The visitor must understand right censoring before seeing impressive model scores.

### 6.1 Outcome definition and cohort construction

Visual `rq2-outcome-funnel`: interactive horizontal stages, retaining count at each stage (do not suggest unresolved loans have defaulted):

```text
2,260,701 raw accepted records
  → 2,260,668 actual originated records (33 excluded)
    → 676,459 mature eligible loans (36m through 2015; 60m through 2013)
      → 676,302 resolved mature loans (157 unresolved excluded)
        → 621,022 resolved 36-month primary population
          → train 175,426 | validation 162,570 | 2015 holdout 283,026
```

Separately show all-originated status breakdown (not a funnel stage that implies known outcomes are the only input to maturity): 1,348,099 known outcomes, 912,569 unresolved; 269,360 known adverse outcomes. Current is not non-default. Observed adverse rate among known outcomes ~19.98% is not the lifetime rate of all originated loans. Mature combined resolved cohort has 100,546 defaults, rate 14.87%; 36-month subset has 86,604 defaults; 60-month subset has 13,942 defaults. Make a status glossary for Fully Paid, Charged Off, Default, Current, Grace and Late; legacy statuses mapped appropriately.

Visual `rq2-maturity-matrix`: year × term heatmap of resolved percentages, with counts on hover. Clicking a cell displays total/resolved/adverse counts if available. Include 36-month 2015 ~99.95%, 2016 ~71.83%, 2018 ~11.97%; 60-month 2013 ~99.97%, 2018 ~9.99%. Explain why removing unresolved newer loans is a biased approach. Show maturity cutoff lines and distinguish term vs calendar observation horizon. Date snapshot appears spring 2019, not confirmed. Use stacked vintage outcome bars and separate default-rate-by-term lines; 13.95% vs 25.22% mature resolved observed rates (different terms/vintages; not causal tenure effect). No 60-month OOT validation claim.

Visual `rq2-split-timeline`: chronological timeline and table with 2007–2013 / 2014 / 2015 counts and default rates 12.6304%, 13.7264%, 14.8863%. Note full-cohort descriptive exploration, and label-availability limitation: historical lifetime outcomes are not guaranteed available before the next vintage originated. Thus this is a retrospective temporal split, not a historical production replay.

### 6.2 Economic evidence playground

Visual `rq2-risk-by-band`: selectable feature with observed default-rate line/ordered bars and sample count panel (not misleading dual axis). FICO, DTI, annual income, revolving utilization, inquiries, loan amount. All six full bin tables are in D3 §8. Baseline dashed at the relevant population default rate. Small sample markers and tooltip warnings: below-FICO-660 n=489; DTI above 40% n=34. Keep FICO lower bound separate from midpoint. Explain the monotonic relationships and weak standalone absolute loan amount. Label these unadjusted associations among mature historically issued loans. No interpolated predictions.

Anchors: FICO 660–670 19.943% vs 800+ 4.005%; DTI 0–5% 11.189% vs 35–40% 22.602%; annual income below $25k 21.359% vs $250k+ 9.969%; inquiries 0 12.798% vs 6+ 28.050%. A two-column view compares RQ1 acceptance bands to RQ2 default bands **only where bins match**, with clear different populations and denominators. Particularly show employment's strong selection signal vs weak within-issued default IV; do not imply acceptance drives default.

Visual `rq2-smd`: diverging standardized mean difference plot with sign convention default minus non-default, hover means/medians and sample counts. int_rate +0.5803, FICO lower −0.3573, term +0.2192, DTI +0.2171, inquiries +0.1966, income −0.1352, amount +0.0201. Highlight post-underwriting interest rate vs independent information.

Visual `rq2-missingness`: ranked missingness bars and (where available) observed vs missing default rates; emphasize months since public record ~84.5%, months since delinquency ~51.7%, employment ~5.56%. These may be event-related or unavailable. Distinguish raw audit missingness from mature-population missingness.

### 6.3 Features, data leakage and diagnostics

Visual `rq2-feature-lab`: interactive illustrated formula cards for LTI, payment/income, credit history, log income, revolving balance/income, open account ratio. Include a small clearly illustrative calculator with loan amount and annual income inputs; update LTI and show why a $10k loan is different at $25k vs $100k income. This is arithmetic education, not a PD predictor. Show observed engineered feature distributions with quantile box/range plots only if quantiles exist; not fabricated histograms.

Visual `rq2-information-availability`: timeline application/quoted contract → origination → repayments/default → reporting. Sort features into independent borrower attributes, offered/assigned loan terms, existing underwriting grade, and prohibited outcomes. `last_pymnt_d`, `recoveries`, `total_pymnt`, `out_prncp` etc. must never appear as PD features. Issued amount is not necessarily requested amount; hybrid/contract models are post-underwriting screening or analysis of offered terms, not a new-applicant score.

Visual `rq2-correlation`: selectable Pearson/Spearman matrix using actual exported matrix; if full matrix unavailable, show verified pairs from D3 or an evidence-only original heatmap, not an invented matrix. Hover pair explanation: FICO components ~1, amount vs installment Pearson .9780, LTI vs payment/income .9736, DTI vs combined debt burden .9138, income/log income Pearson .7027 vs rank 1. Show retain/drop decisions and why trees differ from econometric coefficient identification. Explain combined debt burden's unverified DTI-definition assumption; excluded from primary model.

Visual `rq2-vif-iv`: adjacent views, not a composite metric. IV ranked chart (sub-grade .3597, grade .3295, term .1472, FICO .1166, LTI .1057, employment .0049); feature dropdown opens training WOE table and bin counts for available tables. IV/WOE is from pooled 2007–2013 training including 60-month loans, not the 36-month-only regression sample. Display heuristics, not hard inclusion criteria. VIF bar chart max 2.1581, 99.329% complete-case coverage in preliminary numeric specification; full categorical design-matrix VIF not completed. Provide exact preprocessing details: training medians, ratio winsorization .5th/99.5th percentiles, category fallback, scaling units. Include separation and data anomalies as audit details.

## 7. Chapter RQ2B — Econometrics and ML model laboratory

**Sources:** D4, D5. Use the same 36-month temporal split for the main model comparison; label earlier pooled analyses separately.

### 7.1 Econometric results, not just coefficients

Visual `rq2-odds-forest`: forest chart of explanatory logit conditional odds ratios, OR=1, log x-axis. Group numeric and categorical; use actual confidence intervals from D4. Display economic unit next to every feature. Default view: FICO +10 pts OR .8925, DTI +5 pp OR 1.0652, LTI +10 pp OR 1.1771, inquiries +1 OR 1.1828, log income OR .7375 per log-unit. Doubling income OR ~.8097 (derived). Include insignificant terms, not only significant ones. Categorical reference levels visible; missing employment OR 1.5309. Use explanatory model with year fixed effects and HC0; prediction model omits year fixed effects. These are associations, not causal effects.

Visual `rq2-odds-calculator`: visitor chooses baseline probability and feature change; calculate new odds `o=p/(1-p)`, `o'=o*exp(beta*delta)`, `p'=o'/(1+o')`. Explain holding other model variables fixed and feasibility constraints. Example: baseline 15%, FICO +50, predicted ~9.1%. Clearly label as an illustrative regression transformation, not personalized underwriting. Do not label it AME. Cell 19 AME output was not supplied; no invented estimates.

Visual `rq2-specification`: linear/quadratic/interaction GLM model comparison using AIC/BIC, log likelihood, McFadden R² and validation AUC. Highlight LR statistics 102.576 (df5) and 47.957 (df3), significant under conventional assumptions, but validation AUC .6519/.6530/.6527. Plot training fit improvement next to tiny temporal predictive gain; describe large-sample significance vs practical value. Pseudo-R² is not explained variance. Include risk-decile tables for all four validation models; LC has tied scores and unequal bin sizes. Do not compare default counts as though all groups are equal.

### 7.2 Model leaderboard and information sets

Visual `rq2-model-leaderboard`: switch Validation 2014 ↔ Retrospective holdout 2015, metric AUC/Gini/AP/KS/Brier/log loss/mean PD/observed rate, raw vs calibrated where available. Allow sorting by selected metric with direction shown. Each model has an information-set badge: **Independent**, **Uses sub-grade**, **Uses contract/underwriting**, **Historical benchmark**. Include initial XGBoost results in validation-only tab (no invented final 2015 XGBoost score).

Key verified holdout values (D5 §9):

| Model | AUC | AP | KS | Brier | Log loss | Mean PD % |
|---|---:|---:|---:|---:|---:|---:|
| Linear logistic | .65286 | .23373 | .22111 | .12260 | .40402 | 12.78158 |
| LC sub-grade | .67844 | .24987 | .26194 | .12150 | .39852 | 12.52028 |
| Independent calibrated | .66532 | .24446 | .23834 | .12147 | .39943 | 13.44048 |
| Hybrid calibrated | .68434 | .25995 | .26543 | .12017 | .39425 | 13.29561 |
| Contract calibrated | .68564 | .26042 | .27002 | .12019 | .39443 | 13.00933 |

Observed default rate 14.88626%. In 2014 the independent tuned AUC .6635 exceeded LC .6593; in 2015 LC improves to .67844 and beats independent .66532. Both hybrids outperform LC in both cohorts. The two hybrid AUCs differ by only .00130 in 2015; no statistical superiority test of AUC supplied. Include training performance as separate diagnostics, not in a final test ranking.

Visual `rq2-ablation`: horizontal dot/step chart of seven feature sets A–G, with selectable baseline and signed AUC delta. A raw .6620; B + LTI .6624; C all independent .6634; D + grade .6780; E + sub-grade .6787; F + contract terms .6778; G full .6783. Include log loss and counts of features. Emphasize LTI has strong conditional economic importance yet only +.0004 incremental AUC here; the underlying variables were already present. “Raw” still includes FICO midpoint, log income and credit history. No causal attribution to adding a feature.

Visual `rq2-tuning`: small multiples for 12 LightGBM configurations, show train/validation AUC as connected dots, gap, best iterations, log loss. Selected Independent strong regularization (386 iterations), Contract shallow trees (451); show higher capacity vs shallow gap .0595 vs .0256 in Contract. Explain regularization, temporal drift and diminishing returns. If displaying runtime, distinguish per-fit seconds from user-reported wall-clock time; do not claim hardware speedup or reproduce 67 minutes as a model-training measurement.

### 7.3 Explainability and stability

Visual `rq2-shap`: independent vs contract feature attribution toggle or side-by-side bars with mean absolute SHAP and normalized share. All supplied features available in table. FICO .3038 → .0888; income .1832 → .1818; sub-grade .2300 in Contract. Show FICO, income, inquiries, LTI, purpose, DTI. Explain log-odds magnitude, correlated feature redistribution, 10k validation sample, no causal direction from mean absolute values. Beeswarm/dependence only if actual SHAP arrays or privacy-safe aggregated bins exported; otherwise do not recreate them from means. Include chart linking LTI WOE/OR/SHAP/ablation evidence and their different meanings.

Visual `rq2-stability`: CSI chart with .10/.25 heuristic boundaries; 27 stable, 2 moderate (months since last record .1526, verification .1250), no substantial shift; score PSI Contract .0063, Independent .0066 train vs 2014. Show feature missing-category handling caveat. Low PSI does not prove calibration or stable conditional default risk. Do not call these 2015 stability statistics unless separately exported.

### 7.4 Validation and calibration workbench

Visual `rq2-roc-pr`: interactive ROC, and precision–recall only when actual curve arrays are available. Add model visibility toggles, equal x/y range on ROC, no-skill diagonal, legend with AUC. PR baseline is cohort prevalence. ROC points cannot be reconstructed from AUC; no smooth fake curve. If only an original static ROC figure exists, show it as supplementary, and make the verified metric table interactive.

Visual `rq2-calibration`: plot actual quantile bin observed vs mean predicted PD; diagonal and tooltip count, raw/calibrated and model selectors. Show aggregate bias in a connected dot chart and expected vs actual defaults. Include calibration fitting Jan–Jun 2014 and comparison Jul–Dec; all 2014 also used in early stopping; refit selected calibrators on full 2014. Independent uses intercept recalibration, Hybrid and Contract Platt; isotonic did not win. Include proper scoring rules and why monotonic recalibration preserves ranking. Show all 2015 scores underestimate full-cohort PD: Contract 13.0093% vs 14.8863% (~5,312 expected defaults fewer than observed); Hybrid 13.2956%, Independent 13.4405%. Show available 2014 risk-decile tables and 2015 calibration curves only from exported bin arrays; do not create unsupported 2015 deciles from a screenshot. Define lifetime PD vs 12-month PD.

**Closing insight:** Independent borrower ML has value, but the hybrid information sets are stronger in this historical evaluation. More accurate ranking alone is not enough for absolute risk constraints or dollar forecasting.

## 8. Chapter RQ3 — The Credit Risk Decision Lab

**Source:** D6, Cells 31–36. This should be one of the site's signature experiences. Design a full-width portfolio workbench with a persistent control strip and a split view: risk/volume or capital frontier on the left, a comparison ledger on the right. On mobile the controls precede a single chart and summary; secondary panels follow. Every change updates the associated numbers, charts and plain-English explanation together.

### 8.1 Define the lab modes

| Mode | Input | Predicted objective | Exactness |
|---|---|---|---|
| Fixed loan volume | Retention fraction, model | Minimize sum of PD over exactly K loans | Exact via sorting and seeded ties |
| Fixed capital target | Target fraction, objective, model | Minimize expected defaults or expected defaulted principal while meeting minimum capital | Greedy fractional-relaxation-based binary approximation, can slightly overshoot |
| Risk appetite | Target mean PD, model, stress multiplier | Maximize count with mean stressed PD ≤ target | Exact prefix for fixed scores/batch |
| Paired comparison | Model vs LC, fixed retention | Compare historical defaults at same number of loans | Conditional approximate inference, not a deployment trial |

Default view: **Fixed loan volume / 80% / Contract-aware / LC comparison**. Always show “retention of historically originated loans,” not approval rate for all applicants. Distinguish borrower-level default rate (loan observations, not necessarily unique people) from capital-weighted default rate.

### 8.2 Fixed-volume interactive simulator

Controls: retention slider with documented ticks 10,20,30,40,50,60,70,80,90,95,100%; selected risk score; comparison score(s); observed/predicted toggle. If dense aggregate frontiers are exported from actual data, enable finer sliders; otherwise snap and label the discrete points. Show selected quota `K=floor(retention*N)` and use exact count from source. A shared vertical cursor controls all linked charts.

- `rq3-volume-frontier`: five model curves, observed rate vs retention; baseline 14.8863%. Hover expected and actual defaults, observed rate, model PD, retained loans. Use same color identities as RQ2. Toggle between levels and change vs benchmark (pp or relative %, clearly labelled).
- `rq3-default-exclusion`: plot share of historical defaults excluded vs retained loan share, with random-selection reference `100% - retention` (mathematical expectation, not a measured policy). Show a paired stack of defaulting and non-defaulting loans retained/excluded.
- `rq3-capital-volume`: retained dollars and retained capital fraction vs loan retention. Show why equal counts do not imply equal dollar amounts. Support expected vs observed calibration gap at the selected retention.
- `rq3-selection-ledger`: four quantities displayed side by side: loans retained, historical defaults excluded, non-defaulting loans excluded, capital deployed. Separate baseline comparison (all loans) from equal-volume model comparison. Label “historical defaults excluded,” not defaults prevented in the actual world.

**80% evidence state (must match D6 §3.3):** 226,420 loans retained. Contract 26,441 actual defaults, 11.678% observed rate, 15,691 defaults excluded, 40,915 non-defaulting loans excluded, ~$2,967.01M deployed. LC 27,008 actual defaults, 11.928%, ~$2,924.71M deployed. Contract has 567 fewer defaults at same count (~2.099% relative reduction versus LC), and approximately 21.55% rate reduction versus accept-all. Do not present the 21.55% as the incremental ML gain. Show both with clear denominators.

### 8.3 Capital-constrained risk allocation

Visual `rq3-objective-switch`: user chooses minimize expected number of defaults (`sum a*p`) vs expected defaulted original principal (`sum a*p*L`), both subject to minimum deployed capital. Reveal the corresponding score (`p/L` vs `p`) and show a simple illustrated two-loan example (synthetic, educational) with $5k at 5% PD and $25k at 10% PD. Use an SVG flow or two loan blocks to explain why concentration in larger loans may reduce counts without reducing dollar exposure.

Capital control: 30,50,60,70,80,90,95,100% as documented. Show actual capital deployed and overshoot. Separate counts, rate, average loan size, observed defaulted original principal, predicted defaulted original principal and capital-weighted default rate. Use a dumbbell or paired grouped bars for the two objectives at a fixed model and target. Build all-model capital-weighted default frontier for objective B; optional objective A frontier requires export of actual points.

**80% capital / Contract case:** ~$2,899.45M under both objectives. Count-minimizing portfolio: 176,903 loans, 20,259 actual defaults, $357.9862M defaulted original principal. Principal-minimizing portfolio: 220,271 loans, 25,052 defaults, $321.5846M defaulted original principal. More defaults (+4,793) but $36.4016M less original principal associated with default. LC under principal objective: $328.0644M vs Contract $321.5846M (~$6.48M less). These are exposure proxies, not actual EAD, LGD or credit losses. Keep this label directly on the chart.

### 8.4 Risk appetite and stress

Visual `rq3-appetite`: controls for mean PD appetite (5%,7.5%,10%,12.5%,15%), stress (1.0×,1.1×,1.2× relative PD uplift), and model. Show selected count, capital, original predicted mean PD, stressed predicted PD, observed default rate. Use a bullet chart with risk-limit marker and predicted/observed indicators. Add a scenario heatmap of observed breaches and approval rates. Do not silently equate “stressed expected risk ≤ target” with realized compliance. A 20% multiplier means multiplying probability by 1.2 (clipped to one), not adding 20 percentage points.

At 10% risk appetite, Contract no stress selects 80.0199% with observed 11.6820%; 1.1× selects 71.8139% with 10.6119%; 1.2× selects 64.5100% with 9.7617%. LC at 1.2× selects 55.1391% with 8.8820%. Contract deploys ~$377.84M more principal in that scenario, but not at equal realized risk. Explain that stress is a hypothetical margin, not a fitted guaranteed calibration adjustment. Display all five models and every supplied appetite/stress combination. If the report contains only partial combinations for a model, disable unsupported selections or export the full `risk_appetite_df` from the notebook.

### 8.5 Statistical evidence and portfolio turnover

Visual `rq3-paired-ci`: forest plot of additional defaults excluded relative to LC (signed counts) at 50,70,80,90,95% retention; select challenger(s), show intervals, Holm-adjusted p-values, and exact sample context. Zero vertical reference. For Contract at 80%: +567, interval [381,752], adjusted p very small (display as a bound when rounded). Both hybrids have evidence at 70/80/90/95%, not 50% under the supplied conditional test. Do not invent exact p-values for rounded zero.

Visual `rq3-swaps`: two equal-sized portfolios visualized as an overlap/swapped-loan diagram. At 80%, Contract changes decisions for 40,748 loans; swaps 20,374 each way, excludes 4,753 historical defaults LC retained and includes 4,186 LC excluded. Net 567. If exact counts for another point are available, let the selection update. State independence/conditional inference limitations (no model refitting, no re-estimation of quota thresholds, macro dependence not modeled).

**Closing insight:** Even with a fixed PD model, objective and constraints determine the portfolio. Risk rank is not a complete economic decision rule. Continue into the Profit Lab with the same model identity, but not with a claim that risk and profit policies use the same PD unless explicitly controlled.

## 9. Chapter RQ4 — The Profit & Capital Lab

**Source:** D7, Cells 37–48. This is the second flagship interactive experience. Start with the intuitive question “What is a loan worth?” Then move from reconstructed cash flows to actual vs expected results and portfolio optimization. Keep the distinction between actual recorded payments, approximate realized NPV, and predicted NPV visible in every chart.

### 9.1 Financial audit and the mechanics of a loan

Visual `rq4-cashflow-identity`: accounting diagram showing principal received + interest + late fees + recoveries = recorded total payments; subtract collection fees once. Show reconciliation MAE $0.0015, 100% within $1 including recoveries; without recoveries MAE $126.1278. Include issued/funded discrepancy (873 loans, ~$4.106M aggregate, earlier cohorts). Funded amount is the whole-loan initial capital. Do not double-count recoveries or confuse whole-loan investor economics with Lending Club's platform revenue.

Visual `rq4-loss-waterfall`: two views of historical loss: mean dollars for historical defaulting loans and mean ratios with clearly distinct denominators. Original principal → remaining principal exposure proxy → net recovery → net principal loss. Historical default sample n=22,157; mean exposure/original principal 58.64%, mean LGD proxy 89.59% of exposure, mean net principal loss/original 52.87%. These are separate averages; multiplying mean ratios is not generally equal to the mean joint loss. Use a real illustrative $10k calculation only if marked as such; use actual mean-dollar quantities for the empirical waterfall. Include 50 negative loss/LGD anomalies, and explain that recoveries can exceed the remaining principal proxy. No invented default-date balance.

Visual `rq4-vintage-economics`: grouped historical gross cash return, net cash surplus after collection fees, and reconstructed NPV; train/2014/2015 selector. Vintage recovery and severity charts with separate capital-weighted and loan-weighted measures. Show falling share of defaults with recorded recoveries as possible recovery censoring, not proved collection inefficiency. Good vs defaulting NPV return, share negative NPV, outcome distributions (real histograms only if exported). In 2015 3.60% of non-defaults negative approximate NPV and ~4.69% of defaults nonnegative; default is not synonymous with loss.

### 9.2 A hands-on loan economics calculator (educational)

Build `rq4-single-loan-calculator`, a self-contained browser calculation. Inputs: synthetic funded amount, annual contract rate, 36-month term (allow other terms only in clearly hypothetical mode), hypothetical default month, recovery amount or assumed LGD, annual discount rate, upfront cost, recovery delay, and PD. Show amortization table and outstanding principal curve, scheduled payments, discounted receipt timing, conditional good/default NPV, expected NPV, break-even PD, and payoff graph. Define hypothetical default convention exactly (e.g., receives installments through month m then no further scheduled installments, recovery based on remaining balance at that point). Use consistent monthly compounding and handle zero rate, zero PD, 100% PD, and default at maturity. Avoid applying cost twice. This calculator is not the empirical segmented payoff model; use a clear “Illustrative assumptions — not fitted borrower prediction” label. Do not ask for personal financial information or export user-entered inputs.

For the actual empirical model, show a transparent cash-flow approximation:

```text
monthly discount d = (1 + annual cost of capital)^(1/12) - 1
PV ordinary receipts = (ordinary receipts / n) * sum_{t=1..n} (1+d)^(-t)
PV recovery = (recoveries - collection fee) / (1+d)^(n + delay)
approximate NPV = PV ordinary + PV recovery - funded principal - upfront expense
```

The empirical model uses lifetime aggregate receipts and observed last-payment month, uniform timing approximation, 489 missing payment dates assigned one month, no negative elapsed months, 49,389 durations >36, base 5% discount/1% upfront cost/6-month recovery delay. Do not cap durations silently or describe estimated NPV as observed monthly cash flow. Explain why positive gross cash surplus can turn negative after costs. 5% discounted cash flow already incorporates cost of capital; do not subtract another 5% charge.

### 9.3 Empirical payoff and break-even explorer

Visual `rq4-payoff-heatmap`: side-by-side historical conditional payoff ratios (successful repayment vs default) by interest-rate and funded-amount bands. Hover count, sample mean, shrunk mean and global mean. Toggle raw/shrunk where data exist. Formula `(n*mean + 100*global)/(n+100)`; training years 2007–13, separate outcome groups. Flag sparse cells, especially rates ≥24%, and missing support. Show empirical global payoff ratios 10.654% and −41.014% before upfront operating cost (loan-weighted). The conditional payoffs are estimates, not known realized individual future cash flows.

Visual `rq4-break-even`: interest-rate-band bars comparing mean predicted PD vs mean break-even PD and approval fraction; use chart/table from D7 §8. Break-even range 4.99–33.34%, mean 15.91%, median 14.31%. Show 16–20% segment mean PD 23.6847%, mean break-even 28.6325%, expected return 2.8222%. ≥24% segment mean PD 32.2266%, mean break-even 25.2257%, expected return −3.8853%; heavily shrunk estimates from sparse history. Do not infer that raising a given borrower's interest rate causes profitability.

Visual `rq4-profit-v-risk`: expected return vs PD plot. For actual records, use privacy-safe aggregate bins (2D heatmap/hexbin, faceted by rate band) exported from the notebook, or original evidence-only scatter. A more useful interactive option is to draw exact formula lines for chosen observed rate/amount payoff segments from verified g/b table: `ER = (g - c) - (g - b)*PD`. Let user choose segment, vary PD and cost, display intersection with zero. Clearly distinguish calculated segment lines from empirical scatter. Do not generate synthetic “observations” resembling the original scatter. Explain the visible downward bands come from the grouped payoff model.

### 9.4 Unconstrained policy and economic forecast audit

Visual `rq4-profit-policy`: accept-all vs positive-expected-profit using base assumptions. A decision flow shows 203,617 retained out of 283,026, $2,770.4836M vs $3,624.3008M funded principal, observed PD 13.8427% vs 14.8863%. Present expected vs approximate realized NPV in separate columns/panels: accept-all $58.2232M expected vs −$7.9343M approximate; profit policy $73.1952M expected vs $7.8781M approximate. Improvement $15.8124M, not $73.2M profit. Show `G`, `B`, `C`, `p`, `EP` formula, and borrower-specific break-even condition when G>B. Explain expected NPV positive filter exact for separable unconstrained predicted objective; negative expected NPV not automatically negative realized NPV.

Visual `rq4-error-decomposition`: waterfall bridging expected → outcome-conditioned → approximate realized NPV, for accept-all and selected portfolio. Selected $73.1952M → $39.2155M → $7.8781M, signed differences $33.9797M and $31.3375M. Include stacked forecast-gap share ~52% PD/outcome component, ~48% conditional payoff component. Formula `(y-p)*(G-B)`; realized outcomes used for diagnostic only. Show conditional payoff error by rate and outcome with signed bars; highlight 16–20% default payoff overestimate 4.5914 pp, ≥24% sparse segment. Explain this accounting decomposition is not causal or a pure measure of calibration alone. It is the key scientific counterpoint to the profit headline.

### 9.5 Policy frontier: the flagship profit comparison

Interactive control strip: **comparison basis** (equal retained loans / common upper capital budget), policy (LC sub-grade, risk minimization, expected profit, expected return), volume or budget, baseline. The main chart shows reconstructed NPV vs retention or actual deployed capital with zero line; a synchronized secondary chart shows expected NPV, realized return, default rate, loan count, or capital use depending on selection. A summary ledger shows precisely which constraint is held equal. Hover any point to display funding and operating assumptions.

- Fixed volume grid: 10–100% steps of 10%, plus actual positive-profit volume 203,617/283,026=71.94286%. Compare all four rankings and accept-all endpoint. At 71.94%: risk NPV $14.8204M, profit/return $7.8781M, LC $7.0490M; equal counts but different dollars. At 30%, expected return $10.4401M vs risk $5.5058M. At higher volume risk often performs better. Use D7 full frontier.
- Capital grid 10–100% steps of 10%. Rank EP dollars or EP/funded principal (fractional-knapsack intuition, greedy binary approximation), enforce upper budget. Positive-profit policies can leave budget unspent; risk/LC fill available budget as defined in notebook. Display actual deployed vs authorized budget and utilization. At 60% budget all deploy ~$2,174.58M: risk realized NPV $13.1010M; return $10.1963M; EP $9.4320M; LC $7.0349M. At 80% budget profit policies deploy $2,770.4836M leaving ~$128.9571M unused; do not claim equal deployment. Offer optional reference line for no lending (NPV 0); outside option is zero incremental NPV relative to assumed discount hurdle.
- Label `Risk minimization` uses calibrated Contract-aware PD, while main `Expected profit/return` uses calibrated Independent + Sub-grade PD. Their comparison changes both information set and objective. Add a same-PD controlled toggle only if actually recomputed/exported under both objectives and documented as an additional experiment. Never imply this isolation was already done.
- Distinguish best observed grid point from preselected strategy. If a visitor highlights the highest realized historical NPV, show “Retrospective best evaluated point — not a validated optimum.” Never automatically select a historical maximum and label it a deployable recommendation.

### 9.6 Robust optimization: more conservative decisions

Visual `rq4-recalibration-stress`: a 3×3 heatmap (historical payoff window vs PD multiplier) plus selected-row comparison ledger. Original 2007–13, recent 2012–13, updated 2012–14; multipliers 1.0/1.1/1.2. Base original realized NPV $7.8781M → $11.0452M → $13.9285M, expected NPV falls, retention 71.94% → 63.22% → 54.53%. Recency alone did not outperform original in evaluated grid. Updated lifetime 2014 outcomes would not necessarily be available at 2015 origination. Label retrospective, not deployable as-of estimator.

Visual `rq4-joint-optimizer`: risk-budget matrix for capital upper bounds 30/50/70/90% and mean stressed PD limits 7.5/10/12.5/15%. Clicking a cell updates full ledger: chosen penalty, loans, capital utilization, stressed predicted PD, observed PD, expected NPV, approximate realized NPV, realized return. Add toggle showing expected NPV or observed NPV and hatch/icons marking realized breaches (not merely color). All 16 combinations from D7. Display exact constraints `sum a*F <= budget` and `sum a*(p_stress - tau) <= 0`; 1.2× PD scenario and greedy penalty search. It is a feasible heuristic, not a globally solved mixed-integer program. A zero selected portfolio must show zero NPV and undefined mean PD (N/A), not zero default rate.

Highlight three distinct cells instead of a single “best” card:

| Scenario | Approx NPV | Observed risk | Interpretation |
|---|---:|---:|---|
| 50% capital, 10% appetite | $14.9704M | 10.3664% | Highest evaluated joint NPV but breaches realized limit |
| 50% capital, 12.5% appetite | $14.4752M | 11.3058% | Highest NPV among evaluated cells satisfying their own realized risk limits |
| 30% capital, 10% appetite | $12.2979M | 9.7299% | An evaluated compliant option at strict 10% |

Do not compare different risk limits as though equivalent or describe any as validated deployment choices. Greedy selection can miss feasible swaps; initially skipped loans may not be reconsidered. Nonbinding capital does not prove shadow prices in this discrete heuristic.

### 9.7 The scenario stress lab

Visual `rq4-sensitivity`: scenario cards + a sortable matrix with 12 base/alternative cases. Show Accept-all, Expected Profit, Risk Minimization, estimated/approximate NPV, retained loans, deployed capital, default rate, and change relative to accept-all. Funding 3/5/7/9%, upfront cost 0/1/2%, recovery delay 0/6/12 months, uniform vs terminal receipts, 1.0/1.1/1.2 PD multipliers, combined adverse. These are one-at-a-time scenarios plus one combined case, not a factorial grid. Do not allow arbitrary combinations with purported historical results unless actual scenario data are exported. Scenario UI should disable impossible/uncomputed combinations and offer educational calculator for arbitrary assumptions.

For full fidelity reproduce the following approximate NPV matrix ($M) from D7 §14:

| Scenario | All | Profit | Risk |
|---|---:|---:|---:|
| Base | -7.9343 | 7.8781 | 14.8204 |
| Funding 3% | 69.7008 | 73.1442 | 76.8507 |
| Funding 7% | -81.7238 | -18.6038 | -24.2390 |
| Funding 9% | -151.9396 | -12.0394 | -20.8327 |
| No origination cost | 28.3087 | 36.1441 | 41.2958 |
| Origination cost 2% | -44.1773 | -11.8349 | -8.6352 |
| Recovery delay 0 months | -7.1850 | 8.2965 | 15.1749 |
| Recovery delay 12 months | -8.6655 | 7.4679 | 14.4133 |
| Terminal payment timing | -184.9126 | -8.3568 | -14.6550 |
| PD stress 10% | -7.9343 | 11.0452 | 14.9503 |
| PD stress 20% | -7.9343 | 13.9285 | 12.9469 |
| Combined adverse | -118.9449 | -6.4796 | -14.8279 |

Add a funding-cost line plot with approval and actual deployed capital in separate aligned panels. At 7% and 9%, modeled profit selection reduces deficit yet remains negative; at 9% policy retention is only 12.19%. For each scenario payoffs and approximate realized cash values were recomputed under that scenario; compare policies at equal counts for profit vs risk, not equal capital. PD stress changes selection/predictions but not the observed cash-flow valuation. Show a no-lending zero reference so reducing a deficit is not presented as achieving positive profit. The combined adverse case improves deficit by $112.4653M vs all, but remains −$6.4796M and observed default rate 15.09% vs risk 3.52%. No claim of a real $112M saving.

Add a compact summary: both selection policies beat accept-all in 12/12 evaluated scenarios; profit beats risk in 5, risk beats profit in 7; each has positive approximate NPV in seven. Same historical cohort reused; not independent trials. Terminal receipt timing is a deliberately conservative valuation assumption, not observed timing. The most important message is that *the ranking objective matters, but estimated inputs can be wrong*.

## 10. End-of-story synthesis: what a risk analyst would take away

Create a final editorial conclusion page or section with four RQ findings and a “What I would do differently in production” evidence-aware checklist. Avoid generic advice unrelated to this work. Include:

| Risk management concern | Evidence / follow-up |
|---|---|
| Data lineage and eligibility | Score definitions and application/issuance mismatch, employment recording artifact, separate leakage allowlists |
| Target and time horizon | Mature lifetime default target, resolution/censoring, 36-month primary holdout, recovery censoring |
| Model discrimination | AUC, AP, KS, Gini, benchmark, model information sets; incremental performance modest |
| Calibration | Expected vs actual defaults, conditional calibration across retention, validation-period fitting and drift |
| Stability and explainability | CSI/PSI, SHAP magnitude, ablation, correlated attribution, WOE/IV and VIF |
| Decision quality | Same-count and same-capital comparisons, good-loan exclusions, paired uncertainty, risk appetite and stress |
| Economic value | Gross vs net cash, EAD/LGD proxies, break-even PD, estimated vs approximate realized NPV, cost sensitivity |
| Governance and deployment | Retrospective batch quotas vs online thresholds, temporal label availability, no rejected labels, no causal or prospective claims, no production fairness or regulatory compliance claim |

Acknowledge that geographic/state, protected-class fairness and macro/systemic portfolio dependence were not assessed here; do not invent subgroup fairness results. Potential next steps: true as-of vintages, more complete cash-flow history, direct conditional payoff modeling, calibration on available recent vintages, validation on new data, paired model metrics and portfolio dependence. These are future research, not completed analyses.

Provide a compact glossary: PD, lifetime vs 12m PD, FICO, DTI, LTI, WOE, IV, VIF, SMD, ROC-AUC, AP, Gini, KS, Brier, log loss, PSI/CSI, SHAP, EAD, LGD, recovery, NPV, basis points vs percentage points, risk appetite, greedy/fractional relaxation. Show formulas on hover/focus or details, with actual units and cohort.

## 11. Technical architecture: fast, reproducible and GitHub-friendly

### 11.1 Stack (suggested implementation; no backend required)

- **React + TypeScript + Vite** for static application, with a small component library or custom CSS design tokens. If a working frontend already exists, reuse it when practical instead of discarding it. Do not introduce a server framework solely for this project.
- **Apache ECharts** (or one equivalent charting library) for high-quality interactive line, bar, heatmap, scatter/hexbin, forest and linked charts. Use small SVG custom diagrams for funnels, flows and amortization. Avoid pulling in three visualization libraries for similar jobs.
- Hash-based routing or true static multipage output compatible with GitHub Pages repository subpaths. Lazy-load heavy chapter modules and JSON files. Use CSS variables, responsive grids, semantic HTML, native form controls where feasible.
- Python/Pandas for offline data exports; Node tooling for frontend. Pin compatible dependency versions via lockfile once installed and tested. No secrets or model execution in browser. Do not rely on remote chart CDN scripts or arbitrary third-party data services.
- KaTeX or accessible math markup if needed; always include a plain-language equivalent for central equations. No mandatory external fonts, analytics trackers, or network calls beyond assets hosted with the site.

### 11.2 Suggested project structure

```text
repository/
  README.md                         # Project overview + live site link (after successful deploy)
  research/                         # Preserve actual notebooks/reports; adapt to existing layout
    reports/                        # Eight Markdown files; keep names and evidence IDs
    notebooks/
  docs/
    WEBSITE_AGENT_BRIEF.md           # This build specification
    evidence-manifest.md             # Chart ID -> report/cell/artifact/units/cohort
    data-dictionary.md
    verification.md                 # Reconciliation and known limitations
  scripts/
    export_web_data.py              # Deterministic extraction/export, offline only
    validate_web_data.py
  web/
    package.json
    package-lock.json
    vite.config.ts
    src/
      app/                          # Shell, router, theme, navigation, error boundaries
      pages/                        # Overview, Underwriting, DefaultRisk, Models, RiskLab, ProfitLab, Evidence
      components/
        ChartFrame.tsx               # Title, cohort, chart, data table, export, evidence link
        EvidenceDrawer.tsx
        MetricCard.tsx
        ScenarioControls.tsx
        ComparisonLedger.tsx
        ResearchBadge.tsx
        GlossaryTerm.tsx
      charts/                       # Shared charts and chart definitions
      labs/                         # Pure domain calculations, scenario state, validated selectors
      data/                         # Type definitions, loaders, metric formatters
      styles/
    public/
      data/                         # Small generated JSON/CSV only
        manifest.json
        rq1/
        rq2/
        rq3/
        rq4/
      evidence/                     # Optional sanitized source docs and figures
    tests/
  .github/workflows/deploy.yml
```

Adapt to the actual repo; don't move/delete original research without permission. Raw `.csv.gz`, full loan-level Parquet, Kaggle session caches, serialized model bundles, private credentials and environment files should not be published as static site assets. Ignore private intermediates. A link to public research notebooks can be provided after verifying their contents and license. Never expose internal filesystem locations as web URLs.

### 11.3 Public data contract

The reports use percentages and millions in many tables. Normalize numeric units in the export pipeline, not ad hoc inside React. Choose canonical internal fields: probability and proportion as fractions in `[0,1]`, USD as full dollars, counts as integers, odds ratio as ratio, interest and discount rates as fractions, p-values as numeric where exact or explicit bounds. For percentage point differences use field suffix `_pp` in actual percentage points or a documented fraction equivalent; do not mix. Currency formatting (`$3.624B`, `$567k`) occurs only at display. Never compute a default count from an already rounded observed rate when a real count is available. Preserve `null` for unavailable observations; do not encode missing as zero.

Use a common versioned envelope per chart dataset; the following is an **illustrative schema**, with one verified example row (rounding retained where the source reports dollars in millions):

```json
{
  "schema_version": 1,
  "dataset_id": "rq3.fixed_volume",
  "cohort_id": "issued_2015_36m_resolved",
  "cohort": {
    "year": 2015,
    "term_months": 36,
    "population_count": 283026,
    "observed_defaults": 42132,
    "original_principal_usd": 3624300800,
    "scope": "historically originated loans"
  },
  "source": {
    "report_id": "D6",
    "section": "3.3",
    "notebook_cells": [32, 33],
    "evidence_type": "reported_output",
    "precision_note": "Dollar total is converted from reported millions, not raw exact cents."
  },
  "units": {
    "retention": "fraction",
    "observed_pd": "fraction",
    "actual_defaults": "count"
  },
  "rows": [
    {
      "model_id": "contract_lgb_cal",
      "requested_retention": 0.8,
      "loans_retained": 226420,
      "actual_defaults": 26441,
      "observed_pd": 0.11678,
      "historical_defaults_excluded": 15691,
      "nondefault_loans_excluded": 40915
    }
  ]
}
```

Other data files should include a stable ID, cohort, source and units. Include per-row provenance if combining different artifacts or evidence classes. Use `evidence_type` from `reported_output`, `exported_from_notebook`, `derived_exact`, `derived_rounded`, `illustrative`, `unavailable`. Preserve both requested and actual fractions when floor, ties or greedy allocation make them differ. Use a model ID registry and stable labels (not chart-specific string matching): `lc_subgrade`, `linear_logit`, `independent_lgb_cal`, `hybrid_subgrade_lgb_cal`, `contract_lgb_cal`. Additional raw/validation/tuning model IDs must not collapse separate variants. Use a separate policy registry for RQ4.

Recommended metadata on every scenario: cost assumptions, PD source, estimation window, constraint type, target, stress multiplier, objective, reference comparator, whether selection uses exact vs heuristic solver, cohort count, data precision, and any policy breach. Raw and calibrated scores must be separate fields. `mean_predicted_pd` is not `mean_observed_default`; `defaulted_original_principal_usd` is not `net_loss_usd`; `expected_npv_usd` is not `approx_realized_npv_usd`.

### 11.4 Data export plan by source

This is a critical task for the coding agents. Do not assume all Python variables still exist; look for corresponding saved artifacts and actual notebook output first. Make the exporter accept input paths explicitly and emit a manifest, never hardcode the current machine's private folders.

| Dataset bundle | Verified report fallback | Preferred notebook export (variable names are from prior notebook code where known) |
|---|---|---|
| RQ1 scope, missingness, boundaries, selection | D0–D2 tables | Annual aggregated counts and bounds; bin tables; `acceptance_sample.parquet` for re-aggregation if needed; weighted model metrics and coefficient table |
| RQ2 cohort, economic evidence | D3 full tables | `outcome_df`, `vintage_df` aggregate by issue year/term/status; `risk_df`, `engineered_df` for missingness/SMD/band distributions/correlation matrices, never raw public rows |
| RQ2 econometrics | D4 tables and appendices | `iv_summary`, `woe_tables`, `vif_results`, `economic_results`, `spec_comparison`, `risk_tables`, `evaluation_df`; AME only if actual output exists |
| RQ2 ML | D5 full tables and final metrics | `ml_comparison`, `ablation_df`, `tuning_df`, `shap_importance`, `csi_df`, PSI results, `calibration_df`, `final_evaluation.csv` |
| Actual ROC, PR, calibration points | D4/D5 metrics and original figures | `y_valid` + validation prediction dictionaries, `y_test` + `final_test_predictions`, generate `roc_curve`, `precision_recall_curve`, calibration bin arrays and counts; 2015 Parquet has PDs and outcomes |
| RQ3 | D6 incl. appendix | `risk_policy_df`, `capital_policy_df`, `risk_appetite_df`, `policy_significance_df`; aggregate prefix tables for dense interactive grid if desired |
| RQ4 | D7 incl. appendix | `financial_audit`, `cash_summary_df`, `severity_df`, `npv_summary_df`, `segment_payoffs`, `break_even_summary`, `error_decomposition_df`, `payoff_drift_df` |
| RQ4 scenario and policy frontiers | D7 tables | `economic_frontier_df`, `profit_capital_df`, `payoff_window_df`, `joint_policy_df`, `sensitivity_df` |
| Extra detailed plots | verified figures where available | aggregate SHAP dependence, payoff/PD hexbins, histogram counts, grade distributions, and dense frontiers from actual predictions/payoffs |

The fallback is not permission to fabricate missing values. Use Markdown tables directly for documented points; parse formatting robustly and spot-check numerical precision. Store the source text section or line pointer for each dataset. For any full curve not available as data, explicitly mark the plot as unavailable, provide the metric-based comparison and original static figure if present, and put an export request in the evidence manifest. No new analytical finding should be created by reverse-engineering pixels from a screenshot.

### 11.5 Interactivity without shipping raw data

**Default mode (mandatory): verified scenario grid.** Export the exact computed operating points in each table. The controls select only supported combinations; users can hover, filter, compare, sort, highlight and reset. Slider labels snap to real points and the UI displays a precise “Computed scenarios only” caption. Chart lines between grid points are visual guides, not additional simulated outcomes; do not show interpolated tooltips or numbers as historical calculations. Do not describe the slider as a live portfolio optimizer if it is only selecting precomputed results.

**Enhanced mode (optional if underlying artifacts are available): offline dense aggregate frontiers.** Build compact cumulative arrays for each frozen model and criterion. For a fixed count policy, sort actual loans by score using the same seeded, outcome-independent tie-breaker as the notebook; cumulative sum actual defaults, PD, principal, and (if needed) NPV. Export points for a finer *predefined* count/retention grid, including existing grid values and exact counts. Do not export an array for every individual loan (differences between adjacent points can reveal individual outcomes). For capital target and risk appetite compute all selected grid points with original rule and aggregate. For RQ4, use the historical payoff estimator and fixed PDs to recompute defined assumption grids offline; keep reported base result and added scenarios separately identified. Keep selected aggregate cell sizes reasonable; suppress or combine small granular cells where disclosure risk exists. Respect the original dataset's distribution/license restrictions before publishing derived data. Re-running deterministic scenario evaluation is not retraining; do not substitute a new policy without documenting it.

Pseudocode for fixed-volume export (adapt to actual notebook, validate index alignment and original tie-breaker):

```python
# Inputs available in private export environment only.
# p: frozen PD, y: actual binary default, principal: original loan amount.
# tie: exact notebook-generated tie values (seed 42; same row order).
order = np.lexsort((tie, p))
cum_pd = np.cumsum(p[order])
cum_bad = np.cumsum(y[order])
cum_capital = np.cumsum(principal[order])
for requested_fraction in supported_grid:
    k = int(np.floor(len(p) * requested_fraction))
    # For k=0, counts/capital zero; mean PD and observed default rate null.
    # For k>0, use index k-1; export only aggregated metrics.
    # Match reported rows before adding dense points.
    pass
```

**Illustrative mode:** mathematical calculators may accept arbitrary synthetic inputs and update instantly using pure functions. Do not mix illustrative outputs with observed portfolio tables. Keep labels, badges, and URL state explicit. This is how the site can remain genuinely interactive even before dense data export is available.

### 11.6 Shared component behavior

- `ChartFrame`: loading skeleton, error/empty state, data source and denominator, CSV export, accessible table, optional chart reset. Do not show zero charts for failed fetches.
- `ScenarioControls`: validate dependent controls against manifest-supported keys; store selected model, scenario, comparison and chapter mode in URL parameters or equivalent shareable state; preserve browser back/forward behavior. A “copy scenario link” button should restore selection for another visitor. No collection of visitor input.
- `ComparisonLedger`: compute differences from exact counts and numeric fields, show units and reference. If baselines differ in volume or actual capital, mark them as such. Provide one-click reset to chapter default.
- `EvidenceDrawer`: opens original section/table, method/formula, inputs, cell numbers, dataset ID, precision, source notes, and relevant limitation. Source links must resolve on the deployed site; don't point to private Kaggle filesystem paths. Allow downloading chart data, not private raw rows.
- Use accessible legends/keyboard navigation, descriptive alt text or text alternatives, and robust chart resizing. Any feature toggle that is disabled must explain why (e.g., actual ROC points not exported). Avoid technical toast messages as the only error feedback.

## 12. Research integrity and numerical verification gates

A site that looks impressive but misstates results is unacceptable. Add programmatic checks in `validate_web_data.py` and browser tests. Fail build on missing required tables, bad denominators, invalid units, unresolved source links or unapproved private files.

### 12.1 Core numeric acceptance fixtures

| Check | Expected value / invariant |
|---|---|
| Raw dataset sum | 2,260,701 + 27,648,741 = 29,909,442 raw records |
| Accepted cohort | 2,260,668 originated; 1,348,099 known + 912,569 unresolved |
| Mature cohort | 676,459 eligible − 157 unresolved = 676,302 resolved; 621,022 36-month + 55,280 60-month |
| Primary split | 175,426 + 162,570 + 283,026 = 621,022; training default count 22,157; validation 22,315; test 42,132 |
| Final test cohort | 42,132 / 283,026 ≈ 14.88626%; 240,894 non-defaulting |
| Final ML | Contract AUC .68564, Hybrid .68434, LC .67844, Independent .66532; all predicted mean PD < observed |
| 80% count | floor(.8*283026)=226420; LC defaults 27008; Contract 26441; difference 567; Contract excluded 15691 default + 40915 non-default = 56606 |
| Fixed volume endpoints | At 100% all models same observed defaults, N, capital; counts add correctly; cumulative approved capital/defaults nondecreasing |
| 80% capital RQ3 | Minimum target ~$2,899.44064M; respect >= constraint and document small overshoot; Contract principal-objective observed defaulted principal $321.5846M; LC $328.0644M |
| Risk appetite | Nonempty selected mean stressed PD <= target (numeric tolerance); realized breach computed independently; zero selected implies null mean |
| Accounting | Total payments already include recoveries; fees subtracted once; all NPV costs counted once |
| Base NPV | All −$7.9343M; profit +$7.8781M; difference $15.8124M |
| Base forecast gap | 73.1952 − 7.8781 = 65.3171 ($M); PD component 33.9797 + payoff component 31.3375 ≈ total within rounding |
| Same-count profit comparison | 203,617 retained; risk NPV $14.8204M; profit NPV $7.8781M |
| Capital ceiling RQ4 | Actual deployed <= budget; 80% profit-policy deployment $2,770.4836M; unused ~$128.9571M |
| Joint lab | Highest evaluated $14.9704M at 10% target is a realized breach (10.3664%); best compliant across evaluated own limits $14.4752M at 12.5% |
| Sensitivity | 12 distinct scenarios, 3 policies each; both policies beat accept-all in all 12; profit wins 5 vs risk 7; both positive in 7; combined adverse profit NPV remains negative |

Use precision-aware tolerances for reported rounded values (e.g., source $M 4 decimals implies rounding to $100; when combining rows allow propagation). Do not re-create exact individual records from aggregates. Verify `0 <= p <= 1`, `0 <= defaults <= retained`, `capital_utilization <= 1` in upper-budget policies (except floating-point tolerance), finite values where defined, no duplicate scenario/model IDs, and identical cohort definitions across comparable curves.

### 12.2 Analytical claims to prohibit

- “29.91M unique applicants,” “true approval rate 7.56%,” or proven internal eligibility rules from observed extrema.
- Comparing RQ1 acceptance AUC to RQ2 lifetime default AUC as if same target.
- Treating `Current` as good, fitting on repayment outcomes, treating historical labels as available at historical decision dates, or validating 60-month loans on the 36-month-only test set.
- “Our independent ML beats Lending Club” without specifying year; “statistically significantly better AUC” without an actual metric significance test.
- “567 defaults prevented in production” or “$6.48M saved” — these are historical exclusions and defaulted original principal respectively.
- Conflating relative % reduction and percentage points. At 80% count the rate difference Contract vs LC is about 0.250 pp, not 21.55 pp.
- Treating $73.2M expected NPV as realized profit, $112.47M adverse loss-deficit reduction as actual savings, or claiming platform profit.
- Calling any of the greedy binary portfolios globally optimal; calling the 50% budget/10% joint scenario realized risk-compliant.
- Inferring a universal optimal multiplier from the 1.2× scenario; ignoring cohort reuse; implying 12 independent stress tests.
- Presenting RQ4 profit vs risk comparisons as a pure objective effect (different PD models), or equal capital when only a common budget ceiling was used.
- Calling proxy EAD exact balance at default, LGD an observed cash return, or NPV return annualized yield.
- Claiming rejected-applicant profitability, fairness, regulatory validation, real-time credit decisions, or causal effects.

### 12.3 Model documentation and provenance

Provide a downloadable or viewable compact model card for each final PD model, covering information availability, target, feature list, training period, calibration, metrics, known bias, intended use and prohibited use. Include an evidence coverage table (available / partial / missing) for every chart. Document data version, Python/library versions if retrievable from actual notebooks, export date, code commit, schema version, and source file hashes when appropriate. Do not invent missing run metadata. Show the eight reports as downloadable research evidence only after checking they do not disclose private details or prohibited data.

## 13. Performance, accessibility and deployment requirements

### 13.1 Performance targets

- First route should load only overview assets and small data; lazy load the rest. Aim for <500 KB initial compressed JS + data where practical, and <2.5 s LCP on a representative throttled mobile run; record actual measurements rather than declaring success. Budget individual chart datasets sensibly; split by chapter. No 29.9M-row browser computation.
- Charts should respond to scenario changes without noticeable jank (aim under 100 ms for precomputed grid selection on a normal laptop; benchmark). Memoize data transformations, reuse chart instances and debounce expensive resize events. If optional expensive browser calculations are introduced, move them into a worker; never block the main thread.
- Use aggregated histograms/hexbin, quantile curves or carefully reduced actual ROC points with retained endpoints; no fabricated smoothing. Use virtualized/paginated evidence tables for large coefficient outputs.
- Use native browser compression/cache where available. Bundle static assets using content hashes; route data manifest must match application version. Provide clear loading and retry state.

### 13.2 Accessibility and responsive QA

Test at 360, 390, 768, 1024 and 1440px widths. Verify no horizontal page overflow, chart labels remain readable, and table overflow is contained in a labelled scroll region. Use keyboard-only navigation, visible focus, accessible form names, screen-reader text equivalents for charts, semantic headings, sufficient contrast, reduced-motion support and touch-friendly targets. Never rely on hover alone: tapping/selecting a point or scenario should expose the same information. Use ARIA live regions sparingly for key summary changes, not every chart datapoint. Preserve focus when controls change.

### 13.3 GitHub Pages delivery

Implement static build and GitHub Actions deployment following the repository's actual Pages configuration. For a project hosted at `https://<owner>.github.io/<repo>/`, set Vite base/assets correctly (or a robust relative base) and use routing that survives refresh and direct links under the subpath. Use relative URLs or `import.meta.env.BASE_URL` for public data files. A root `/data/...` fetch is not acceptable for a repository subpath unless deployment explicitly uses a root domain.

Workflow stages:

1. Checkout repository; install locked frontend dependencies using the selected Node version; set up Python if validating/generated exports in CI.
2. Validate versioned public datasets without requiring private Kaggle files. Build should use already-exported aggregate artifacts. CI must not attempt to download or retrain on raw datasets.
3. Typecheck, lint, unit tests, build static output, run a browser smoke test against the built site under its expected path.
4. Publish the Vite `dist` output to GitHub Pages using the configured Pages artifact/deploy mechanism with minimum required permissions; include a static entry and appropriate Jekyll bypass if relevant. Test direct chapter links and asset fetches on deployed URL.
5. Update README with the actual live URL after successful deploy, screenshot of overview/labs, short project description, reproduction instructions and clear limitations. If repository permissions or Pages settings block deployment, provide exact manual setup steps and report the blocker. Do not claim deployment succeeded unless verified.

No secrets should appear in frontend bundles, exported Markdown, Git logs, sample config or telemetry. Do not publish personal loan identifiers, free text descriptions, employer titles, ZIP codes or individual raw financial records. Check the dataset license and allowed redistribution before publishing even aggregates; include source attribution and a clear statement that the project is independent research, not affiliated with Lending Club. Do not assume the data license is known from this brief.

## 14. Testing plan and definition of done

### 14.1 Functional tests

- Unit test all formatter conversions, scenario selectors, expected defaults and NPV comparisons; verify zero/NaN handling and synthetic amortization calculations (0% rate, early default, 100% recovery, PD 0/1, zero discount, boundary cases).
- Data-validation tests for every fixture in §12.1; source manifest coverage for every main visual; check computed values vs supplied report precision and forbid unsupported interpolated values.
- Browser end-to-end tests: open overview, navigate all chapters, deep-link to risk lab, change 80% to 50%, switch objective/capital and verify counts update; change stress and verify realized breach indicator; select RQ4 50% budget/10% appetite and confirm breach; select funding 7% and confirm negative NPV; reset, download CSV, open evidence drawer, use keyboard and mobile layout. Check unsupported combinations show explicit unavailable states and no fake numbers.
- Simulate missing/corrupt JSON and slow fetch; graceful error states, no unhandled console errors. Run accessibility audit and manual keyboard/touch review. Check chart links/tooltips and legend series consistency.
- Test built site with expected GitHub Pages base path, not only Vite dev server. Verify public data assets and source links resolve. Run production build and record test results, any failing checks, and exact remediation.

### 14.2 Delivery checklist

The agents must produce:

| Output | Acceptance standard |
|---|---|
| Complete responsive website | Four RQs covered, strong narrative, clear navigation and coherent design |
| Two functioning flagship labs | RQ3 retention/capital/appetite, RQ4 volume/capital/profit/scenarios, state linked to actual data |
| Research charts and evidence catalog | All major findings shown; source-backed supporting tables; downloadable chart data; partial evidence visibly marked |
| Reproducible export pipeline | Stable typed data schema, report/notebook provenance, deterministic build, documented missing exports |
| Data and UI tests | Critical numerical fixtures pass; keyboard/mobile/production base-path smoke tests pass |
| Documentation | README, data dictionary, model cards, evidence manifest, known limitations, instructions to rebuild and add a new vintage |
| Deployment | GitHub Pages build/workflow configured; actual public link verified if authorized and available |
| Handoff summary | What was implemented, actual chart coverage, which assets still require export, test results, known issues, deployment status |

## 15. Execution order for multiple AI agents

Assign roles explicitly if several agents collaborate. Work in small reviewable commits; establish data and component interfaces before parallel implementation. Do not let each agent invent its own naming or visual system.

| Workstream | Responsibilities | Required handoff |
|---|---|---|
| Research/data agent | Inventory reports and notebooks, create manifest, extract tables, export aggregates, validate numbers | Versioned schema and data dictionary; missing-evidence list |
| Design agent | Define responsive design tokens, navigation, chart styles, hero, accessible component layouts | Shared CSS tokens, annotated wireframes implemented in code or component prototypes |
| Frontend agent | Shared chart frame, loaders, evidence drawers, RQ1/RQ2 chapters, comparison components | Typed components and working routes with actual data |
| Decision-lab agent | RQ3/RQ4 interactive controls, scenario selectors, ledgers and illustrative calculators | Pure tested functions and synchronized chart states |
| QA/deployment agent | Numeric reconciliation, copy/claim audit, accessibility, performance, CI and Pages deployment | Test report, deployment link or blocker, README |

Suggested implementation milestones (complete each rather than creating a half-finished site everywhere):

1. **Foundation:** evidence manifest, schema, theme, navigation, overview, shared charts and GitHub-compatible build. Populate actual data, not placeholder cards.
2. **Decision labs:** build RQ3 and RQ4 signature experiences first with verified grids. These differentiate the project from a standard risk classifier portfolio.
3. **Research chapters:** RQ1 and RQ2 full narrative, models, diagnostics and evidence catalog; connect them to lab explanations.
4. **Enhancement:** richer exports for ROC/PR/calibration, actual distribution/SHAP plots, dense grids if feasible. Do not delay the verified site for unavailable outputs.
5. **Quality/deploy:** complete claim audit, responsive/accessibility and numeric tests, production build and GitHub Pages verification. Provide actual URLs and screenshots only if successfully produced.

### Final instruction to all agents

Do not stop after planning. Implement the website in the existing repository, using this brief as the product and research specification. Make the result feel authored, not template-generated. Where evidence is missing, prefer an accurate, thoughtfully designed table or explicit unavailable state over a beautiful fabricated chart. The project must communicate both the quantitative achievements and the methodological humility behind them. A visitor should leave understanding how historical selection, estimated risk, financial payoffs, constraints and uncertainty combine into a lending decision — without ever needing to run a notebook.

---

**Scope of this brief:** The website architecture, visual style and interaction design above are proposed implementation decisions, not results already built. It is grounded in the eight existing project reports and the supplied notebook outputs. This brief does not itself deploy a site, independently validate model training, establish dataset licensing, or guarantee availability of underlying model files/curve arrays. The implementation agents must verify those items, preserve research provenance and report any gaps.
