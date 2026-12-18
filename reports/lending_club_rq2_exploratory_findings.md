# Lending Club — RQ2 Exploratory Findings and Economic Interpretation

**Project checkpoint:** 17 December 2026  
**Scope:** Results obtained after `lending_club_rq1_final.md`, through RQ2 notebook Cell 12. Cells 13–15 (quality treatment/split, WOE/IV and VIF) have been proposed but have not yet been run.  
**Source:** User-provided Kaggle notebook outputs and correlation heatmaps. No external company documentation or independent execution of the notebook was used.

## 1. Research context and data source

RQ1 (historical acceptance/rejection policy) has been closed for exploratory purposes. The remaining objectives are:

- RQ2: Understand economic characteristics associated with default, estimate conditional relationships using econometrics, and build calibrated ML default predictions.
- RQ3: Minimize portfolio default risk subject to a meaningful lending-volume or capital constraint.
- RQ4: Maximize expected lending profit, accounting for revenues, credit losses and costs.

Only the accepted dataset is needed for the current analysis. Rejected applicants have no observed loan repayment outcomes, so any later reject inference requires additional assumptions and cannot be validated directly against their observed defaults.

```python
DATA_PATH = "/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/accepted.parquet"
accepted = pd.read_parquet(DATA_PATH)
```

The rejected Parquet file is at `/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/rejected.parquet` but does not need to be loaded for RQ2–RQ4 analyses restricted to historically accepted loans. Preserve the raw files unchanged. No measured Parquet loading time was supplied in this checkpoint.

## 2. Loan outcomes and target definition (Cells 1–4)

### 2.1 Observed loan status distribution

| Loan status | Count | Share (%) | Outstanding principal ($, approximate) |
|---|---:|---:|---:|
| Fully Paid | 1,076,751 | 47.6291 | 0 |
| Current | 878,317 | 38.8515 | 9,125,761,000 |
| Charged Off | 268,559 | 11.8795 | 0 |
| Late (31–120 days) | 21,467 | 0.9496 | 244,246,400 |
| In Grace Period | 8,436 | 0.3732 | 92,044,360 |
| Late (16–30 days) | 4,349 | 0.1924 | 47,949,890 |
| Does not meet the credit policy. Status:Fully Paid | 1,988 | 0.0879 | 0 |
| Does not meet the credit policy. Status:Charged Off | 761 | 0.0337 | 0 |
| Default | 40 | 0.0018 | 382,933 |
| Missing | 33 | 0.0015 | 0 |
| Total | 2,260,701 | approximately 100 | |

The 33 missing-status rows are excluded from the originated population (2,260,668); earlier audits suggested metadata/footer rows. Outstanding principal in late, grace-period and Default categories totals approximately $384.62 million. This is exposure, not realized loss. A charged-off account showing zero outstanding principal does not mean that its principal was fully recovered.

### 2.2 Binary outcome

Define `default = 1` for Charged Off, Default, and legacy credit-policy Charged Off; `default = 0` for Fully Paid and legacy credit-policy Fully Paid. Leave Current, late, grace-period and missing statuses unlabelled. The target is an observed adverse repayment outcome over the loan's available lifetime, not a fixed 12-month PD. The 40 explicit Default records are positive events even though their financial recovery may not be complete.

| Outcome | Count |
|---|---:|
| Non-default | 1,078,739 |
| Default | 269,360 |
| Unresolved originated loans | 912,569 |
| Known outcomes | 1,348,099 |

Known-outcome default rate = 269,360 / 1,348,099 = 19.98%. Outcome coverage is 59.63%. This is **not** the unbiased lifetime default rate of all originated loans.

## 3. Temporal coverage and right censoring (Cells 3–6)

| Date field | Minimum | Maximum |
|---|---|---|
| Origination | 2007-06-01 | 2018-12-01 |
| Last payment | 2007-12-01 | 2019-03-01 |
| Last credit pull | 2007-05-01 | 2019-04-01 |

The snapshot appears to be around March–April 2019, but its exact observation cutoff is not independently verified. Last payment and credit-pull dates are post-origination information and are not eligible default predictors.

### 3.1 Vintage outcomes (counts)

Legacy fully paid and charged off are combined with their respective standard statuses here. Default is included in the adverse outcome count.

