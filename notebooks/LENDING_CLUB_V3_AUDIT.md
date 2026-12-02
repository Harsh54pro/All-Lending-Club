# LendingClub v3 — audit, econometrics and interview guide

## What was actually available and run

The original is `all-lending-club_2.ipynb`. Its source and saved outputs were inspected.
The supplied `lending_club_loan_two.csv` contains **396,030 rows and 27 fields**, with
318,357 fully paid and 77,673 charged-off loans. There are no exact duplicate rows.
The source already contains only these resolved outcomes; this does not establish
that all loans from those vintages have resolved or that all funded loans were included.
No borrower ID, loan ID, application date, observation/snapshot date, or actual
default/repayment observation dates are provided.

The new notebook is `all-lending-club_3.ipynb`; the companion Python module supports
command-line runs and reloading the fitted model. The original notebook is preserved.
Computed results are in `lending_club_v3_results`. The final-results section below is
populated from that run, rather than copying v2's numbers.

## Concrete audit of v2

| Location in v2 (zero-based cell) | Finding | v3 treatment |
|---|---|---|
| 5–6 | `clean_and_engineer(df)` fits mortgage-account means on the entire cohort before splitting. The documentation incorrectly says training only. | Median imputation and missing indicators are fitted on training only. |
| 21 | `best_name = max(... roc_auc_score(y_test, ...))` selects the winner using test labels. | Select using development-block log loss; hold out latest months until all decisions are locked. |
| 17–24 | One validation set handles early stopping, calibration fitting, and threshold optimisation. Policy scores are evaluated on the same observations used to fit calibration. | Separate tune, calibration, and policy blocks. |
| 25 | The incumbent sub-grade threshold is optimised directly on test outcomes. | Tune that baseline's threshold on the policy block, just like the main model. |
| 38 | Sorting loans then cutting at row counts splits issue-month ties across partitions. | Assign whole calendar months to strictly ordered blocks. |
| 5 | Credit age uses `2016 - earliest_credit_year` for every vintage. | Use month difference from each loan's origination month; disclose origination as an application-date proxy. The old constant is a measurement/specification problem, not proof of outcome leakage. |
| 5 | `address` becomes a state feature without source/provenance verification. | Exclude address, ZIP and derived state; do not assume synthetic/enriched addresses describe borrower geography. |
| 5 | `dropna()` removes rows after preprocessing; zero income is clipped to 1; public-record missingness is turned into zero. | Keep rows, use explicit missingness, and treat undefined ratios as missing. Preserve counts. |
| 5, 13 | Full one-hot coding plus intercept and several overlapping ratios make linear-model interpretation unstable; balanced class weights distort the PD scale. | Reference-category encoding; numerical rank, VIF and condition number; parsimonious unweighted logit/probit; independent calibration. |
| 11 | KS is calculated after arbitrary ordering of individual tied scores; even a constant score has nonzero KS. | Compute KS from grouped ROC points; constant predictions give exactly zero. |
| 23, 46 | Scheduled interest is described as actual economics and the output as deployment-ready; LGD is assumed. | Call it modelled surplus under a stated cash-flow scenario, not realised profit or readiness for deployment. |
| 30, 46–47 | Some numerical conclusions are hardcoded; isotonic calibration is said to leave ranking metrics unchanged. | Generate summaries from current results. Isotonic creates ties and can change AUC and average precision; v3 uses a checked positive-slope sigmoid. |
| 43–44 | The 0.723 headline refers to calibrated LightGBM on the random test; the 0.711 temporal result comes from a separately fitted, uncalibrated XGBoost. | Name the exact model, feature set, probability scale and holdout for every reported result. |

Dropping `issue_d` alone did not establish application-time validity. Time leakage,
preprocessing leakage, target/servicing leakage, lender-decision availability and
test-driven model selection are different questions.

## The estimand and timing come first

The endpoint is **ever charged off versus fully paid among observed resolved funded
loans**. It is not a 12-month PD. Loans have different contractual terms and follow-up.
Rejected applicants are absent, so approval-selection bias cannot be corrected from
this dataset alone. Late-vintage resolved loans can disproportionately contain early
repayers and early defaults, creating outcome-dependent selection.

Whole-month splits prevent origination-month overlap, but **do not establish that the
older loans' final labels were already observable when newer loans were issued**.
No label-availability timestamps are supplied. v3 therefore calls its result a
retrospective vintage holdout. A prospective reconstruction needs dated snapshots,
an agreed outcome horizon and labels known at each historical training cutoff.
An optional documented `as_of_date` restricts both outcome classes to contractually
mature loans as a sensitivity; it does not reconstruct missing historical snapshots.

