# Lending Club — RQ2 Machine Learning Final Report

**Checkpoint:** Cells 22–30 completed; RQ3 not yet executed.  
**Scope:** All ML results since `lending_club_rq2_econometrics_final.md`.  
**Evidence:** User-supplied Kaggle notebook outputs, tables and final ROC/calibration figure. No models were independently rerun for this report. All metrics are rounded as supplied.

## 1. Executive summary

- Independent LightGBM improved on independent logistic regression in both evaluation years, but did not consistently beat Lending Club's historical sub-grade benchmark.
- Adding sub-grade or contractual information improved predictive performance beyond the independent model. Full contract-aware LightGBM achieved the highest 2015 ROC-AUC (0.68564); independent + sub-grade achieved the lowest 2015 log loss (0.39425) and Brier score (0.12017).
- Financial ratios are economically interpretable and important to the model, but their incremental predictive value is small when their component variables are already available to a boosted tree.
- Stronger regularization and shallower trees reduced training–validation gaps. Further hyperparameter tuning is not warranted by the observed gains.
- Calibration improved probability scores but did not eliminate systematic underprediction of 2015 default risk.
- RQ2 is concluded for the selected mature 36-month population. RQ3 and RQ4 will use frozen predictions to simulate risk and profit policies; no additional boosting training is planned.

## 2. Data and experimental design

Raw datasets (Kaggle):

```text
/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/accepted.parquet
/kaggle/input/datasets/harshdecipher/all-lending-club-loan-parquet-version/rejected.parquet
```

Only accepted loans are required for this phase. The rejected dataset is not loaded. Earlier RQ2 work selected 676,302 mature loans with known outcomes (100,546 defaults). To maintain comparable loan horizons across splits, the primary model uses only mature 36-month loans. The 60-month cohort remains supplementary and is not validated out of time here.

| Split | Origination years | Loans | Defaults | Default rate (%) |
|---|---|---:|---:|---:|
| Training | 2007–2013 | 175426 | 22157 | 12.6304 |
| Validation | 2014 | 162570 | 22315 | 13.7264 |
| Test | 2015 | 283026 | 42132 | 14.8863 |
| Total | | 621022 | 86604 | 13.9454 |

Target: `default=1` for Charged Off, Default and legacy charged-off status; `default=0` for Fully Paid and legacy fully-paid status. Unresolved outcomes excluded from the primary mature cohort. The 2015 test set was previously included in exploratory descriptive analysis, but not used for fitting boosting parameters or calibrators. This is retrospective vintage validation, not a simulation of real-time label availability.

### 2.1 Feature sets (Cell 22)

Independent numerical features (20): `fico`, `log_income`, `dti`, `loan_amnt`, `loan_to_income`, `revol_balance_to_income`, `revol_bal`, `revol_util`, `credit_history_years`, `inq_last_6mths`, `delinq_2yrs`, `open_acc`, `total_acc`, `open_account_ratio`, `pub_rec`, `pub_rec_bankruptcies`, `mths_since_last_delinq`, `mths_since_last_record`, `collections_12_mths_ex_med`, `acc_now_delinq`.

Independent categorical features (3): `emp_length`, `home_ownership`, `purpose`.

Contract-aware additions (6): `int_rate`, `installment`, `payment_to_income`, `grade`, `sub_grade`, `verification_status`.

The independent model is independent of assigned grades/pricing, not necessarily independent of all prior underwriting: issued amount and other recorded fields may differ from pre-decision application values. Contract-aware features require the corresponding underwriting decisions or proposed terms to be available. No post-origination repayment fields are allowed as predictors.

Numerical features converted to float32, infinities replaced with missing; trees handle numerical missing values natively. Categorical levels established from training only, unseen levels become missing. No SMOTE, class weighting, scaling or additional winsorization. The earlier invalid derived-value treatments remain in the source split data.

## 3. Initial boosting experiments (Cells 23–24)

Binary log-loss objective:

$$L=-\sum_i[y_i\log(p_i)+(1-y_i)\log(1-p_i)].$$