| Year | Non-default | Default | Current | Grace | Late 16–30 | Late 31–120 |
|---|---:|---:|---:|---:|---:|---:|
| 2007 | 445 | 158 | 0 | 0 | 0 | 0 |
| 2008 | 1,897 | 496 | 0 | 0 | 0 | 0 |
| 2009 | 4,558 | 723 | 0 | 0 | 0 | 0 |
| 2010 | 10,780 | 1,757 | 0 | 0 | 0 | 0 |
| 2011 | 18,424 | 3,297 | 0 | 0 | 0 | 0 |
| 2012 | 44,723 | 8,644 | 0 | 0 | 0 | 0 |
| 2013 | 113,780 | 21,024 | 6 | 1 | 0 | 3 |
| 2014 | 181,941 | 41,162 | 11,919 | 200 | 73 | 334 |
| 2015 | 299,742 | 75,804 | 43,299 | 612 | 279 | 1,359 |
| 2016 | 224,853 | 68,252 | 134,061 | 1,793 | 902 | 4,546 |
| 2017 | 130,152 | 39,169 | 261,851 | 2,911 | 1,492 | 8,004 |
| 2018 | 47,444 | 8,874 | 427,181 | 2,919 | 1,603 | 7,221 |

### 3.2 Outcome resolution by contractual term

| Vintage | 36m total | 36m known | 36m coverage (%) | 60m total | 60m known | 60m coverage (%) |
|---|---:|---:|---:|---:|---:|---:|
| 2007 | 603 | 603 | 100 | — | — | — |
| 2008 | 2,393 | 2,393 | 100 | — | — | — |
| 2009 | 5,281 | 5,281 | 100 | — | — | — |
| 2010 | 9,156 | 9,156 | 100 | 3,381 | 3,381 | 100 |
| 2011 | 14,101 | 14,101 | 100 | 7,620 | 7,620 | 100 |
| 2012 | 43,470 | 43,470 | 100 | 9,897 | 9,897 | 100 |
| 2013 | 100,422 | 100,422 | 100 | 34,392 | 34,382 | 99.97 |
| 2014 | 162,570 | 162,570 | 100 | 73,059 | 60,533 | 82.85 |
| 2015 | 283,173 | 283,026 | 99.95 | 137,922 | 92,520 | 67.08 |
| 2016 | 323,495 | 232,361 | 71.83 | 110,912 | 60,744 | 54.77 |
| 2017 | 320,419 | 128,551 | 40.12 | 123,160 | 40,770 | 33.10 |
| 2018 | 344,671 | 41,272 | 11.97 | 150,571 | 15,046 | 9.99 |

Recent vintages cannot be labelled non-default simply because they are current. Dropping all unresolved loans regardless of vintage also creates outcome-dependent selection: early repayment and early default are observed sooner than ordinary contractual maturity. Example: 10 early defaults, 10 early repayments and 80 current loans would yield a misleading 50% default rate among the 20 resolved loans.

**Primary approach:** restrict binary lifetime modelling to mature cohorts with nearly complete outcome coverage. Survival/competing-risk modelling could later incorporate unresolved loans if reliable event-time and censoring information can be constructed.

## 4. Final primary modelling population

- 36-month loans originated through 2015.
- 60-month loans originated through 2013.
- Require known binary outcome.

| Population | Total loans | Non-default | Default | Unresolved | Coverage (%) | Observed PD (%) | Originated amount ($M) |
|---|---:|---:|---:|---:|---:|---:|---:|
| All originated | 2,260,668 | 1,078,739 | 269,360 | 912,569 | 59.63 | 19.98 | 34,016.12 |
| All known outcomes | 1,348,099 | 1,078,739 | 269,360 | 0 | 100 | 19.98 | 19,424.76 |
| Mature 36m | 621,169 | 534,418 | 86,604 | 147 | 99.98 | 13.95 | 7,753.01 |
| Mature 60m | 55,290 | 41,338 | 13,942 | 10 | 99.98 | 25.22 | 1,092.37 |
| Combined mature | 676,459 | 575,756 | 100,546 | 157 | 99.98 | 14.87 | 8,845.38 |
| Mature known outcomes | **676,302** | **575,756** | **100,546** | **0** | **100** | **14.87** | **8,843.07** |

The exact retained count replaces the earlier preliminary estimate of 664,490. Approximately 29.92% of originated loans are retained; only 157 of the mature cohort (0.023%) lack binary outcomes. A classifier predicting everyone as non-default would achieve 85.13% accuracy, hence accuracy alone is misleading.

### 4.1 Mature-vintage risk and loan sizes

