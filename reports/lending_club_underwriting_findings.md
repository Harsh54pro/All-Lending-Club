# Lending Club --- RQ1: Historical Underwriting Policy

**Research notes \| 17 December 2026 \| Preliminary exploratory
analysis**

## 1. Research objectives

1.  Understand the observable features associated with historical
    acceptance and rejection.
2.  Understand the characteristics associated with default versus
    successful repayment using economics, econometrics and machine
    learning.
3.  Develop a lending policy that minimizes default risk subject to a
    lending-volume or capital constraint.
4.  Develop an alternative policy that maximizes expected profit and
    compare the two policies.

The present analysis concerns RQ1 only. It reverse-engineers observed
selection patterns, not the company's confidential underwriting rules or
intentions.

## 2. Dataset and comparable features

Accepted file: `accepted_2007_to_2018Q4.csv.gz` (2,260,701 rows, 151
columns; 2,260,668 non-null core loan records). Rejected file:
`rejected_2007_to_2018Q4.csv.gz` (27,648,741 rows, 9 columns). The 33
accepted rows with missing core fields require inspection as possible
metadata rows.

  ------------------------------------------------------------------------------
  Accepted      Rejected field          Accepted        Rejected      Accepted /
  field                                missing %       missing % rejected unique
                                                                          values
  ------------- ---------------- --------------- --------------- ---------------
  loan_amnt     Amount Requested          0.0015               0   1,572 / 3,640

  issue_d       Application Date          0.0015               0     139 / 4,238

  title         Loan Title                1.0333          0.0047 63,154 / 73,927

  dti           Debt-To-Income            0.0771               0        10,845 /
                Ratio                                                    126,145

  zip_code      Zip Code                  0.0015          0.0011     956 / 1,001

  addr_state    State                     0.0015          0.0001         51 / 51

  emp_length    Employment                6.4998          3.4409         11 / 11
                Length                                           

  policy_code   Policy Code               0.0015          0.0033           1 / 2

  FICO midpoint Risk_Score                0.0015           66.90   Comparability
                                                                      unverified
  ------------------------------------------------------------------------------

Accepted loan amount may differ from the originally requested amount;
issuance month is not application date. Titles may reflect different
collection or standardization processes. Rejected DTI is stored as
percentage strings. ZIP codes are masked. These differences must be
addressed before pooling data.

## 3. Major findings at a glance

  ----------------------------------------------------------------------------
  Indicator                   Accepted             Rejected Preliminary
                                                            inference
  --------------- -------------------- -------------------- ------------------
  Median loan                 \$12,900             \$10,000 Selection is not
  amount                                                    simply against
                                                            larger loans

  Median DTI                    17.84%               19.98% Lower indebtedness
                                                            associated with
                                                            acceptance

  95th percentile               33.88%                 100% Possible
  DTI                                                       affordability
                                                            restrictions

  Median credit                    692                  637 Possible
  score                                                     creditworthiness
                                                            screening; score
                                                            comparability
                                                            unresolved

  Employment \<1                 8.40%               83.17% Very strong
  year                                                      apparent
                                                            separation;
                                                            possible coding
                                                            artifact

  Employment 10+                33.09%                1.51% Stable employment
  years                                                     associated with
                                                            acceptance

  Maximum loan                \$40,000          \$1,400,000 Possible product
  amount                                                    eligibility
                                                            restrictions
  ----------------------------------------------------------------------------

All comparisons are unconditional descriptive associations, not causal
effects or independently identified decision rules.

## 4. Credit score: possible minimum eligibility threshold

Accepted score is calculated as `(fico_range_low + fico_range_high)/2`.

  Statistic              Accepted FICO midpoint   Rejected Risk_Score
  -------------------- ------------------------ ---------------------
  Non-null count                      2,260,668             9,151,111
  Mean                                   700.59                628.17
  Standard deviation                      33.01                 89.94
  Minimum                                   612                     0
  P01                                       662                   422
  P05                                       662                   511
  P25                                       677                   591
  Median                                    692                   637
  P75                                       717                   675
  P95                                       767                   738
  P99                                       807                   800
  Maximum                                 847.5                   990

