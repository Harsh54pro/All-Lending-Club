# Results extracted from `all-lending-club-reboot.ipynb`

Generated automatically from the notebook's saved outputs (figures as PNG, pandas tables as CSV, printed output as TXT).
`cellNN` is the cell's position in the notebook (0-based).

## Data audit

Write-up: [lending_club_initial_audit.md](../reports/lending_club_initial_audit.md)

| cell | kind | label | file |
|---|---|---|---|
| 0 | table 5x152 | Rejected dataset: (27648741, 9) | [cell00_t01_rejected_dataset_27648741_9.csv](tables/00_data_audit/cell00_t01_rejected_dataset_27648741_9.csv) |
| 0 | table 5x10 | table 2 | [cell00_t02_table_2.csv](tables/00_data_audit/cell00_t02_table_2.csv) |
| 0 | printed output |  | [cell00_output.txt](text_outputs/00_data_audit/cell00_output.txt) |
| 1 | table 151x7 | ACCEPTED DATASET | [cell01_t01_accepted_dataset.csv](tables/00_data_audit/cell01_t01_accepted_dataset.csv) |
| 1 | table 9x7 | REJECTED DATASET | [cell01_t02_rejected_dataset.csv](tables/00_data_audit/cell01_t02_rejected_dataset.csv) |
| 1 | printed output |  | [cell01_output.txt](text_outputs/00_data_audit/cell01_output.txt) |
| 2 | table 113x9 | Numerical statistics: | [cell02_t01_numerical_statistics.csv](tables/00_data_audit/cell02_t01_numerical_statistics.csv) |
| 2 | table 38x5 | Categorical statistics: | [cell02_t02_categorical_statistics.csv](tables/00_data_audit/cell02_t02_categorical_statistics.csv) |
| 2 | table 3x9 | Numerical statistics: | [cell02_t03_numerical_statistics.csv](tables/00_data_audit/cell02_t03_numerical_statistics.csv) |
| 2 | table 6x5 | Categorical statistics: | [cell02_t04_categorical_statistics.csv](tables/00_data_audit/cell02_t04_categorical_statistics.csv) |
| 2 | printed output |  | [cell02_output.txt](text_outputs/00_data_audit/cell02_output.txt) |
| 3 | table 8x9 | Examine credit scores separately | [cell03_t01_examine_credit_scores_separately.csv](tables/00_data_audit/cell03_t01_examine_credit_scores_separately.csv) |
| 3 | table 8x3 | Accepted FICO scores: | [cell03_t02_accepted_fico_scores.csv](tables/00_data_audit/cell03_t02_accepted_fico_scores.csv) |
| 3 | printed output | Examine credit scores separately | [cell03_examine_credit_scores_separately.txt](text_outputs/00_data_audit/cell03_examine_credit_scores_separately.txt) |

## RQ1 - Historical underwriting & acceptance

Write-up: [lending_club_underwriting_findings.md](../reports/lending_club_underwriting_findings.md), [lending_club_rq1_final.md](../reports/lending_club_rq1_final.md)

**cell 4 - accepted vs rejected records  historical acceptance share**

![accepted vs rejected records  historical acceptance share](figures/01_rq1_underwriting/fig01_cell04_accepted_vs_rejected_records__historical_acceptance_share.png)

**cell 8 - acceptance share by loan amount**

![acceptance share by loan amount](figures/01_rq1_underwriting/fig02_cell08_acceptance_share_by_loan_amount.png)

**cell 8 - acceptance share by dti**

![acceptance share by dti](figures/01_rq1_underwriting/fig03_cell08_acceptance_share_by_dti.png)

**cell 8 - acceptance share by employment length**

![acceptance share by employment length](figures/01_rq1_underwriting/fig04_cell08_acceptance_share_by_employment_length.png)

