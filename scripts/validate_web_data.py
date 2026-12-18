"""Validate the website's public data layer against the research fixtures.

Fails (exit 1) on: missing required datasets, schema/unit violations, bad denominators,
broken invariants, values that disagree with the reported research results, or files that
look like private / raw loan-level data.

    python scripts/validate_web_data.py --data web/public/data
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

REQUIRED = [
    "rq1.data_scope", "rq1.annual_records", "rq1.boundaries", "rq1.selection_bands", "rq1.glm", "rq1.employment_ablation",
    "rq2.cohort", "rq2.maturity", "rq2.vintage_risk", "rq2.risk_bands", "rq2.smd", "rq2.missingness", "rq2.iv", "rq2.vif",
    "rq2.econ_logit", "rq2.specification", "rq2.ablation", "rq2.tuning", "rq2.shap", "rq2.stability", "rq2.calibration_2014",
    "rq2.final_2015", "rq3.fixed_volume", "rq3.capital_80", "rq3.capital_frontier", "rq3.appetite", "rq3.paired",
    "rq4.accounting", "rq4.severity", "rq4.npv_summary", "rq4.break_even", "rq4.error_decomposition", "rq4.volume_frontier",
    "rq4.capital_frontier", "rq4.payoff_window", "rq4.joint", "rq4.sensitivity", "meta.models", "meta.policies",
]
EVIDENCE_TYPES = {"reported_output", "exported_from_notebook", "derived_exact", "derived_rounded", "illustrative", "unavailable"}
PRIVATE_KEYS = {"id", "member_id", "emp_title", "zip_code", "desc", "url", "title"}
FRACTION_KEYS = ("observed_pd", "mean_predicted_pd", "predicted_pd", "retention", "requested_retention", "approval_rate",
                 "capital_retained", "coverage", "share", "resolved_share", "positive_ep_share", "mean_break_even_pd", "missing_share", "budget", "appetite", "utilization", "capital_target")


class V:
    def __init__(self):
        self.errors: list[str] = []
        self.passed = 0

    def check(self, cond: bool, msg: str):
        if cond:
            self.passed += 1
        else:
            self.errors.append(msg)

    def close(self, a, b, tol, msg):
        ok = a is not None and b is not None and abs(a - b) <= tol
        self.check(ok, f"{msg}: got {a}, expected {b} (tol {tol})")


def walk(obj, path=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from walk(v, f"{path}.{k}")
            yield path, k, v
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from walk(v, f"{path}[{i}]")


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="web/public/data", type=Path)
    a = ap.parse_args(argv)
    v = V()
    mf = json.loads((a.data / "manifest.json").read_text(encoding="utf-8"))
    by_id = {m["dataset_id"]: m for m in mf["datasets"]}
    D = {}
    for did in REQUIRED:
        v.check(did in by_id, f"required dataset missing: {did}")
    for did, m in by_id.items():
        p = a.data / m["path"]
        v.check(p.exists(), f"manifest path missing: {p}")
        if not p.exists():
            continue
        text = p.read_text(encoding="utf-8")
        v.check(hashlib.sha256(text.encode("utf-8")).hexdigest()[:16] == m["sha256"], f"{did}: hash differs from manifest")
        env = json.loads(text)
        D[did] = env
        for key in ("schema_version", "dataset_id", "cohort_id", "cohort", "source", "units", "rows"):
            v.check(key in env, f"{did}: missing envelope key {key}")
        v.check(env.get("dataset_id") == did, f"{did}: dataset_id mismatch")
        v.check(env["source"].get("evidence_type") in EVIDENCE_TYPES, f"{did}: bad evidence_type")
        url = env["source"].get("report_url")
        if url:
            v.check(url.startswith("https://github.com/Harsh54pro/All-Lending-Club/blob/main/reports/"), f"{did}: unexpected source URL {url}")
        v.check(":\\" not in text and "/kaggle/" not in text and "C:/" not in text, f"{did}: contains a filesystem path")
        v.check(len(text) < 400_000, f"{did}: dataset unexpectedly large ({len(text)} bytes)")
        for path, k, val in walk(env):
            if isinstance(val, float):
                v.check(math.isfinite(val), f"{did}{path}.{k}: non-finite")
            if k in PRIVATE_KEYS and path.startswith(".rows"):
                v.errors.append(f"{did}{path}: private-looking field {k}")
            if k in FRACTION_KEYS and isinstance(val, (int, float)) and not isinstance(val, bool):
                v.check(-1e-9 <= val <= 1 + 1e-9, f"{did}{path}.{k}={val} outside [0,1]")

    for f in a.data.rglob("*"):
        if f.is_file():
            v.check(f.suffix == ".json", f"non-JSON file in public data: {f}")

    # ---------------------------------------------------------- 12.1 fixtures
    sc = {r["dataset"]: r for r in D["rq1.data_scope"]["rows"]}
    v.check(sc["accepted"]["records"] + sc["rejected"]["records"] == 29909442, "raw record sum != 29,909,442")

    co = {r["population"]: r for r in D["rq2.cohort"]["rows"]}
    allo = co["All Originated Loans"]
    v.check(allo["total"] == 2260668 and allo["non_default"] + allo["default"] == 1348099 and allo["unresolved"] == 912569,
            "accepted cohort 2,260,668 = 1,348,099 known + 912,569 unresolved")
    mat = co["Combined Mature Population"]
    v.check(mat["total"] == 676459 and mat["unresolved"] == 157 and co["Mature Known Outcomes"]["total"] == 676302, "mature cohort 676,459 - 157 = 676,302")
    v.check(co["Mature 36-Month Loans"]["total"] - co["Mature 36-Month Loans"]["unresolved"] == 621022, "36m resolved = 621,022")
    v.check(co["Mature 60-Month Loans"]["total"] - co["Mature 60-Month Loans"]["unresolved"] == 55280, "60m resolved = 55,280")
    sp = {s["split"]: s for s in D["rq2.cohort"]["split"]}
    v.check(sp["train"]["loans"] + sp["validation"]["loans"] + sp["holdout"]["loans"] == 621022, "split sums to 621,022")
    v.check((sp["train"]["defaults"], sp["validation"]["defaults"], sp["holdout"]["defaults"]) == (22157, 22315, 42132), "split default counts")
    v.close(42132 / 283026, 0.1488626, 5e-7, "final test PD")

    fin = {r["model_id"]: r for r in D["rq2.final_2015"]["rows"]}
    for mid, auc in [("contract_lgb_cal", 0.68564), ("hybrid_subgrade_lgb_cal", 0.68434), ("lc_subgrade", 0.67844), ("independent_lgb_cal", 0.66532)]:
        v.close(fin[mid]["roc_auc"], auc, 1e-9, f"final AUC {mid}")
    for r in D["rq2.final_2015"]["rows"]:
        v.check(r["mean_predicted_pd"] < r["observed_pd"], f"{r['model_id']}: mean predicted PD should be below observed")

    fv = D["rq3.fixed_volume"]["rows"]
    key = {(r["model_id"], r["requested_retention"]): r for r in fv}
    lc80, ct80 = key[("lc_subgrade", 0.8)], key[("contract_lgb_cal", 0.8)]
    v.check(lc80["loans_retained"] == math.floor(0.8 * 283026) == 226420, "80% count = 226,420")
    v.check(lc80["actual_defaults"] == 27008 and ct80["actual_defaults"] == 26441, "80% defaults LC 27,008 / Contract 26,441")
    v.check(lc80["actual_defaults"] - ct80["actual_defaults"] == 567, "80% difference = 567")
    v.check(ct80["historical_defaults_excluded"] == 15691 and ct80["nondefault_loans_excluded"] == 40915 and 15691 + 40915 == 56606, "Contract exclusions")
    v.close((lc80["observed_pd"] - ct80["observed_pd"]) * 100, 0.250, 0.002, "80% rate difference in pp")
    models = sorted({r["model_id"] for r in fv})
    ends = [key[(m, 1.0)] for m in models]
    v.check(len({(e["loans_retained"], e["actual_defaults"], e["capital_deployed_usd"]) for e in ends}) == 1, "100% endpoints identical")
    for m in models:
        pts = sorted([r for r in fv if r["model_id"] == m], key=lambda r: r["requested_retention"])
        for p0, p1 in zip(pts, pts[1:]):
            v.check(p1["actual_defaults"] >= p0["actual_defaults"] and p1["capital_deployed_usd"] >= p0["capital_deployed_usd"], f"{m}: frontier not nondecreasing")
        for p in pts:
            v.check(p["loans_retained"] + p["loans_excluded"] == 283026, f"{m}: retained + excluded != N")
            v.check(0 <= p["actual_defaults"] <= p["loans_retained"], f"{m}: defaults outside [0, retained]")
            v.check(p["actual_defaults"] + p["historical_defaults_excluded"] == 42132, f"{m}: defaults + excluded != 42,132")
            v.check(p["loans_retained"] == math.floor(283026 * p["requested_retention"]), f"{m}: K != floor(N*r)")

    c80 = {(r["model_id"], r["objective"]): r for r in D["rq3.capital_80"]["rows"]}
    v.close(c80[("contract_lgb_cal", "min_expected_defaulted_principal")]["observed_defaulted_principal_usd"], 321584600, 100, "Contract principal objective")
    v.close(c80[("lc_subgrade", "min_expected_defaulted_principal")]["observed_defaulted_principal_usd"], 328064400, 100, "LC principal objective")
    for r in D["rq3.capital_80"]["rows"]:
        v.check(r["capital_deployed_usd"] >= 2899440640 - 100, f"capital target not met for {r['model_id']}")

    for r in D["rq3.appetite"]["rows"]:
        if r["loans"] > 0:
            v.check(r["stressed_mean_pd"] <= r["appetite"] + 1e-6, f"appetite violated {r}")
            v.check(r["breach"] == (r["observed_pd"] > r["appetite"]), f"breach flag inconsistent {r}")

    sens = D["rq4.sensitivity"]["rows"]
    base = {r["policy_id"]: r for r in sens if r["scenario"] == "Base"}
    v.close(base["accept_all"]["approx_npv_usd"], -7934300, 100, "base accept-all NPV")
    v.close(base["expected_profit"]["approx_npv_usd"], 7878100, 100, "base profit NPV")
    v.close(base["expected_profit"]["approx_npv_usd"] - base["accept_all"]["approx_npv_usd"], 15812400, 200, "base difference")

    ed = D["rq4.error_decomposition"]["rows"]
    pr = [r for r in ed if "Positive" in r["portfolio"] or "Profit" in r["portfolio"]][0]
    v.close(pr["expected_usd"] - pr["approx_npv_usd"], 65317100, 200, "forecast gap")
    v.close(pr["pd_error_usd"] + pr["payoff_error_usd"], pr["total_error_usd"], 200, "decomposition adds up")

    det = {r["policy_id"]: r for r in D["rq4.volume_frontier"]["detail_at_positive_ep_count"]}
    v.check(det["risk_min"]["loans"] == 203617, "same-count comparison 203,617")
    v.close(det["risk_min"]["approx_npv_usd"], 14820400, 100, "risk NPV at 203,617")

    caps = D["rq4.capital_frontier"]["details"]
    p80 = [r for r in caps if r["policy_id"] == "expected_profit" and abs(r["budget"] - 0.8) < 1e-9][0]
    v.close(p80["capital_deployed_usd"], 2770483600, 100, "80% profit deployment")
    v.close(p80["unused_usd"], 128957100, 100, "80% unused capital")
    for r in caps:
        v.check(r["capital_deployed_usd"] <= r["budget_usd"] + 100, f"capital ceiling breached {r}")
        v.check(r["utilization"] <= 1 + 1e-9, "utilisation above 1")

    jo = D["rq4.joint"]["rows"]
    best = max(jo, key=lambda r: r["approx_npv_usd"])
    v.close(best["approx_npv_usd"], 14970400, 100, "highest joint NPV")
    v.check(best["appetite"] == 0.1 and best["breach"] and abs(best["observed_pd"] - 0.103664) < 1e-6, "highest joint scenario is a 10% breach")
    comp = max([r for r in jo if not r["breach"]], key=lambda r: r["approx_npv_usd"])
    v.close(comp["approx_npv_usd"], 14475200, 100, "best compliant joint NPV")
    v.check(comp["appetite"] == 0.125, "best compliant at 12.5%")

    scen = sorted({r["scenario"] for r in sens})
    v.check(len(scen) == 12, f"12 scenarios expected, got {len(scen)}")
    wins = {"expected_profit": 0, "risk_min": 0}
    both_pos = 0
    for s in scen:
        rows = {r["policy_id"]: r for r in sens if r["scenario"] == s}
        v.check(len(rows) == 3, f"{s}: 3 policies expected")
        for pid in ("expected_profit", "risk_min"):
            v.check(rows[pid]["approx_npv_usd"] > rows["accept_all"]["approx_npv_usd"], f"{s}: {pid} does not beat accept-all")
        wins["expected_profit" if rows["expected_profit"]["approx_npv_usd"] > rows["risk_min"]["approx_npv_usd"] else "risk_min"] += 1
        both_pos += rows["expected_profit"]["approx_npv_usd"] > 0 and rows["risk_min"]["approx_npv_usd"] > 0
    v.check(wins == {"expected_profit": 5, "risk_min": 7}, f"win split {wins}")
    v.check(both_pos == 7, f"both positive in {both_pos}")
    adv = {r["policy_id"]: r for r in sens if r["scenario"] == "Combined Adverse"}
    v.check(adv["expected_profit"]["approx_npv_usd"] < 0, "combined adverse profit NPV negative")
    f7 = {r["policy_id"]: r for r in sens if r["scenario"] == "Funding 7%"}
    v.check(all(r["approx_npv_usd"] < 0 for r in f7.values()), "funding 7% negative for all policies")

    mids = [r["model_id"] for r in D["meta.models"]["rows"]]
    v.check(len(mids) == len(set(mids)), "duplicate model ids")

    print(f"{v.passed} checks passed, {len(v.errors)} failed")
    for e in v.errors:
        print("FAIL:", e)
    if mf.get("missing_sources"):
        print("note: missing sources ->", "; ".join(mf["missing_sources"]))
    return 1 if v.errors else 0


if __name__ == "__main__":
    sys.exit(main())