`loan_amnt` and `term` are origination fields and may reflect the funded offer rather
than the original requested amount/term. Their use as borrower-request proxies remains
an assumption. Verified application inputs would be needed to make the first CV
bullet's strict application-time claim.

The primary model excludes interest rate, installment, grade/sub-grade, verification
status and initial listing status. A separate **offer-enriched** model shows their
predictive contribution. These fields are not automatically outcome leakage: they
can legitimately be available after a lender quotes an offer. They cannot simply be
assumed available to a model intended to operate before that decision.

## Statistics before ensembles

All outcome-based exploration and diagnostic estimation uses training observations.
The study reports missingness, quantiles including tails, outcome prevalence with
Wilson intervals, class-specific means, standardized mean differences, Welch tests
with false-discovery adjustment, categorical default rates, chi-square statistics
and Cramér's V. Small expected categorical cells are flagged.

With hundreds of thousands of loans, tiny p-values are unsurprising. Magnitude,
sample counts, uncertainty and economic relevance matter more than whether p < .05.
Tests do not screen predictors mechanically. Covariate normality is not required for
logit or tree models; a Shapiro–Wilk test would not justify choosing those models.

Training domain checks found no nonpositive income/principal, invalid term, negative
count, or open-account count greater than total accounts. **309 training loans have
revolving utilisation above 100%**. These are flagged for review, not automatically
deleted, because over-limit balances can be real. About 9.5% of the raw cohort has
missing mortgage-account counts; that missingness should not be disguised as zero.

## Multicollinearity: measure it and distinguish prediction from inference

For regressor j, VIF_j = 1 / (1 - R_j²), where R_j² comes from regressing that
regressor on the other included regressors and an intercept. It is a property of a
particular design matrix, not an intrinsic property of one field.

On a fixed seed sample of **20,000 training loans**, the full numeric specification
has VIFs of **9.54 for log income, 7.97 for total accounts, 7.73 for principal and
6.62 for loan-to-income**. Raw/log income and account counts/ratios overlap.

The prespecified parsimonious diagnostic design uses log income, loan-to-income,
DTI, revolving utilisation, credit age, open accounts, mortgage accounts, bankruptcies
and term. It has **rank 10 of 10 including the intercept**, condition number **2.22**,
and VIFs **1.03–1.60**. This evidence supports more stable coefficient interpretation
for this specification. It does not mean all dependence or confounding has vanished.

VIFs here refer to standardized, median-imputed continuous predictors. They are not
GVIFs for whole categorical factors. Trees do not require low VIF, although correlated
inputs can make feature importances unstable. Keep the distinction explicit.

## Linear-probability, logit and probit checks

The linear probability model (LPM) is Y = Xβ + u. For a binary outcome,
Var(u|X) = p(X)[1-p(X)], so heteroskedasticity is expected. The study reports an LPM
with **HC3 standard errors** and a Koenker/Breusch–Pagan diagnostic. The diagnostic
p-value is approximately **1.44 × 10^-189**. This supports using robust covariance;
it is not a reason to discard binary-outcome modelling.

The HC3 Ramsey RESET diagnostic gives **F = 31.40, p = 2.42 × 10^-14**. About
**0.825%** of the LPM's fitted values are outside [0,1]. These motivate checking
nonlinear probability specifications. RESET rejection is not specific evidence of
endogeneity and does not by itself prove that boosting is needed.

The logit model is P(Y=1|X) = 1/[1+exp(-Xβ)]. Its inference uses standard errors
clustered by issue month (**85 training months in the diagnostic sample**), with a
probit link sensitivity. Clustering allows dependence within vintage months but
does not solve serial correlation across months, selection or endogeneity.

The regression variables are standardized. For example, the fitted log-income odds
ratio is **0.794 per sample standard deviation**, and the utilisation odds ratio is
**1.205**. These are conditional associations. They are not percentage-point risk
changes, raw-unit effects or causal effects. The derivative report explicitly labels
its units; discrete/count variables need discrete changes for substantive interpretation.
No conventional residual-normality or Durbin–Watson gate is imposed on unordered
loan rows. Vintage-specific validation is the relevant dependence/stability check.

## Endogeneity: what can and cannot be tested here