| cell | kind | label | file |
|---|---|---|---|
| 4 | table 12x5 | table 1 | [cell04_t01_table_1.csv](tables/01_rq1_underwriting/cell04_t01_table_1.csv) |
| 5 | table 12x3 | ============================================================ | [cell05_t01_output.csv](tables/01_rq1_underwriting/cell05_t01_output.csv) |
| 5 | table 12x3 | ============================================================ | [cell05_t02_output.csv](tables/01_rq1_underwriting/cell05_t02_output.csv) |
| 5 | table 12x3 | ============================================================ | [cell05_t03_output.csv](tables/01_rq1_underwriting/cell05_t03_output.csv) |
| 5 | table 12x3 | EMPLOYMENT LENGTH DISTRIBUTION | [cell05_t04_employment_length_distribution.csv](tables/01_rq1_underwriting/cell05_t04_employment_length_distribution.csv) |
| 5 | table 4x3 | POLICY CODE DISTRIBUTION | [cell05_t05_policy_code_distribution.csv](tables/01_rq1_underwriting/cell05_t05_policy_code_distribution.csv) |
| 5 | printed output | Employment length | [cell05_employment_length.txt](text_outputs/01_rq1_underwriting/cell05_employment_length.txt) |
| 6 | table 12x8 | ============================================================ | [cell06_t01_output.csv](tables/01_rq1_underwriting/cell06_t01_output.csv) |
| 6 | table 12x8 | ============================================================ | [cell06_t02_output.csv](tables/01_rq1_underwriting/cell06_t02_output.csv) |
| 6 | table 12x8 | ============================================================ | [cell06_t03_output.csv](tables/01_rq1_underwriting/cell06_t03_output.csv) |
| 6 | printed output | Accepted loan characteristics by year | [cell06_accepted_loan_characteristics_by_year.txt](text_outputs/01_rq1_underwriting/cell06_accepted_loan_characteristics_by_year.txt) |
| 7 | table 11x13 | Rejected dataset: yearly diagnostic percentages | [cell07_t01_rejected_dataset_yearly_diagnostic_percentages.csv](tables/01_rq1_underwriting/cell07_t01_rejected_dataset_yearly_diagnostic_percentages.csv) |
| 7 | table 12x6 | Rejected risk score quantiles by year: | [cell07_t02_rejected_risk_score_quantiles_by_year.csv](tables/01_rq1_underwriting/cell07_t02_rejected_risk_score_quantiles_by_year.csv) |
| 7 | printed output |  | [cell07_output.txt](text_outputs/01_rq1_underwriting/cell07_output.txt) |
| 8 | table 11x5 | Loan Amount | [cell08_t01_loan_amount.csv](tables/01_rq1_underwriting/cell08_t01_loan_amount.csv) |
| 8 | table 13x5 | Debt-to-Income Ratio | [cell08_t02_debt_to_income_ratio.csv](tables/01_rq1_underwriting/cell08_t02_debt_to_income_ratio.csv) |
| 8 | table 12x5 | Rejected observations outside bins: 0 | [cell08_t03_rejected_observations_outside_bins_0.csv](tables/01_rq1_underwriting/cell08_t03_rejected_observations_outside_bins_0.csv) |
| 8 | printed output | 1. Loan amount | [cell08_1_loan_amount.txt](text_outputs/01_rq1_underwriting/cell08_1_loan_amount.txt) |
| 9 | table 5x7 | Sampling weights restore original class proportions | [cell09_t01_sampling_weights_restore_original_class_proportion.csv](tables/01_rq1_underwriting/cell09_t01_sampling_weights_restore_original_class_proportion.csv) |
| 9 | printed output | Sampling weights restore original class proportions | [cell09_sampling_weights_restore_original_class_proportion.txt](text_outputs/01_rq1_underwriting/cell09_sampling_weights_restore_original_class_proportion.txt) |
| 10 | table 41x6 | ================================================================================ | [cell10_t01_output.csv](tables/01_rq1_underwriting/cell10_t01_output.csv) |
| 10 | printed output | Exclude amounts never observed among accepted loans | [cell10_exclude_amounts_never_observed_among_accepted_loan.txt](text_outputs/01_rq1_underwriting/cell10_exclude_amounts_never_observed_among_accepted_loan.txt) |
| 11 | table 2x8 | table 1 | [cell11_t01_table_1.csv](tables/01_rq1_underwriting/cell11_t01_table_1.csv) |
| 12 | printed output | Full accepted dataset | [cell12_full_accepted_dataset.txt](text_outputs/01_rq1_underwriting/cell12_full_accepted_dataset.txt) |

## RQ2 - Default drivers (exploratory)

Write-up: [lending_club_rq2_exploratory_findings.md](../reports/lending_club_rq2_exploratory_findings.md)

**cell 15 - distribution of loan outcomes**

![distribution of loan outcomes](figures/02_rq2_exploratory/fig05_cell15_distribution_of_loan_outcomes.png)

**cell 16 - loan outcome composition by origination year**

![loan outcome composition by origination year](figures/02_rq2_exploratory/fig06_cell16_loan_outcome_composition_by_origination_year.png)

**cell 19 - observed default rate across mature loan vintages**

![observed default rate across mature loan vintages](figures/02_rq2_exploratory/fig07_cell19_observed_default_rate_across_mature_loan_vintages.png)

**cell 22 - economic characteristics of defaulters vs non defaulters**

![economic characteristics of defaulters vs non defaulters](figures/02_rq2_exploratory/fig08_cell22_economic_characteristics_of_defaulters_vs_non_defaulters.png)

**cell 23 - default rate by feature band**

![default rate by feature band](figures/02_rq2_exploratory/fig09_cell23_default_rate_by_feature_band.png)

**cell 25 - spearman rank correlation matrix**

![spearman rank correlation matrix](figures/02_rq2_exploratory/fig10_cell25_spearman_rank_correlation_matrix.png)

**cell 27 - information value training population**

![information value training population](figures/02_rq2_exploratory/fig11_cell27_information_value_training_population.png)

