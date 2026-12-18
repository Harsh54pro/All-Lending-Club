export type EvidenceType =
  | "reported_output"
  | "exported_from_notebook"
  | "derived_exact"
  | "derived_rounded"
  | "illustrative"
  | "unavailable";

export interface Source {
  report_id: string | null;
  report_file: string | null;
  section: string | null;
  report_url: string | null;
  report_available: boolean | null;
  notebook: string;
  notebook_url: string;
  notebook_cells: number[];
  artifacts: string[];
  evidence_type: EvidenceType;
  precision_note: string | null;
}

export interface Cohort {
  id: string;
  label: string;
  population_count?: number;
  observed_defaults?: number;
  scope?: string;
  [k: string]: unknown;
}

export interface Envelope<R = Record<string, unknown>> {
  schema_version: number;
  dataset_id: string;
  title: string;
  cohort_id: string;
  cohort: Cohort;
  source: Source;
  units: Record<string, string>;
  rows: R[];
  [extra: string]: unknown;
}

export interface ManifestEntry {
  dataset_id: string;
  title: string;
  path: string;
  cohort_id: string;
  report_id: string | null;
  section: string | null;
  notebook_cells: number[];
  evidence_type: EvidenceType;
  rows: number;
  sha256: string;
}

export interface ExportRequest {
  id: string;
  needs: string;
  for: string[];
  task: string;
}

export interface Manifest {
  schema_version: number;
  datasets: ManifestEntry[];
  missing_sources: string[];
  export_requests: ExportRequest[];
}

/* ---- row shapes used by the labs (subset of exported fields) ---- */
export type ModelId =
  | "lc_subgrade"
  | "linear_logit"
  | "independent_lgb_cal"
  | "hybrid_subgrade_lgb_cal"
  | "contract_lgb_cal"
  | "independent_lgb_raw"
  | "hybrid_subgrade_lgb_raw"
  | "contract_lgb_raw"
  | "constant_baseline";

export type PolicyId = "accept_all" | "lc_subgrade" | "risk_min" | "expected_profit" | "expected_return";

export interface FixedVolumeRow {
  model_id: ModelId;
  requested_retention: number;
  loans_retained: number;
  loans_excluded: number;
  expected_defaults: number;
  actual_defaults: number;
  mean_predicted_pd: number;
  observed_pd: number;
  relative_rate_reduction_vs_all: number;
  historical_defaults_excluded: number;
  share_defaults_excluded: number;
  nondefault_loans_excluded: number;
  capital_deployed_usd: number;
  capital_retained: number;
  calibration_gap_pp: number | null;
}

export interface Capital80Row {
  model_id: ModelId;
  objective: "min_expected_defaults" | "min_expected_defaulted_principal";
  capital_target: number;
  capital_retained: number;
  overshoot_usd: number;
  loans: number;
  approval_rate: number;
  capital_deployed_usd: number;
  average_loan_usd: number;
  expected_defaults: number;
  actual_defaults: number;
  observed_pd: number;
  expected_defaulted_principal_usd: number;
  observed_defaulted_principal_usd: number;
  capital_weighted_pd: number;
}

export interface CapitalFrontierRow {
  model_id: ModelId;
  capital_target: number;
  capital_weighted_observed_pd: number;
}

export interface AppetiteRow {
  model_id: ModelId;
  appetite: number;
  stress: number;
  loans: number;
  approval_rate: number;
  stressed_mean_pd: number | null;
  original_mean_pd: number | null;
  observed_pd: number | null;
  capital_deployed_usd: number;
  breach: boolean;
}

export interface PairedRow {
  model_id: ModelId;
  retention: number;
  lc_defaults: number;
  challenger_defaults: number;
  net_fewer_defaults: number;
  relative_reduction: number;
  ci_lower: number;
  ci_upper: number;
  removed: number;
  introduced: number;
  decisions_differ: number;
  p_value: number | null;
  p_value_bound: string | null;
  holm_p_value: number | null;
  holm_p_value_bound: string | null;
}

export interface FrontierPoint {
  policy_id: PolicyId;
  retention?: number;
  budget?: number;
  approx_npv_usd: number;
}

export interface PolicyDetail {
  policy_id: PolicyId;
  loans: number;
  retention: number;
  capital_deployed_usd: number;
  observed_pd: number;
  expected_npv_usd: number;
  approx_npv_usd: number;
  realized_return: number;
  expected_return?: number;
  actual_defaults?: number;
  improvement_vs_all_usd?: number;
  budget?: number;
  budget_usd?: number;
  utilization?: number;
  unused_usd?: number;
}

export interface JointRow {
  budget: number;
  appetite: number;
  penalty: number;
  loans: number;
  retention: number;
  capital_deployed_usd: number;
  utilization: number;
  stressed_mean_pd: number | null;
  observed_pd: number | null;
  expected_npv_usd: number;
  approx_npv_usd: number;
  realized_return: number | null;
  breach: boolean;
}

export interface SensitivityRow {
  scenario: string;
  policy_id: PolicyId;
  funding_rate: number;
  upfront_cost: number;
  recovery_delay_months: number;
  pd_stress: number;
  loans: number;
  retention: number;
  capital_deployed_usd: number;
  expected_npv_usd: number;
  approx_npv_usd: number;
  improvement_vs_all_usd: number;
  realized_return: number;
  observed_pd: number;
}
