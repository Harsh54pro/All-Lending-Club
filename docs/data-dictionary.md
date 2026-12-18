# Data dictionary

All site data are static JSON files under `web/public/data/`, produced by `scripts/export_web_data.py` from the notebook's exported tables (`results/tables/`) and checked by `scripts/validate_web_data.py`.

## Conventions

- **Rates and shares** are fractions in [0, 1] (`0.148863`, not `14.89`). Percentage-point differences are stored with unit `pp`.
- **Money** is whole US dollars (`7934300`, not `7.9343`). Reports quote $M at 4 dp, so values are exact to $100.
- **Counts** are integers. **Missing** values are `null`, never `0` or `""`.
- No row describes an individual borrower or loan; every dataset is an aggregate.

## Envelope

Every file has the same top-level shape:

```json
{
  "schema_version": "1.0.0",
  "dataset_id": "rq3.fixed_volume",
  "title": "…",
  "cohort_id": "test_2015_36m",
  "cohort": {
    "label": "…",
    "n": 283026
  },
  "source": {
    "report_id": "D6",
    "section": "3.3",
    "report_url": "https://github.com/…/reports/…md",
    "notebook_cells": [
      52
    ],
    "evidence_type": "exported_from_notebook",
    "precision_note": "…"
  },
  "units": {
    "requested_retention": "fraction",
    "actual_defaults": "count"
  },
  "rows": [
    "…"
  ]
}
```

`evidence_type` is one of `reported_output`, `exported_from_notebook`, `derived_exact`, `illustrative`, and so on: see `web/src/data/types.ts`. Some datasets carry extra keys (for example `policy` or `series`) documented in the table below.

## Datasets

