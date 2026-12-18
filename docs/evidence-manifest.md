# Evidence manifest

Generated from `web/src/data/charts.ts` and `web/public/data/manifest.json`. Every chart on the site is listed with the datasets it reads, the report section and notebook cells those datasets come from, the cohort, and how complete the evidence is.

Coverage: **Interactive, full data**: 37, **Interactive, partial export**: 9, **Original figure only**: 1, **Illustrative (synthetic inputs)**: 2 (total 49).

| Chart id | Page | Title | Coverage | Dataset → source (report §section, cells) | Cohort | Note |
|---|---|---|---|---|---|---|
| `rq1-data-scope` | `#/underwriting` | Accepted vs rejected records by year | Interactive, full data | `rq1.annual_records` → D1 §9 (cells 4; exported from notebook)<br>`rq1.data_scope` → D0 §1 (cells 0, 1; reported output) | raw_files_2007_2018, raw_files_by_year |  |
| `rq1-feature-audit` | `#/underwriting` | Shared-field audit | Interactive, full data | `rq1.feature_audit` → D1 §2 (cells 3; exported from notebook) | raw_files_2007_2018 |  |
| `rq1-boundaries` | `#/underwriting` | Observable boundaries of issued loans | Interactive, full data | `rq1.boundaries` → D2 §2 (cells 6; exported from notebook) | originated_2007_2018 |  |
| `rq1-rejected-diagnostics` | `#/underwriting` | Rejected-file data quality by year | Interactive, full data | `rq1.rejected_diagnostics` → D2 §3 (cells 7; exported from notebook) | raw_files_by_year |  |
| `rq1-selection-bands` | `#/underwriting` | Issued-record share by band | Interactive, full data | `rq1.selection_bands` → D2 §4 (cells 8; exported from notebook) | raw_files_2007_2018 |  |
| `rq1-glm-forest` | `#/underwriting` | Acceptance GLM odds ratios | Interactive, full data | `rq1.glm` → D2 §6 (cells 10; exported from notebook) | acceptance_sample_300k |  |
| `rq1-employment-ablation` | `#/underwriting` | Employment-length ablation | Interactive, full data | `rq1.employment_ablation` → D2 §7 (cells 11; exported from notebook) | acceptance_sample_300k |  |
| `rq2-outcome-funnel` | `#/default-risk` | From issued loans to mature outcomes | Interactive, full data | `rq2.cohort` → D3 §4 (cells 18, 34; exported from notebook)<br>`rq2.status` → D3 §2.1 (cells 15; exported from notebook) | originated_2007_2018 |  |
| `rq2-vintage-status` | `#/default-risk` | Loan status by vintage | Interactive, full data | `rq2.vintage_status` → D3 §3.1 (cells 16; derived exact) | originated_2007_2018 |  |
| `rq2-maturity-matrix` | `#/default-risk` | Maturity rule | Interactive, full data | `rq2.maturity` → D3 §3.2 (cells 16; exported from notebook) | originated_2007_2018 |  |
| `rq2-split-timeline` | `#/default-risk` | Out-of-time split and vintage default rates | Interactive, full data | `rq2.vintage_risk` → D3 §4.1 (cells 19; exported from notebook)<br>`rq2.cohort` → D3 §4 (cells 18, 34; exported from notebook) | mature_resolved, originated_2007_2018 |  |
| `rq2-risk-by-band` | `#/default-risk` | Default rate by feature band | Interactive, full data | `rq2.risk_bands` → D3 §8 (cells 23; exported from notebook) | mature_resolved |  |
| `rq2-smd` | `#/default-risk` | Standardised mean differences | Interactive, full data | `rq2.smd` → D3 §7 (cells 22; exported from notebook) | mature_resolved |  |
| `rq2-missingness` | `#/default-risk` | Informative missingness | Interactive, full data | `rq2.missingness` → D3 §6 (cells 21; exported from notebook) | mature_resolved |  |
| `rq2-vif-iv` | `#/default-risk` | Information value and VIF | Interactive, full data | `rq2.iv` → D4 §- (cells 27; exported from notebook)<br>`rq2.vif` → D4 §- (cells 28; exported from notebook) | train_2007_2013_pooled |  |
| `rq2-correlation` | `#/default-risk` | Correlated feature pairs | Interactive, partial export | `rq2.correlated_pairs` → D3 §10 (cells 25; exported from notebook)<br>`rq2.engineered` → D3 §9.1 (cells 24; exported from notebook) | mature_resolved | Full matrices not exported (correlation_matrices). |
| `rq2-odds-forest` | `#/default-risk` | Explanatory logit odds ratios | Interactive, full data | `rq2.econ_logit` → D4 §- (cells 30; exported from notebook) | train_2007_2013_36m | Report D4 missing; values from notebook cells. |
| `rq2-odds-calculator` | `#/default-risk` | Odds-to-probability calculator | Illustrative (synthetic inputs) | `rq2.econ_logit` → D4 §- (cells 30; exported from notebook) | train_2007_2013_36m |  |
| `rq2-specification` | `#/default-risk` | Logit specification tests | Interactive, full data | `rq2.specification` → D4 §- (cells 31, 32; exported from notebook) | valid_2014_36m |  |
| `rq2-model-leaderboard` | `#/models` | 2015 out-of-time leaderboard | Interactive, full data | `rq2.final_2015` → D5 §9 (cells 42; exported from notebook)<br>`rq2.leaderboard_2014` → D5 §3 (cells 31, 37, 38; exported from notebook) | issued_2015_36m_resolved, valid_2014_36m |  |
| `rq2-calibration-gap` | `#/models` | 2015 calibration gap | Interactive, partial export | `rq2.final_2015` → D5 §9 (cells 42; exported from notebook)<br>`rq2.calibration_2014` → D5 §8 (cells 41; exported from notebook) | issued_2015_36m_resolved, valid_2014_36m | Bin-level 2015 calibration not exported (calibration_bins_2015). |
| `rq2-roc-pr` | `#/models` | ROC and precision–recall curves | Original figure only | `rq2.final_2015` → D5 §9 (cells 42; exported from notebook) | issued_2015_36m_resolved | Curve arrays not exported (roc_pr_2015). |
| `rq2-deciles` | `#/models` | 2014 risk-group tables | Interactive, partial export | `rq2.deciles_2014` → D4 §- (cells 33; exported from notebook) | valid_2014_36m | Benchmark and logit models only. |
| `rq2-ablation` | `#/models` | Information-set ablation | Interactive, full data | `rq2.ablation` → D5 §4 (cells 37; exported from notebook)<br>`rq2.ml_initial` → D5 §3 (cells 35, 36; exported from notebook) | valid_2014_36m |  |
| `rq2-tuning` | `#/models` | Hyperparameter tuning | Interactive, full data | `rq2.tuning` → D5 §5 (cells 38; exported from notebook) | valid_2014_36m |  |
| `rq2-shap` | `#/models` | SHAP importance | Interactive, partial export | `rq2.shap` → D5 §6 (cells 39; exported from notebook) | valid_2014_36m | Per-loan SHAP not exported (shap_dependence_bins). |
| `rq2-stability` | `#/models` | Characteristic and score stability | Interactive, full data | `rq2.stability` → D5 §7 (cells 40; exported from notebook) | valid_2014_36m |  |
| `rq3-volume-frontier` | `#/risk-lab` | Fixed-volume default frontier | Interactive, full data | `rq3.fixed_volume` → D6 §3.3 (cells 44, 45; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-selection-ledger` | `#/risk-lab` | Selection ledger | Interactive, full data | `rq3.fixed_volume` → D6 §3.3 (cells 44, 45; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-default-exclusion` | `#/risk-lab` | Default exclusion vs random | Interactive, full data | `rq3.fixed_volume` → D6 §3.3 (cells 44, 45; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-capital-volume` | `#/risk-lab` | Capital vs count retained | Interactive, full data | `rq3.fixed_volume` → D6 §3.3 (cells 44, 45; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-objective-switch` | `#/risk-lab?mode=capital` | Objective A vs B at 80% capital | Interactive, full data | `rq3.capital_80` → D6 §4.2 (cells 46; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-capital-frontier` | `#/risk-lab?mode=capital` | Capital frontier (objective B) | Interactive, partial export | `rq3.capital_frontier` → D6 §4.5 (cells 46; exported from notebook) | issued_2015_36m_resolved | Objective A frontier not exported. |
| `rq3-appetite` | `#/risk-lab?mode=appetite` | Risk appetite and PD stress | Interactive, partial export | `rq3.appetite` → D6 §5.2 (cells 47; exported from notebook) | issued_2015_36m_resolved | 27 of 75 combinations exported. |
| `rq3-paired-ci` | `#/risk-lab?mode=paired` | Paired evidence vs LC | Interactive, full data | `rq3.paired` → D6 §6 (cells 48; exported from notebook) | issued_2015_36m_resolved |  |
| `rq3-swaps` | `#/risk-lab?mode=paired` | Decision swaps | Interactive, full data | `rq3.paired` → D6 §6 (cells 48; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-cashflow-identity` | `#/profit-lab` | Cash-flow reconciliation | Interactive, full data | `rq4.accounting` → D7 §4 (cells 50; exported from notebook) | resolved_36m_2007_2015 |  |
| `rq4-loss-waterfall` | `#/profit-lab` | Loss severity waterfall | Interactive, full data | `rq4.severity` → D7 §5 (cells 51; exported from notebook) | train_defaults_2007_2013 |  |
| `rq4-vintage-economics` | `#/profit-lab` | NPV by period and outcome | Interactive, full data | `rq4.npv_summary` → D7 §6 (cells 52; exported from notebook)<br>`rq4.severity` → D7 §5 (cells 51; exported from notebook) | resolved_36m_2007_2015, train_defaults_2007_2013 |  |
| `rq4-single-loan-calculator` | `#/profit-lab` | Single-loan calculator | Illustrative (synthetic inputs) | none (synthetic inputs) | - |  |
| `rq4-payoff-heatmap` | `#/profit-lab` | Segment payoff ratios | Interactive, partial export | `rq4.payoffs` → D7 §7 (cells 53; exported from notebook) | train_2007_2013_36m | 10 of 72 rows exported. |
| `rq4-break-even` | `#/profit-lab` | Break-even PD by rate band | Interactive, full data | `rq4.break_even` → D7 §8 (cells 54; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-profit-v-risk` | `#/profit-lab` | Expected return lines | Interactive, partial export | `rq4.payoffs` → D7 §7 (cells 53; exported from notebook) | train_2007_2013_36m |  |
| `rq4-profit-policy` | `#/profit-lab` | Positive expected profit policy | Interactive, full data | `rq4.break_even` → D7 §8 (cells 54; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-error-decomposition` | `#/profit-lab` | Forecast error decomposition | Interactive, full data | `rq4.error_decomposition` → D7 §9 (cells 55; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-policy-frontier` | `#/profit-lab` | Policy frontier | Interactive, partial export | `rq4.volume_frontier` → D7 §10 (cells 56; exported from notebook)<br>`rq4.capital_frontier` → D7 §11 (cells 57; exported from notebook) | issued_2015_36m_resolved | Full ledgers only at 71.94% count and 60%/80% budget. |
| `rq4-recalibration-stress` | `#/profit-lab` | Payoff window × PD stress | Interactive, full data | `rq4.payoff_window` → D7 §12 (cells 58; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-joint-optimizer` | `#/profit-lab` | Joint budget and risk limit | Interactive, full data | `rq4.joint` → D7 §13 (cells 59; exported from notebook) | issued_2015_36m_resolved |  |
| `rq4-sensitivity` | `#/profit-lab` | Scenario sensitivity | Interactive, full data | `rq4.sensitivity` → D7 §14 (cells 60; exported from notebook) | issued_2015_36m_resolved |  |

## Missing sources

- D4 (lending_club_rq2_econometrics_final.md) is referenced by the research reports but is not present in the repository

## Export requests

Figures marked partial or figure-only become fully interactive once the notebook exports these artefacts:

| Request | Needs | Task | Charts |
|---|---|---|---|
| `roc_pr_2015` | decision_population_2015.parquet (Kaggle) | roc_curve / precision_recall_curve for each frozen 2015 score, reduced to <=200 points with endpoints retained | `rq2-roc-pr` |
| `calibration_bins_2015` | decision_population_2015.parquet | quantile-bin mean predicted PD, observed rate and counts per model (raw and calibrated) | `rq2-calibration-gap` |
| `dense_fixed_volume` | decision_population_2015.parquet + seed-42 tie values | cumulative aggregates on a finer predefined retention grid using the notebook's tie-breaker | `rq3-volume-frontier` |
| `appetite_full_grid` | risk_appetite_df | all 75 model x appetite x stress rows | `rq3-appetite` |
| `capital_objective_a_frontier` | capital_policy_df | objective A rows for every capital target and model | `rq3-objective-switch` |
| `payoff_segments_full` | segment_payoffs | all 72 rate x amount x outcome rows | `rq4-payoff-heatmap` |
| `rq4_frontier_ledgers` | economic_frontier_df, profit_capital_df | expected NPV, loans, capital, default rate at every grid point (only realised NPV was printed) | `rq4-policy-frontier` |
| `shap_dependence_bins` | SHAP arrays (validation sample) | aggregated dependence bins; beeswarm shown as original figure only | `rq2-shap` |
| `correlation_matrices` | pearson_corr, spearman_corr | full matrices as JSON | `rq2-correlation` |
| `econometrics_report_d4` | lending_club_rq2_econometrics_final.md | add the D4 report to reports/; site currently cites notebook cells 27–33 directly | `rq2-odds-forest`, `rq2-specification`, `rq2-vif-iv` |

## Reports

- **D0** Initial data audit
- **D1** RQ1 underwriting findings
- **D2** RQ1 final
- **D3** RQ2 exploratory findings
- **D4** RQ2 econometrics (not in repository)
- **D5** RQ2 machine learning
- **D6** RQ3 default minimisation
- **D7** RQ4 profit maximisation