**Inference:** The identical accepted P01 and P05 of 662 suggest a
concentration consistent with a possible FICO lower-bound threshold near
660. Accepted borrowers below that level indicate that any such
threshold was not universal across the entire period. Historical
changes, exceptions or different eligibility rules are possible
explanations, not established facts.

**Limitation:** 66.90% of rejected scores are missing, and the observed
range of 0--990 differs from accepted FICO. Different scoring systems or
sentinel values may be present. Do not pool these scores or interpret
their difference as a verified FICO gap until their definitions and
historical coverage are established.

## 5. Debt-to-income ratio: possible affordability screening

  Statistic               Accepted        Rejected
  -------------------- ----------- ---------------
  Non-null count         2,258,957      27,648,741
  Mean                       18.82          143.34
  Standard deviation         14.18       10,539.16
  Minimum                       -1              -1
  P01                         1.72              -1
  P05                         4.94               0
  P25                        11.89            8.06
  Median                     17.84           19.98
  P75                        24.49           36.61
  P95                        33.88             100
  P99                        42.71          455.16
  Maximum                      999   50,000,031.49

DTI generally measures monthly debt obligations relative to gross
monthly income, multiplied by 100. Higher debt burdens can reduce
capacity to service additional debt.

**Inference:** The substantially narrower accepted upper tail is
consistent with affordability screening. The accepted P95 of 33.88% is
not itself proof of a formal cutoff.

**Data quality:** 1,203,063 rejected records (approximately 4.35%) and
two accepted records have negative DTI. Extreme rejected values make the
mean misleading. Investigate sentinel codes, denominator issues and
recording conventions; use quantiles for descriptive comparisons. No
clipping or deletion has been performed.

## 6. Employment length: strongest apparent separation

  Employment length     Accepted %   Rejected %
  ------------------- ------------ ------------
  \<1 year                    8.40        83.17
  1 year                      6.56         0.97
  2 years                     9.01         0.72
  3 years                     8.00         0.64
  4 years                     6.04         0.44
  5 years                     6.18         8.24
  6 years                     4.54         0.26
  7 years                     4.10         0.20
  8 years                     4.07         0.24
  9 years                     3.51         0.17
  10+ years                  33.09         1.51
  Missing                     6.50         3.44

The share of applicants with less than one year of employment is
approximately 9.9 times higher among rejected records.

Two competing explanations:

-   **Economic:** Stable employment may proxy for predictable income and
    repayment capacity.
-   **Measurement:** Unverified or missing employment information may
    have been encoded as `< 1 year`, or collection processes may differ
    across years or application stages. The unusual concentration at
    `< 1 year` and `5 years` warrants investigation.

Do not conclude that employment is the most important genuine
underwriting variable before checking these possibilities and
controlling for other features.

## 7. Policy code: apparent target leakage

  Code         Accepted     Rejected
  --------- ----------- ------------
  0                   0   27,559,694
  1           2,260,668            0
  2                   0       88,129
  Missing            33          918

Policy code perfectly separates observed non-missing accepted and
rejected records. A model using it could appear almost perfect while
learning nothing about applicant creditworthiness.

**Proposed modelling decision:** Exclude policy code from the acceptance
model unless its meaning and pre-decision availability are established.
Retain it for descriptive analysis. Perfect separation is observed; the
exact mechanism producing it is not verified.

## 8. Loan amount: product eligibility versus creditworthiness

  Statistic               Accepted    Rejected
  -------------------- ----------- -----------
  Mean                   15,046.93   13,133.24
  Standard deviation      9,190.25   15,009.64
  Minimum                      500           0
  P01                        1,525       1,000
  P05                        3,250       1,000
  P25                        8,000       4,800
  Median                    12,900      10,000
  P75                       20,000      20,000
  P95                       35,000      35,000
  P99                       40,000      40,000
  Maximum                   40,000   1,400,000

Neither dataset has negative loan amounts. Rejected requests include
zero and amounts far beyond the observed accepted range.

**Inference:** Distinguish potential product eligibility rejections
(requests outside permitted product limits) from creditworthiness
rejections (eligible requests that fail underwriting). Product limits
may have changed over time. Accepted amounts are not necessarily
identical to original requested amounts; do not infer that requesting
more causes acceptance.