Both algorithms used learning rate 0.03, up to 2,000 trees, 100-round early stopping on 2014 log loss, depth 6, row and column subsampling 0.8, L1=1, L2=5, seed 42. LightGBM: 31 leaves, minimum 200 child samples, CPU. XGBoost: histogram algorithm, minimum child weight 20, native categorical features, CUDA T4 GPU. One GPU was sufficient in the initial run.

| Model | Best iter. | Train AUC | Val AUC | Gini | AP | KS | Brier | Log loss | Mean PD % | Time s | AUC gap |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| LGBM contract | 277 | .7160 | .6783 | .3567 | .2380 | .2616 | .1129 | .3765 | 12.7029 | 11.8121 | .0377 |
| XGB contract | 284 | .7299 | .6777 | .3553 | .2364 | .2603 | .1130 | .3767 | 12.7248 | 3.2887 | .0523 |
| LGBM independent | 382 | .7170 | .6634 | .3268 | .2258 | .2362 | .1138 | .3801 | 13.0032 | 13.4966 | .0536 |
| XGB independent | 375 | .7287 | .6632 | .3265 | .2254 | .2379 | .1138 | .3802 | 12.9986 | 4.1705 | .0655 |

Observed validation PD: 13.7264% in all cases. Earlier baselines: constant AUC .5000, linear logistic .6519, quadratic .6530, interaction .6527, LC sub-grade .6593. Independent LGBM gain over linear logistic = .0115; contract information gain over independent LGBM = .0149. This is a joint change in feature set/model, not a pure estimate of nonlinear learning benefit versus econometrics.

LightGBM was retained as primary algorithm because initial validation performance was slightly better and training–validation gaps smaller. XGBoost remains an initial comparison only; not evaluated on 2015. XGBoost emitted a CPU-input/GPU-model DMatrix prediction fallback warning; this indicates potential overhead, not evidence of invalid predictions.

## 4. Feature ablation (Cell 25)

| Set | Features | Iter. | Train AUC | Val AUC | Gini | AP | KS | Brier | Log loss | PD % | Time s | AUC gain vs A |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A: Raw borrower | 20 | 410 | .7173 | .6620 | .3241 | .2253 | .2356 | .1139 | .3805 | 12.9634 | 14.4094 | .0000 |
| B: A + LTI | 21 | 430 | .7189 | .6624 | .3248 | .2251 | .2354 | .1139 | .3804 | 12.9875 | 14.4812 | .0004 |
| C: All independent | 23 | 382 | .7170 | .6634 | .3268 | .2258 | .2362 | .1138 | .3801 | 13.0032 | 14.0552 | .0014 |
| D: C + grade | 24 | 343 | .7168 | .6780 | .3560 | .2371 | .2608 | .1129 | .3766 | 12.8735 | 13.4366 | .0160 |
| E: C + sub-grade | 24 | 322 | .7197 | .6787 | .3574 | .2380 | .2618 | .1129 | .3763 | 12.8345 | 12.9076 | .0167 |
| F: C + contract numeric | 26 | 366 | .7207 | .6778 | .3555 | .2374 | .2588 | .1131 | .3773 | 12.2187 | 13.5055 | .0157 |
| G: Full contract | 29 | 277 | .7160 | .6783 | .3567 | .2380 | .2616 | .1129 | .3765 | 12.7029 | 11.9349 | .0163 |

A excludes only three ratios: loan-to-income, revolving balance-to-income, open-account ratio; it still includes FICO midpoint, log income and credit history length. F adds interest rate, installment and payment-to-income. G includes all six contractual additions.

**Interpretation:** LTI has IV .1057 and an explanatory logit odds ratio 1.1771 per 10 percentage-point increase, yet contributes only .0004 incremental AUC here. The tree can approximate the ratio from loan amount and log income. Economic significance, statistical significance, model attribution and incremental predictive value are distinct. Sub-grade adds .0153 AUC to C, roughly 11 times the gain of the three ratios over A, suggesting additional risk information or a useful representation of it. E slightly exceeds G in validation; the difference is not established as statistically significant. Retain E as a parsimonious challenger.

