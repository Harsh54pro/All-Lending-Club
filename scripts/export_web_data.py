"""Deterministic export of the website's public data layer.

Pipeline (offline only, never run by site visitors or CI):

    notebooks/all-lending-club-reboot.ipynb
        -> scripts/extract_notebook_outputs.py   (saved outputs -> results/tables/*.csv)
        -> scripts/export_web_data.py            (this file: CSV -> typed JSON envelopes)
        -> web/public/data/**.json + manifest.json

Rules (see docs/WEBSITE_AGENT_BRIEF.md section 11.3):
  * probabilities / shares / rates -> fractions in [0, 1]
  * USD -> full dollars (converted from reported $M where that is the only source)
  * counts -> integers; odds ratios -> ratios; missing -> null (never 0)
  * every dataset carries cohort, source (report id + section + notebook cell) and units
  * nothing is interpolated, simulated or reverse-engineered from figures

Usage (from the repo root):
    python scripts/export_web_data.py --tables results/tables --reports reports --out web/public/data
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
import sys
from pathlib import Path

import pandas as pd

SCHEMA_VERSION = 1
REPO_URL = "https://github.com/Harsh54pro/All-Lending-Club"

REPORTS = {
    "D0": "lending_club_initial_audit.md",
    "D1": "lending_club_underwriting_findings.md",
    "D2": "lending_club_rq1_final.md",
    "D3": "lending_club_rq2_exploratory_findings.md",
    "D4": "lending_club_rq2_econometrics_final.md",  # referenced by D5 but not present in the repository
    "D5": "lending_club_rq2_machine_learning_final.md",
    "D6": "lending_club_rq3_final.md",
    "D7": "lending_club_rq4_final.md",
}

# ---------------------------------------------------------------- registries
MODELS = [
    # id, label, short, information set, colour (brief section 3.1), dash
    ("lc_subgrade", "Lending Club sub-grade", "LC sub-grade", "historical_benchmark", "#64748B", "dashed"),
    ("linear_logit", "Linear logistic regression", "Logit", "independent", "#B45309", "solid"),
    ("independent_lgb_cal", "Independent LightGBM (calibrated)", "Independent", "independent", "#2563EB", "solid"),
    ("hybrid_subgrade_lgb_cal", "Independent + sub-grade LightGBM (calibrated)", "Hybrid", "uses_subgrade", "#7953B6", "solid"),
    ("contract_lgb_cal", "Contract-aware LightGBM (calibrated)", "Contract", "uses_contract", "#087F83", "solid"),
    ("independent_lgb_raw", "Independent LightGBM (raw)", "Independent raw", "independent", "#2563EB", "dotted"),
    ("hybrid_subgrade_lgb_raw", "Independent + sub-grade LightGBM (raw)", "Hybrid raw", "uses_subgrade", "#7953B6", "dotted"),
    ("contract_lgb_raw", "Contract-aware LightGBM (raw)", "Contract raw", "uses_contract", "#087F83", "dotted"),
    ("constant_baseline", "Constant baseline", "Constant", "historical_benchmark", "#94A3B8", "dotted"),
]
POLICIES = [
    ("accept_all", "Accept all", "#6B7280", "dashed"),
    ("lc_subgrade", "LC sub-grade ranking", "#64748B", "solid"),
    ("risk_min", "Risk minimisation (Contract PD)", "#087F83", "solid"),
    ("expected_profit", "Expected profit (Hybrid PD)", "#7953B6", "solid"),
    ("expected_return", "Expected return (Hybrid PD)", "#2563EB", "solid"),
]


def model_id(name: str) -> str:
    n = re.sub(r"[—–�]", "-", str(name)).lower()
    raw = "raw" in n or "uncalibrated" in n
    if "constant" in n:
        return "constant_baseline"
    if "sub-grade" in n and "independent" in n:
        return "hybrid_subgrade_lgb_raw" if raw else "hybrid_subgrade_lgb_cal"
    if "contract" in n:
        return "contract_lgb_raw" if raw else "contract_lgb_cal"
    if "independent lightgbm" in n or n.strip() == "independent lightgbm":
        return "independent_lgb_raw" if raw else "independent_lgb_cal"
    if "sub-grade" in n or "subgrade" in n:
        return "lc_subgrade"
    if "logistic" in n or "logit" in n:
        return "linear_logit"
    raise ValueError(f"unmapped model name: {name!r}")


def policy_id(name: str) -> str:
    n = str(name).lower()
    for key, pid in [("accept", "accept_all"), ("risk", "risk_min"), ("expected profit", "expected_profit"),
                     ("positive expected", "expected_profit"), ("expected return", "expected_return"),
                     ("lc", "lc_subgrade"), ("sub-grade", "lc_subgrade")]:
        if key in n:
            return pid
    raise ValueError(f"unmapped policy name: {name!r}")


# ---------------------------------------------------------------- helpers
def clean_text(s) -> str:
    return re.sub(r"�", "–", str(s))


def frac(x, nd=10):
    """Percent -> fraction, preserving null."""
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return None
    return round(float(x) / 100.0, nd)


def num(x, nd=10):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return None
    return round(float(x), nd)


def cnt(x):
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return None
    v = float(x)
    if abs(v - round(v)) > 1e-6:
        raise ValueError(f"non-integer count {x}")
    return int(round(v))


def musd(x):
    """$M (as reported) -> whole dollars."""
    if x is None or (isinstance(x, float) and math.isnan(x)):
        return None
    return int(round(float(x) * 1_000_000))


def usd(x, nd=4):
    return num(x, nd)


def boolish(x):
    if isinstance(x, bool):
        return x
    return str(x).strip().lower() in ("true", "1", "yes")


def gh_anchor(heading: str) -> str:
    h = heading.strip().lower()
    h = re.sub(r"[^\w\- ]", "", h, flags=re.UNICODE)
    return h.replace(" ", "-")


class Exporter:
    def __init__(self, tables: Path, reports: Path, out: Path):
        self.tables, self.reports, self.out = tables, reports, out
        self.manifest: list[dict] = []
        self.missing_sources: list[str] = []
        self._headings: dict[str, list[str]] = {}
        for rid, fname in REPORTS.items():
            p = reports / fname
            self._headings[rid] = (
                [l.rstrip("\n") for l in p.read_text(encoding="utf-8").splitlines() if l.startswith("#")]
                if p.exists() else []
            )

    # -------------------------------------------------- source handling
    def t(self, rel: str) -> pd.DataFrame:
        p = self.tables / rel
        if not p.exists():
            raise FileNotFoundError(p)
        return pd.read_csv(p)

    def section_link(self, rid: str, section: str | None):
        fname = REPORTS[rid]
        if not (self.reports / fname).exists():
            return None, f"{rid} ({fname}) is referenced by the research reports but is not present in the repository"
        base = f"{REPO_URL}/blob/main/reports/{fname}"
        if not section:
            return base, None
        pat = re.compile(r"^#+\s+" + re.escape(section) + r"(?:[.\s:]|$)")
        for h in self._headings[rid]:
            if pat.match(h):
                return f"{base}#{gh_anchor(h.lstrip('#').strip())}", None
        raise ValueError(f"section {section!r} not found in {fname}")

    def source(self, rid=None, section=None, cells=None, evidence="exported_from_notebook", note=None, artifacts=None):
        link, warn = (self.section_link(rid, section) if rid else (None, None))
        if warn:
            self.missing_sources.append(warn)
        return {
            "report_id": rid,
            "report_file": REPORTS.get(rid) if rid else None,
            "section": section,
            "report_url": link,
            "report_available": warn is None if rid else None,
            "notebook": "notebooks/all-lending-club-reboot.ipynb",
            "notebook_url": f"{REPO_URL}/blob/main/notebooks/all-lending-club-reboot.ipynb",
            "notebook_cells": cells or [],
            "artifacts": artifacts or [],
            "evidence_type": evidence,
            "precision_note": note,
        }

    def emit(self, dataset_id: str, title: str, cohort: dict, source: dict, units: dict, rows: list, extra: dict | None = None):
        env = {
            "schema_version": SCHEMA_VERSION,
            "dataset_id": dataset_id,
            "title": title,
            "cohort_id": cohort["id"],
            "cohort": cohort,
            "source": source,
            "units": units,
            "rows": rows,
        }
        if extra:
            env.update(extra)
        group = dataset_id.split(".")[0]
        path = self.out / group / f"{dataset_id.split('.', 1)[1]}.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        text = json.dumps(env, ensure_ascii=False, indent=1, allow_nan=False)
        text += "\n"
        path.write_text(text, encoding="utf-8", newline="\n")
        self.manifest.append({
            "dataset_id": dataset_id, "title": title, "path": path.relative_to(self.out).as_posix(),
            "cohort_id": cohort["id"], "report_id": source.get("report_id"), "section": source.get("section"),
            "notebook_cells": source.get("notebook_cells"), "evidence_type": source.get("evidence_type"),
            "rows": len(rows), "sha256": hashlib.sha256(text.encode("utf-8")).hexdigest()[:16],
        })


# ---------------------------------------------------------------- cohorts
C_RAW = {"id": "raw_files_2007_2018", "label": "Raw accepted + rejected files, 2007–2018Q4",
         "accepted_records": 2260701, "rejected_records": 27648741, "scope": "raw records, not unique applicants"}
C_RAW_YEAR = {"id": "raw_files_by_year", "label": "Raw records by year (accepted: issue date; rejected: application date)",
              "scope": "issued-record share, not a verified approval rate"}
C_ORIG = {"id": "originated_2007_2018", "label": "Originated loans 2007–2018", "population_count": 2260668,
          "scope": "historically originated loans (33 metadata rows excluded)"}
C_SAMPLE = {"id": "acceptance_sample_300k", "label": "Stratified acceptance sample (100k accepted + 200k rejected, seed 42)",
            "population_count": 300000, "weights": {"accepted": 22.60701, "rejected": 138.243705},
            "scope": "sample with inverse sampling weights; restores record proportions, not selection bias"}
C_MATURE = {"id": "mature_resolved", "label": "Mature resolved loans (36m through 2015, 60m through 2013)",
            "population_count": 676302, "observed_defaults": 100546, "scope": "historically originated, resolved outcomes"}
C_TRAIN_POOLED = {"id": "train_2007_2013_pooled", "label": "Training years 2007–2013, pooled 36m + 60m mature loans",
                  "scope": "WOE/IV/VIF diagnostics; not the 36-month-only model sample"}
C_SPLIT = {"id": "mature_36m_split", "label": "Mature 36-month loans: train 2007–13 / validation 2014 / holdout 2015",
           "population_count": 621022, "observed_defaults": 86604}
C_VALID = {"id": "valid_2014_36m", "label": "2014 validation · 36-month mature loans", "year": 2014, "term_months": 36,
           "population_count": 162570, "observed_defaults": 22315}
C_TEST = {"id": "issued_2015_36m_resolved", "label": "2015 · 36-month originated loans", "year": 2015, "term_months": 36,
          "population_count": 283026, "observed_defaults": 42132, "original_principal_usd": 3624300800,
          "scope": "historically originated loans"}
C_TRAIN36 = {"id": "train_2007_2013_36m", "label": "Training 2007–2013 · 36-month mature loans",
             "population_count": 175426, "observed_defaults": 22157}
C_RQ4 = {"id": "resolved_36m_2007_2015", "label": "Resolved 36-month loans, 2007–2015", "population_count": 621022}
C_ILLUS = {"id": "illustrative", "label": "Illustrative example", "scope": "not observed data"}


def export_all(x: Exporter):
    # ============================================================ RQ1
    x.emit("rq1.data_scope", "Raw records examined", C_RAW,
           x.source("D0", "1", [0, 1], "reported_output", "Counts from the raw file shapes; duplicates are not proven duplicate applications."),
           {"records": "count", "fields": "count", "share": "fraction"},
           [
               {"dataset": "accepted", "records": 2260701, "fields": 151, "share": round(2260701 / 29909442, 10),
                "probable_metadata_rows": 33, "identical_rows": 0},
               {"dataset": "rejected", "records": 27648741, "fields": 9, "share": round(27648741 / 29909442, 10),
                "probable_metadata_rows": None, "identical_rows": 157954},
           ], {"notes": ["No cross-dataset identifier exists to join accepted and rejected records.",
                         "29,909,442 is a record count, not a count of unique applicants."]})

    fa = x.t("00_data_audit/cell03_t01_examine_credit_scores_separately.csv")
    rows = []
    for _, r in fa.iterrows():
        rows.append({"accepted_feature": r["Accepted Feature"], "rejected_feature": r["Rejected Feature"],
                     "accepted_missing": frac(r["Accepted Missing %"]), "rejected_missing": frac(r["Rejected Missing %"]),
                     "accepted_unique": cnt(r["Accepted Unique"]), "rejected_unique": cnt(r["Rejected Unique"])})
    caveats = {
        "loan_amnt": "Issued amount vs requested amount: not necessarily the same quantity.",
        "issue_d": "Different events: issuance month vs application date.",
        "title": "Free text, different standardisation.",
        "dti": "Rejected DTI stored as percentage strings; negative values look like sentinels.",
        "zip_code": "Masked 3-digit ZIP.",
        "addr_state": "Comparable geography.",
        "emp_length": "Rejected file concentrates at '< 1 year' and '5 years' — probable recording difference.",
        "policy_code": "Perfectly separates the two files — leakage, excluded from models.",
        "fico_range_low": "Risk_Score equivalence to FICO unverified; 66.90% of rejected scores missing.",
        "fico_range_high": "Risk_Score equivalence to FICO unverified; 66.90% of rejected scores missing.",
    }
    model_use = {"loan_amnt": "used (banded)", "dti": "used (banded)", "emp_length": "benchmarked, suspect",
                 "issue_d": "year effects", "policy_code": "excluded (leakage)", "fico_range_low": "excluded (comparability)",
                 "fico_range_high": "excluded (comparability)", "title": "not used", "zip_code": "not used", "addr_state": "not used"}
    for r in rows:
        r["caveat"] = caveats.get(r["accepted_feature"])
        r["rq1_model_use"] = model_use.get(r["accepted_feature"])
    x.emit("rq1.feature_audit", "Comparable accepted/rejected fields", C_RAW,
           x.source("D1", "2", [3], note="Missing shares from notebook cell 3; caveats summarise D1 section 2 and D2 section 3."),
           {"accepted_missing": "fraction", "rejected_missing": "fraction", "accepted_unique": "count", "rejected_unique": "count"},
           rows)

    ar = x.t("01_rq1_underwriting/cell04_t01_table_1.csv")
    x.emit("rq1.annual_records", "Accepted and rejected records by year", C_RAW_YEAR,
           x.source("D1", "9", [4]),
           {"accepted": "count", "rejected": "count", "total": "count", "issued_record_share": "fraction"},
           [{"year": cnt(r["index"]), "accepted": cnt(r["Accepted"]), "rejected": cnt(r["Rejected"]),
             "total": cnt(r["Total"]), "issued_record_share": frac(r["Acceptance Share (%)"])} for _, r in ar.iterrows()])

    def qtable(rel):
        d = x.t(rel)
        return [{"year": cnt(r["year"]), "min": num(r["Min"]), "p01": num(r["P01"]), "p05": num(r["P05"]),
                 "median": num(r["Median"]), "p95": num(r["P95"]), "p99": num(r["P99"]), "max": num(r["Max"])}
                for _, r in d.iterrows()]
    x.emit("rq1.boundaries", "Accepted-loan boundaries by origination year", C_ORIG,
           x.source("D2", "2", [6], note="Quantiles of issued loans by year; extrema are observed boundaries, not verified rules."),
           {"loan_amount": "USD", "fico_midpoint": "score points", "dti": "percent (as recorded)"},
           [],
           {"series": {"loan_amount": qtable("01_rq1_underwriting/cell06_t01_output.csv"),
                       "fico_midpoint": qtable("01_rq1_underwriting/cell06_t02_output.csv"),
                       "dti": qtable("01_rq1_underwriting/cell06_t03_output.csv")},
            "annotations": [
                {"series": "fico_midpoint", "from": 2009, "to": 2018, "text": "Minimum midpoint 662 (lower bound 660) every year", "kind": "observed"},
                {"series": "loan_amount", "year": 2011, "text": "Ceiling $25k → $35k", "kind": "observed"},
                {"series": "loan_amount", "year": 2016, "text": "Ceiling $35k → $40k", "kind": "observed"},
                {"series": "dti", "from": 2015, "to": 2018, "text": "Max 999 is a suspect value, not a confirmed ceiling", "kind": "data_quality"},
            ]})

    rd = x.t("01_rq1_underwriting/cell07_t01_rejected_dataset_yearly_diagnostic_percentages.csv")
    rows = []
    for _, r in rd.iterrows():
        rows.append({"metric": r["year"], "values": {str(y): frac(r[str(y)]) for y in range(2007, 2019)}})
    rq = x.t("01_rq1_underwriting/cell07_t02_rejected_risk_score_quantiles_by_year.csv")
    x.emit("rq1.rejected_diagnostics", "Rejected-file data-quality indicators by application year", C_RAW_YEAR,
           x.source("D2", "3", [7]),
           {"values": "fraction of rejected records in year", "risk_score_quantiles": "score points"},
           rows,
           {"risk_score_quantiles": [{"year": cnt(r["Application Date"]), "q00": num(r["0.00"]), "q01": num(r["0.01"]),
                                      "q50": num(r["0.50"]), "q99": num(r["0.99"]), "q100": num(r["1.00"])} for _, r in rq.iterrows()]})

    def band(rel, kind):
        d = x.t(rel)
        return [{"band": clean_text(r["index"]), "accepted": cnt(r["Accepted"]), "rejected": cnt(r["Rejected"]),
                 "total": cnt(r["Total"]), "issued_record_share": frac(r["Acceptance Share (%)"]), "feature": kind}
                for _, r in d.iterrows()]
    x.emit("rq1.selection_bands", "Observed issued-record share by band", C_RAW,
           x.source("D2", "4", [8], note="Univariate shares; not an individual approval probability."),
           {"accepted": "count", "rejected": "count", "total": "count", "issued_record_share": "fraction"},
           band("01_rq1_underwriting/cell08_t01_loan_amount.csv", "loan_amount")
           + band("01_rq1_underwriting/cell08_t02_debt_to_income_ratio.csv", "dti")
           + band("01_rq1_underwriting/cell08_t03_rejected_observations_outside_bins_0.csv", "employment"))

    g = x.t("01_rq1_underwriting/cell10_t01_output.csv")
    rows = []
    for _, r in g.iterrows():
        term = str(r["index"])
        m = re.match(r"C\((\w+).*?\)\[T\.(.+)\]$", term)
        group, level = (m.group(1), m.group(2)) if m else ("intercept", "Intercept")
        group = {"amount_band": "amount", "dti_band": "dti", "employment": "employment", "year": "year"}.get(group, group)
        separation = level in ("Missing", "[-inf, 0.0)") and group == "dti"
        rows.append({"term": term, "group": group, "level": level, "coefficient": num(r["Coefficient"]),
                     "odds_ratio": num(r["Odds Ratio"]), "ci_lower": num(r["CI Lower"]), "ci_upper": num(r["CI Upper"]),
                     "p_value": num(r["P-value"]), "p_value_rounded_zero": float(r["P-value"]) == 0.0,
                     "separation_warning": separation})
    x.emit("rq1.glm", "Weighted binomial GLM of acceptance (odds ratios)", C_SAMPLE,
           x.source("D2", "6", [10], note="HC0 normalised-frequency-weight inference is approximate. p-values printed as 0.0000 are bounds (< 0.00005)."),
           {"odds_ratio": "ratio", "ci_lower": "ratio", "ci_upper": "ratio", "p_value": "probability"},
           rows, {"n_obs": 298621, "references": {"amount": "$15k–<$20k", "dti": "15–<20%", "employment": "10+ years", "year": "2007"},
                  "fit": {"log_likelihood": -37555, "deviance": 75110, "pseudo_r2_cox_snell": 0.2492, "iterations": 28}})

    ab = x.t("01_rq1_underwriting/cell11_t01_table_1.csv")
    x.emit("rq1.employment_ablation", "Out-of-time acceptance benchmark with and without employment", C_SAMPLE,
           x.source("D2", "7", [11], note="Train 2007–2016, test 2017–2018, weighted evaluation. Acceptance target, not default."),
           {"roc_auc": "probability", "average_precision": "probability", "brier": "score", "log_loss": "score",
            "predicted_share": "fraction", "observed_share": "fraction"},
           [{"model": r["Model"], "with_employment": "Without" not in str(r["Model"]), "roc_auc": num(r["ROC-AUC"]),
             "average_precision": num(r["PR-AUC (Average Precision)"]), "brier": num(r["Brier Score"]), "log_loss": num(r["Log Loss"]),
             "predicted_share": frac(r["Predicted Acceptance %"]), "observed_share": frac(r["Observed Acceptance %"])}
            for _, r in ab.iterrows()], {"no_skill_average_precision": 0.053907})

    # ============================================================ RQ2 cohort & economics
    st = x.t("02_rq2_exploratory/cell15_t01_table_1.csv")
    x.emit("rq2.status", "Loan status of all accepted records", C_ORIG,
           x.source("D3", "2.1", [15]),
           {"count": "count", "share": "fraction", "outstanding_principal_usd": "USD"},
           [{"status": clean_text(r["loan_status"]), "count": cnt(r["Count"]), "share": frac(r["Percentage"]),
             "outstanding_principal_usd": num(r["Outstanding Principal"], 2)} for _, r in st.iterrows()],
           {"label_map": {"Fully Paid": 0, "Does not meet the credit policy. Status:Fully Paid": 0, "Charged Off": 1, "Default": 1,
                          "Does not meet the credit policy. Status:Charged Off": 1, "Current": None, "In Grace Period": None,
                          "Late (16-30 days)": None, "Late (31-120 days)": None, "Missing": None}})

    vs = x.t("02_rq2_exploratory/cell16_t02_loan_status_counts_by_vintage.csv")
    yc = vs.columns[0]
    rows = []
    for _, r in vs.iterrows():
        nd = (r["Fully Paid"] + r["Does not meet the credit policy. Status:Fully Paid"])
        de = (r["Charged Off"] + r["Default"] + r["Does not meet the credit policy. Status:Charged Off"])
        rows.append({"year": cnt(r[yc]), "non_default": cnt(nd), "default": cnt(de), "current": cnt(r["Current"]),
                     "grace": cnt(r["In Grace Period"]), "late_16_30": cnt(r["Late (16-30 days)"]), "late_31_120": cnt(r["Late (31-120 days)"])})
    x.emit("rq2.vintage_status", "Outcome status by origination year", C_ORIG,
           x.source("D3", "3.1", [16], "derived_exact", "Legacy credit-policy statuses merged into their standard outcome."),
           {k: "count" for k in ["non_default", "default", "current", "grace", "late_16_30", "late_31_120"]}, rows)

    mt = x.t("02_rq2_exploratory/cell16_t04_outcome_resolution_by_vintage_and_loan_term.csv")
    x.emit("rq2.maturity", "Outcome resolution by vintage and term", C_ORIG,
           x.source("D3", "3.2", [16]),
           {"total": "count", "resolved": "count", "resolved_share": "fraction"},
           [{"year": cnt(r["issue_year"]), "term_months": cnt(r["term_months"]), "total": cnt(r["Total Loans"]),
             "resolved": cnt(r["Resolved Loans"]), "resolved_share": frac(r["Resolved Share"])} for _, r in mt.iterrows()],
           {"maturity_rule": {"36": 2015, "60": 2013}, "snapshot_note": "Snapshot appears to be spring 2019 (last payment 2019-03, last credit pull 2019-04); not independently confirmed."})

    pop = x.t("02_rq2_exploratory/cell18_t01_conservative_maturity_based_selection.csv")
    sp = x.t("03_rq2_modelling/cell34_t01_contract_aware_features_29.csv")
    x.emit("rq2.cohort", "Cohort construction and chronological split", C_ORIG,
           x.source("D3", "4", [18, 34]),
           {"total": "count", "non_default": "count", "default": "count", "unresolved": "count", "coverage": "fraction",
            "observed_pd": "fraction", "originated_usd": "USD (converted from $M)"},
           [{"population": r["Population"], "total": cnt(r["Total Loans"]), "non_default": cnt(r["Non-Defaults"]),
             "default": cnt(r["Defaults"]), "unresolved": cnt(r["Unresolved"]), "coverage": frac(r["Outcome Coverage (%)"]),
             "observed_pd": frac(r["Observed Default Rate (%)"]), "originated_usd": musd(r["Total Originated Amount ($M)"])}
            for _, r in pop.iterrows()],
           {"raw_accepted_records": 2260701, "metadata_rows_excluded": 33,
            "split": [{"split": s, "years": y, "loans": cnt(r["Loans"]), "defaults": cnt(r["Defaults"]),
                       "observed_pd": frac(r["Default Rate (%)"])}
                      for (s, y), (_, r) in zip([("train", "2007–2013"), ("validation", "2014"), ("holdout", "2015")], sp.iterrows())]})

    vr = x.t("02_rq2_exploratory/cell19_t01_visualize_default_rates.csv")
    x.emit("rq2.vintage_risk", "Observed default rate by mature vintage and term", C_MATURE,
           x.source("D3", "4.1", [19]),
           {"total": "count", "known": "count", "defaults": "count", "observed_pd": "fraction", "average_loan_usd": "USD",
            "total_loan_usd": "USD", "coverage": "fraction"},
           [{"year": cnt(r["issue_year"]), "term_months": cnt(r["term_months"]), "total": cnt(r["total_loans"]),
             "known": cnt(r["known_outcomes"]), "defaults": cnt(r["defaults"]), "observed_pd": frac(r["default_rate"]),
             "average_loan_usd": num(r["average_loan"], 2), "total_loan_usd": num(r["total_loan_amount"], 2),
             "coverage": frac(r["outcome_coverage"])} for _, r in vr.iterrows()])

    ms = x.t("02_rq2_exploratory/cell21_t01_table_1.csv")
    x.emit("rq2.missingness", "Missingness and default rate by missing status (mature cohort)", C_MATURE,
           x.source("D3", "6", [21]),
           {"missing_count": "count", "missing_share": "fraction", "pd_missing": "fraction", "pd_observed": "fraction", "gap_pp": "percentage points"},
           [{"feature": r["Feature"], "dtype": r["Data Type"], "unique": cnt(r["Unique Values"]), "missing_count": cnt(r["Missing Count"]),
             "missing_share": frac(r["Missing (%)"]), "pd_missing": frac(r["Default Rate: Missing (%)"]),
             "pd_observed": frac(r["Default Rate: Observed (%)"]), "gap_pp": num(r["Default Rate Gap (pp)"])}
            for _, r in ms.iterrows()],
           {"post_origination_fields": ["last_pymnt_d", "total_pymnt", "total_rec_prncp", "total_rec_int", "total_rec_late_fee",
                                        "recoveries", "collection_recovery_fee", "out_prncp", "funded_amnt"]})

    smd = x.t("02_rq2_exploratory/cell22_t01_visualize_standardized_differences.csv")
    x.emit("rq2.smd", "Standardised mean differences, default minus non-default", C_MATURE,
           x.source("D3", "7", [22]),
           {"smd": "standard deviations", "means": "feature units"},
           [{"feature": r["Feature"], "mean_non_default": num(r["Non-Default Mean"]), "mean_default": num(r["Default Mean"]),
             "median_non_default": num(r["Non-Default Median"]), "median_default": num(r["Default Median"]),
             "mean_difference": num(r["Mean Difference"]), "smd": num(r["SMD"])} for _, r in smd.iterrows()],
           {"population_counts": {"non_default": 575756, "default": 100546}})

    bands = []
    for rel, feat, unit in [("cell23_t01_fico_range_low.csv", "fico_range_low", "FICO lower bound"),
                            ("cell23_t02_dti.csv", "dti", "percent"), ("cell23_t03_annual_inc.csv", "annual_inc", "USD"),
                            ("cell23_t04_revol_util.csv", "revol_util", "percent"),
                            ("cell23_t05_inq_last_6mths.csv", "inq_last_6mths", "count"), ("cell23_t06_loan_amnt.csv", "loan_amnt", "USD")]:
        d = x.t("02_rq2_exploratory/" + rel)
        for i, r in d.iterrows():
            bands.append({"feature": feat, "unit": unit, "order": int(i), "band": str(r[feat]), "loans": cnt(r["Loans"]),
                          "defaults": cnt(r["Defaults"]), "observed_pd": frac(r["Default_Rate"]),
                          "small_sample": cnt(r["Loans"]) < 1000})
    x.emit("rq2.risk_bands", "Observed default rate by feature band", C_MATURE,
           x.source("D3", "8", [23], note="Unadjusted associations; bands are left-inclusive; missing values excluded from bands."),
           {"loans": "count", "defaults": "count", "observed_pd": "fraction"}, bands, {"baseline_pd": round(100546 / 676302, 10)})

    eg = x.t("02_rq2_exploratory/cell24_t01_valid_income_denominator.csv")
    x.emit("rq2.engineered", "Engineered feature distributions (quantiles)", C_MATURE,
           x.source("D3", "9.1", [24]),
           {"ratios": "fraction", "credit_history_years": "years", "log_income": "ln(USD)", "fico": "score points"},
           [{"feature": r["index"], "count": cnt(r["count"]), "mean": num(r["mean"]), "std": num(r["std"]), "min": num(r["min"]),
             "p01": num(r["1%"]), "p05": num(r["5%"]), "median": num(r["50%"]), "p95": num(r["95%"]), "p99": num(r["99%"]),
             "max": num(r["max"])} for _, r in eg.iterrows()])

    cp = x.t("02_rq2_exploratory/cell25_t01_highly_correlated_feature_pairs.csv")
    x.emit("rq2.correlated_pairs", "Highly correlated feature pairs (Pearson, |r| above threshold)", C_MATURE,
           x.source("D3", "10", [25], note="Full correlation matrices were rendered as heatmaps but not exported as data."),
           {"correlation": "Pearson r"},
           [{"feature_1": r["Feature 1"], "feature_2": r["Feature 2"], "pearson": num(r["Correlation"])} for _, r in cp.iterrows()],
           {"spearman_pairs_from_report": [
               {"feature_1": "revol_bal", "feature_2": "revol_balance_to_income", "spearman": 0.79},
               {"feature_1": "open_acc", "feature_2": "total_acc", "spearman": 0.68},
               {"feature_1": "fico", "feature_2": "int_rate", "spearman": -0.46},
               {"feature_1": "fico", "feature_2": "revol_util", "spearman": -0.37},
               {"feature_1": "loan_amnt", "feature_2": "annual_inc", "spearman": 0.49},
               {"feature_1": "credit_history_years", "feature_2": "total_acc", "spearman": 0.36},
               {"feature_1": "annual_inc", "feature_2": "log_income", "spearman": 1.0}],
            "spearman_precision_note": "Spearman values read from the heatmap as reported in D3 section 10 (2 decimals)."})

    iv = x.t("02_rq2_exploratory/cell27_t01_groups_groups_fillna_missing.csv")
    woe = {}
    for f in ["sub_grade", "grade", "term_months", "fico", "loan_to_income"]:
        d = x.t(f"02_rq2_exploratory/cell27_t{['sub_grade','grade','term_months','fico','loan_to_income'].index(f)+2:02d}_woe_table_{f}.csv")
        woe[f] = [{"group": str(r["Group"]), "loans": cnt(r["Loans"]), "bad": cnt(r["Bad"]), "good": cnt(r["Good"]),
                   "observed_pd": frac(r["Default Rate (%)"]), "dist_good": num(r["Dist Good"]), "dist_bad": num(r["Dist Bad"]),
                   "woe": num(r["WOE"]), "iv_component": num(r["IV Component"])} for _, r in d.iterrows()]
    x.emit("rq2.iv", "Information Value (training 2007–2013, pooled terms)", C_TRAIN_POOLED,
           x.source("D4", None, [27], note="D4 report not in repository; values are the notebook cell output. 0.5 additive smoothing."),
           {"information_value": "IV"},
           [{"feature": r["Feature"], "information_value": num(r["Information Value"])} for _, r in iv.iterrows()],
           {"woe_tables": woe, "heuristics": [[0, 0.02, "very weak"], [0.02, 0.1, "weak"], [0.1, 0.3, "medium"], [0.3, 0.5, "strong"], [0.5, None, "investigate"]]})

    vf = x.t("02_rq2_exploratory/cell28_t01_complete_case_coverage_99_329.csv")
    x.emit("rq2.vif", "Variance inflation factors (preliminary numeric specification)", C_TRAIN_POOLED,
           x.source("D4", None, [28], note="Training-only complete cases (coverage 99.329%), sample up to 50,000, standardised. Full categorical design-matrix VIF not completed."),
           {"vif": "ratio", "tolerance": "fraction"},
           [{"feature": r["Feature"], "vif": num(r["VIF"]), "tolerance": num(r["Tolerance"])} for _, r in vf.iterrows()],
           {"complete_case_coverage": 0.99329})

    pp = x.t("03_rq2_modelling/cell29_t01_testing_population_283026_55.csv")
    x.emit("rq2.preprocessing", "Training-only preprocessing (medians, ratio winsorisation bounds)", C_TRAIN36,
           x.source("D4", None, [29], note="Bounds are training 0.5th/99.5th percentiles for ratios; medians used for imputation in econometric models."),
           {"lower_bound": "feature units", "upper_bound": "feature units", "median": "feature units"},
           [{"feature": r["index"], "lower_bound": num(r["Lower Bound"]), "upper_bound": num(r["Upper Bound"]), "median": num(r["Median"])}
            for _, r in pp.iterrows()])

    el = x.t("03_rq2_modelling/cell30_t01_output.csv")
    units_map = {"fico_10": "+10 FICO points", "log_income": "+1 log-unit of income (≈ ×2.72)", "dti_5": "+5 pp DTI",
                 "lti_10": "+10 pp loan-to-income", "revol_income_10": "+10 pp revolving balance / income",
                 "revol_util_10": "+10 pp utilisation", "credit_history_5": "+5 years credit history", "inq_last_6mths": "+1 inquiry",
                 "delinq_2yrs": "+1 delinquency", "open_acc": "+1 open account", "total_acc": "+1 total account",
                 "pub_rec": "+1 public record", "pub_rec_bankruptcies": "+1 bankruptcy"}
    rows = []
    for _, r in el.iterrows():
        term = str(r["index"])
        m = re.match(r"C\((\w+)\)\[T\.(.+)\]$", term)
        if term == "Intercept":
            group, level = "intercept", "Intercept"
        elif m:
            group, level = m.group(1), m.group(2)
        else:
            group, level = "numeric", term
        rows.append({"term": term, "group": group, "level": level, "unit": units_map.get(term), "coefficient": num(r["Coefficient"]),
                     "odds_ratio": num(r["Odds Ratio"]), "ci_lower": num(r["CI Lower"]), "ci_upper": num(r["CI Upper"]),
                     "p_value": num(r["P-value"]), "p_value_rounded_zero": float(r["P-value"]) == 0.0})
    x.emit("rq2.econ_logit", "Explanatory logit: conditional odds ratios", C_TRAIN36,
           x.source("D4", None, [30], note="Explanatory model with issue-year fixed effects and HC0 errors. Associations, not causal effects."),
           {"odds_ratio": "ratio per stated unit", "p_value": "probability"}, rows,
           {"references": {"emp_length": "1 year", "home_ownership": "MORTGAGE", "purpose": "car", "issue_year": "2007"},
            "derived": [{"label": "Doubling income", "odds_ratio": round(math.exp(-0.3045 * math.log(2)), 4), "evidence_type": "derived_rounded",
                         "note": "exp(beta_log_income × ln 2), from the rounded coefficient"}]})

    v14 = x.t("03_rq2_modelling/cell31_t01_historical_default_probability_by_sub_grade.csv")
    spec = x.t("03_rq2_modelling/cell32_t01_specification_diagnostics.csv")
    lr = x.t("03_rq2_modelling/cell32_t02_specification_diagnostics.csv")
    x.emit("rq2.specification", "Econometric specification comparison (2014 validation)", C_VALID,
           x.source("D4", None, [31, 32]),
           {"roc_auc": "probability", "log_likelihood": "nats", "predicted_pd": "fraction", "observed_pd": "fraction"},
           [{"model": r["Model"], "parameters": cnt(r["Parameters"]), "log_likelihood": num(r["Log-Likelihood"]), "aic": num(r["AIC"]),
             "bic": num(r["BIC"]), "mcfadden_r2": num(r["McFadden R2"]), "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]),
             "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]),
             "log_loss": num(r["Log Loss"]), "predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"])}
            for _, r in spec.iterrows()],
           {"lr_tests": [{"comparison": r["Comparison"], "lr_statistic": num(r["LR Statistic"]), "df": cnt(r["Degrees of Freedom"]),
                          "p_value": num(r["P-value"])} for _, r in lr.iterrows()],
            "benchmarks": [{"model_id": model_id(r["Model"]) if "Constant" not in r["Model"] and "Independent Logistic" not in r["Model"]
                            else ("constant_baseline" if "Constant" in r["Model"] else "linear_logit"),
                            "model": r["Model"], "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]), "average_precision": num(r["Average Precision"]),
                            "ks": num(r["KS"]), "brier": num(r["Brier Score"]), "log_loss": num(r["Log Loss"]),
                            "predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"])} for _, r in v14.iterrows()]})

    dec = {}
    for i, name in enumerate(["lc_subgrade", "linear_logit", "quadratic_logit", "interaction_logit"]):
        d = x.t(f"03_rq2_modelling/cell33_t0{i+1}_" + ["lending_club_sub_grade", "linear_logistic", "quadratic_logistic", "interaction_logistic"][i] + ".csv")
        dec[name] = [{"rank": int(i_), "risk_group": str(r["Risk Group"]), "loans": cnt(r["Loans"]), "defaults": cnt(r["Defaults"]),
                      "predicted_pd": frac(r["Predicted_PD"]), "observed_pd": frac(r["Observed_PD"]), "lift": num(r["Lift"]),
                      "share_of_defaults": frac(r["Share of Defaults (%)"])} for i_, (_, r) in enumerate(d.iterrows())]
    x.emit("rq2.deciles_2014", "2014 validation risk-decile tables", C_VALID,
           x.source("D4", None, [33], note="LC sub-grade scores are tied, so its groups have unequal sizes."),
           {"loans": "count", "defaults": "count", "predicted_pd": "fraction", "observed_pd": "fraction", "lift": "ratio"},
           [], {"tables": dec})

    # ============================================================ RQ2 ML
    ini = x.t("03_rq2_modelling/cell36_t01_383_validation_0_logloss_0_37685.csv")
    x.emit("rq2.ml_initial", "Initial LightGBM and XGBoost runs (2014 validation)", C_VALID,
           x.source("D5", "3", [35, 36], note="XGBoost was evaluated on 2014 only; no 2015 XGBoost result exists."),
           {"auc": "probability", "predicted_pd": "fraction", "time_sec": "seconds per fit"},
           [{"model": clean_text(r["Model"]), "algorithm": "lightgbm" if "LightGBM" in r["Model"] else "xgboost",
             "information_set": "uses_contract" if "Contract" in r["Model"] else "independent", "best_iteration": cnt(r["Best Iteration"]),
             "train_auc": num(r["Training AUC"]), "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]), "average_precision": num(r["Average Precision"]),
             "ks": num(r["KS"]), "brier": num(r["Brier Score"]), "log_loss": num(r["Log Loss"]), "predicted_pd": frac(r["Predicted PD (%)"]),
             "observed_pd": frac(r["Observed Default (%)"]), "time_sec": num(r["Training Time (sec)"]), "auc_gap": num(r["AUC Generalization Gap"])}
            for _, r in ini.iterrows()])

    abl = x.t("03_rq2_modelling/cell37_t01_incremental_feature_value_analysis.csv")
    x.emit("rq2.ablation", "Feature-set ablation (LightGBM, 2014 validation)", C_VALID,
           x.source("D5", "4", [37]),
           {"roc_auc": "probability", "auc_delta_vs_a": "AUC difference", "predicted_pd": "fraction"},
           [{"set": str(r["index"]).split(":")[0], "label": str(r["index"]).split(":", 1)[1].strip(), "features": cnt(r["Features"]),
             "best_iteration": cnt(r["Best Iteration"]), "train_auc": num(r["Training AUC"]), "roc_auc": num(r["ROC-AUC"]),
             "gini": num(r["Gini"]), "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]),
             "log_loss": num(r["Log Loss"]), "predicted_pd": frac(r["Predicted PD (%)"]), "time_sec": num(r["Time (sec)"]),
             "auc_delta_vs_a": num(r["AUC Improvement vs Raw"])} for _, r in abl.iterrows()])

    tu = x.t("03_rq2_modelling/cell38_t01_targeted_hyperparameter_optimization.csv")
    x.emit("rq2.tuning", "LightGBM configuration comparison (2014 validation)", C_VALID,
           x.source("D5", "5", [38], note="Per-fit seconds; the user-reported 67-minute wall-clock wait is not a model-training measurement."),
           {"roc_auc": "probability", "gap": "AUC difference", "time_sec": "seconds per fit"},
           [{"information_set": r["Information Set"], "configuration": r["Configuration"], "best_iteration": cnt(r["Best Iteration"]),
             "train_auc": num(r["Training AUC"]), "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]), "average_precision": num(r["Average Precision"]),
             "ks": num(r["KS"]), "brier": num(r["Brier Score"]), "log_loss": num(r["Log Loss"]), "predicted_pd": frac(r["Predicted PD (%)"]),
             "gap": num(r["Generalization Gap"]), "time_sec": num(r["Time (sec)"])} for _, r in tu.iterrows()],
           {"selected": {"Independent": "Strong Regularization", "Contract-Aware": "Shallow Trees"}})

    s1 = x.t("03_rq2_modelling/cell39_t01_shap_analysis_independent.csv")
    s2 = x.t("03_rq2_modelling/cell39_t02_shap_analysis_contract_aware.csv")
    feats = list(dict.fromkeys(list(s1["Feature"]) + list(s2["Feature"])))
    i1, i2 = s1.set_index("Feature"), s2.set_index("Feature")
    x.emit("rq2.shap", "Mean absolute SHAP (log-odds), 10,000 validation loans", C_VALID,
           x.source("D5", "6", [39], note="TreeSHAP on a 10,000-loan random 2014 sample (seed 42). Magnitudes only; no direction."),
           {"mean_abs_shap": "log-odds", "share": "fraction"},
           [{"feature": f,
             "independent_mean_abs": num(i1.loc[f, "Mean Absolute SHAP"]) if f in i1.index else None,
             "independent_share": frac(i1.loc[f, "Importance Share (%)"]) if f in i1.index else None,
             "contract_mean_abs": num(i2.loc[f, "Mean Absolute SHAP"]) if f in i2.index else None,
             "contract_share": frac(i2.loc[f, "Importance Share (%)"]) if f in i2.index else None} for f in feats])

    cs = x.t("03_rq2_modelling/cell40_t01_population_and_characteristic_stability.csv")
    ps = x.t("03_rq2_modelling/cell40_t02_population_and_characteristic_stability.csv")
    x.emit("rq2.stability", "Characteristic stability, training vs 2014", C_VALID,
           x.source("D5", "7", [40], note="Train vs 2014 only; no 2015 CSI/PSI was exported."),
           {"csi": "index"},
           [{"feature": r["Feature"], "csi": num(r["CSI"]), "status": r["Status"]} for _, r in cs.iterrows()],
           {"score_psi": [{"model_id": "contract_lgb_raw" if "Contract" in r["Model"] else "independent_lgb_raw", "model": r["Model"], "psi": num(r["PSI"])}
                          for _, r in ps.iterrows()],
            "thresholds": {"stable": 0.10, "moderate": 0.25}})

    cal = x.t("03_rq2_modelling/cell41_t01_probability_calibration.csv")
    x.emit("rq2.calibration_2014", "Calibration methods compared (Jul–Dec 2014)", C_VALID,
           x.source("D5", "8", [41], note="Calibrators fitted Jan–Jun 2014, compared Jul–Dec 2014, selected by log loss and refitted on all 2014."),
           {"brier": "score", "log_loss": "score", "predicted_pd": "fraction", "observed_pd": "fraction"},
           [{"model": clean_text(r["Model"]), "method": r["Calibration"], "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]),
             "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]), "log_loss": num(r["Log Loss"]),
             "predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"])} for _, r in cal.iterrows()],
           {"selected": {"Independent LightGBM": "Intercept", "Independent + Sub-grade": "Platt", "Contract-Aware LightGBM": "Platt"}})

    fin = x.t("03_rq2_modelling/cell42_t01_final_2015_evaluation.csv")
    rows = []
    for _, r in fin.iterrows():
        mid = model_id(r["Model"])
        rows.append({"model_id": mid, "model": clean_text(r["Model"]), "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]),
                     "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]),
                     "log_loss": num(r["Log Loss"]), "mean_predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"]),
                     "expected_defaults_approx": int(round(float(r["Predicted PD (%)"]) / 100 * 283026)),
                     "underprediction_pp": round(float(r["Observed Default (%)"]) - float(r["Predicted PD (%)"]), 5)})
    x.emit("rq2.final_2015", "Retrospective 2015 holdout evaluation", C_TEST,
           x.source("D5", "9", [42], note="expected_defaults_approx = mean predicted PD × 283,026 (derived, approximate)."),
           {"roc_auc": "probability", "mean_predicted_pd": "fraction", "observed_pd": "fraction", "underprediction_pp": "percentage points"}, rows)

    # leaderboard: validation 2014 (benchmarks + tuned/selected) vs holdout 2015
    best = x.t("03_rq2_modelling/cell38_t02_best_configuration_for_each_information_set.csv")
    val_rows = []
    for _, r in v14.iterrows():
        mid = "constant_baseline" if "Constant" in r["Model"] else ("lc_subgrade" if "Sub-grade" in r["Model"] else "linear_logit")
        val_rows.append({"model_id": mid, "variant": "benchmark", "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]),
                         "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]),
                         "log_loss": num(r["Log Loss"]), "mean_predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"])})
    for _, r in best.iterrows():
        mid = "contract_lgb_raw" if "Contract" in r["Information Set"] else "independent_lgb_raw"
        val_rows.append({"model_id": mid, "variant": f"tuned ({r['Configuration']})", "roc_auc": num(r["ROC-AUC"]), "gini": num(r["Gini"]),
                         "average_precision": num(r["Average Precision"]), "ks": num(r["KS"]), "brier": num(r["Brier Score"]),
                         "log_loss": num(r["Log Loss"]), "mean_predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Observed Default (%)"])})
    e = abl[abl["index"].str.startswith("E:")].iloc[0]
    val_rows.append({"model_id": "hybrid_subgrade_lgb_raw", "variant": "ablation set E (original hyperparameters)", "roc_auc": num(e["ROC-AUC"]),
                     "gini": num(e["Gini"]), "average_precision": num(e["Average Precision"]), "ks": num(e["KS"]), "brier": num(e["Brier Score"]),
                     "log_loss": num(e["Log Loss"]), "mean_predicted_pd": frac(e["Predicted PD (%)"]), "observed_pd": frac(e["Observed Default (%)"])})
    x.emit("rq2.leaderboard_2014", "2014 validation leaderboard (raw scores, before calibration)", C_VALID,
           x.source("D5", "3", [31, 37, 38], note="2014 was used for early stopping and model selection; not an independent test."),
           {"roc_auc": "probability", "mean_predicted_pd": "fraction"}, val_rows)

    # ============================================================ RQ3
    p3 = x.t("04_rq3_default_min/cell43_t01_load_only_if_not_already_available.csv")
    x.emit("rq3.population", "2015 decision population and frozen scores", C_TEST,
           x.source("D6", "2", [43]),
           {"expected_defaults": "count (sum of PD)", "predicted_pd": "fraction", "min_pd": "fraction", "max_pd": "fraction"},
           [{"model_id": model_id(r["Model"]), "loans": cnt(r["Loans"]), "expected_defaults": num(r["Expected Defaults"], 4),
             "actual_defaults": cnt(r["Actual Defaults"]), "mean_predicted_pd": frac(r["Predicted PD (%)"]), "observed_pd": frac(r["Actual PD (%)"]),
             "min_pd": frac(r["Minimum PD (%)"]), "max_pd": frac(r["Maximum PD (%)"])} for _, r in p3.iterrows()],
           {"capital_weighted_observed_pd": 0.144707, "capital_target_80_usd": 2899440640})

    fv = x.t("04_rq3_default_min/cell44_t01_random_tie_breaking_independent_of_outcomes.csv")
    gap = x.t("04_rq3_default_min/cell45_t02_compact_default_rate_comparison.csv")
    gapk = {(model_id(r["Model"]), float(r["Approval Rate (%)"])): float(r["PD Underestimation (pp)"]) for _, r in gap.iterrows()}
    rows = []
    for _, r in fv.iterrows():
        mid = model_id(r["Model"]); ret = float(r["Approval Rate (%)"])
        rows.append({"model_id": mid, "requested_retention": frac(ret), "loans_retained": cnt(r["Approved Loans"]),
                     "loans_excluded": cnt(r["Rejected Loans"]), "expected_defaults": num(r["Expected Defaults"], 3),
                     "actual_defaults": cnt(r["Actual Defaults"]), "mean_predicted_pd": frac(r["Predicted PD (%)"]),
                     "observed_pd": frac(r["Observed PD (%)"]), "relative_rate_reduction_vs_all": frac(r["Default Rate Reduction (%)"]),
                     "historical_defaults_excluded": cnt(r["Historical Defaults Excluded"]), "share_defaults_excluded": frac(r["Share of Defaults Excluded (%)"]),
                     "nondefault_loans_excluded": cnt(r["Good Loans Excluded"]), "capital_deployed_usd": musd(r["Capital Deployed ($M)"]),
                     "capital_retained": frac(r["Capital Retained (%)"]), "calibration_gap_pp": gapk.get((mid, ret))})
    x.emit("rq3.fixed_volume", "Fixed-volume selection: lowest-PD K loans", C_TEST,
           x.source("D6", "3.3", [44, 45], note="Capital converted from reported $M (3 decimals → ±$500). Seeded outcome-independent tie-breaking."),
           {"requested_retention": "fraction", "observed_pd": "fraction", "actual_defaults": "count", "capital_deployed_usd": "USD",
            "calibration_gap_pp": "percentage points (observed − predicted)"}, rows,
           {"grid": [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1.0], "solver": "exact (sort by PD)"})

    c80 = x.t("04_rq3_default_min/cell46_t01_comparison_at_80_capital_deployment.csv")
    x.emit("rq3.capital_80", "80% minimum-capital portfolios under two objectives", C_TEST,
           x.source("D6", "4.2", [46], note="Greedy whole-loan approximation to a covering problem; small overshoot. Defaulted original principal is an exposure proxy, not EAD/LGD/loss."),
           {"capital_deployed_usd": "USD", "observed_defaulted_principal_usd": "USD", "expected_defaulted_principal_usd": "USD",
            "observed_pd": "fraction", "capital_weighted_pd": "fraction"},
           [{"model_id": model_id(r["Model"]),
             "objective": "min_expected_defaults" if "Count" in str(r["Objective"]) or "Defaults" == str(r["Objective"]).split()[-1] else "min_expected_defaulted_principal",
             "objective_label": r["Objective"], "capital_target": frac(r["Capital Target (%)"]), "capital_retained": frac(r["Capital Retained (%)"]),
             "overshoot_usd": num(r["Capital Overshoot ($)"], 2), "loans": cnt(r["Loans Approved"]), "approval_rate": frac(r["Approval Rate (%)"]),
             "capital_deployed_usd": musd(r["Capital Deployed ($M)"]), "average_loan_usd": num(r["Average Loan Amount ($)"], 4),
             "expected_defaults": num(r["Expected Defaults"], 4), "actual_defaults": cnt(r["Actual Defaults"]), "observed_pd": frac(r["Observed Default Rate (%)"]),
             "expected_defaulted_principal_usd": musd(r["Expected Defaulted Principal ($M)"]),
             "observed_defaulted_principal_usd": musd(r["Observed Defaulted Principal ($M)"]),
             "capital_weighted_pd": frac(r["Capital-Weighted Default Rate (%)"])} for _, r in c80.iterrows()])

    cf = x.t("04_rq3_default_min/cell46_t02_capital_constrained_optimization.csv")
    rows = []
    for _, r in cf.iterrows():
        for col in cf.columns[1:]:
            rows.append({"model_id": model_id(col), "capital_target": frac(r[cf.columns[0]]), "capital_weighted_observed_pd": frac(r[col])})
    x.emit("rq3.capital_frontier", "Capital-weighted observed default rate, objective B", C_TEST,
           x.source("D6", "4.5", [46], note="Objective A frontier was not exported; only the 80% point exists for it."),
           {"capital_target": "fraction", "capital_weighted_observed_pd": "fraction"}, rows)

    a1 = x.t("04_rq3_default_min/cell47_t01_10_portfolio_default_risk_appetite.csv")
    a2 = x.t("04_rq3_default_min/cell47_t02_contract_aware_model_stress_analysis.csv")
    seen, rows = set(), []
    for _, r in pd.concat([a1, a2]).iterrows():
        key = (model_id(r["Model"]), float(r["Risk Appetite (%)"]), float(r["PD Stress Multiplier"]))
        if key in seen:
            continue
        seen.add(key)
        rows.append({"model_id": key[0], "appetite": frac(key[1]), "stress": key[2], "loans": cnt(r["Approved Loans"]),
                     "approval_rate": frac(r["Approval Rate (%)"]), "stressed_mean_pd": frac(r["Stressed Expected PD (%)"]),
                     "original_mean_pd": frac(r["Original Predicted PD (%)"]), "observed_pd": frac(r["Observed Default Rate (%)"]),
                     "capital_deployed_usd": musd(r["Capital Deployed ($M)"]), "breach": boolish(r["Risk Appetite Breached"])})
    x.emit("rq3.appetite", "Risk-appetite selection with PD stress", C_TEST,
           x.source("D6", "5.2", [47], note="Only 27 of 75 model \u00d7 appetite \u00d7 stress combinations were exported: all five models at 10% (three stresses) and Contract at every appetite."),
           {"appetite": "fraction (mean PD limit)", "stress": "multiplier", "observed_pd": "fraction", "capital_deployed_usd": "USD"}, rows,
           {"grid": {"appetite": [0.05, 0.075, 0.10, 0.125, 0.15], "stress": [1.0, 1.1, 1.2]}, "solver": "exact prefix"})

    pr = x.t("04_rq3_default_min/cell48_t01_paired_policy_comparison.csv")
    rows = []
    for _, r in pr.iterrows():
        raw_p, adj_p = float(r["Paired P-value"]), float(r["Adjusted P-value"])
        rows.append({"model_id": model_id(r["Challenger"]), "retention": frac(r["Approval Rate (%)"]), "lc_defaults": cnt(r["Benchmark Defaults"]),
                     "challenger_defaults": cnt(r["Challenger Defaults"]), "net_fewer_defaults": cnt(r["Additional Defaults Excluded"]),
                     "relative_reduction": frac(r["Relative Default Reduction (%)"]), "ci_lower": num(r["CI Lower"], 3), "ci_upper": num(r["CI Upper"], 3),
                     "removed": cnt(r["Defaults Removed by Challenger"]), "introduced": cnt(r["Defaults Introduced by Challenger"]),
                     "decisions_differ": cnt(r["Loans Selected Differently"]),
                     "p_value": None if raw_p == 0 else raw_p, "p_value_bound": "<0.000005" if raw_p == 0 else None,
                     "holm_p_value": None if adj_p == 0 else adj_p, "holm_p_value_bound": "<0.000005" if adj_p == 0 else None})
    x.emit("rq3.paired", "Paired comparison against LC sub-grade at equal loan count", C_TEST,
           x.source("D6", "6", [48], note="Exact binomial test on discordant defaults; 10,000-draw paired bootstrap; Holm over 20 tests. p-values printed as 0 are bounds."),
           {"net_fewer_defaults": "count", "ci_lower": "count", "ci_upper": "count", "relative_reduction": "fraction"}, rows)

    # ============================================================ RQ4
    p4 = x.t("05_rq4_profit/cell49_t03_retain_mature_36_month_loans.csv")
    au = x.t("05_rq4_profit/cell49_t02_retain_mature_36_month_loans.csv")
    x.emit("rq4.population", "Resolved 36-month loans used for financial analysis", C_RQ4,
           x.source("D7", "2", [49]),
           {"loans": "count", "defaults": "count", "observed_pd": "fraction", "usd": "USD (from $M)"},
           [{"period": r["Population"], "loans": cnt(r["Loans"]), "defaults": cnt(r["Defaults"]), "observed_pd": frac(r["Default Rate (%)"]),
             "issued_usd": musd(r["Loan Amount ($M)"]), "funded_usd": musd(r["Funded Amount ($M)"]), "total_payments_usd": musd(r["Total Payments ($M)"])}
            for _, r in p4.iterrows()],
           {"audit": [{"variable": r["Variable"], "missing": cnt(r["Missing"]), "negative": cnt(r["Negative Values"]), "zero": cnt(r["Zero Values"]),
                       "mean": num(r["Mean"]), "median": num(r["Median"]), "p01": num(r["P01"]), "p99": num(r["P99"]), "max": num(r["Maximum"])}
                      for _, r in au.iterrows()],
            "issued_funded_discrepancy": {"loans": 873, "aggregate_usd": 4105925, "max_abs_usd": 21025}})

    rc = x.t("05_rq4_profit/cell50_t01_accounting_reconciliation.csv")
    cs_ = x.t("05_rq4_profit/cell50_t02_maximum_absolute_difference_21025_0.csv")
    x.emit("rq4.accounting", "Payment identity reconciliation and gross cash economics", C_RQ4,
           x.source("D7", "4", [50]),
           {"usd": "USD", "within": "fraction", "gross_return": "fraction"},
           [{"reconstruction": r["Reconstruction"], "mean_diff_usd": num(r["Mean Difference ($)"]), "median_diff_usd": num(r["Median Difference ($)"]),
             "mae_usd": num(r["Mean Absolute Error ($)"]), "p99_abs_usd": num(r["P99 Absolute Error ($)"]),
             "within_1": frac(r["Within $1 (%)"]), "within_10": frac(r["Within $10 (%)"])} for _, r in rc.iterrows()],
           {"cash_summary": [{"period": r["Population"], "outcome": r["Outcome"], "loans": cnt(r["Loans"]), "mean_funded_usd": num(r["Average Funded Amount"]),
                              "mean_interest_usd": num(r["Average Interest Received"]), "mean_principal_usd": num(r["Average Principal Received"]),
                              "mean_recoveries_usd": num(r["Average Recoveries"]), "mean_gross_surplus_usd": num(r["Average Gross Surplus"]),
                              "median_gross_surplus_usd": num(r["Median Gross Surplus"]), "aggregate_gross_surplus_usd": musd(r["Aggregate Gross Surplus ($M)"]),
                              "capital_weighted_gross_return": frac(r["Capital-Weighted Gross Return (%)"]), "share_negative": frac(r["Negative Cash Surplus (%)"])}
                             for _, r in cs_.iterrows()]})

    sv1 = x.t("05_rq4_profit/cell51_t01_empirical_loss_severity_analysis.csv")
    sv2 = x.t("05_rq4_profit/cell51_t02_empirical_loss_severity_analysis.csv")
    sv3 = x.t("05_rq4_profit/cell51_t03_empirical_loss_severity_analysis.csv")
    x.emit("rq4.severity", "Exposure and loss severity of training defaults", {**C_TRAIN36, "id": "train_defaults_2007_2013", "population_count": 22157,
                                                                               "label": "Defaulted training loans 2007–2013 (36m)"},
           x.source("D7", "5", [51], note="Snapshot proxies: EAD = funded − principal received; net recovery = recoveries − collection fee."),
           {"usd": "USD", "ratios": "fraction"},
           [{"measure": r["index"], "count": cnt(r["count"]), "mean": num(r["mean"]), "std": num(r["std"]), "min": num(r["min"]),
             "p01": num(r["1%"]), "p05": num(r["5%"]), "p25": num(r["25%"]), "median": num(r["50%"]), "p75": num(r["75%"]),
             "p95": num(r["95%"]), "p99": num(r["99%"]), "max": num(r["max"])} for _, r in sv2.iterrows()],
           {"checks": [{"check": r["Check"], "count": cnt(r["Count"])} for _, r in sv1.iterrows()],
            "vintage": [{"year": cnt(r["Origination Year"]), "defaults": cnt(r["Defaults"]), "funded_usd": musd(r["Funded Principal ($M)"]),
                         "ead_usd": musd(r["EAD Proxy ($M)"]), "net_recovery_usd": musd(r["Net Recoveries ($M)"]), "net_loss_usd": musd(r["Net Principal Loss Proxy ($M)"]),
                         "exposure_ratio": frac(r["Exposure Ratio (%)"]), "ead_weighted_lgd": frac(r["Exposure-Weighted LGD (%)"]),
                         "loss_rate": frac(r["Principal Loss Rate (%)"]), "share_with_recoveries": frac(r["Loans With Recoveries (%)"])} for _, r in sv3.iterrows()]})

    npv = x.t("05_rq4_profit/cell52_t01_elapsed_months_above_36_49389.csv")
    x.emit("rq4.npv_summary", "Reconstructed approximate NPV by period and outcome", C_RQ4,
           x.source("D7", "6", [52], note="Base assumptions: 5% annual discount, 1% upfront cost, 6-month recovery delay, uniform receipt timing."),
           {"usd": "USD (from $M)", "npv_return": "fraction", "share_negative": "fraction"},
           [{"period": r["Period"], "outcome": r["Outcome"], "loans": cnt(r["Loans"]), "mean_months": num(r["Average Payment Months"]),
             "funded_usd": musd(r["Funded Principal ($M)"]), "net_cash_surplus_usd": musd(r["Net Cash Surplus ($M)"]),
             "approx_npv_usd": musd(r["Approx NPV ($M)"]), "mean_npv_usd": num(r["Average NPV ($)"]), "median_npv_usd": num(r["Median NPV ($)"]),
             "npv_return": frac(r["Capital-Weighted NPV Return (%)"]), "share_negative": frac(r["Negative NPV Loans (%)"])} for _, r in npv.iterrows()],
           {"assumptions": {"discount_rate": 0.05, "upfront_cost": 0.01, "recovery_delay_months": 6, "timing": "uniform"},
            "duration_diagnostics": {"missing_dates": 489, "negative": 0, "above_36": 49389, "observed": 620533, "mean": 24.600692, "median": 27, "max": 70}})

    pay = x.t("05_rq4_profit/cell53_t01_global_conditional_payoff_ratios.csv")
    pay = pay[pay["index"].astype(str) != "..."]
    x.emit("rq4.payoffs", "Conditional payoff ratios by rate × amount segment (training 2007–13)", {**C_TRAIN36, "id": "train_2007_2013_36m"},
           x.source("D7", "7", [53], "exported_from_notebook", "Only 10 of 72 segment/outcome rows were printed in the notebook (head and tail); the rest were not exported."),
           {"mean_payoff": "fraction of funded principal", "shrunk_payoff": "fraction of funded principal", "observations": "count"},
           [{"row": cnt(r["index"]), "rate_band": r["rate_band"], "amount_band": r["amount_band"], "default": cnt(r["default"]),
             "observations": cnt(r["Observations"]), "mean_payoff": num(r["Mean_Payoff"]), "median_payoff": num(r["Median_Payoff"]),
             "payoff_std": num(r["Payoff_Std"]), "global_payoff": num(r["Global_Payoff"]), "shrunk_payoff": num(r["Shrunk_Payoff"])} for _, r in pay.iterrows()],
           {"total_segment_rows": 72, "exported_rows": int(len(pay)), "global": {"good": 0.10654, "default": -0.41014},
            "shrinkage_k": 100, "test_summary": {"mean_g_ratio": 0.1008, "mean_b_ratio": -0.4143, "mean_g_usd": 1233.24, "mean_b_usd": -5097.71}})

    be = x.t("05_rq4_profit/cell54_t01_break_even_pd_above_100_0.csv")
    pol = x.t("05_rq4_profit/cell54_t02_expected_loan_profitability.csv")
    P = pol.set_index("Metric").to_dict("index")
    rb = x.t("05_rq4_profit/cell54_t03_expected_loan_profitability.csv")
    x.emit("rq4.break_even", "Expected profit and break-even PD (2015)", C_TEST,
           x.source("D7", "8", [54]),
           {"mean_pd": "fraction", "mean_break_even_pd": "fraction", "mean_expected_return": "fraction", "positive_ep_share": "fraction", "usd": "USD (from $M)"},
           [{"rate_band": r["rate_band"], "loans": cnt(r["Loans"]), "mean_pd": frac(r["Mean_PD"]), "mean_break_even_pd": frac(r["Mean_Break_Even_PD"]),
             "mean_expected_return": frac(r["Mean_Expected_Return"]), "positive_ep_share": frac(r["Approval_Rate"])} for _, r in rb.iterrows()],
           {"distribution": [{"measure": r["index"], "mean": num(r["mean"]), "std": num(r["std"]), "min": num(r["min"]), "p01": num(r["1%"]),
                              "p05": num(r["5%"]), "p25": num(r["25%"]), "median": num(r["50%"]), "p75": num(r["75%"]), "p95": num(r["95%"]),
                              "p99": num(r["99%"]), "max": num(r["max"])} for _, r in be.iterrows()],
            "policy": [{"policy_id": pid, "loans": cnt(P["Total Loans"][col]), "retention": frac(P["Approval Rate (%)"][col]),
                        "funded_usd": musd(P["Total Funded Principal ($M)"][col]), "expected_npv_usd": musd(P["Expected Profit ($M)"][col]),
                        "approx_npv_usd": musd(P["Approx Realized NPV ($M)"][col]), "observed_pd": frac(P["Actual Default Rate (%)"][col])}
                       for pid, col in [("accept_all", "Accept All"), ("expected_profit", "Positive Expected Profit Policy")]]})

    ed = x.t("05_rq4_profit/cell55_t01_economic_forecast_error_decomposition.csv")
    edr = x.t("05_rq4_profit/cell55_t02_economic_forecast_error_decomposition.csv")
    x.emit("rq4.error_decomposition", "Expected vs approximate realised NPV: forecast-error decomposition", C_TEST,
           x.source("D7", "9", [55], note="Accounting identity, not causal: EP − NPV = (y − p)(G − B) + (EP_y − NPV)."),
           {"usd": "USD (from $M)", "share": "fraction", "returns": "fraction", "overestimation_pp": "percentage points"},
           [{"portfolio": r["Portfolio"], "loans": cnt(r["Loans"]), "expected_usd": musd(r["Expected Profit ($M)"]),
             "outcome_conditioned_usd": musd(r["Outcome-Conditioned Profit ($M)"]), "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]),
             "pd_error_usd": musd(r["PD Forecast Error ($M)"]), "payoff_error_usd": musd(r["Conditional Payoff Error ($M)"]),
             "total_error_usd": musd(r["Total Forecast Error ($M)"]), "pd_share": frac(r["PD Error Contribution (%)"]),
             "payoff_share": frac(r["Payoff Error Contribution (%)"])} for _, r in ed.iterrows()],
           {"by_rate": [{"rate_band": r["rate_band"], "default": cnt(r["default"]), "loans": cnt(r["Loans"]), "estimated_return": frac(r["Estimated Return (%)"]),
                         "realized_return": frac(r["Realized Return (%)"]), "overestimation_pp": num(r["Return Overestimation (pp)"])} for _, r in edr.iterrows()]})

    vf_ = x.t("05_rq4_profit/cell56_t02_complete_realized_profit_frontier.csv")
    det = x.t("05_rq4_profit/cell56_t01_comparison_at_positive_profit_approval_volume.csv")
    rows = []
    for _, r in vf_.iterrows():
        for col, pid in [("Expected Profit", "expected_profit"), ("Expected Return", "expected_return"), ("LC Sub-grade", "lc_subgrade"), ("Risk Minimization", "risk_min")]:
            rows.append({"policy_id": pid, "retention": round(float(r[vf_.columns[0]]) / 100, 8), "approx_npv_usd": musd(r[col])})
    x.emit("rq4.volume_frontier", "Approximate realised NPV at equal loan count", C_TEST,
           x.source("D7", "10", [56], note="Retention fractions are the notebook's exact K/N. Only realised NPV was exported for the full grid; full ledgers exist at K = 203,617."),
           {"retention": "fraction (K/N)", "approx_npv_usd": "USD (from $M, ±$50)"}, rows,
           {"detail_at_positive_ep_count": [{"policy_id": policy_id(r["Policy"]), "loans": cnt(r["Loans Retained"]), "retention": frac(r["Approval Rate (%)"]),
                                             "capital_deployed_usd": musd(r["Capital Deployed ($M)"]), "actual_defaults": cnt(r["Actual Defaults"]),
                                             "observed_pd": frac(r["Observed Default Rate (%)"]), "expected_npv_usd": musd(r["Expected Profit ($M)"]),
                                             "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]), "expected_return": frac(r["Expected NPV Return (%)"]),
                                             "realized_return": frac(r["Realized NPV Return (%)"]), "improvement_vs_all_usd": musd(r["NPV Improvement vs Accept All ($M)"])}
                                            for _, r in det.iterrows()],
            "pd_sources": {"risk_min": "contract_lgb_cal", "expected_profit": "hybrid_subgrade_lgb_cal", "expected_return": "hybrid_subgrade_lgb_cal", "lc_subgrade": "lc_subgrade"}})

    cf_ = x.t("05_rq4_profit/cell57_t03_realized_economic_frontier.csv")
    rows = []
    for _, r in cf_.iterrows():
        for col, pid in [("Expected Profit", "expected_profit"), ("Expected Return", "expected_return"), ("LC Sub-grade", "lc_subgrade"), ("Risk Minimization", "risk_min")]:
            rows.append({"policy_id": pid, "budget": frac(r[cf_.columns[0]]), "approx_npv_usd": musd(r[col])})
    details = []
    for rel in ["cell57_t01_comparison_at_60_capital_budget.csv", "cell57_t02_comparison_at_80_capital_budget.csv"]:
        for _, r in x.t("05_rq4_profit/" + rel).iterrows():
            details.append({"policy_id": policy_id(r["Policy"]), "budget": frac(r["Capital Budget (%)"]), "budget_usd": musd(r["Budget ($M)"]),
                            "capital_deployed_usd": musd(r["Capital Deployed ($M)"]), "utilization": frac(r["Capital Utilization (%)"]),
                            "unused_usd": musd(r["Unused Capital ($M)"]), "loans": cnt(r["Loans Approved"]), "retention": frac(r["Approval Rate (%)"]),
                            "observed_pd": frac(r["Observed Default Rate (%)"]), "expected_npv_usd": musd(r["Expected Profit ($M)"]),
                            "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]), "expected_return": frac(r["Expected Return (%)"]),
                            "realized_return": frac(r["Realized Return (%)"])})
    x.emit("rq4.capital_frontier", "Approximate realised NPV under a common capital ceiling", C_TEST,
           x.source("D7", "11", [57], note="Upper budget; positive-profit policies may leave capital unused. Greedy knapsack approximation; full ledgers at 60% and 80% only."),
           {"budget": "fraction of $3.6243B", "approx_npv_usd": "USD (from $M)"}, rows, {"details": details})

    pw = x.t("05_rq4_profit/cell58_t01_historical_payoff_recalibration.csv")
    x.emit("rq4.payoff_window", "Payoff estimation window × PD stress (profit policy)", C_TEST,
           x.source("D7", "12", [58], note="2012–2014 window uses lifetime outcomes not available at 2015 origination; retrospective diagnostic only."),
           {"usd": "USD (from $M)", "retention": "fraction"},
           [{"window": clean_text(r["Payoff Window"]), "stress": num(r["PD Stress"]), "portfolio_expected_usd": musd(r["Portfolio Expected Profit ($M)"]),
             "loans": cnt(r["Loans Approved"]), "retention": frac(r["Approval Rate (%)"]), "capital_deployed_usd": musd(r["Capital Deployed ($M)"]),
             "selected_expected_usd": musd(r["Selected Expected Profit ($M)"]), "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]),
             "observed_pd": frac(r["Observed Default Rate (%)"]), "realized_return": frac(r["Realized NPV Return (%)"])} for _, r in pw.iterrows()])

    jo = x.t("05_rq4_profit/cell59_t01_joint_risk_profit_optimization.csv")
    x.emit("rq4.joint", "Joint capital-budget and risk-appetite optimisation (PD × 1.2)", C_TEST,
           x.source("D7", "13", [59], note="Feasible greedy heuristic with penalty search; not a globally solved mixed-integer program."),
           {"budget": "fraction", "appetite": "fraction", "usd": "USD (from $M)", "pd": "fraction"},
           [{"budget": frac(r["Capital Budget (%)"]), "appetite": frac(r["Risk Appetite (%)"]), "penalty": cnt(r["Selected Penalty"]),
             "loans": cnt(r["Loans Approved"]), "retention": frac(r["Approval Rate (%)"]), "capital_deployed_usd": musd(r["Capital Deployed ($M)"]),
             "utilization": frac(r["Capital Utilization (%)"]), "stressed_mean_pd": frac(r["Stressed Expected PD (%)"]),
             "observed_pd": frac(r["Observed Default Rate (%)"]), "expected_npv_usd": musd(r["Expected Profit ($M)"]),
             "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]), "realized_return": frac(r["Realized Return (%)"]),
             "breach": boolish(r["Risk Appetite Breached"])} for _, r in jo.iterrows()],
           {"stress": 1.2, "payoff_window": "2007–2013"})

    se = x.t("05_rq4_profit/cell60_t01_financial_sensitivity_analysis.csv")
    x.emit("rq4.sensitivity", "Financial sensitivity: 12 one-at-a-time scenarios + combined adverse", C_TEST,
           x.source("D7", "14", [60], note="Scenarios are one-at-a-time plus one combined case, not a factorial grid; same cohort reused."),
           {"rates": "fraction", "usd": "USD (from $M)", "observed_pd": "fraction"},
           [{"scenario": r["Scenario"], "policy_id": policy_id(r["Policy"]), "funding_rate": frac(r["Funding Rate (%)"]),
             "upfront_cost": frac(r["Origination Cost (%)"]), "recovery_delay_months": cnt(r["Recovery Delay"]), "pd_stress": num(r["PD Stress"]),
             "loans": cnt(r["Loans Approved"]), "retention": frac(r["Approval Rate (%)"]), "capital_deployed_usd": musd(r["Capital Deployed ($M)"]),
             "expected_npv_usd": musd(r["Expected Profit ($M)"]), "approx_npv_usd": musd(r["Approx Realized NPV ($M)"]),
             "improvement_vs_all_usd": musd(r["Improvement vs Accept All ($M)"]), "realized_return": frac(r["Realized Return (%)"]),
             "observed_pd": frac(r["Observed Default Rate (%)"])} for _, r in se.iterrows()],
           {"timing_by_scenario": {"Terminal Timing": "terminal"}, "default_timing": "uniform"})

    # ============================================================ registries + manifest
    x.emit("meta.models", "Model registry", C_ILLUS, x.source(None, None, [], "derived_exact"), {},
           [{"model_id": m[0], "label": m[1], "short": m[2], "information_set": m[3], "color": m[4], "line": m[5]} for m in MODELS],
           {"information_sets": {"independent": "Independent", "uses_subgrade": "Uses sub-grade", "uses_contract": "Uses contract/underwriting",
                                 "historical_benchmark": "Historical benchmark"}})
    x.emit("meta.policies", "RQ4 policy registry", C_ILLUS, x.source(None, None, [], "derived_exact"), {},
           [{"policy_id": p[0], "label": p[1], "color": p[2], "line": p[3]} for p in POLICIES])


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--tables", default="results/tables", type=Path)
    ap.add_argument("--reports", default="reports", type=Path)
    ap.add_argument("--out", default="web/public/data", type=Path)
    a = ap.parse_args(argv)
    x = Exporter(a.tables, a.reports, a.out)
    export_all(x)
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "generated_by": "scripts/export_web_data.py",
        "source_tables": a.tables.as_posix(),
        "datasets": sorted(x.manifest, key=lambda m: m["dataset_id"]),
        "missing_sources": sorted(set(x.missing_sources)),
        "export_requests": EXPORT_REQUESTS,
    }
    (a.out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"exported {len(x.manifest)} datasets to {a.out}")
    for w in manifest["missing_sources"]:
        print("WARNING:", w, file=sys.stderr)


EXPORT_REQUESTS = [
    {"id": "roc_pr_2015", "needs": "decision_population_2015.parquet (Kaggle)", "for": ["rq2-roc-pr"],
     "task": "roc_curve / precision_recall_curve for each frozen 2015 score, reduced to <=200 points with endpoints retained"},
    {"id": "calibration_bins_2015", "needs": "decision_population_2015.parquet", "for": ["rq2-calibration-gap"],
     "task": "quantile-bin mean predicted PD, observed rate and counts per model (raw and calibrated)"},
    {"id": "dense_fixed_volume", "needs": "decision_population_2015.parquet + seed-42 tie values", "for": ["rq3-volume-frontier"],
     "task": "cumulative aggregates on a finer predefined retention grid using the notebook's tie-breaker"},
    {"id": "appetite_full_grid", "needs": "risk_appetite_df", "for": ["rq3-appetite"], "task": "all 75 model x appetite x stress rows"},
    {"id": "capital_objective_a_frontier", "needs": "capital_policy_df", "for": ["rq3-objective-switch"], "task": "objective A rows for every capital target and model"},
    {"id": "payoff_segments_full", "needs": "segment_payoffs", "for": ["rq4-payoff-heatmap"], "task": "all 72 rate x amount x outcome rows"},
    {"id": "rq4_frontier_ledgers", "needs": "economic_frontier_df, profit_capital_df", "for": ["rq4-policy-frontier"],
     "task": "expected NPV, loans, capital, default rate at every grid point (only realised NPV was printed)"},
    {"id": "shap_dependence_bins", "needs": "SHAP arrays (validation sample)", "for": ["rq2-shap"], "task": "aggregated dependence bins; beeswarm shown as original figure only"},
    {"id": "correlation_matrices", "needs": "pearson_corr, spearman_corr", "for": ["rq2-correlation"], "task": "full matrices as JSON"},
    {"id": "econometrics_report_d4", "needs": "lending_club_rq2_econometrics_final.md", "for": ["rq2-odds-forest", "rq2-specification", "rq2-vif-iv"],
     "task": "add the D4 report to reports/; site currently cites notebook cells 27–33 directly"},
]

if __name__ == "__main__":
    main()