**cell 28 - multicollinearity diagnostics**

![multicollinearity diagnostics](figures/02_rq2_exploratory/fig12_cell28_multicollinearity_diagnostics.png)

| cell | kind | label | file |
|---|---|---|---|
| 14 | printed output |  | [cell14_output.txt](text_outputs/02_rq2_exploratory/cell14_output.txt) |
| 15 | table 10x4 | table 1 | [cell15_t01_table_1.csv](tables/02_rq2_exploratory/cell15_t01_table_1.csv) |
| 16 | table 2x4 | Date coverage: | [cell16_t01_date_coverage.csv](tables/02_rq2_exploratory/cell16_t01_date_coverage.csv) |
| 16 | table 12x10 | Loan status counts by vintage: | [cell16_t02_loan_status_counts_by_vintage.csv](tables/02_rq2_exploratory/cell16_t02_loan_status_counts_by_vintage.csv) |
| 16 | table 12x10 | Loan status percentages by vintage: | [cell16_t03_loan_status_percentages_by_vintage.csv](tables/02_rq2_exploratory/cell16_t03_loan_status_percentages_by_vintage.csv) |
| 16 | table 21x5 | Outcome resolution by vintage and loan term: | [cell16_t04_outcome_resolution_by_vintage_and_loan_term.csv](tables/02_rq2_exploratory/cell16_t04_outcome_resolution_by_vintage_and_loan_term.csv) |
| 16 | printed output | Inspect available temporal coverage | [cell16_inspect_available_temporal_coverage.txt](text_outputs/02_rq2_exploratory/cell16_inspect_available_temporal_coverage.txt) |
| 17 | table 3x3 | Target distribution: | [cell17_t01_target_distribution.csv](tables/02_rq2_exploratory/cell17_t01_target_distribution.csv) |
| 17 | printed output | Mapping known binary loan outcomes | [cell17_mapping_known_binary_loan_outcomes.txt](text_outputs/02_rq2_exploratory/cell17_mapping_known_binary_loan_outcomes.txt) |
| 18 | table 6x9 | Conservative maturity-based selection | [cell18_t01_conservative_maturity_based_selection.csv](tables/02_rq2_exploratory/cell18_t01_conservative_maturity_based_selection.csv) |
| 18 | printed output | Conservative maturity-based selection | [cell18_conservative_maturity_based_selection.txt](text_outputs/02_rq2_exploratory/cell18_conservative_maturity_based_selection.txt) |
| 19 | table 13x9 | Visualize default rates | [cell19_t01_visualize_default_rates.csv](tables/02_rq2_exploratory/cell19_t01_visualize_default_rates.csv) |
| 20 | table 37x4 | Borrower financial capacity | [cell20_t01_borrower_financial_capacity.csv](tables/02_rq2_exploratory/cell20_t01_borrower_financial_capacity.csv) |
| 20 | printed output | Borrower financial capacity | [cell20_borrower_financial_capacity.txt](text_outputs/02_rq2_exploratory/cell20_borrower_financial_capacity.txt) |
| 21 | table 37x9 | table 1 | [cell21_t01_table_1.csv](tables/02_rq2_exploratory/cell21_t01_table_1.csv) |
| 22 | table 15x9 | Visualize standardized differences | [cell22_t01_visualize_standardized_differences.csv](tables/02_rq2_exploratory/cell22_t01_visualize_standardized_differences.csv) |
| 23 | table 10x4 | FICO_RANGE_LOW | [cell23_t01_fico_range_low.csv](tables/02_rq2_exploratory/cell23_t01_fico_range_low.csv) |
| 23 | table 10x4 | DTI | [cell23_t02_dti.csv](tables/02_rq2_exploratory/cell23_t02_dti.csv) |
| 23 | table 8x4 | ANNUAL_INC | [cell23_t03_annual_inc.csv](tables/02_rq2_exploratory/cell23_t03_annual_inc.csv) |
| 23 | table 11x4 | REVOL_UTIL | [cell23_t04_revol_util.csv](tables/02_rq2_exploratory/cell23_t04_revol_util.csv) |
| 23 | table 7x4 | INQ_LAST_6MTHS | [cell23_t05_inq_last_6mths.csv](tables/02_rq2_exploratory/cell23_t05_inq_last_6mths.csv) |
| 23 | table 8x4 | LOAN_AMNT | [cell23_t06_loan_amnt.csv](tables/02_rq2_exploratory/cell23_t06_loan_amnt.csv) |
| 23 | printed output |  | [cell23_output.txt](text_outputs/02_rq2_exploratory/cell23_output.txt) |
| 24 | table 8x11 | Valid income denominator | [cell24_t01_valid_income_denominator.csv](tables/02_rq2_exploratory/cell24_t01_valid_income_denominator.csv) |
| 24 | table 8x2 | Valid income denominator | [cell24_t02_valid_income_denominator.csv](tables/02_rq2_exploratory/cell24_t02_valid_income_denominator.csv) |
| 24 | printed output | Valid income denominator | [cell24_valid_income_denominator.txt](text_outputs/02_rq2_exploratory/cell24_valid_income_denominator.txt) |
| 25 | table 7x5 | Highly correlated feature pairs: | [cell25_t01_highly_correlated_feature_pairs.csv](tables/02_rq2_exploratory/cell25_t01_highly_correlated_feature_pairs.csv) |
| 25 | printed output | Identify highly correlated feature pairs | [cell25_identify_highly_correlated_feature_pairs.txt](text_outputs/02_rq2_exploratory/cell25_identify_highly_correlated_feature_pairs.txt) |
| 26 | table 4x4 | Explicitly flag logically questionable values | [cell26_t01_explicitly_flag_logically_questionable_values.csv](tables/02_rq2_exploratory/cell26_t01_explicitly_flag_logically_questionable_values.csv) |
| 26 | table 3x7 | Explicitly flag logically questionable values | [cell26_t02_explicitly_flag_logically_questionable_values.csv](tables/02_rq2_exploratory/cell26_t02_explicitly_flag_logically_questionable_values.csv) |
| 27 | table 15x3 | groups = groups.fillna("Missing") | [cell27_t01_groups_groups_fillna_missing.csv](tables/02_rq2_exploratory/cell27_t01_groups_groups_fillna_missing.csv) |
| 27 | table 35x9 | WOE TABLE: sub_grade | [cell27_t02_woe_table_sub_grade.csv](tables/02_rq2_exploratory/cell27_t02_woe_table_sub_grade.csv) |
| 27 | table 7x9 | WOE TABLE: grade | [cell27_t03_woe_table_grade.csv](tables/02_rq2_exploratory/cell27_t03_woe_table_grade.csv) |
| 27 | table 2x9 | WOE TABLE: term_months | [cell27_t04_woe_table_term_months.csv](tables/02_rq2_exploratory/cell27_t04_woe_table_term_months.csv) |
| 27 | table 10x9 | WOE TABLE: fico | [cell27_t05_woe_table_fico.csv](tables/02_rq2_exploratory/cell27_t05_woe_table_fico.csv) |
| 27 | table 10x9 | WOE TABLE: loan_to_income | [cell27_t06_woe_table_loan_to_income.csv](tables/02_rq2_exploratory/cell27_t06_woe_table_loan_to_income.csv) |
| 27 | printed output | Smoothing to prevent log(0) | [cell27_smoothing_to_prevent_log_0.txt](text_outputs/02_rq2_exploratory/cell27_smoothing_to_prevent_log_0.txt) |
| 28 | table 14x4 | Complete-case coverage (%): 99.329 | [cell28_t01_complete_case_coverage_99_329.csv](tables/02_rq2_exploratory/cell28_t01_complete_case_coverage_99_329.csv) |
| 28 | printed output | Training-only complete cases for preliminary VIF | [cell28_training_only_complete_cases_for_preliminary_vif.txt](text_outputs/02_rq2_exploratory/cell28_training_only_complete_cases_for_preliminary_vif.txt) |