## 9. Historical selection patterns

  Year     Accepted    Rejected       Total   Observed acceptance share %
  ------ ---------- ----------- ----------- -----------------------------
  2007          603       5,274       5,877                         10.26
  2008        2,393      25,596      27,989                          8.55
  2009        5,281      56,991      62,272                          8.48
  2010       12,537     112,561     125,098                         10.02
  2011       21,721     217,792     239,513                          9.07
  2012       53,367     337,277     390,644                         13.66
  2013      134,814     760,942     895,756                         15.05
  2014      235,629   1,933,700   2,169,329                         10.86
  2015      421,095   2,859,379   3,280,474                         12.84
  2016      434,407   4,769,874   5,204,281                          8.35
  2017      443,579   7,072,573   7,516,152                          5.90
  2018      495,242   9,496,782   9,992,024                          4.96

From 2013 to 2018, accepted volume grew 3.67 times and rejected volume
grew 12.48 times. The observed acceptance share fell from 15.05% to
4.96% (10.09 percentage points).

Possible explanations include stricter underwriting, changing applicant
composition, acquisition channels or dataset coverage. Aggregate counts
cannot distinguish these explanations. The measure is a dataset-based
share, not a verified company approval rate; accepted records use
issuance dates and rejected records use application dates. Repeated
applications and ambiguous duplicate rejected records may also affect
the denominator.

## 10. Next diagnostic cells (7--9)

These were proposed but their results have not yet been supplied.

-   **Cell 7 --- Historical underwriting boundaries:** Calculate min,
    P01, P05, median, P95, P99 and max by origination year for accepted
    loan amount, FICO midpoint and DTI. Look for changing eligibility
    boundaries.
-   **Cell 8 --- Rejected data quality by year:** Measure missing, zero,
    below-300 and above-850 risk scores; employment below one year, five
    years and missing; negative DTI and DTI above 100; amounts below
    \$500 and above \$40,000. Examine score quantiles by year. These
    thresholds are diagnostic, not deletion rules.
-   **Cell 9 --- Univariate acceptance shares:** Bin loan amount and
    DTI, and group employment length. Compute accepted count divided by
    total accepted plus rejected count within each group. Report counts
    and observations outside bins. Plot shares. Keep credit scores
    separate pending comparability checks.

For a group B, observed acceptance share = N(accepted in B) /
\[N(accepted in B) + N(rejected in B)\]. This is not a causal effect.

## 11. Subsequent econometric and ML analysis

After validating comparability, use multivariate logistic regression to
estimate associations with acceptance while controlling for observable
features and time. A possible specification is logit P(A=1\|X,t) =
intercept + f(amount) + g(DTI) + employment effects + other validated
covariates + year effects. Nonlinearities and interactions may matter.
Compare against ML models using temporal validation; assess
discrimination, calibration and stability. No model has yet been fitted.

For default modelling, distinguish resolved repayment outcomes from
current or otherwise unresolved loans. Use only information available at
the intended decision point. Post-origination payments, recoveries and
hardship information are potential leakage. Regression and ML
associations do not establish causes of default.

Rejected applicants have no observed repayment outcomes. A default model
trained on accepted loans estimates risk conditional on historical
selection; transferring it to rejected applicants requires comparable
features, overlap and assumptions about selection. Reject inference and
sensitivity analysis cannot establish actual counterfactual profits
without additional evidence.

For policy comparison, minimize expected default risk subject to a
minimum lending volume or deployed capital constraint (otherwise reject
everyone). Separately maximize expected profit, accounting for
probability of default, exposure, loss given default, revenue and costs.
A simplified expression is E\[profit\] = (1-PD)R - PD × LGD × EAD - C.
Cash-flow timing and recoveries require further modelling.

## 12. Current status and decisions

-   Raw understanding and preliminary sanity checks: completed.
-   Historical underwriting analysis and comparability validation: in
    progress.
-   Multivariate analysis, acceptance model, default model and policy
    optimization: pending.
-   No permanent preprocessing, imputation, feature engineering or model
    training has been performed in this stage.
-   Proposed exclusion of policy code and temporary separation of credit
    scores are safeguards, not verified descriptions of the company's
    internal policy.

**Source:** User-provided notebook outputs for cells 4--6 and the
accompanying exploratory discussion. No external underwriting
documentation was consulted. All company-policy interpretations remain
hypotheses to test.