| Year | Term (months) | Total | Known | Defaults | PD (%) | Mean loan ($) | Total amount ($M, rounded) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 36 | 603 | 603 | 158 | 26.20 | 8,254.52 | 4.98 |
| 2008 | 36 | 2,393 | 2,393 | 496 | 20.73 | 8,825.43 | 21.12 |
| 2009 | 36 | 5,281 | 5,281 | 723 | 13.69 | 9,833.03 | 51.93 |
| 2010 | 36 | 9,156 | 9,156 | 1,000 | 10.92 | 9,801.32 | 89.74 |
| 2010 | 60 | 3,381 | 3,381 | 757 | 22.39 | 12,496.79 | 42.25 |
| 2011 | 36 | 14,101 | 14,101 | 1,499 | 10.63 | 9,421.14 | 132.85 |
| 2011 | 60 | 7,620 | 7,620 | 1,798 | 23.60 | 16,907.66 | 128.84 |
| 2012 | 36 | 43,470 | 43,470 | 5,903 | 13.58 | 11,681.60 | 507.80 |
| 2012 | 60 | 9,897 | 9,897 | 2,741 | 27.70 | 21,280.38 | 210.61 |
| 2013 | 36 | 100,422 | 100,422 | 12,378 | 12.33 | 12,667.46 | 1,272.09 |
| 2013 | 60 | 34,392 | 34,382 | 8,646 | 25.15 | 20,663.93 | 710.67 |
| 2014 | 36 | 162,570 | 162,570 | 22,315 | 13.73 | 12,585.60 | 2,046.04 |
| 2015 | 36 | 283,173 | 283,026 | 42,132 | 14.89 | 12,806.52 | 3,626.46 |

**Interpretation:** 60-month loans have 25.22% versus 13.95% observed PD (risk ratio ≈1.81; odds ratio ≈2.08; difference 11.27 percentage points). The pattern persists within 2010–2013, with gaps of 11.47, 12.97, 14.12 and 12.82 pp, respectively. Longer contractual exposure, borrower selection, larger amounts and underlying credit risk can all explain this. It is not a causal tenure effect and the risk horizons differ.

36-month PD declined from 26.20% in 2007 to 10.63% in 2011, then increased to 14.89% in 2015. Early vintage counts are small. Changing macroeconomic conditions, loan composition and underwriting policies are plausible explanations, not established causes. RQ1 found expanding loan amount limits and changing DTI boundaries; their relationship with default is a hypothesis, not yet identified.

## 5. Feature eligibility and dataset construction (Cell 7)

`risk_df` contains 676,302 rows × 41 columns, occupying 526.42 MB as reported by pandas. All 37 selected raw fields were present. Four additional fields are `default`, `issue_date`, `issue_year`, `term_months`.

| Group | Raw fields |
|---|---|
| Financial capacity | `annual_inc`, `dti`, `emp_length`, `home_ownership`, `verification_status`, `application_type` |
| Creditworthiness | `fico_range_low`, `fico_range_high`, `delinq_2yrs`, `inq_last_6mths`, `open_acc`, `total_acc`, `pub_rec`, `pub_rec_bankruptcies`, `revol_bal`, `revol_util`, `earliest_cr_line`, `mths_since_last_delinq`, `mths_since_last_record`, `collections_12_mths_ex_med`, `acc_now_delinq` |
| Loan characteristics | `loan_amnt`, `term`, `purpose` |
| Contract/underwriting fields | `int_rate`, `installment`, `grade`, `sub_grade` |
| Financial outcome fields (not independent risk predictors) | `funded_amnt`, `total_pymnt`, `total_rec_prncp`, `total_rec_int`, `total_rec_late_fee`, `recoveries`, `collection_recovery_fee`, `out_prncp`, `last_pymnt_d` |

Distinguish an independent borrower-risk model from a contract-aware model and an existing Lending Club grade/sub-grade benchmark. Availability of actual issued amount, term, verification status and other fields depends on the exact decision point: these are not automatically pre-underwriting inputs. `funded_amnt` is an origination/funding decision field, not necessarily a post-origination outcome, but is retained separately for financial analysis. Actual installment and interest rate reflect the contract; grade/sub-grade encode historical underwriting. Outcome fields must never enter origination-time predictors. Loan outcomes may be used later for realized profit/loss estimation on suitable cohorts.

## 6. Missingness and leakage audit (Cell 8)

| Feature | Missing n | Missing % | PD missing (%) | PD observed (%) | Gap (pp) |
|---|---:|---:|---:|---:|---:|
| mths_since_last_record | 571,570 | 84.514 | 14.491 | 16.921 | -2.431 |
| mths_since_last_delinq | 349,867 | 51.732 | 14.447 | 15.317 | -0.870 |
| emp_length | 37,605 | 5.560 | 20.859 | 14.514 | 6.345 |
| pub_rec_bankruptcies | 1,365 | 0.202 | 24.469 | 14.848 | 9.621 |
| last_pymnt_d | 526 | 0.078 | 100.000 | 14.801 | 85.199 |
| revol_util | 418 | 0.062 | 20.096 | 14.864 | 5.232 |
| collections_12_mths_ex_med | 145 | 0.021 | 19.310 | 14.866 | 4.444 |
| acc_now_delinq | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| pub_rec | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| inq_last_6mths | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| earliest_cr_line | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| open_acc | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| delinq_2yrs | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| total_acc | 29 | 0.004 | 10.345 | 14.867 | -4.522 |
| annual_inc | 4 | 0.001 | 0.000 | 14.867 | -14.867 |
| dti | 2 | 0.000 (rounded) | 50.000 | 14.867 | 35.133 |

