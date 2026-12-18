/**
 * Chart registry: every figure id on the site, where it lives, and how complete its evidence is.
 * Used by the Evidence catalog and by end-to-end tests (each id must render on its page).
 */
export type Coverage = "interactive" | "partial" | "figure_only" | "illustrative";

export interface ChartEntry {
  id: string;
  route: string;
  title: string;
  coverage: Coverage;
  datasets: string[];
  note?: string;
}

export const COVERAGE_LABEL: Record<Coverage, string> = {
  interactive: "Interactive, full data",
  partial: "Interactive, partial export",
  figure_only: "Original figure only",
  illustrative: "Illustrative (synthetic inputs)",
};

export const CHARTS: ChartEntry[] = [
  // RQ1
  { id: "rq1-data-scope", route: "underwriting", title: "Accepted vs rejected records by year", coverage: "interactive", datasets: ["rq1.annual_records", "rq1.data_scope"] },
  { id: "rq1-feature-audit", route: "underwriting", title: "Shared-field audit", coverage: "interactive", datasets: ["rq1.feature_audit"] },
  { id: "rq1-boundaries", route: "underwriting", title: "Observable boundaries of issued loans", coverage: "interactive", datasets: ["rq1.boundaries"] },
  { id: "rq1-rejected-diagnostics", route: "underwriting", title: "Rejected-file data quality by year", coverage: "interactive", datasets: ["rq1.rejected_diagnostics"] },
  { id: "rq1-selection-bands", route: "underwriting", title: "Issued-record share by band", coverage: "interactive", datasets: ["rq1.selection_bands"] },
  { id: "rq1-glm-forest", route: "underwriting", title: "Acceptance GLM odds ratios", coverage: "interactive", datasets: ["rq1.glm"] },
  { id: "rq1-employment-ablation", route: "underwriting", title: "Employment-length ablation", coverage: "interactive", datasets: ["rq1.employment_ablation"] },
  // RQ2 default risk
  { id: "rq2-outcome-funnel", route: "default-risk", title: "From issued loans to mature outcomes", coverage: "interactive", datasets: ["rq2.cohort", "rq2.status"] },
  { id: "rq2-vintage-status", route: "default-risk", title: "Loan status by vintage", coverage: "interactive", datasets: ["rq2.vintage_status"] },
  { id: "rq2-maturity-matrix", route: "default-risk", title: "Maturity rule", coverage: "interactive", datasets: ["rq2.maturity"] },
  { id: "rq2-split-timeline", route: "default-risk", title: "Out-of-time split and vintage default rates", coverage: "interactive", datasets: ["rq2.vintage_risk", "rq2.cohort"] },
  { id: "rq2-risk-by-band", route: "default-risk", title: "Default rate by feature band", coverage: "interactive", datasets: ["rq2.risk_bands"] },
  { id: "rq2-smd", route: "default-risk", title: "Standardised mean differences", coverage: "interactive", datasets: ["rq2.smd"] },
  { id: "rq2-missingness", route: "default-risk", title: "Informative missingness", coverage: "interactive", datasets: ["rq2.missingness"] },
  { id: "rq2-vif-iv", route: "default-risk", title: "Information value and VIF", coverage: "interactive", datasets: ["rq2.iv", "rq2.vif"] },
  { id: "rq2-correlation", route: "default-risk", title: "Correlated feature pairs", coverage: "partial", datasets: ["rq2.correlated_pairs", "rq2.engineered"], note: "Full matrices not exported (correlation_matrices)." },
  { id: "rq2-odds-forest", route: "default-risk", title: "Explanatory logit odds ratios", coverage: "interactive", datasets: ["rq2.econ_logit"], note: "Report D4 missing; values from notebook cells." },
  { id: "rq2-odds-calculator", route: "default-risk", title: "Odds-to-probability calculator", coverage: "illustrative", datasets: ["rq2.econ_logit"] },
  { id: "rq2-specification", route: "default-risk", title: "Logit specification tests", coverage: "interactive", datasets: ["rq2.specification"] },
  // RQ2 models
  { id: "rq2-model-leaderboard", route: "models", title: "2015 out-of-time leaderboard", coverage: "interactive", datasets: ["rq2.final_2015", "rq2.leaderboard_2014"] },
  { id: "rq2-calibration-gap", route: "models", title: "2015 calibration gap", coverage: "partial", datasets: ["rq2.final_2015", "rq2.calibration_2014"], note: "Bin-level 2015 calibration not exported (calibration_bins_2015)." },
  { id: "rq2-roc-pr", route: "models", title: "ROC and precision–recall curves", coverage: "figure_only", datasets: ["rq2.final_2015"], note: "Curve arrays not exported (roc_pr_2015)." },
  { id: "rq2-deciles", route: "models", title: "2014 risk-group tables", coverage: "partial", datasets: ["rq2.deciles_2014"], note: "Benchmark and logit models only." },
  { id: "rq2-ablation", route: "models", title: "Information-set ablation", coverage: "interactive", datasets: ["rq2.ablation", "rq2.ml_initial"] },
  { id: "rq2-tuning", route: "models", title: "Hyperparameter tuning", coverage: "interactive", datasets: ["rq2.tuning"] },
  { id: "rq2-shap", route: "models", title: "SHAP importance", coverage: "partial", datasets: ["rq2.shap"], note: "Per-loan SHAP not exported (shap_dependence_bins)." },
  { id: "rq2-stability", route: "models", title: "Characteristic and score stability", coverage: "interactive", datasets: ["rq2.stability"] },
  // RQ3
  { id: "rq3-volume-frontier", route: "risk-lab", title: "Fixed-volume default frontier", coverage: "interactive", datasets: ["rq3.fixed_volume"] },
  { id: "rq3-selection-ledger", route: "risk-lab", title: "Selection ledger", coverage: "interactive", datasets: ["rq3.fixed_volume"] },
  { id: "rq3-default-exclusion", route: "risk-lab", title: "Default exclusion vs random", coverage: "interactive", datasets: ["rq3.fixed_volume"] },
  { id: "rq3-capital-volume", route: "risk-lab", title: "Capital vs count retained", coverage: "interactive", datasets: ["rq3.fixed_volume"] },
  { id: "rq3-objective-switch", route: "risk-lab?mode=capital", title: "Objective A vs B at 80% capital", coverage: "interactive", datasets: ["rq3.capital_80"] },
  { id: "rq3-capital-frontier", route: "risk-lab?mode=capital", title: "Capital frontier (objective B)", coverage: "partial", datasets: ["rq3.capital_frontier"], note: "Objective A frontier not exported." },
  { id: "rq3-appetite", route: "risk-lab?mode=appetite", title: "Risk appetite and PD stress", coverage: "partial", datasets: ["rq3.appetite"], note: "27 of 75 combinations exported." },
  { id: "rq3-paired-ci", route: "risk-lab?mode=paired", title: "Paired evidence vs LC", coverage: "interactive", datasets: ["rq3.paired"] },
  { id: "rq3-swaps", route: "risk-lab?mode=paired", title: "Decision swaps", coverage: "interactive", datasets: ["rq3.paired"] },
  // RQ4
  { id: "rq4-cashflow-identity", route: "profit-lab", title: "Cash-flow reconciliation", coverage: "interactive", datasets: ["rq4.accounting"] },
  { id: "rq4-loss-waterfall", route: "profit-lab", title: "Loss severity waterfall", coverage: "interactive", datasets: ["rq4.severity"] },
  { id: "rq4-vintage-economics", route: "profit-lab", title: "NPV by period and outcome", coverage: "interactive", datasets: ["rq4.npv_summary", "rq4.severity"] },
  { id: "rq4-single-loan-calculator", route: "profit-lab", title: "Single-loan calculator", coverage: "illustrative", datasets: [] },
  { id: "rq4-payoff-heatmap", route: "profit-lab", title: "Segment payoff ratios", coverage: "partial", datasets: ["rq4.payoffs"], note: "10 of 72 rows exported." },
  { id: "rq4-break-even", route: "profit-lab", title: "Break-even PD by rate band", coverage: "interactive", datasets: ["rq4.break_even"] },
  { id: "rq4-profit-v-risk", route: "profit-lab", title: "Expected return lines", coverage: "partial", datasets: ["rq4.payoffs"] },
  { id: "rq4-profit-policy", route: "profit-lab", title: "Positive expected profit policy", coverage: "interactive", datasets: ["rq4.break_even"] },
  { id: "rq4-error-decomposition", route: "profit-lab", title: "Forecast error decomposition", coverage: "interactive", datasets: ["rq4.error_decomposition"] },
  { id: "rq4-policy-frontier", route: "profit-lab", title: "Policy frontier", coverage: "partial", datasets: ["rq4.volume_frontier", "rq4.capital_frontier"], note: "Full ledgers only at 71.94% count and 60%/80% budget." },
  { id: "rq4-recalibration-stress", route: "profit-lab", title: "Payoff window × PD stress", coverage: "interactive", datasets: ["rq4.payoff_window"] },
  { id: "rq4-joint-optimizer", route: "profit-lab", title: "Joint budget and risk limit", coverage: "interactive", datasets: ["rq4.joint"] },
  { id: "rq4-sensitivity", route: "profit-lab", title: "Scenario sensitivity", coverage: "interactive", datasets: ["rq4.sensitivity"] },
];