Latent borrower risk can affect both the interest rate assigned by LendingClub and
subsequent default. Higher repayment burden might also affect default. An observed
rate–default coefficient mixes lender selection and potential behavioral effects.
Income measurement error, omitted employment stability and funding selection create
additional identification problems. Flexible ML and robust standard errors do not
turn these associations into causal effects.

There is **no justified excluded instrument in the supplied 27 fields**. Therefore
v3 deliberately does not print a fabricated “endogeneity passed” test result.
Durbin/Wu–Hausman compares estimators within an identified IV setup; it needs
credible instruments, not just a correlated extra column. A variable being predictive
of interest is not enough: an exclusion restriction must also be defended.

If external exogenous pricing variation becomes available, define the causal
estimand and structural model first, defend relevance and exclusion, assess first-stage
strength, fit an appropriate IV/control-function model, and use robust exogeneity tests
and sensitivity analysis. A binary outcome requires care: a linear-probability IV
model and a nonlinear control-function model have different assumptions.
Overidentification tests, when available, do not prove that all instruments are valid.

The offer-feature ablation is a **timing and prediction sensitivity**, not an
endogeneity test. Removing interest rate does not establish exogeneity of other inputs.

## Validation, calibration and decision economics

Five disjoint calendar blocks have approximately 55/10/10/10/15 percent of rows.
Actual counts differ because issue months remain intact:

| Block | Dates | Loans | Default rate |
|---|---|---:|---:|
| Training | Jun 2007–Jun 2014 | 221,725 | 17.06% |
| Tuning | Jul–Oct 2014 | 39,608 | 24.54% |
| Calibration | Nov 2014–Mar 2015 | 38,485 | 25.20% |
| Policy | Apr–Aug 2015 | 42,062 | 25.84% |
| Test | Sep 2015–Dec 2016 | 54,150 | 17.66% |

This large base-rate movement is itself a sanity-check finding. The missing snapshot
date prevents attributing it solely to a better borrower mix or macro conditions.
It can reflect cohort selection/maturity as well as real changes in risk.

Preprocessing is trained only on the training block. Penalized logit is compared
with histogram gradient boosting and, when installed, XGBoost and LightGBM. All
models use unweighted likelihood; class imbalance alone does not require weighting
when the goal is population PD. The selected model minimizes tuning-block log loss.

Calibration fits a positive-slope sigmoid on a separate calibration block. Policy
thresholds, including the sub-grade baseline's threshold, are selected on the policy
block. Later test comparisons are reporting, not another model-selection round.
The test set cannot be reused for confirmation after changing the pipeline.

Negative-control fits permute training labels and score the tuning block. They should
average near chance but cannot certify the absence of leakage. Test diagnostics
include ranking and proper scoring metrics, calibration curves, fixed-edge risk bins,
Wilson intervals, segments, vintage metrics, numeric PSI with training-defined bins,
and paired issue-month block bootstrap intervals. PSI thresholds are descriptive
heuristics, not formal hypothesis tests. Few test months and serial dependence limit
bootstrap interval coverage; retraining/selection uncertainty is not included.

For loan i, let G_i = installment_i × months_i − principal_i and
L_i = LGD × principal_i. The basic scenario sets rejected-loan payoff to zero.
Expected modelled surplus from approval is (1-p_i)G_i − p_i L_i; the loan-specific
break-even PD is G_i/(G_i+L_i) when G_i and L_i are positive. A common empirical
threshold is also tuned on the policy block to make comparison with v2 possible.

These are simplified full-schedule, undiscounted cash flows. They omit prepayment,
actual outstanding exposure at default, collection timing and actual fees; configurable
funding and operating costs create explicit scenarios. LGD is an assumption, not
estimated from observed recoveries. Both the threshold and profit-curve shape can
change with LGD. Currency claims are never labelled realized profits.

## Reproduction

Open the new notebook in this folder, or run:

```powershell
python lending_club_v3.py --csv lending_club_loan_two.csv --no-boosters
```

To include XGBoost and LightGBM in an environment where both packages are installed,
omit `--no-boosters`. Package versions and input identity are written with every run.
Do not deserialize joblib files from an untrusted source. For Python reloads, import
the module and pass the bundle to `score_new`; keep this code beside the saved bundle.

## References

- scikit-learn, common pitfalls / leakage: https://scikit-learn.org/stable/common_pitfalls.html
- scikit-learn, probability calibration: https://scikit-learn.org/stable/modules/calibration.html
- statsmodels, VIF: https://www.statsmodels.org/stable/generated/statsmodels.stats.outliers_influence.variance_inflation_factor.html
- statsmodels, Breusch–Pagan: https://www.statsmodels.org/stable/generated/statsmodels.stats.diagnostic.het_breuschpagan.html
- statsmodels, RESET: https://www.statsmodels.org/stable/generated/statsmodels.stats.diagnostic.linear_reset.html
- linearmodels, Wu–Hausman: https://bashtage.github.io/linearmodels/iv/iv/linearmodels.iv.results.IVResults.wu_hausman.html