All remaining selected raw fields have zero missing values: home ownership, verification status, FICO bounds, application type, revolving balance, loan amount, purpose, term, installment, grade, sub-grade, interest rate, funded amount, payment totals, principal/interest/late fees received, recoveries, collection recovery fee, outstanding principal. `out_prncp` has only one unique value in this mature resolved cohort.

**Interpretation and proposed handling (not yet implemented):**

- Recency fields may be structurally missing because there is no recorded prior event; do not equate missingness with zero months since event. Preserve missing indicators and observed recency; confirm semantics where possible.
- Missing employment information has 20.859% vs 14.514% PD, a risk ratio of approximately 1.44. A missing category is preferable to assuming a typical tenure. RQ1 also revealed employment recording concerns, so avoid causal interpretations.
- Bankruptcy missingness is associated with higher PD, but may reflect vintage-dependent coverage. Similar caution applies to revolving utilization and collections.
- Several credit fields share exactly 29 missing observations by count and default rate, suggesting a possible shared data-availability issue; identical row membership has not been checked.
- The 526 missing last-payment dates all correspond to defaults. This is a particularly clear leakage example because payment dates occur after origination. Predictive power is not evidence of valid feature availability.
- Rates based on two or four missing observations are too unstable for meaningful economic inference.

## 7. Economic comparison of defaulters and non-defaulters (Cell 9)

SMD = (mean_default − mean_nondefault) / sqrt((variance_default + variance_nondefault)/2). Positive values mean higher average feature values among defaulters. SMD describes separation, not a causal effect or conditional importance.

| Feature | Non-default mean | Default mean | Non-default median | Default median | SMD |
|---|---:|---:|---:|---:|---:|
| int_rate | 12.1012 | 14.4698 | 11.99 | 14.09 | 0.5803 |
| fico_range_low | 696.9952 | 686.7737 | 690 | 680 | -0.3573 |
| term_months | 37.7231 | 39.3279 | 36 | 36 | 0.2192 |
| dti | 17.2706 | 19.0735 | 16.75 | 18.86 | 0.2171 |
| inq_last_6mths | 0.6839 | 0.8950 | 0 | 1 | 0.1966 |
| revol_util | 53.6905 | 57.1338 | 54.40 | 58.30 | 0.1453 |
| annual_inc | 74,379.7024 | 65,503.6942 | 63,000 | 55,000 | -0.1352 |
| revol_bal | 16,105.4341 | 14,432.1008 | 11,067 | 10,354 | -0.0806 |
| pub_rec_bankruptcies | 0.1175 | 0.1399 | 0 | 0 | 0.0601 |
| pub_rec | 0.1906 | 0.2217 | 0 | 0 | 0.0502 |
| total_acc | 24.6937 | 24.1688 | 23 | 22 | -0.0446 |
| delinq_2yrs | 0.3036 | 0.3329 | 0 | 0 | 0.0336 |
| open_acc | 11.2226 | 11.3954 | 10 | 10 | 0.0331 |
| installment | 419.0811 | 427.1726 | 354.37 | 360.595 | 0.0314 |
| loan_amnt | 13,051.4769 | 13,213.8601 | 11,000 | 11,000 | 0.0201 |

Interest rate has the largest univariate SMD (0.5803). Defaulters pay about 2.37 percentage points more interest on average. Risk-based pricing and repayment burden can both contribute, and interest is endogenous to underwriting. FICO is the strongest univariate signal among the listed borrower credit characteristics, not yet an independently established effect. DTI and income show more separation than raw loan amount or installment. Low SMD does not imply no nonlinear or conditional predictive power.

**Economic hypothesis:** repayment capacity and relative obligations matter more to PD than absolute principal. Principal still matters for exposure and profitability. This hypothesis requires multivariate testing.

## 8. Nonlinear default relationships (Cell 10)

Intervals below are left-inclusive/right-exclusive, except the open-ended upper bands. Default rates are supplied notebook outputs, rounded to three decimals. Missing values are not represented in these band tables.

### 8.1 FICO lower bound