## RQ2 - PD modelling (logit, LightGBM, XGBoost)

Write-up: [lending_club_rq2_machine_learning_final.md](../reports/lending_club_rq2_machine_learning_final.md)

**cell 31 - 2014 validation roc comparison**

![2014 validation roc comparison](figures/03_rq2_modelling/fig13_cell31_2014_validation_roc_comparison.png)

**cell 33 - 2014 validation probability calibration**

![2014 validation probability calibration](figures/03_rq2_modelling/fig14_cell33_2014_validation_probability_calibration.png)

**cell 33 - default concentration across risk groups**

![default concentration across risk groups](figures/03_rq2_modelling/fig15_cell33_default_concentration_across_risk_groups.png)

**cell 37 - incremental predictive value of information**

![incremental predictive value of information](figures/03_rq2_modelling/fig16_cell37_incremental_predictive_value_of_information.png)

**cell 39 - shap importance independent model**

![shap importance independent model](figures/03_rq2_modelling/fig17_cell39_shap_importance_independent_model.png)

**cell 39 - shap beeswarm independent model**

![shap beeswarm independent model](figures/03_rq2_modelling/fig18_cell39_shap_beeswarm_independent_model.png)

**cell 39 - shap importance contract model**

![shap importance contract model](figures/03_rq2_modelling/fig19_cell39_shap_importance_contract_model.png)

**cell 39 - shap beeswarm contract model**

![shap beeswarm contract model](figures/03_rq2_modelling/fig20_cell39_shap_beeswarm_contract_model.png)

**cell 40 - characteristic stability training vs 2014**

![characteristic stability training vs 2014](figures/03_rq2_modelling/fig21_cell40_characteristic_stability_training_vs_2014.png)