## 5. Hyperparameter tuning (Cell 26)

Configuration changes relative to initial LightGBM:

| Configuration | Changes |
|---|---|
| Baseline | none |
| Shallow trees | depth 4, leaves 15 |
| Larger minimum leaf | minimum child samples 500 |
| Strong regularization | L1 5, L2 20 |
| Conservative | depth 4, leaves 15, minimum samples 500, L1 3, L2 10 |
| Higher capacity | depth 8, leaves 63, minimum samples 200 |

| Set | Config | Iter. | Train AUC | Val AUC | Gini | AP | KS | Brier | Log loss | PD % | Gap | Time s |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Contract | Shallow | 451 | .7043 | .6787 | .3574 | .2381 | .2625 | .1129 | .3763 | 12.7903 | .0256 | 13.2558 |
| Contract | Conservative | 629 | .7091 | .6787 | .3573 | .2382 | .2614 | .1129 | .3764 | 12.7547 | .0304 | 17.9761 |
| Contract | Strong reg. | 382 | .7208 | .6786 | .3573 | .2380 | .2620 | .1129 | .3764 | 12.7421 | .0421 | 15.6642 |
| Contract | Larger leaf | 286 | .7145 | .6784 | .3568 | .2380 | .2616 | .1129 | .3765 | 12.6700 | .0361 | 12.7873 |
| Contract | Baseline | 277 | .7160 | .6783 | .3567 | .2380 | .2616 | .1129 | .3765 | 12.7029 | .0377 | 11.9749 |
| Contract | Higher capacity | 219 | .7375 | .6780 | .3560 | .2377 | .2612 | .1130 | .3766 | 12.6381 | .0595 | 12.6727 |
| Independent | Strong reg. | 386 | .7106 | .6635 | .3270 | .2259 | .2350 | .1138 | .3801 | 13.0054 | .0471 | 14.3554 |
| Independent | Conservative | 693 | .7017 | .6635 | .3270 | .2261 | .2360 | .1138 | .3801 | 13.0056 | .0382 | 17.6120 |
| Independent | Baseline | 382 | .7170 | .6634 | .3268 | .2258 | .2362 | .1138 | .3801 | 13.0032 | .0536 | 14.3214 |
| Independent | Larger leaf | 348 | .7104 | .6632 | .3264 | .2264 | .2370 | .1138 | .3802 | 12.9981 | .0472 | 12.8256 |
| Independent | Shallow | 723 | .7065 | .6632 | .3263 | .2260 | .2344 | .1138 | .3802 | 13.0129 | .0433 | 18.2793 |
| Independent | Higher capacity | 266 | .7359 | .6627 | .3255 | .2250 | .2341 | .1139 | .3803 | 12.9780 | .0732 | 13.4575 |

Selected by unrounded validation log loss: independent strong regularization (386 trees); contract shallow trees (451 trees). Rounded displayed ties do not imply identical unrounded losses. E from ablation remains at original hyperparameters (322 trees). AUC gains after tuning only .0001 and .0004 respectively. Contract gap falls from .0377 to .0256 (32.1% relative reduction); higher capacity worsens generalization. Gaps reflect possible overfitting and vintage drift.

User reported 67-minute wall-clock wait despite individual reported fit/evaluation times summing to about 175 seconds; the exact cause is unknown. A dual-GPU XGBoost alternative was suggested but not used for the reported tuning results. Do not confuse suggested GPU code with executed LightGBM experiments.

## 6. SHAP model interpretation (Cell 27)

TreeSHAP on a random sample of 10,000 validation observations (seed 42), raw log-odds output. SHAP decomposes fitted model predictions, not causal effects. Importance shares normalize mean absolute contributions within a given model; they are not explained variance. Dependence plot results were not supplied, so no claims about their observed directions are made here.