## Interview explanation you can defend

“I started by defining the outcome and when each predictor would exist. I found that
my earlier version selected the winning algorithm using test AUC and imputed mortgage
counts before splitting, so I corrected those. I also separated calibration and policy
selection instead of using the same validation observations for everything.

“Before fitting trees, I checked missingness, tails, default rates, associations and
multicollinearity. Several overlapping variables had VIFs around 7–10; a parsimonious
diagnostic design brought the maximum to about 1.6. I estimated an LPM with robust
errors and logit/probit with vintage-clustered uncertainty, then tested whether nonlinear
predictive models improved the development metrics.

“I do not claim to have proved exogeneity. LendingClub's rate and grade reflect its
own assessment of borrowers, and the dataset offers no credible instrument. My model
estimates predictive risk among funded, resolved loans. Its profit number is a cash-flow
scenario at an assumed LGD. Without historical label-availability timestamps, even my
chronological test is a retrospective validation, with a maturity-selection limitation.”


## Actual v3 results — executed on the supplied CSV

All **396,030 loans** are retained. The old 395,754 count resulted from dropping
276 rows with residual missingness. V3 uses training-only imputation instead.

| Prespecified comparison | Latest-month test AUC | Brier score |
|---|---:|---:|
| training_base_rate | 0.5000 | 0.1455 |
| sub_grade | 0.6907 | 0.1359 |
| borrower_raw | 0.6807 | 0.1376 |
| borrower_calibrated | 0.6807 | 0.1419 |
| offer_enriched_calibrated | 0.6981 | 0.1415 |

The main model was histogram gradient boosting; the offer-enriched winner was
penalized logit (C=10). Both were selected using tuning log loss before test scoring.
XGBoost and LightGBM were **not run locally**: packages were absent and network
restrictions blocked installation. Their training code is included. Do not attribute
the difference from v2 entirely to leakage fixes: the feature set, algorithm and
partition protocol also changed.

The main model's AUC interval is approximately **0.670–0.689** under a conditional
month-block bootstrap. Its point estimate is below sub-grade; the paired AUC-difference
interval includes zero, so do not claim statistically established superiority of either.

Calibration **worsened** test Brier from 0.1376 to 0.1419. Applying a calibrator learned
on higher-default earlier cohorts did not generalize. The pipeline was not switched
back to raw scores after seeing this result.

At LGD=60%, the policy-block-selected threshold is **0.50**, approving **95.39%** of
test loans. Modelled surplus is **$99.54M**, versus **$104.74M** for approve-all: an
uplift of **-$5.20M**. The conditional month-block interval for uplift per loan is
approximately **-$178 to -$31**. The original positive profit claim does not survive
this changed protocol. No threshold was retuned on the exposed holdout.

Observed default drops from **25.02% for September 2015** to **0.23% for October 2016**
and **zero for November and December 2016**. This strongly suggests incomplete follow-up
or selection, although an unknown snapshot date prevents establishing its precise cause.
The lifetime-PD/prospective validation claim is therefore not cleared.

Mortgage-account missingness by partition:

- train: 17.05%.
- tune: 0.00%.
- calibration: 0.00%.
- policy: 0.00%.
- test: 0.00%.

The 10 permuted-training-label controls averaged tuning AUC **0.4784**
(range **0.4145–0.5518**). This is a negative control,
not a certificate of source integrity.

### Defensible revised CV bullets

- Audited a credit-risk pipeline on 396,030 LendingClub loans, correcting test-driven
  model selection and full-cohort imputation, with independent temporal tuning,
  calibration, policy-selection and evaluation blocks.
- Estimated robust LPM and vintage-clustered logit/probit baselines; reduced maximum
  numeric VIF from 9.54 to 1.60 in a parsimonious diagnostic specification.
- Compared borrower and lender-offer feature sets against sub-grade scores, reporting
  calibration drift, uncertainty and outcome-maturity limitations in approval-policy analysis.

Do not describe the earlier 0.723 AUC or +$2.6M as newly verified prospective results.
The scientific improvement here is discovering and documenting why those stronger
claims are not supported, rather than optimizing the exposed test set to restore them.