| Dataset | File | Rows | Cohort | Columns (unit) | Extra keys |
|---|---|---|---|---|---|
| `meta.models` | `meta/models.json` | 9 | illustrative | `model_id`, `label`, `short`, `information_set`, `color`, `line` | `information_sets` |
| `meta.policies` | `meta/policies.json` | 5 | illustrative | `policy_id`, `label`, `color`, `line` |  |
| `rq1.annual_records` | `rq1/annual_records.json` | 12 | raw_files_by_year | `year`, `accepted` (count), `rejected` (count), `total` (count), `issued_record_share` (fraction) |  |
| `rq1.boundaries` | `rq1/boundaries.json` | 0 | originated_2007_2018 |  | `series`, `annotations` |
| `rq1.data_scope` | `rq1/data_scope.json` | 2 | raw_files_2007_2018 | `dataset`, `records` (count), `fields` (count), `share` (fraction), `probable_metadata_rows`, `identical_rows` | `notes` |
| `rq1.employment_ablation` | `rq1/employment_ablation.json` | 2 | acceptance_sample_300k | `model`, `with_employment`, `roc_auc` (probability), `average_precision` (probability), `brier` (score), `log_loss` (score), `predicted_share` (fraction), `observed_share` (fraction) | `no_skill_average_precision` |
| `rq1.feature_audit` | `rq1/feature_audit.json` | 8 | raw_files_2007_2018 | `accepted_feature`, `rejected_feature`, `accepted_missing` (fraction), `rejected_missing` (fraction), `accepted_unique` (count), `rejected_unique` (count), `caveat`, `rq1_model_use` |  |
| `rq1.glm` | `rq1/glm.json` | 41 | acceptance_sample_300k | `term`, `group`, `level`, `coefficient`, `odds_ratio` (ratio), `ci_lower` (ratio), `ci_upper` (ratio), `p_value` (probability), `p_value_rounded_zero`, `separation_warning` | `n_obs`, `references`, `fit` |
| `rq1.rejected_diagnostics` | `rq1/rejected_diagnostics.json` | 11 | raw_files_by_year | `metric`, `values` (fraction of rejected records in year) | `risk_score_quantiles` |
| `rq1.selection_bands` | `rq1/selection_bands.json` | 36 | raw_files_2007_2018 | `band`, `accepted` (count), `rejected` (count), `total` (count), `issued_record_share` (fraction), `feature` |  |
| `rq2.ablation` | `rq2/ablation.json` | 7 | valid_2014_36m | `set`, `label`, `features`, `best_iteration`, `train_auc`, `roc_auc` (probability), `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `predicted_pd` (fraction), `time_sec`, `auc_delta_vs_a` (AUC difference) |  |
| `rq2.calibration_2014` | `rq2/calibration_2014.json` | 12 | valid_2014_36m | `model`, `method`, `roc_auc`, `gini`, `average_precision`, `ks`, `brier` (score), `log_loss` (score), `predicted_pd` (fraction), `observed_pd` (fraction) | `selected` |
| `rq2.cohort` | `rq2/cohort.json` | 6 | originated_2007_2018 | `population`, `total` (count), `non_default` (count), `default` (count), `unresolved` (count), `coverage` (fraction), `observed_pd` (fraction), `originated_usd` (USD (converted from $M)) | `raw_accepted_records`, `metadata_rows_excluded`, `split` |
| `rq2.correlated_pairs` | `rq2/correlated_pairs.json` | 7 | mature_resolved | `feature_1`, `feature_2`, `pearson` | `spearman_pairs_from_report`, `spearman_precision_note` |
| `rq2.deciles_2014` | `rq2/deciles_2014.json` | 0 | valid_2014_36m |  | `tables` |
| `rq2.econ_logit` | `rq2/econ_logit.json` | 48 | train_2007_2013_36m | `term`, `group`, `level`, `unit`, `coefficient`, `odds_ratio` (ratio per stated unit), `ci_lower`, `ci_upper`, `p_value` (probability), `p_value_rounded_zero` | `references`, `derived` |
| `rq2.engineered` | `rq2/engineered.json` | 8 | mature_resolved | `feature`, `count`, `mean`, `std`, `min`, `p01`, `p05`, `median`, `p95`, `p99`, `max` |  |
| `rq2.final_2015` | `rq2/final_2015.json` | 8 | issued_2015_36m_resolved | `model_id`, `model`, `roc_auc` (probability), `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `mean_predicted_pd` (fraction), `observed_pd` (fraction), `expected_defaults_approx`, `underprediction_pp` (percentage points) |  |
| `rq2.iv` | `rq2/iv.json` | 15 | train_2007_2013_pooled | `feature`, `information_value` (IV) | `woe_tables`, `heuristics` |
| `rq2.leaderboard_2014` | `rq2/leaderboard_2014.json` | 6 | valid_2014_36m | `model_id`, `variant`, `roc_auc` (probability), `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `mean_predicted_pd` (fraction), `observed_pd` |  |
| `rq2.maturity` | `rq2/maturity.json` | 21 | originated_2007_2018 | `year`, `term_months`, `total` (count), `resolved` (count), `resolved_share` (fraction) | `maturity_rule`, `snapshot_note` |
| `rq2.missingness` | `rq2/missingness.json` | 37 | mature_resolved | `feature`, `dtype`, `unique`, `missing_count` (count), `missing_share` (fraction), `pd_missing` (fraction), `pd_observed` (fraction), `gap_pp` (percentage points) | `post_origination_fields` |
| `rq2.ml_initial` | `rq2/ml_initial.json` | 4 | valid_2014_36m | `model`, `algorithm`, `information_set`, `best_iteration`, `train_auc`, `roc_auc`, `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `predicted_pd` (fraction), `observed_pd`, `time_sec` (seconds per fit), `auc_gap` |  |
| `rq2.preprocessing` | `rq2/preprocessing.json` | 13 | train_2007_2013_36m | `feature`, `lower_bound` (feature units), `upper_bound` (feature units), `median` (feature units) |  |
| `rq2.risk_bands` | `rq2/risk_bands.json` | 54 | mature_resolved | `feature`, `unit`, `order`, `band`, `loans` (count), `defaults` (count), `observed_pd` (fraction), `small_sample` | `baseline_pd` |
| `rq2.shap` | `rq2/shap.json` | 29 | valid_2014_36m | `feature`, `independent_mean_abs`, `independent_share`, `contract_mean_abs`, `contract_share` |  |
| `rq2.smd` | `rq2/smd.json` | 15 | mature_resolved | `feature`, `mean_non_default`, `mean_default`, `median_non_default`, `median_default`, `mean_difference`, `smd` (standard deviations) | `population_counts` |
| `rq2.specification` | `rq2/specification.json` | 3 | valid_2014_36m | `model`, `parameters`, `log_likelihood` (nats), `aic`, `bic`, `mcfadden_r2`, `roc_auc` (probability), `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `predicted_pd` (fraction), `observed_pd` (fraction) | `lr_tests`, `benchmarks` |
| `rq2.stability` | `rq2/stability.json` | 29 | valid_2014_36m | `feature`, `csi` (index), `status` | `score_psi`, `thresholds` |
| `rq2.status` | `rq2/status.json` | 10 | originated_2007_2018 | `status`, `count` (count), `share` (fraction), `outstanding_principal_usd` (USD) | `label_map` |
| `rq2.tuning` | `rq2/tuning.json` | 12 | valid_2014_36m | `information_set`, `configuration`, `best_iteration`, `train_auc`, `roc_auc` (probability), `gini`, `average_precision`, `ks`, `brier`, `log_loss`, `predicted_pd`, `gap` (AUC difference), `time_sec` (seconds per fit) | `selected` |
| `rq2.vif` | `rq2/vif.json` | 14 | train_2007_2013_pooled | `feature`, `vif` (ratio), `tolerance` (fraction) | `complete_case_coverage` |
| `rq2.vintage_risk` | `rq2/vintage_risk.json` | 13 | mature_resolved | `year`, `term_months`, `total` (count), `known` (count), `defaults` (count), `observed_pd` (fraction), `average_loan_usd` (USD), `total_loan_usd` (USD), `coverage` (fraction) |  |
| `rq2.vintage_status` | `rq2/vintage_status.json` | 12 | originated_2007_2018 | `year`, `non_default` (count), `default` (count), `current` (count), `grace` (count), `late_16_30` (count), `late_31_120` (count) |  |
| `rq3.appetite` | `rq3/appetite.json` | 27 | issued_2015_36m_resolved | `model_id`, `appetite` (fraction (mean PD limit)), `stress` (multiplier), `loans`, `approval_rate`, `stressed_mean_pd`, `original_mean_pd`, `observed_pd` (fraction), `capital_deployed_usd` (USD), `breach` | `grid`, `solver` |
| `rq3.capital_80` | `rq3/capital_80.json` | 10 | issued_2015_36m_resolved | `model_id`, `objective`, `objective_label`, `capital_target`, `capital_retained`, `overshoot_usd`, `loans`, `approval_rate`, `capital_deployed_usd` (USD), `average_loan_usd`, `expected_defaults`, `actual_defaults`, `observed_pd` (fraction), `expected_defaulted_principal_usd` (USD), `observed_defaulted_principal_usd` (USD), `capital_weighted_pd` (fraction) |  |
| `rq3.capital_frontier` | `rq3/capital_frontier.json` | 40 | issued_2015_36m_resolved | `model_id`, `capital_target` (fraction), `capital_weighted_observed_pd` (fraction) |  |
| `rq3.fixed_volume` | `rq3/fixed_volume.json` | 55 | issued_2015_36m_resolved | `model_id`, `requested_retention` (fraction), `loans_retained`, `loans_excluded`, `expected_defaults`, `actual_defaults` (count), `mean_predicted_pd`, `observed_pd` (fraction), `relative_rate_reduction_vs_all`, `historical_defaults_excluded`, `share_defaults_excluded`, `nondefault_loans_excluded`, `capital_deployed_usd` (USD), `capital_retained`, `calibration_gap_pp` (percentage points (observed − predicted)) | `grid`, `solver` |
| `rq3.paired` | `rq3/paired.json` | 20 | issued_2015_36m_resolved | `model_id`, `retention`, `lc_defaults`, `challenger_defaults`, `net_fewer_defaults` (count), `relative_reduction` (fraction), `ci_lower` (count), `ci_upper` (count), `removed`, `introduced`, `decisions_differ`, `p_value`, `p_value_bound`, `holm_p_value`, `holm_p_value_bound` |  |
| `rq3.population` | `rq3/population.json` | 5 | issued_2015_36m_resolved | `model_id`, `loans`, `expected_defaults` (count (sum of PD)), `actual_defaults`, `mean_predicted_pd`, `observed_pd`, `min_pd` (fraction), `max_pd` (fraction) | `capital_weighted_observed_pd`, `capital_target_80_usd` |
| `rq4.accounting` | `rq4/accounting.json` | 3 | resolved_36m_2007_2015 | `reconstruction`, `mean_diff_usd`, `median_diff_usd`, `mae_usd`, `p99_abs_usd`, `within_1`, `within_10` | `cash_summary` |
| `rq4.break_even` | `rq4/break_even.json` | 6 | issued_2015_36m_resolved | `rate_band`, `loans`, `mean_pd` (fraction), `mean_break_even_pd` (fraction), `mean_expected_return` (fraction), `positive_ep_share` (fraction) | `distribution`, `policy` |
| `rq4.capital_frontier` | `rq4/capital_frontier.json` | 40 | issued_2015_36m_resolved | `policy_id`, `budget` (fraction of $3.6243B), `approx_npv_usd` (USD (from $M)) | `details` |
| `rq4.error_decomposition` | `rq4/error_decomposition.json` | 2 | issued_2015_36m_resolved | `portfolio`, `loans`, `expected_usd`, `outcome_conditioned_usd`, `approx_npv_usd`, `pd_error_usd`, `payoff_error_usd`, `total_error_usd`, `pd_share`, `payoff_share` | `by_rate` |
| `rq4.joint` | `rq4/joint.json` | 16 | issued_2015_36m_resolved | `budget` (fraction), `appetite` (fraction), `penalty`, `loans`, `retention`, `capital_deployed_usd`, `utilization`, `stressed_mean_pd`, `observed_pd`, `expected_npv_usd`, `approx_npv_usd`, `realized_return`, `breach` | `stress`, `payoff_window` |
| `rq4.npv_summary` | `rq4/npv_summary.json` | 9 | resolved_36m_2007_2015 | `period`, `outcome`, `loans`, `mean_months`, `funded_usd`, `net_cash_surplus_usd`, `approx_npv_usd`, `mean_npv_usd`, `median_npv_usd`, `npv_return` (fraction), `share_negative` (fraction) | `assumptions`, `duration_diagnostics` |
| `rq4.payoff_window` | `rq4/payoff_window.json` | 9 | issued_2015_36m_resolved | `window`, `stress`, `portfolio_expected_usd`, `loans`, `retention` (fraction), `capital_deployed_usd`, `selected_expected_usd`, `approx_npv_usd`, `observed_pd`, `realized_return` |  |
| `rq4.payoffs` | `rq4/payoffs.json` | 10 | train_2007_2013_36m | `row`, `rate_band`, `amount_band`, `default`, `observations` (count), `mean_payoff` (fraction of funded principal), `median_payoff`, `payoff_std`, `global_payoff`, `shrunk_payoff` (fraction of funded principal) | `total_segment_rows`, `exported_rows`, `global`, `shrinkage_k`, `test_summary` |
| `rq4.population` | `rq4/population.json` | 3 | resolved_36m_2007_2015 | `period`, `loans` (count), `defaults` (count), `observed_pd` (fraction), `issued_usd`, `funded_usd`, `total_payments_usd` | `audit`, `issued_funded_discrepancy` |
| `rq4.sensitivity` | `rq4/sensitivity.json` | 36 | issued_2015_36m_resolved | `scenario`, `policy_id`, `funding_rate`, `upfront_cost`, `recovery_delay_months`, `pd_stress`, `loans`, `retention`, `capital_deployed_usd`, `expected_npv_usd`, `approx_npv_usd`, `improvement_vs_all_usd`, `realized_return`, `observed_pd` (fraction) | `timing_by_scenario`, `default_timing` |
| `rq4.severity` | `rq4/severity.json` | 7 | train_defaults_2007_2013 | `measure`, `count`, `mean`, `std`, `min`, `p01`, `p05`, `p25`, `median`, `p75`, `p95`, `p99`, `max` | `checks`, `vintage` |
| `rq4.volume_frontier` | `rq4/volume_frontier.json` | 44 | issued_2015_36m_resolved | `policy_id`, `retention` (fraction (K/N)), `approx_npv_usd` (USD (from $M, ±$50)) | `detail_at_positive_ep_count`, `pd_sources` |

## Adding a new vintage

1. Rerun the notebook on the new data so that `results/tables/` holds the new printed tables (same names).
2. `python scripts/export_web_data.py --tables results/tables --reports reports --out web/public/data`
3. `python scripts/validate_web_data.py`. Fixture checks pinned to the 2015 cohort will fail by design; update the fixtures in that script together with the report numbers they come from.
4. `cd web && npm test && npm run build`, then review titles that quote specific numbers.