| Range | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| <660 | 489 | 151 | 30.879 |
| 660–670 | 119,402 | 23,812 | 19.943 |
| 670–680 | 113,392 | 20,669 | 18.228 |
| 680–690 | 99,358 | 16,682 | 16.790 |
| 690–700 | 85,803 | 12,814 | 14.934 |
| 700–720 | 123,350 | 15,344 | 12.439 |
| 720–740 | 65,578 | 6,463 | 9.855 |
| 740–760 | 33,156 | 2,666 | 8.041 |
| 760–800 | 29,183 | 1,681 | 5.760 |
| 800+ | 6,591 | 264 | 4.005 |

Strictly decreasing reported rates. PD at 660–670 is approximately 4.98 times the rate at 800+. This is consistent with RQ1's inferred FICO eligibility floor around 660 from 2009 onward. The 489 loans below 660 belong to earlier regimes; avoid extrapolating their default rate to rejected applicants.

### 8.2 Debt-to-income ratio (%)

| Range | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| 0–5 | 35,634 | 3,987 | 11.189 |
| 5–10 | 96,671 | 11,296 | 11.685 |
| 10–15 | 143,345 | 18,210 | 12.704 |
| 15–20 | 148,580 | 21,703 | 14.607 |
| 20–25 | 121,260 | 20,091 | 16.569 |
| 25–30 | 79,332 | 14,647 | 18.463 |
| 30–35 | 39,476 | 7,898 | 20.007 |
| 35–40 | 11,968 | 2,705 | 22.602 |
| 40–50 | 18 | 4 | 22.222 |
| 50+ | 16 | 4 | 25.000 |

Default approximately doubles between 0–5% and 35–40% DTI (risk ratio ≈2.02). The 34 observations above 40% are too sparse for reliable tail conclusions. In contrast to the inverted-U acceptance pattern in RQ1, default risk rises across populated DTI bands. High DTI plausibly signals less capacity for incremental obligations.

### 8.3 Annual income ($)

| Range | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| 0–25k | 25,334 | 5,411 | 21.359 |
| 25–40k | 97,761 | 18,396 | 18.817 |
| 40–55k | 148,798 | 24,585 | 16.522 |
| 55–75k | 157,417 | 23,234 | 14.760 |
| 75–100k | 121,181 | 15,398 | 12.707 |
| 100–150k | 88,016 | 9,600 | 10.907 |
| 150–250k | 30,358 | 3,181 | 10.478 |
| 250k+ | 7,433 | 741 | 9.969 |

Monotonically declining reported PD, with flattening in higher income bands. Log income is a reasonable candidate specification (to be tested, not assumed). In a logistic model with coefficient beta on ln(income), marginal effect on PD equals beta × PD × (1−PD) / income, holding other regressors fixed.

### 8.4 Revolving utilization (%)

| Range | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| 0–10 | 24,663 | 2,691 | 10.911 |
| 10–20 | 36,424 | 4,091 | 11.232 |
| 20–30 | 57,471 | 7,185 | 12.502 |
| 30–40 | 78,564 | 10,584 | 13.472 |
| 40–50 | 91,584 | 13,282 | 14.503 |
| 50–60 | 98,318 | 14,982 | 15.238 |
| 60–70 | 94,857 | 15,045 | 15.861 |
| 70–80 | 83,044 | 13,550 | 16.317 |
| 80–90 | 65,886 | 11,049 | 16.770 |
| 90–100 | 42,580 | 7,506 | 17.628 |
| 100+ | 2,493 | 497 | 19.936 |

Reported rates rise monotonically. The 100+ band has about 83% higher PD than the 0–10 band. Utilization is outstanding revolving balance divided by total revolving credit limit, not unused available credit. High utilization may indicate limited liquidity buffers. Values above 100% are not automatically impossible.

### 8.5 Recent credit inquiries (last six months)

| Count | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| 0 | 373,846 | 47,844 | 12.798 |
| 1 | 185,114 | 29,687 | 16.037 |
| 2 | 74,069 | 13,786 | 18.612 |
| 3 | 30,072 | 6,258 | 20.810 |
| 4 | 8,448 | 1,817 | 21.508 |
| 5 | 3,191 | 721 | 22.595 |
| 6+ | 1,533 | 430 | 28.050 |

PD rises with inquiry count; 6+ has roughly 2.19 times the observed risk of zero inquiries. Credit shopping and financial pressure are possible explanations; inquiries alone do not establish distress.

### 8.6 Loan amount ($)

