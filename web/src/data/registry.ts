import type { ModelId, PolicyId } from "./types";

export type InfoSet = "independent" | "uses_subgrade" | "uses_contract" | "historical_benchmark";

export interface ModelDef {
  id: ModelId;
  label: string;
  short: string;
  info: InfoSet;
  color: string;
  line: "solid" | "dashed" | "dotted";
  symbol: string;
}

/** Mirrors web/public/data/meta/models.json (checked in a unit test). Colours are fixed across every chart. */
export const MODELS: Record<ModelId, ModelDef> = {
  lc_subgrade: { id: "lc_subgrade", label: "Lending Club sub-grade", short: "LC sub-grade", info: "historical_benchmark", color: "#64748B", line: "dashed", symbol: "rect" },
  linear_logit: { id: "linear_logit", label: "Linear logistic regression", short: "Logit", info: "independent", color: "#B45309", line: "solid", symbol: "triangle" },
  independent_lgb_cal: { id: "independent_lgb_cal", label: "Independent LightGBM (calibrated)", short: "Independent", info: "independent", color: "#2563EB", line: "solid", symbol: "circle" },
  hybrid_subgrade_lgb_cal: { id: "hybrid_subgrade_lgb_cal", label: "Independent + sub-grade LightGBM (calibrated)", short: "Hybrid", info: "uses_subgrade", color: "#7953B6", line: "solid", symbol: "diamond" },
  contract_lgb_cal: { id: "contract_lgb_cal", label: "Contract-aware LightGBM (calibrated)", short: "Contract", info: "uses_contract", color: "#087F83", line: "solid", symbol: "roundRect" },
  independent_lgb_raw: { id: "independent_lgb_raw", label: "Independent LightGBM (raw)", short: "Independent raw", info: "independent", color: "#2563EB", line: "dotted", symbol: "emptyCircle" },
  hybrid_subgrade_lgb_raw: { id: "hybrid_subgrade_lgb_raw", label: "Independent + sub-grade LightGBM (raw)", short: "Hybrid raw", info: "uses_subgrade", color: "#7953B6", line: "dotted", symbol: "emptyDiamond" },
  contract_lgb_raw: { id: "contract_lgb_raw", label: "Contract-aware LightGBM (raw)", short: "Contract raw", info: "uses_contract", color: "#087F83", line: "dotted", symbol: "emptyRoundRect" },
  constant_baseline: { id: "constant_baseline", label: "Constant baseline", short: "Constant", info: "historical_benchmark", color: "#94A3B8", line: "dotted", symbol: "emptyCircle" },
};

/** The five frozen 2015 decision models used in RQ3 and RQ4. */
export const DECISION_MODELS: ModelId[] = ["lc_subgrade", "linear_logit", "independent_lgb_cal", "hybrid_subgrade_lgb_cal", "contract_lgb_cal"];

export const INFO_LABEL: Record<InfoSet, string> = {
  independent: "Independent",
  uses_subgrade: "Uses sub-grade",
  uses_contract: "Uses contract/underwriting",
  historical_benchmark: "Historical benchmark",
};
export const INFO_CLASS: Record<InfoSet, string> = {
  independent: "ind",
  uses_subgrade: "sub",
  uses_contract: "con",
  historical_benchmark: "hist",
};

export interface PolicyDef {
  id: PolicyId;
  label: string;
  color: string;
  line: "solid" | "dashed";
  pd: string;
  symbol: string;
}

/** Separate RQ4 policy palette (brief section 3.1). */
export const POLICIES: Record<PolicyId, PolicyDef> = {
  accept_all: { id: "accept_all", label: "Accept all", color: "#6B7280", line: "dashed", pd: "none", symbol: "none" },
  lc_subgrade: { id: "lc_subgrade", label: "LC sub-grade ranking", color: "#64748B", line: "dashed", pd: "LC sub-grade historical PD", symbol: "rect" },
  risk_min: { id: "risk_min", label: "Risk minimisation", color: "#087F83", line: "solid", pd: "Contract-aware calibrated PD", symbol: "roundRect" },
  expected_profit: { id: "expected_profit", label: "Expected profit", color: "#7953B6", line: "solid", pd: "Independent + sub-grade calibrated PD", symbol: "diamond" },
  expected_return: { id: "expected_return", label: "Expected return", color: "#2563EB", line: "solid", pd: "Independent + sub-grade calibrated PD", symbol: "circle" },
};

export const COLORS = {
  ink: "#122038",
  slate: "#526176",
  muted: "#6B778A",
  accent: "#087F83",
  grid: "#DCE3EA",
  loss: "#B42338",
  positive: "#18724A",
  uncertain: "#A16207",
  paper: "#F7F8FA",
};

export const COHORT_2015 = "2015 · 36-month originated loans · n=283,026";
export const N_2015 = 283026;
export const DEFAULTS_2015 = 42132;
export const PRINCIPAL_2015 = 3624300800;