| Feature | Independent mean abs. | Independent share % | Contract mean abs. | Contract share % |
|---|---:|---:|---:|---:|
| fico | .3038 | 19.9752 | .0888 | 6.4993 |
| log_income | .1832 | 12.0458 | .1818 | 13.3073 |
| inq_last_6mths | .1475 | 9.7025 | .0735 | 5.3779 |
| loan_to_income | .1163 | 7.6487 | .0354 | 2.5918 |
| purpose | .0998 | 6.5656 | .0682 | 4.9920 |
| dti | .0897 | 5.9009 | .0734 | 5.3757 |
| revol_util | .0781 | 5.1373 | .0262 | 1.9147 |
| home_ownership | .0724 | 4.7582 | .0430 | 3.1476 |
| revol_balance_to_income | .0601 | 3.9551 | .0500 | 3.6570 |
| mths_since_last_delinq | .0580 | 3.8149 | .0489 | 3.5766 |
| open_account_ratio | .0574 | 3.7770 | .0384 | 2.8080 |
| emp_length | .0498 | 3.2737 | .0409 | 2.9959 |
| open_acc | .0432 | 2.8387 | .0355 | 2.6000 |
| revol_bal | .0410 | 2.6987 | .0225 | 1.6489 |
| loan_amnt | .0399 | 2.6225 | .0094 | .6853 |
| credit_history_years | .0360 | 2.3696 | .0271 | 1.9851 |
| mths_since_last_record | .0210 | 1.3804 | .0178 | 1.3057 |
| total_acc | .0137 | .9006 | .0106 | .7764 |
| pub_rec_bankruptcies | .0047 | .3107 | .0050 | .3628 |
| pub_rec | .0042 | .2751 | .0002 | .0178 |
| delinq_2yrs | .0007 | .0487 | .0000 | .0000 |
| collections_12_mths_ex_med | .0000 | .0000 | .0000 | .0000 |
| acc_now_delinq | .0000 | .0000 | .0000 | .0000 |
| sub_grade | — | — | .2300 | 16.8411 |
| int_rate | — | — | .1100 | 8.0559 |
| payment_to_income | — | — | .0569 | 4.1645 |
| grade | — | — | .0475 | 3.4740 |
| verification_status | — | — | .0183 | 1.3422 |
| installment | — | — | .0068 | .4967 |

Top five independent features account for 55.9378% of attribution. FICO, income, inquiries, LTI, purpose and DTI are consistent with econometric evidence regarding relevance; SHAP magnitude alone does not confirm direction. Historical adverse event variables contribute little in these fitted models, possibly due to screening or overlapping FICO information. No implication for rejected applicants.

FICO mean absolute contribution decreases by about 70.8% upon introducing underwriting information; this is consistent with overlap but is not a quantitative measure of information substitution. Income attribution remains approximately unchanged (.1832 to .1818). Six contract additions account for approximately 34.3744% of attribution. Different models may redistribute attribution across correlated features.

## 7. Temporal stability (Cell 28)

PSI/CSI = sum over bins of `(q-p)*log(q/p)`, comparing training and 2014 validation distributions. Numeric bins defined by training quantiles; missing groups and 0.5 count smoothing included. Thresholds <.10 stable, .10–.25 moderate, >=.25 substantial are heuristics.

| Feature | CSI |
|---|---:|
| mths_since_last_record | .1526 |
| verification_status | .1250 |
| purpose | .0967 |
| fico | .0695 |
| pub_rec_bankruptcies | .0610 |
| credit_history_years | .0499 |
| mths_since_last_delinq | .0393 |
| dti | .0364 |
| sub_grade | .0357 |
| open_acc | .0278 |
| revol_util | .0254 |
| total_acc | .0252 |
| grade | .0222 |
| int_rate | .0210 |
| emp_length | .0194 |
| delinq_2yrs | .0173 |
| installment | .0160 |
| loan_amnt | .0146 |
| revol_balance_to_income | .0108 |
| home_ownership | .0108 |
| revol_bal | .0085 |
| inq_last_6mths | .0060 |
| log_income | .0050 |
| collections_12_mths_ex_med | .0046 |
| payment_to_income | .0043 |
| loan_to_income | .0032 |
| open_account_ratio | .0011 |
| acc_now_delinq | .0007 |
| pub_rec | .0007 |