**cell 42 - 2015 out of time roc and calibration**

![2015 out of time roc and calibration](figures/03_rq2_modelling/fig22_cell42_2015_out_of_time_roc_and_calibration.png)

| cell | kind | label | file |
|---|---|---|---|
| 29 | table 13x4 | Testing population: (283026, 55) | [cell29_t01_testing_population_283026_55.csv](tables/03_rq2_modelling/cell29_t01_testing_population_283026_55.csv) |
| 29 | printed output | Primary modelling population: 36-month loans | [cell29_primary_modelling_population_36_month_loans.txt](text_outputs/03_rq2_modelling/cell29_primary_modelling_population_36_month_loans.txt) |
| 30 | table 48x7 | ================================================================================ | [cell30_t01_output.csv](tables/03_rq2_modelling/cell30_t01_output.csv) |
| 30 | printed output | Ensure categorical levels are consistent | [cell30_ensure_categorical_levels_are_consistent.txt](text_outputs/03_rq2_modelling/cell30_ensure_categorical_levels_are_consistent.txt) |
| 31 | table 3x10 | Historical default probability by sub-grade | [cell31_t01_historical_default_probability_by_sub_grade.csv](tables/03_rq2_modelling/cell31_t01_historical_default_probability_by_sub_grade.csv) |
| 32 | table 3x15 | Specification diagnostics | [cell32_t01_specification_diagnostics.csv](tables/03_rq2_modelling/cell32_t01_specification_diagnostics.csv) |
| 32 | table 2x5 | Specification diagnostics | [cell32_t02_specification_diagnostics.csv](tables/03_rq2_modelling/cell32_t02_specification_diagnostics.csv) |
| 32 | table 8x3 | Specification diagnostics | [cell32_t03_specification_diagnostics.csv](tables/03_rq2_modelling/cell32_t03_specification_diagnostics.csv) |
| 33 | table 10x8 | LENDING CLUB SUB-GRADE | [cell33_t01_lending_club_sub_grade.csv](tables/03_rq2_modelling/cell33_t01_lending_club_sub_grade.csv) |
| 33 | table 10x8 | LINEAR LOGISTIC | [cell33_t02_linear_logistic.csv](tables/03_rq2_modelling/cell33_t02_linear_logistic.csv) |
| 33 | table 10x8 | QUADRATIC LOGISTIC | [cell33_t03_quadratic_logistic.csv](tables/03_rq2_modelling/cell33_t03_quadratic_logistic.csv) |
| 33 | table 10x8 | INTERACTION LOGISTIC | [cell33_t04_interaction_logistic.csv](tables/03_rq2_modelling/cell33_t04_interaction_logistic.csv) |
| 33 | printed output | Risk ranking and probability calibration | [cell33_risk_ranking_and_probability_calibration.txt](text_outputs/03_rq2_modelling/cell33_risk_ranking_and_probability_calibration.txt) |
| 34 | table 3x5 | Contract-aware features: 29 | [cell34_t01_contract_aware_features_29.csv](tables/03_rq2_modelling/cell34_t01_contract_aware_features_29.csv) |
| 34 | printed output | Maintain the same population for fair comparison | [cell34_maintain_the_same_population_for_fair_comparison.txt](text_outputs/03_rq2_modelling/cell34_maintain_the_same_population_for_fair_comparison.txt) |
| 35 | table 2x13 | [300]	valid_0's binary_logloss: 0.376534 | [cell35_t01_300_valid_0_s_binary_logloss_0_376534.csv](tables/03_rq2_modelling/cell35_t01_300_valid_0_s_binary_logloss_0_376534.csv) |
| 35 | printed output |  | [cell35_output.txt](text_outputs/03_rq2_modelling/cell35_output.txt) |
| 36 | table 4x14 | [383]	validation_0-logloss:0.37685 | [cell36_t01_383_validation_0_logloss_0_37685.csv](tables/03_rq2_modelling/cell36_t01_383_validation_0_logloss_0_37685.csv) |
| 36 | printed output | Consolidated comparison | [cell36_consolidated_comparison.txt](text_outputs/03_rq2_modelling/cell36_consolidated_comparison.txt) |
| 37 | table 7x14 | Incremental feature-value analysis | [cell37_t01_incremental_feature_value_analysis.csv](tables/03_rq2_modelling/cell37_t01_incremental_feature_value_analysis.csv) |
| 38 | table 12x15 | Targeted hyperparameter optimization | [cell38_t01_targeted_hyperparameter_optimization.csv](tables/03_rq2_modelling/cell38_t01_targeted_hyperparameter_optimization.csv) |
| 38 | table 2x15 | BEST CONFIGURATION FOR EACH INFORMATION SET | [cell38_t02_best_configuration_for_each_information_set.csv](tables/03_rq2_modelling/cell38_t02_best_configuration_for_each_information_set.csv) |
| 38 | printed output | Targeted hyperparameter optimization | [cell38_targeted_hyperparameter_optimization.txt](text_outputs/03_rq2_modelling/cell38_targeted_hyperparameter_optimization.txt) |
| 39 | table 23x4 | SHAP ANALYSIS: Independent | [cell39_t01_shap_analysis_independent.csv](tables/03_rq2_modelling/cell39_t01_shap_analysis_independent.csv) |
| 39 | table 29x4 | SHAP ANALYSIS: Contract-Aware | [cell39_t02_shap_analysis_contract_aware.csv](tables/03_rq2_modelling/cell39_t02_shap_analysis_contract_aware.csv) |
| 39 | printed output | SHAP analysis | [cell39_shap_analysis.txt](text_outputs/03_rq2_modelling/cell39_shap_analysis.txt) |
| 40 | table 29x4 | Population and Characteristic Stability | [cell40_t01_population_and_characteristic_stability.csv](tables/03_rq2_modelling/cell40_t01_population_and_characteristic_stability.csv) |
| 40 | table 2x3 | Population and Characteristic Stability | [cell40_t02_population_and_characteristic_stability.csv](tables/03_rq2_modelling/cell40_t02_population_and_characteristic_stability.csv) |
| 41 | table 12x11 | Probability Calibration | [cell41_t01_probability_calibration.csv](tables/03_rq2_modelling/cell41_t01_probability_calibration.csv) |
| 41 | table 3x11 | Probability Calibration | [cell41_t02_probability_calibration.csv](tables/03_rq2_modelling/cell41_t02_probability_calibration.csv) |
| 42 | table 8x10 | Final 2015 Evaluation | [cell42_t01_final_2015_evaluation.csv](tables/03_rq2_modelling/cell42_t01_final_2015_evaluation.csv) |
| 42 | printed output | Final 2015 Evaluation | [cell42_final_2015_evaluation.txt](text_outputs/03_rq2_modelling/cell42_final_2015_evaluation.txt) |