| Range | Loans | Defaults | PD (%) |
|---|---:|---:|---:|
| 0–5k | 75,384 | 11,014 | 14.611 |
| 5–10k | 197,879 | 29,731 | 15.025 |
| 10–15k | 157,341 | 22,718 | 14.439 |
| 15–20k | 100,503 | 15,358 | 15.281 |
| 20–25k | 74,247 | 10,807 | 14.555 |
| 25–30k | 34,473 | 4,906 | 14.231 |
| 30–35k | 16,638 | 2,766 | 16.625 |
| 35k–40,001 | 19,837 | 3,246 | 16.363 |

No strong monotonic pattern; the largest bands have somewhat higher risk. Loan amount may still matter conditionally and is necessary for exposure and capital allocation. Expected credit loss is commonly approximated as PD × LGD × EAD; lifetime profit modelling requires appropriate timing and cash flows.

## 9. Engineered features (Cell 11)

`engineered_df` is a copy of `risk_df`. Features were constructed for diagnosis; no model has yet been fitted to them.

| Feature | Construction | Interpretation |
|---|---|---|
| `fico` | (FICO low + FICO high) / 2 | Single credit score representation |
| `loan_to_income` | loan amount / annual income | Principal relative to annual earning capacity |
| `payment_to_income` | 12 × monthly installment / annual income | Annualized contractual payment burden |
| `combined_debt_burden` | DTI / 100 + payment-to-income | Approximate total obligations, conditional on DTI definition |
| `revol_balance_to_income` | revolving balance / annual income | Revolving debt relative to annual income |
| `credit_history_years` | (issue date − earliest credit line date) / 365.25 days | Length of credit history at origination |
| `open_account_ratio` | open accounts / total accounts | Fraction of historical accounts currently open |
| `log_income` | natural logarithm of positive annual income | Nonlinear income specification |

Income denominators are valid only when strictly positive; total-account denominators likewise must be positive. Combined debt burden assumes DTI excludes the proposed payment, which has not been verified. Payment-to-income and combined debt burden are contract-aware features, not independent pre-underwriting inputs.

### 9.1 Descriptive results

Ratios are expressed as fractions (e.g. 0.1875 = 18.75%).

| Feature | Count | Mean | Std | Min | P01 | P05 | Median | P95 | P99 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| fico | 676,302 | 697.4756 | 31.1384 | 612 | 662 | 662 | 692 | 762 | 797 | 847.5 |
| loan_to_income | 676,296 | 0.2030 | 0.1092 | 0.0003 | 0.0261 | 0.0514 | 0.1875 | 0.4080 | 0.4615 | 10.0000 |
| payment_to_income | 676,296 | 0.0789 | 0.0429 | 0.0001 | 0.0104 | 0.0204 | 0.0724 | 0.1591 | 0.1883 | 4.4591 |
| combined_debt_burden | 676,296 | 0.2543 | 0.1025 | 0.0004 | 0.0568 | 0.0983 | 0.2486 | 0.4282 | 0.4926 | 11.5923 |
| revol_balance_to_income | 676,296 | 0.2298 | 0.2033 | 0.0000 | 0.0038 | 0.0301 | 0.1859 | 0.5579 | 0.9023 | 16.4006 |
| credit_history_years | 676,273 | 16.0742 | 7.5293 | 0.5038 | 3.8330 | 6.0862 | 14.5818 | 30.5845 | 39.5811 | 71.0007 |
| open_account_ratio | 676,273 | 0.4971 | 0.1777 | 0.0000 | 0.1692 | 0.2400 | 0.4762 | 0.8333 | 1.0000 | 1.7500 |
| log_income | 676,296 | 11.0401 | 0.5429 | 7.0901 | 9.7718 | 10.1659 | 11.0186 | 11.9184 | 12.4292 | 16.0127 |

Missing counts: FICO 0; each income-based ratio and log income 6; credit history and open-account ratio 29 each. Zero negative credit-history values. Two open-account ratios exceed 1. Four raw incomes are missing and the six unavailable income denominators suggest another two nonpositive values (confirm with Cell 13). No winsorization or deletion has been performed. Extreme financial ratios may represent genuine risk or recording problems; do not treat every large value as invalid. The reported median payment burden is 7.24%, median loan-to-income 18.75%, median credit history 14.58 years. Combined debt burden median is 24.86%, but its interpretation remains provisional.

## 10. Correlation and multicollinearity (Cell 12)

Pearson measures linear dependence; Spearman measures monotonic rank dependence. The heatmaps and the high-correlation output give the following key results.