27/29 stable; 2 moderate; zero substantial. Score PSI: contract .0063, independent .0066. No 2015 CSI/PSI supplied. Stable marginal distributions do not establish stable joint distributions, conditional PD or calibration; quantile binning can mask changes within bins, especially for rare discrete events.

## 8. Probability calibration (Cell 29)

Fit calibrators on January–June 2014, compare July–December 2014, select by log loss, refit selected calibrators on all 2014. The base models already used all 2014 labels for early stopping/selection; this split is not fully independent of base model development.

Intercept adjustment: `sigmoid(logit(p)+a)` with mean calibrated PD equal to fitting sample default rate. Platt: `sigmoid(a+b*logit(p))`, logistic fit. Isotonic: monotone nonparametric mapping. Input probabilities clipped to [1e-6,1-1e-6] for logit. Strictly increasing calibration preserves ranking and AUC; isotonic may introduce ties.

| Model | Method | AUC | Gini | AP | KS | Brier | Log loss | PD % |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Contract | Platt | .68214 | .36428 | .24549 | .26663 | .11529 | .38188 | 13.29892 |
| Contract | Intercept | .68214 | .36428 | .24549 | .26663 | .11529 | .38190 | 13.30551 |
| Contract | Raw | .68214 | .36428 | .24549 | .26663 | .11540 | .38237 | 12.82676 |
| Contract | Isotonic | .68169 | .36339 | .23933 | .26548 | .11531 | .38405 | 13.29124 |
| Independent + sub-grade | Platt | .68186 | .36372 | .24529 | .26516 | .11529 | .38187 | 13.44224 |
| Independent + sub-grade | Intercept | .68186 | .36372 | .24529 | .26516 | .11529 | .38188 | 13.45139 |
| Independent + sub-grade | Raw | .68186 | .36372 | .24529 | .26516 | .11540 | .38233 | 12.93311 |
| Independent + sub-grade | Isotonic | .68161 | .36321 | .23983 | .26493 | .11531 | .38426 | 13.42482 |
| Independent | Intercept | .66554 | .33107 | .23303 | .23772 | .11634 | .38626 | 13.41578 |
| Independent | Platt | .66554 | .33107 | .23303 | .23772 | .11635 | .38629 | 13.40825 |
| Independent | Raw | .66554 | .33107 | .23303 | .23772 | .11641 | .38652 | 13.08886 |
| Independent | Isotonic | .66518 | .33036 | .22807 | .23684 | .11635 | .38734 | 13.39838 |

Observed July–December default rate: 14.1257%. Selected independent intercept; both sub-grade-augmented and contract-aware Platt. Isotonic did not improve log loss. Calibration parameters themselves were not provided.

## 9. Final 2015 retrospective holdout (Cell 30)

| Model | AUC | Gini | AP | KS | Brier | Log loss | Mean PD % |
|---|---:|---:|---:|---:|---:|---:|---:|
| Independent + sub-grade calibrated | .68434 | .36868 | .25995 | .26543 | .12017 | .39425 | 13.29561 |
| Contract-aware calibrated | .68564 | .37129 | .26042 | .27002 | .12019 | .39443 | 13.00933 |
| Independent + sub-grade raw | .68434 | .36868 | .25995 | .26543 | .12058 | .39592 | 12.42177 |
| Contract-aware raw | .68564 | .37129 | .26042 | .27002 | .12067 | .39651 | 12.10538 |
| Lending Club sub-grade | .67844 | .35688 | .24987 | .26194 | .12150 | .39852 | 12.52028 |
| Independent calibrated | .66532 | .33064 | .24446 | .23834 | .12147 | .39943 | 13.44048 |
| Independent raw | .66532 | .33064 | .24446 | .23834 | .12176 | .40060 | 12.73230 |
| Linear logistic | .65286 | .30572 | .23373 | .22111 | .12260 | .40402 | 12.78158 |