## RQ3 - Constrained default minimisation

Write-up: [lending_club_rq3_final.md](../reports/lending_club_rq3_final.md)

**cell 45 - approval volume tradeoffs**

![approval volume tradeoffs](figures/04_rq3_default_min/fig23_cell45_approval_volume_tradeoffs.png)

| cell | kind | label | file |
|---|---|---|---|
| 43 | table 5x9 | Load only if not already available | [cell43_t01_load_only_if_not_already_available.csv](tables/04_rq3_default_min/cell43_t01_load_only_if_not_already_available.csv) |
| 43 | printed output | Load only if not already available | [cell43_load_only_if_not_already_available.txt](text_outputs/04_rq3_default_min/cell43_load_only_if_not_already_available.txt) |
| 44 | table 55x15 | Random tie-breaking independent of outcomes | [cell44_t01_random_tie_breaking_independent_of_outcomes.csv](tables/04_rq3_default_min/cell44_t01_random_tie_breaking_independent_of_outcomes.csv) |
| 44 | table 5x15 | COMPARISON AT 80% APPROVAL RATE | [cell44_t02_comparison_at_80_approval_rate.csv](tables/04_rq3_default_min/cell44_t02_comparison_at_80_approval_rate.csv) |
| 44 | printed output | Random tie-breaking independent of outcomes | [cell44_random_tie_breaking_independent_of_outcomes.txt](text_outputs/04_rq3_default_min/cell44_random_tie_breaking_independent_of_outcomes.txt) |
| 45 | table 11x6 | Compact default-rate comparison | [cell45_t01_compact_default_rate_comparison.csv](tables/04_rq3_default_min/cell45_t01_compact_default_rate_comparison.csv) |
| 45 | table 55x6 | Compact default-rate comparison | [cell45_t02_compact_default_rate_comparison.csv](tables/04_rq3_default_min/cell45_t02_compact_default_rate_comparison.csv) |
| 46 | table 10x16 | COMPARISON AT 80% CAPITAL DEPLOYMENT | [cell46_t01_comparison_at_80_capital_deployment.csv](tables/04_rq3_default_min/cell46_t01_comparison_at_80_capital_deployment.csv) |
| 46 | table 8x6 | Capital-constrained optimization | [cell46_t02_capital_constrained_optimization.csv](tables/04_rq3_default_min/cell46_t02_capital_constrained_optimization.csv) |
| 46 | printed output | Capital-constrained optimization | [cell46_capital_constrained_optimization.txt](text_outputs/04_rq3_default_min/cell46_capital_constrained_optimization.txt) |
| 47 | table 15x11 | 10% PORTFOLIO DEFAULT RISK APPETITE | [cell47_t01_10_portfolio_default_risk_appetite.csv](tables/04_rq3_default_min/cell47_t01_10_portfolio_default_risk_appetite.csv) |
| 47 | table 15x11 | CONTRACT-AWARE MODEL: STRESS ANALYSIS | [cell47_t02_contract_aware_model_stress_analysis.csv](tables/04_rq3_default_min/cell47_t02_contract_aware_model_stress_analysis.csv) |
| 47 | printed output | Risk appetite and PD stress testing | [cell47_risk_appetite_and_pd_stress_testing.txt](text_outputs/04_rq3_default_min/cell47_risk_appetite_and_pd_stress_testing.txt) |
| 48 | table 20x14 | Paired policy comparison | [cell48_t01_paired_policy_comparison.csv](tables/04_rq3_default_min/cell48_t01_paired_policy_comparison.csv) |
| 48 | table 4x14 | 80% APPROVAL — PAIRED COMPARISON | [cell48_t02_80_approval_paired_comparison.csv](tables/04_rq3_default_min/cell48_t02_80_approval_paired_comparison.csv) |
| 48 | printed output | Paired policy comparison | [cell48_paired_policy_comparison.txt](text_outputs/04_rq3_default_min/cell48_paired_policy_comparison.txt) |