| Pair | Pearson | Spearman (heatmap, rounded) | Implication |
|---|---:|---:|---|
| FICO low / high | 1.0000 | 1.00 | Almost identical information |
| FICO low / midpoint | 1.0000 | 1.00 | Redundant construction |
| FICO high / midpoint | 1.0000 | 1.00 | Redundant construction |
| Loan amount / installment | 0.9780 | 0.99 | Strong contractual overlap |
| Loan-to-income / payment-to-income | 0.9736 | 0.98 | Strong burden overlap |
| DTI / combined debt burden | 0.9138 | 0.91 | Constructed overlap |
| Income / log income | 0.7027 | 1.00 | Same ranks, nonlinear transformation |
| Revolving balance / balance-to-income | Not reported above threshold | 0.79 | Substantial rank overlap |
| Open accounts / total accounts | Not reported above threshold | 0.68 | Related account measures |
| FICO / interest rate | Not reported above threshold | -0.46 | Consistent with risk-based pricing |
| FICO / revolving utilization | Not reported above threshold | -0.37 | Related creditworthiness signals |
| Loan amount / income | Not reported above threshold | 0.49 | Larger loans associated with higher income |
| Credit history / total accounts | Not reported above threshold | 0.36 | Longer histories may accumulate more accounts |

FICO midpoint is exactly a linear combination of the two FICO bounds, even though the bounds themselves need not be exactly linearly related in every record. Including all three creates exact linear dependence. Income and log income have identical ranks because logarithm is strictly increasing, but their Pearson relationship is not exact linear dependence. Installment is mathematically related to principal, interest rate and term through the amortization equation: EMI = P × r(1+r)^n / ((1+r)^n − 1), where r is the periodic interest rate and n is the number of payments.

### 10.1 Provisional parsimonious econometric specification

| Dimension | Retain initially | Omit initially / alternative specification |
|---|---|---|
| Credit score | FICO midpoint | FICO low and high |
| Income | Log income | Raw income |
| Loan burden | Loan-to-income | Payment-to-income (contract-aware alternative) |
| Debt burden | DTI | Combined debt burden (unverified definition and overlap) |
| Revolving debt | Utilization and balance-to-income | Raw revolving balance |
| Credit history | Credit history years | Raw earliest credit date |
| Account information | Open accounts and total accounts | Open-account ratio |

These decisions are provisional, not irreversible. Pairwise correlations alone do not establish multivariate collinearity; VIF and coefficient stability should guide final decisions. ML models may use alternative representations if properly validated. An independent borrower-risk model may also require excluding actual issued terms if the intended decision occurs before those terms are available.

## 11. Consolidated economic conclusions

| Economic dimension | Evidence observed | Hypothesis for multivariate testing |
|---|---|---|
| Creditworthiness | FICO PD falls from 19.94% at 660–670 to 4.01% at 800+ | Higher FICO associated with lower PD |
| Repayment capacity | Income PD falls from 21.36% below $25k to 9.97% at $250k+ | Higher log income associated with lower PD |
| Existing obligations | DTI PD rises from 11.19% at 0–5% to 22.60% at 35–40% | Higher DTI associated with higher PD |
| Liquidity / credit use | Utilization PD rises from 10.91% at 0–10% to 19.94% at 100%+ | Higher utilization associated with higher PD |
| Credit demand | Inquiry PD rises from 12.80% at zero to 28.05% at six or more | More inquiries associated with higher PD |
| Exposure duration | 60m vs 36m observed PD: 25.22% vs 13.95% | Term captures risk horizon and borrower/contract selection |
| Absolute principal | Weak SMD (0.0201), broadly flat risk by amount | Relative loan burden may be more informative for PD |
| Historical pricing | Interest-rate SMD 0.5803 | Historical pricing already encodes risk, potentially adds predictive information |
| Missing employment | PD 20.86% missing vs 14.51% observed | Missing category may encode useful information, or reporting artifacts |

A candidate logit specification is:

`logit(PD_i) = beta_0 + beta_1 FICO_i + beta_2 ln(Income_i) + beta_3 DTI_i + beta_4 LTI_i + beta_5 Utilization_i + beta_6 Inquiries_i + gamma' Z_i`.

Here Z represents other borrower and loan characteristics and appropriate controls. No coefficient, significance level, causal effect or predictive performance has yet been estimated for RQ2. All current patterns are descriptive associations among historically accepted borrowers with mature outcomes. Selection bias, omitted variables and underwriting endogeneity remain relevant.

## 12. Next checkpoint: Cells 13–15 (proposed, not executed)

### Cell 13 — Quality flags and chronological split

- Inspect nonpositive income, negative DTI, negative credit history and account ratios above 1.
- Replace logically questionable derived values with missing values in `analysis_df`, not in the immutable raw dataset. Convert infinities to missing.
- Proposed train: 2007–2013; validation: 2014; test: 2015. Both later evaluation sets contain only 36-month loans. Report comparable 36-month results separately; no temporal validation of 60-month performance is established by this split.
- Training-only estimation for any imputation, clipping, scaling or learned encoding. No such fitting has occurred yet.