export const REPORTS: { id: string; file: string | null; title: string }[] = [
  { id: "D0", file: "reports/lending_club_initial_audit.md", title: "Initial data audit" },
  { id: "D1", file: "reports/lending_club_underwriting_findings.md", title: "RQ1 underwriting findings" },
  { id: "D2", file: "reports/lending_club_rq1_final.md", title: "RQ1 final" },
  { id: "D3", file: "reports/lending_club_rq2_exploratory_findings.md", title: "RQ2 exploratory findings" },
  { id: "D4", file: null, title: "RQ2 econometrics (not in repository)" },
  { id: "D5", file: "reports/lending_club_rq2_machine_learning_final.md", title: "RQ2 machine learning" },
  { id: "D6", file: "reports/lending_club_rq3_final.md", title: "RQ3 default minimisation" },
  { id: "D7", file: "reports/lending_club_rq4_final.md", title: "RQ4 profit maximisation" },
];

/** Original notebook figures copied to web/public/evidence (static, read-only). */
export const FIGURES: { file: string; section: string; cell: number; title: string }[] = [
  { file: "fig01_cell04_accepted_vs_rejected_records__historical_acceptance_share.png", section: "01_rq1_underwriting", cell: 4, title: "Accepted vs rejected records — historical acceptance share" },
  { file: "fig02_cell08_acceptance_share_by_loan_amount.png", section: "01_rq1_underwriting", cell: 8, title: "Acceptance share by loan amount" },
  { file: "fig03_cell08_acceptance_share_by_dti.png", section: "01_rq1_underwriting", cell: 8, title: "Acceptance share by dti" },
  { file: "fig04_cell08_acceptance_share_by_employment_length.png", section: "01_rq1_underwriting", cell: 8, title: "Acceptance share by employment length" },
  { file: "fig05_cell15_distribution_of_loan_outcomes.png", section: "02_rq2_exploratory", cell: 15, title: "Distribution of loan outcomes" },
  { file: "fig06_cell16_loan_outcome_composition_by_origination_year.png", section: "02_rq2_exploratory", cell: 16, title: "Loan outcome composition by origination year" },
  { file: "fig07_cell19_observed_default_rate_across_mature_loan_vintages.png", section: "02_rq2_exploratory", cell: 19, title: "Observed default rate across mature loan vintages" },
  { file: "fig08_cell22_economic_characteristics_of_defaulters_vs_non_defaulters.png", section: "02_rq2_exploratory", cell: 22, title: "Economic characteristics of defaulters vs non defaulters" },
  { file: "fig09_cell23_default_rate_by_feature_band.png", section: "02_rq2_exploratory", cell: 23, title: "Default rate by feature band" },
  { file: "fig10_cell25_spearman_rank_correlation_matrix.png", section: "02_rq2_exploratory", cell: 25, title: "Spearman rank correlation matrix" },
  { file: "fig11_cell27_information_value_training_population.png", section: "02_rq2_exploratory", cell: 27, title: "Information value training population" },
  { file: "fig12_cell28_multicollinearity_diagnostics.png", section: "02_rq2_exploratory", cell: 28, title: "Multicollinearity diagnostics" },
  { file: "fig13_cell31_2014_validation_roc_comparison.png", section: "03_rq2_modelling", cell: 31, title: "2014 validation roc comparison" },
  { file: "fig14_cell33_2014_validation_probability_calibration.png", section: "03_rq2_modelling", cell: 33, title: "2014 validation probability calibration" },
  { file: "fig15_cell33_default_concentration_across_risk_groups.png", section: "03_rq2_modelling", cell: 33, title: "Default concentration across risk groups" },
  { file: "fig16_cell37_incremental_predictive_value_of_information.png", section: "03_rq2_modelling", cell: 37, title: "Incremental predictive value of information" },
  { file: "fig17_cell39_shap_importance_independent_model.png", section: "03_rq2_modelling", cell: 39, title: "Shap importance independent model" },
  { file: "fig18_cell39_shap_beeswarm_independent_model.png", section: "03_rq2_modelling", cell: 39, title: "Shap beeswarm independent model" },
  { file: "fig19_cell39_shap_importance_contract_model.png", section: "03_rq2_modelling", cell: 39, title: "Shap importance contract model" },
  { file: "fig20_cell39_shap_beeswarm_contract_model.png", section: "03_rq2_modelling", cell: 39, title: "Shap beeswarm contract model" },
  { file: "fig21_cell40_characteristic_stability_training_vs_2014.png", section: "03_rq2_modelling", cell: 40, title: "Characteristic stability training vs 2014" },
  { file: "fig22_cell42_2015_out_of_time_roc_and_calibration.png", section: "03_rq2_modelling", cell: 42, title: "2015 out of time roc and calibration" },
  { file: "fig23_cell45_approval_volume_tradeoffs.png", section: "04_rq3_default_min", cell: 45, title: "Approval volume tradeoffs" },
  { file: "fig24_cell50_historical_gross_cash_return_by_loan_outcome.png", section: "05_rq4_profit", cell: 50, title: "Historical gross cash return by loan outcome" },
  { file: "fig25_cell51_loss_severity_distribution.png", section: "05_rq4_profit", cell: 51, title: "Loss severity distribution" },
  { file: "fig26_cell53_historical_conditional_payoff_heatmap.png", section: "05_rq4_profit", cell: 53, title: "Historical conditional payoff heatmap" },
  { file: "fig27_cell54_credit_risk_vs_expected_economic_return.png", section: "05_rq4_profit", cell: 54, title: "Credit risk vs expected economic return" },
  { file: "fig28_cell55_sources_of_expected_profit_estimation_error.png", section: "05_rq4_profit", cell: 55, title: "Sources of expected profit estimation error" },
  { file: "fig29_cell56_fixed_volume_economic_policy_comparison.png", section: "05_rq4_profit", cell: 56, title: "Fixed volume economic policy comparison" },
  { file: "fig30_cell57_capital_profit_frontier.png", section: "05_rq4_profit", cell: 57, title: "Capital profit frontier" },
];