## RQ4 - Expected profit maximisation

Write-up: [lending_club_rq4_final.md](../reports/lending_club_rq4_final.md)

**cell 50 - historical gross cash return by loan outcome**

![historical gross cash return by loan outcome](figures/05_rq4_profit/fig24_cell50_historical_gross_cash_return_by_loan_outcome.png)

**cell 51 - loss severity distribution**

![loss severity distribution](figures/05_rq4_profit/fig25_cell51_loss_severity_distribution.png)

**cell 53 - historical conditional payoff heatmap**

![historical conditional payoff heatmap](figures/05_rq4_profit/fig26_cell53_historical_conditional_payoff_heatmap.png)

**cell 54 - credit risk vs expected economic return**

![credit risk vs expected economic return](figures/05_rq4_profit/fig27_cell54_credit_risk_vs_expected_economic_return.png)

**cell 55 - sources of expected profit estimation error**

![sources of expected profit estimation error](figures/05_rq4_profit/fig28_cell55_sources_of_expected_profit_estimation_error.png)

**cell 56 - fixed volume economic policy comparison**

![fixed volume economic policy comparison](figures/05_rq4_profit/fig29_cell56_fixed_volume_economic_policy_comparison.png)

**cell 57 - capital profit frontier**

![capital profit frontier](figures/05_rq4_profit/fig30_cell57_capital_profit_frontier.png)