Observed default rate 14.88626%, 42,132 defaults in 283,026 loans. LC benchmark maps sub-grade to smoothed historical 36-month training default rate, not a proprietary LC probability estimate.

| Model | 2014 AUC | 2015 AUC | Change (approx.) |
|---|---:|---:|---:|
| Linear logistic | .6519 | .65286 | +.0010 |
| Independent LGBM | .6635 | .66532 | +.0018 |
| LC sub-grade | .6593 | .67844 | +.0191 |
| Independent + sub-grade | .6787 | .68434 | +.0056 |
| Contract-aware LGBM | .6787 | .68564 | +.0069 |

Contract gain versus LC on 2015 = .00720 AUC; independent deficit = .01312. Contract versus E gain = .00130 AUC; E has .00018 lower log loss. No confidence intervals or paired significance tests provided, so no statistical superiority claim. Independent ML improves over independent logit by .01246 AUC, but fails to outperform the existing sub-grade rank in 2015. Combining information improves both years. LC improvement may reflect borrower composition or underwriting changes; exact mechanism unknown.

### Final figure

![2015 ROC and calibration](../results/figures/03_rq2_modelling/fig22_cell42_2015_out_of_time_roc_and_calibration.png)

The supplied ROC curves show moderate discrimination with the two augmented models close together. Calibration curves are mostly above the diagonal, indicating underprediction in many risk groups, not uniformly perfect calibration. The sub-grade benchmark appears especially underpredicted at its high-risk end. Exact group-level values cannot be recovered from the figure alone.

### Calibration residuals and expected defaults

| Model | Raw PD % | Calibrated PD % | Underprediction pp | Expected defaults (cal.) | Shortfall |
|---|---:|---:|---:|---:|---:|
| Independent | 12.73230 | 13.44048 | 1.44578 | 38,040 | 4,092 |
| Independent + sub-grade | 12.42177 | 13.29561 | 1.59065 | 37,630 | 4,502 |
| Contract-aware | 12.10538 | 13.00933 | 1.87693 | 36,820 | 5,312 |

Contract-aware relative default-count underprediction: 12.61%. Counts are approximate because mean PDs are rounded.

Calibration improved all three models' Brier and log loss relative to raw predictions; it did not remove temporal risk bias. AUC is unchanged because chosen transforms preserved order. Do not fit a correction to 2015 outcomes and present performance on that same population as independent validation. Use predeclared PD stress scenarios for economic sensitivity.

## 10. Saved artifacts and reproducibility

User confirmed `Saved models and decision population`, shape `(283026, 49)`.

```text
/kaggle/working/credit_risk_models/
  credit_risk_models.joblib
  final_evaluation.csv
  decision_population_2015.parquet
```

The bundle contains `models` (name -> model, features), `calibrators` (name -> method, estimator), `category_maps`, training/calibration/evaluation periods, and loan term 36. It does not contain the original feature-engineering pipeline, raw-data schema version, econometric model, or benchmark mapping as separately serialized objects. For fresh raw applications, recreate derived features and categorical encoding consistently; preserve package versions and preprocessing code. Load joblib files only from trusted sources. Save Kaggle notebook outputs or create a private dataset to persist beyond the session.

Decision population comes from `risk_df.loc[ml_test.index]` with 41 original modelling columns plus eight prediction columns:

```text
Lending Club Sub-grade
Linear Logistic
Independent LightGBM — Raw
Independent LightGBM — Calibrated
Contract-Aware LightGBM — Raw
Contract-Aware LightGBM — Calibrated
Independent + Sub-grade — Raw
Independent + Sub-grade — Calibrated
```

Predictions are in [0,1] probability units, not percentages. Verify index alignment and row uniqueness before policy analysis. Financial outcomes (e.g., total_pymnt, funded_amnt, recoveries, total_rec_prncp, total_rec_int, collection_recovery_fee) are for retrospective evaluation, never decision-time predictors. `funded_amnt` is an origination-time funding quantity, not a post-origination event. Check actual cash-flow definitions to avoid double counting recoveries. No individual monthly cash-flow history is established by these columns alone.