### Cell 14 — Weight of Evidence and Information Value

For bin j, `WOE_j = ln(share_good_j / share_bad_j)` and `IV = sum_j (share_good_j - share_bad_j) × WOE_j`. Positive WOE denotes safer bins relative to the overall training population; 0.5 additive smoothing was proposed to avoid log(0). Compute on training records only. Planned features: FICO, DTI, income, revolving utilization, inquiries, loan-to-income, revolving balance-to-income, credit history, employment, home ownership, purpose, term, verification status and grade/sub-grade (benchmark only). IV heuristics: <0.02 very weak, 0.02–0.10 weak, 0.10–0.30 medium, 0.30–0.50 strong, >0.50 investigate very strong separation. These are conventions, not universal cutoffs. Bins are informed by the whole-cohort EDA, so subsequent holdout results are not completely untouched by exploratory selection.

### Cell 15 — VIF

`VIF_j = 1 / (1 - R_j²)`, with R² from regressing predictor j on other predictors. Proposed numeric complete-case training sample of up to 50,000 rows (seed 42), standardize for numerical stability. Features: FICO, log income, DTI, loan-to-income, revolving balance-to-income, utilization, credit history, inquiries, prior delinquencies, open accounts, total accounts, public records, bankruptcies and term. VIF 5 and 10 are diagnostic reference points, not automatic elimination rules. Repeat on the final regression design matrix, including categorical encodings as appropriate. Complete-case preliminary results need not represent all borrowers.

### Subsequent roadmap

After these outputs, finalize preprocessing, then estimate econometric models (logistic regression; possible linear probability model as interpretability/robustness check) and compare against contract-aware and Lending Club benchmarks. Evaluate discrimination and calibration chronologically; use validation for selection/calibration and keep test data out of iterative tuning. Later compare constrained default minimization with expected-profit optimization using appropriate cash-flow and loss assumptions. Results for RQ3/RQ4 restricted to accepted borrowers are retrospective policy evaluations, not validated outcomes for rejected applicants.

## 13. Reproducibility and limitations ledger

- Notebook objects already created: `accepted`, `vintage_df`, `outcome_df`, `mature_mask`, `model_index`, `risk_df`, `engineered_df`, `economic_comparison`, `feature_quality`, `pearson_corr`, `spearman_corr`. Pending objects from Cells 13–15 include `analysis_df`, `train_df`, `valid_df`, `test_df`, `woe_tables`, `iv_summary`, `vif_results`.
- No imputation, winsorization, resampling, model training or calibrated PD estimation for RQ2 as of this checkpoint. Raw Parquet remains unchanged.
- Full-population EDA preceded the planned chronological split. Acknowledge this exploratory look at later vintages when reporting future model performance.
- The older mature cohort is not representative of the full 2007–2018 portfolio or rejected applicants. The primary PD estimates are term-dependent lifetime outcomes, not fixed-horizon PDs.
- Exact snapshot date and contractual variable definitions remain to be verified. Economic mechanisms are hypotheses, not causal findings.
- The reported source tables are preserved as supplied, including rounding and any discrepancies. Reconcile counts across tables before using them as audited production statistics; the next note records specific checks.

## 14. Project documentation sequence

1. `lending_club_initial_audit.md` — raw data audit.
2. `lending_club_underwriting_findings.md` — preliminary RQ1 findings.
3. `lending_club_rq1_final.md` — RQ1 boundaries, regression and validation.
4. `lending_club_rq2_exploratory_findings.md` — this checkpoint, through Cell 12.

**Resume point:** run Cells 13–15 already supplied in the conversation and interpret their actual outputs before proceeding to econometric modelling.

### Reconciliation check: univariate band tables

Arithmetic checks on the supplied band counts reconcile each feature to the 676,302-loan, 100,546-default mature population after accounting for its reported raw missingness. This does not independently validate the underlying records.

| Banded feature | Count across bands | Defaults across bands | Missing loans | Defaults among missing |
|---|---:|---:|---:|---:|
| FICO lower bound | 676,302 | 100,546 | 0 | 0 |
| DTI | 676,300 | 100,545 | 2 | 1 |
| Annual income | 676,298 | 100,546 | 4 | 0 |
| Revolving utilization | 675,884 | 100,462 | 418 | 84 |
| Recent inquiries | 676,273 | 100,543 | 29 | 3 |
| Loan amount | 676,302 | 100,546 | 0 | 0 |
