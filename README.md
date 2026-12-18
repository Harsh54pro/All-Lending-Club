# Lending Club: Underwriting, Default Risk and Profit-Optimal Lending (2007–2018)

An end-to-end credit-risk study on the full Lending Club history: **2.26 million issued loans and 27.6 million rejected applications**. It asks four questions in order. Who got approved? What predicts default? How do you pick the safest portfolio under a volume or capital limit? Does choosing loans by expected profit beat choosing them by risk?

The work covers econometrics (weighted GLMs, WOE/IV, VIF), machine learning (LightGBM, XGBoost, SHAP, calibration), portfolio optimisation (knapsack-style selection, risk-appetite constraints, stress tests) and financial economics (cash-flow reconstruction, LGD, discounted NPV). Every model is validated **out of time** and compared with Lending Club's own sub-grade.

| | |
|---|---|
| **Interactive website** | **[harsh54pro.github.io/All-Lending-Club/](https://harsh54pro.github.io/All-Lending-Club/)**: all four questions as an explorable story, with a risk lab and a profit lab, 49 charts, an evidence drawer on every chart and CSV downloads. Runs entirely in the browser: no login, no tracking |
| **Notebook** | [`notebooks/all-lending-club-reboot.ipynb`](notebooks/all-lending-club-reboot.ipynb) (62 cells, run on Kaggle) |
| **Write-ups** | [`reports/`](reports/), seven Markdown reports, one per stage |
| **All outputs** | [`results/`](results/README.md): 30 figures, 116 tables (CSV), 43 printed outputs |
| **New to credit risk?** | The [project wiki](https://github.com/Harsh54pro/All-Lending-Club/wiki) explains lending basics, every feature and buzzword (A–Z glossary), the models and metrics, and includes interview Q&A |

---

## Headline results

| Question | Result |
|---|---|
| **RQ1:** What did the historical underwriting look like? | A stable **FICO floor at 660** from 2009, loan caps rising **$25k → $35k → $40k**, and DTI ceilings stepping through ~25/30/35/40%. The acceptance share fell from 15% (2013) to 5% (2018). |
| **RQ2:** Can ML beat Lending Club's grades? | On the 2015 out-of-time test, contract-aware LightGBM reaches **AUC 0.686 vs 0.678** for the sub-grade benchmark and 0.653 for logistic regression. A model using borrower data only (0.665) does **not** beat the sub-grade. |
| **RQ3:** Fewest defaults at a fixed volume | At 80% approval the ML ranking selects **567 fewer defaults** than sub-grade ranking (paired 95% CI 381–752, Holm-adjusted). The default rate is 11.7% vs 14.9% when every loan is accepted. |
| **RQ4:** Does profit-based selection pay? | Accepting every 2015 loan gives an approximate NPV of **−$7.9M**. Keeping only positive-expected-profit loans gives **+$7.9M**, and risk ranking at the same volume gives **+$14.8M**. The profit model expected $73M: half the gap comes from PD error and half from payoff error. |

---

## Data

Lending Club accepted and rejected loan files, 2007 to 2018 Q4 ([Kaggle](https://www.kaggle.com/datasets/wordsforthewise/lending-club)). The raw CSVs were converted to Parquet for faster loading. The raw files are too large for GitHub; see [`data/README.md`](data/README.md).

| | Accepted | Rejected |
|---|---:|---:|
| Rows | 2,260,701 | 27,648,741 |
| Columns | 151 | 9 |

**Target definition.** `default = 1` for *Charged Off / Default*, and `0` for *Fully Paid*. To avoid right-censoring bias (current loans are not good loans yet), the modelling population is restricted to **mature cohorts**: 36-month loans issued up to 2015 and 60-month loans up to 2013. That gives 676k loans with 99.98% of outcomes known. The models themselves use the **621k mature 36-month loans**, split by origination year:

| Split | Years | Loans | Default rate |
|---|---|---:|---:|
| Train | 2007–2013 | 175,426 | 12.63% |
| Validation | 2014 | 162,570 | 13.73% |
| Test (out of time) | 2015 | 283,026 | 14.89% |

---

## RQ1: Reverse-engineering historical underwriting

![Accepted vs rejected over time](results/figures/01_rq1_underwriting/fig01_cell04_accepted_vs_rejected_records__historical_acceptance_share.png)

- Issued loans show hard boundaries: a minimum FICO midpoint of 662 every year from 2009 to 2018, and maximum loan amounts rising with each product change.
- A weighted binomial GLM (amount, DTI and employment bands, year fixed effects) finds an **inverted-U in loan amount** and acceptance that falls steeply with DTI.
- Employment length separates the classes almost perfectly (out-of-time AUC 0.94 with it, 0.74 without). Most rejected records are coded `< 1 year`, so this is treated as a **recording artifact, not an underwriting rule**. `policy_code` separates the classes perfectly as well, which is leakage, so it was excluded.

Report: [`lending_club_underwriting_findings.md`](reports/lending_club_underwriting_findings.md), [`lending_club_rq1_final.md`](reports/lending_club_rq1_final.md)

## RQ2: What drives default?

![Default rate by feature band](results/figures/02_rq2_exploratory/fig09_cell23_default_rate_by_feature_band.png)

Default risk falls steadily with FICO (20% → 4%) and income (21% → 10%). It rises with DTI, revolving utilisation and recent credit inquiries (13% → 28%). Loan amount on its own is almost flat. The groundwork included missingness and leakage audits (e.g. `last_pymnt_d` is missing only for defaulters), engineered burden ratios, WOE/IV, VIF and Spearman correlation.

**Models compared on the 2015 out-of-time test set:**

| Model | AUC | Brier | Log loss |
|---|---:|---:|---:|
| Contract-aware LightGBM (calibrated) | **0.6856** | 0.1202 | 0.3944 |
| Borrower features + sub-grade (calibrated) | 0.6843 | **0.1202** | **0.3943** |
| Lending Club sub-grade benchmark | 0.6784 | 0.1215 | 0.3985 |
| Borrower-only LightGBM (calibrated) | 0.6653 | 0.1215 | 0.3994 |
| Linear logistic regression | 0.6529 | 0.1226 | 0.4040 |

![2015 ROC and calibration](results/figures/03_rq2_modelling/fig22_cell42_2015_out_of_time_roc_and_calibration.png)

- **Feature ablation:** the financial ratios are interpretable but add only about 0.001 AUC, because the trees can rebuild them from their parts. Sub-grade adds about 0.015.
- **SHAP:** FICO, log income, inquiries, loan-to-income and purpose drive the borrower-only model. Once grade and interest rate are added, FICO's attribution drops by about 70%.
- **Stability:** 27 of 29 features have CSI < 0.10 between training and 2014, and score PSI is about 0.006.
- **Calibration:** Platt and intercept recalibration improve log loss, but 2015 defaults are still **underpredicted by about 1.4–1.9 pp**, so the later policy work stress-tests PD.

<details>
<summary>SHAP: borrower-only model</summary>

![SHAP beeswarm](results/figures/03_rq2_modelling/fig18_cell39_shap_beeswarm_independent_model.png)
</details>

Report: [`lending_club_rq2_exploratory_findings.md`](reports/lending_club_rq2_exploratory_findings.md), [`lending_club_rq2_machine_learning_final.md`](reports/lending_club_rq2_machine_learning_final.md)

## RQ3: Minimising default risk under constraints

Five frozen scores were used to select loans from the 2015 vintage ($3.62B of principal) under three kinds of constraint: **fixed loan count**, **minimum capital deployed** and **maximum portfolio risk appetite**.

![Approval volume trade-offs](results/figures/04_rq3_default_min/fig23_cell45_approval_volume_tradeoffs.png)

- At equal volume, sorting by PD is provably optimal for expected defaults. Both hybrid models beat the sub-grade at 70, 80, 90 and 95% retention under paired exact binomial tests with Holm correction, but not at 50%.
- Under a capital constraint, **minimising default count favours large loans**. Minimising expected defaulted principal instead keeps 43k more (smaller) loans and $36M less defaulted principal.
- **All five models breach a 10% risk appetite** without a buffer, because of under-calibration. A 20% PD stress brings every one of them within the limit, at the cost of lending volume.

Report: [`lending_club_rq3_final.md`](reports/lending_club_rq3_final.md)

## RQ4: Expected profit vs risk ranking

Each loan's cash flows are rebuilt from the payment data: the accounting identity is checked, exposure and LGD are measured, receipts are discounted at 5% with a 1% upfront cost and a 6-month recovery lag, and payoffs given default or repayment are estimated on the training years. Each loan then gets an **expected profit** and a **break-even PD**.

![Fixed-volume policy comparison](results/figures/05_rq4_profit/fig29_cell56_fixed_volume_economic_policy_comparison.png)

![Capital-profit frontier](results/figures/05_rq4_profit/fig30_cell57_capital_profit_frontier.png)

- **Estimated profit ≠ realised profit.** The profit policy expects $73M and realises about $7.9M. The gap splits **$34M PD error / $31M payoff error**.
- **Risk ranking wins at 50–90% retention**, and **profit ranking wins when capital is scarce** (10–40%).
- A 20% PD stress lifts the profit policy's NPV to $13.9M. Joint risk-and-profit optimisation reaches $14.5M while staying inside its risk limit.
- Across **12 financial scenarios** (funding rate 3–9%, origination cost, recovery delay, cash-flow timing, PD stress), both policies beat accepting every loan in all 12. Neither policy dominates the other.

Report: [`lending_club_rq4_final.md`](reports/lending_club_rq4_final.md)

---

## Repository structure

```
├── notebooks/
│   └── all-lending-club-reboot.ipynb   # full analysis, outputs included
├── reports/                            # stage-by-stage write-ups
│   ├── lending_club_initial_audit.md
│   ├── lending_club_underwriting_findings.md
│   ├── lending_club_rq1_final.md
│   ├── lending_club_rq2_exploratory_findings.md
│   ├── lending_club_rq2_machine_learning_final.md
│   ├── lending_club_rq3_final.md
│   └── lending_club_rq4_final.md
├── results/                            # extracted from the notebook
│   ├── README.md                       # index of every figure and table
│   ├── figures/<section>/*.png
│   ├── tables/<section>/*.csv
│   └── text_outputs/<section>/*.txt
├── scripts/
│   ├── extract_notebook_outputs.py     # rebuilds results/ from the notebook
│   ├── export_web_data.py              # results/tables -> versioned JSON for the website
│   └── validate_web_data.py            # checks the JSON against report figures, units and hashes
├── web/                                # the website (React + TypeScript + Vite + ECharts)
├── docs/                               # website brief, evidence manifest, data dictionary, verification
├── .github/workflows/deploy.yml        # validate, test, build, deploy to GitHub Pages
├── data/
│   ├── README.md                       # where to get the raw data
│   └── acceptance_sample.parquet       # 300k-row RQ1 sample
└── requirements.txt
```

## Reproducing

```bash
pip install -r requirements.txt
# 1. get the data (see data/README.md) and run the notebook (Kaggle recommended)
# 2. rebuild results/ from the executed notebook
python scripts/extract_notebook_outputs.py notebooks/all-lending-club-reboot.ipynb results
```

Website (Node 20+; the raw data is not needed):

```bash
python scripts/export_web_data.py --tables results/tables --reports reports --out web/public/data
python scripts/validate_web_data.py
cd web && npm ci && npm test && npm run dev      # http://localhost:5173
```

Every push to `main` re-runs these checks plus browser tests and redeploys the site. See [`docs/verification.md`](docs/verification.md) for what was verified and what is still missing.

## Limitations (stated honestly)

- **Accepted loans only.** Rejected applicants have no repayment outcome, and no reject inference is done, so nothing here says how rejected borrowers would have performed.
- **Retrospective, not point-in-time.** The 2015 test set was looked at during exploration, and labels from 2014 would not all have been mature when 2015 loans were issued.
- **Reconstructed NPV, not audited investor profit.** Exact payment dates, fees and funding costs are not observed, so the dollar figures are approximations that depend on the scenario.
- **Greedy constrained solutions** have no optimality certificate. Correlated defaults, concentration and regulatory capital are not modelled.
- **No fairness audit** has been performed.

## License

[MIT](LICENSE)