| cell | kind | label | file |
|---|---|---|---|
| 49 | table 16x3 | Financial column availability: | [cell49_t01_financial_column_availability.csv](tables/05_rq4_profit/cell49_t01_financial_column_availability.csv) |
| 49 | table 11x10 | Retain mature 36-month loans | [cell49_t02_retain_mature_36_month_loans.csv](tables/05_rq4_profit/cell49_t02_retain_mature_36_month_loans.csv) |
| 49 | table 3x8 | Retain mature 36-month loans | [cell49_t03_retain_mature_36_month_loans.csv](tables/05_rq4_profit/cell49_t03_retain_mature_36_month_loans.csv) |
| 49 | printed output | Retain mature 36-month loans | [cell49_retain_mature_36_month_loans.txt](text_outputs/05_rq4_profit/cell49_retain_mature_36_month_loans.txt) |
| 50 | table 3x8 | Accounting reconciliation | [cell50_t01_accounting_reconciliation.csv](tables/05_rq4_profit/cell50_t01_accounting_reconciliation.csv) |
| 50 | table 6x13 | Maximum absolute difference ($): 21025.0 | [cell50_t02_maximum_absolute_difference_21025_0.csv](tables/05_rq4_profit/cell50_t02_maximum_absolute_difference_21025_0.csv) |
| 50 | printed output | Accounting reconciliation | [cell50_accounting_reconciliation.txt](text_outputs/05_rq4_profit/cell50_accounting_reconciliation.txt) |
| 51 | table 7x3 | Empirical loss severity analysis | [cell51_t01_empirical_loss_severity_analysis.csv](tables/05_rq4_profit/cell51_t01_empirical_loss_severity_analysis.csv) |
| 51 | table 7x13 | Empirical loss severity analysis | [cell51_t02_empirical_loss_severity_analysis.csv](tables/05_rq4_profit/cell51_t02_empirical_loss_severity_analysis.csv) |
| 51 | table 9x11 | Empirical loss severity analysis | [cell51_t03_empirical_loss_severity_analysis.csv](tables/05_rq4_profit/cell51_t03_empirical_loss_severity_analysis.csv) |
| 52 | table 9x12 | Elapsed months above 36: 49389 | [cell52_t01_elapsed_months_above_36_49389.csv](tables/05_rq4_profit/cell52_t01_elapsed_months_above_36_49389.csv) |
| 52 | printed output | Approximate discounted cash-flow economics | [cell52_approximate_discounted_cash_flow_economics.txt](text_outputs/05_rq4_profit/cell52_approximate_discounted_cash_flow_economics.txt) |
| 53 | table 11x10 | GLOBAL CONDITIONAL PAYOFF RATIOS | [cell53_t01_global_conditional_payoff_ratios.csv](tables/05_rq4_profit/cell53_t01_global_conditional_payoff_ratios.csv) |
| 53 | table 4x9 | Historical conditional payoff estimation | [cell53_t02_historical_conditional_payoff_estimation.csv](tables/05_rq4_profit/cell53_t02_historical_conditional_payoff_estimation.csv) |
| 53 | printed output | Historical conditional payoff estimation | [cell53_historical_conditional_payoff_estimation.txt](text_outputs/05_rq4_profit/cell53_historical_conditional_payoff_estimation.txt) |
| 54 | table 8x13 | Break-even PD above 100%: 0 | [cell54_t01_break_even_pd_above_100_0.csv](tables/05_rq4_profit/cell54_t01_break_even_pd_above_100_0.csv) |
| 54 | table 7x4 | Expected loan profitability | [cell54_t02_expected_loan_profitability.csv](tables/05_rq4_profit/cell54_t02_expected_loan_profitability.csv) |
| 54 | table 6x6 | Expected loan profitability | [cell54_t03_expected_loan_profitability.csv](tables/05_rq4_profit/cell54_t03_expected_loan_profitability.csv) |
| 54 | printed output | Expected loan profitability | [cell54_expected_loan_profitability.txt](text_outputs/05_rq4_profit/cell54_expected_loan_profitability.txt) |
| 55 | table 2x11 | Economic forecast error decomposition | [cell55_t01_economic_forecast_error_decomposition.csv](tables/05_rq4_profit/cell55_t01_economic_forecast_error_decomposition.csv) |
| 55 | table 12x7 | Economic forecast error decomposition | [cell55_t02_economic_forecast_error_decomposition.csv](tables/05_rq4_profit/cell55_t02_economic_forecast_error_decomposition.csv) |
| 56 | table 4x12 | COMPARISON AT POSITIVE-PROFIT APPROVAL VOLUME | [cell56_t01_comparison_at_positive_profit_approval_volume.csv](tables/05_rq4_profit/cell56_t01_comparison_at_positive_profit_approval_volume.csv) |
| 56 | table 11x5 | COMPLETE REALIZED PROFIT FRONTIER | [cell56_t02_complete_realized_profit_frontier.csv](tables/05_rq4_profit/cell56_t02_complete_realized_profit_frontier.csv) |
| 56 | printed output | Fixed-volume economic policy comparison | [cell56_fixed_volume_economic_policy_comparison.txt](text_outputs/05_rq4_profit/cell56_fixed_volume_economic_policy_comparison.txt) |
| 57 | table 4x14 | COMPARISON AT 60% CAPITAL BUDGET | [cell57_t01_comparison_at_60_capital_budget.csv](tables/05_rq4_profit/cell57_t01_comparison_at_60_capital_budget.csv) |
| 57 | table 4x14 | COMPARISON AT 80% CAPITAL BUDGET | [cell57_t02_comparison_at_80_capital_budget.csv](tables/05_rq4_profit/cell57_t02_comparison_at_80_capital_budget.csv) |
| 57 | table 10x5 | REALIZED ECONOMIC FRONTIER | [cell57_t03_realized_economic_frontier.csv](tables/05_rq4_profit/cell57_t03_realized_economic_frontier.csv) |
| 57 | printed output | Capital-constrained expected-profit optimization | [cell57_capital_constrained_expected_profit_optimization.txt](text_outputs/05_rq4_profit/cell57_capital_constrained_expected_profit_optimization.txt) |
| 58 | table 9x11 | Historical payoff recalibration | [cell58_t01_historical_payoff_recalibration.csv](tables/05_rq4_profit/cell58_t01_historical_payoff_recalibration.csv) |
| 59 | table 16x14 | Joint risk-profit optimization | [cell59_t01_joint_risk_profit_optimization.csv](tables/05_rq4_profit/cell59_t01_joint_risk_profit_optimization.csv) |
| 60 | table 36x15 | Financial sensitivity analysis | [cell60_t01_financial_sensitivity_analysis.csv](tables/05_rq4_profit/cell60_t01_financial_sensitivity_analysis.csv) |
| 60 | table 12x4 | NPV SENSITIVITY COMPARISON | [cell60_t02_npv_sensitivity_comparison.csv](tables/05_rq4_profit/cell60_t02_npv_sensitivity_comparison.csv) |
| 60 | table 12x4 | IMPROVEMENT OVER ACCEPT ALL | [cell60_t03_improvement_over_accept_all.csv](tables/05_rq4_profit/cell60_t03_improvement_over_accept_all.csv) |
| 60 | printed output | Financial sensitivity analysis | [cell60_financial_sensitivity_analysis.txt](text_outputs/05_rq4_profit/cell60_financial_sensitivity_analysis.txt) |