## 11. RQ2 final conclusions and limitations

| Hypothesis | Evidence |
|---|---|
| ML improves on independent econometrics | Supported in 2014 and 2015; feature sets differ |
| Independent ML consistently exceeds LC sub-grade | Not supported |
| Underwriting information improves the borrower-risk model | Supported in both evaluation years |
| More features/greater capacity always improve performance | Not supported |
| Financial ratios are economically useful | Supported descriptively and conditionally; small incremental ML gain |
| Calibration improves probability scores | Supported |
| Calibration eliminates drift | Not supported |

Limitations: accepted-only sample selection; unobserved rejected outcomes; historical 36-month population only; mature cohorts may differ from recent borrowers; no causal identification; contract variables endogenous to underwriting; previous exploratory use of holdout; retrospective splits do not ensure labels would have matured at model fitting time; repeated 2014 model selection; no paired uncertainty estimates; no full final categorical design VIF; no demonstrated prospective deployment or fair-lending audit. SHAP and stability are model/distribution diagnostics, not causal or fairness guarantees. No further hyperparameter search planned.

## 12. Handoff to RQ3 and RQ4 — proposed, not yet executed

Retain independent calibrated model as borrower-only benchmark, LC sub-grade as historical benchmark, linear logit as interpretability benchmark, and both augmented calibrated models as policy candidates. Contract model ranks slightly better on 2015; E predicts probabilities slightly better on measured scoring rules. Role selection after viewing 2015 results is retrospective; do not claim a new independent test from the same population.

### RQ3 — Default minimization

For approval indicators `a_i` and frozen PD `p_i`, minimize `sum(a_i*p_i)` subject to `sum(a_i)=K`. The solution for a fixed loan count is the K lowest PDs, with outcome-independent tie-breaking. Predefine approval fractions 10%, 20%, ..., 90%, 95%, 100% and report realized default rate, defaults excluded, good loans excluded, capital deployed and expected vs realized risk. Capital-constrained optimization is a different problem (varying loan sizes); a simple PD sort is not generally optimal for it. Approval rate here refers to retained historical originations, not all applications. A rejected historical defaulter is an excluded exposure, not proof that default was prevented elsewhere.

### RQ4 — Profit maximization

A stylized expected profit is `(1-PD)*R - PD*L - C`, where R is net nondefault revenue, L net default loss, C additional non-double-counted costs. Expected credit loss is `PD*LGD*EAD`. Specify perspective (loan investor versus platform), funding costs, recoveries, discounting, exposure timing, conditional loss/revenue estimates, and capital constraints. Use only decision-time information for scores and 2014 or earlier outcomes to estimate economic assumptions/policies; realized 2015 outcomes only for retrospective assessment. Stress PD and loss assumptions rather than assume calibration is perfect. No realized profit or policy improvement has been measured yet.

If later extending to rejected applicants, a common-feature model and explicit reject-inference assumptions are needed; the current 23/24/29-feature models cannot be applied directly to the nine-column rejected dataset. No rejected repayment labels are observed.

### Next execution checkpoint

Cells 31–33 (already proposed): load/validate decision population, fixed approval volume simulation, risk–volume–capital frontier. No results from those cells have been supplied. No more rejected-data loading or boosting training needed for this phase.

## 13. Documentation inventory

1. `lending_club_initial_audit.md`
2. `lending_club_underwriting_findings.md`
3. `lending_club_rq1_final.md`
4. `lending_club_rq2_exploratory_findings.md`
5. `lending_club_rq2_econometrics_final.md`
6. `lending_club_rq2_machine_learning_final.md` (this report)

Keep the associated `../results/figures/03_rq2_modelling/fig22_cell42_2015_out_of_time_roc_and_calibration.png` file beside this report to render the figure offline.
