# Lending Club — RQ1 final findings and closure

**Date:** 17 December 2026. Companion to `lending_club_initial_audit.md` and `lending_club_underwriting_findings.md`. This supplement records subsequent diagnostics, regression and temporal validation. All empirical results are user-provided Kaggle outputs; no independent rerun or external verification of underwriting rules was performed.

## 1. Research direction

1. Infer historical acceptance/rejection patterns.
2. Explain default among issued loans using economic reasoning, multivariate regression and ML; distinguish association from causation.
3. Minimize default risk subject to a meaningful lending-volume or capital constraint.
4. Maximize expected profit accounting for default losses, revenue and costs. Any extension to rejected applicants requires explicit reject-inference assumptions and comparable features; their repayment outcomes are unobserved.

## 2. Historical boundaries: evidence of eligibility screening

| Years | Accepted loan amount min–max ($) | Minimum FICO midpoint | Maximum DTI (%) |
|---|---:|---:|---:|
| 2007 | 500–25,000 | 612 | 28.73 |
| 2008 | 500–25,000 | 637 | 29.96 |
| 2009–2010 | 1,000–25,000 | 662 | 24.99 |
| 2011 | 1,000–35,000 | 662 | 29.99 |
| 2012–2013 | 1,000–35,000 | 662 | 34.99 |
| 2014 | 1,000–35,000 | 662 | 39.99 |
| 2015 | 1,000–35,000 | 662 | 999 |
| 2016–2018 | 1,000–40,000 | 662 | 999 |

- FICO midpoint 662 corresponds to lower endpoint 660. The stable minimum during 2009–2018 is strong evidence of an eligibility boundary in originated loans, not proof of the precise internal rule. Earlier lower endpoints were 610 and 635. Accepted median midpoint was 712 in 2009–2011, 687 in 2014–2015 and 702 in 2018.
- Maximum observed loan size expanded from $25,000 to $35,000 in 2011 and $40,000 in 2016 (60% overall increase). Minimum increased to $1,000 in 2009. Product eligibility and creditworthiness are distinct; issuance amount need not equal initial requested amount.
- DTI maxima ending in .99 suggest historical affordability ceilings near 25%, 30%, 35% and 40%. After 2014, 999 and occasional -1 values make extrema unreliable. DTI P99 rose from 24.59% (2009) to 33.51% (2012), 36.44% (2014), 39.50% (2016), 51.01% (2017), 60.60% (2018). Possible explanations include policy, joint applications, reporting and applicant mix; not established.

## 3. Rejected-data comparability diagnostics

| Year | Risk score missing % | Zero score % | Employment <1 year % | Employment 5 years % | Negative DTI % |
|---|---:|---:|---:|---:|---:|
| 2007 | 1.97 | 4.23 | 27.25 | 3.96 | 0.00 |
| 2008 | 9.79 | 4.02 | 26.10 | 4.63 | 6.99 |
| 2009 | 10.92 | 5.83 | 28.98 | 5.23 | 7.72 |
| 2010 | 7.09 | 8.46 | 66.46 | 2.84 | 3.20 |
| 2011 | 1.28 | 9.02 | 83.47 | 1.41 | 2.67 |
| 2012 | 1.29 | 5.56 | 86.83 | 1.18 | 1.25 |
| 2013 | 3.13 | 4.50 | 85.58 | 3.33 | 1.59 |
| 2014 | 13.16 | 0 | 87.81 | 5.40 | 12.08 |
| 2015 | 82.15 | 0 | 85.81 | 6.99 | 8.07 |
| 2016 | 78.65 | 0 | 73.02 | 18.59 | 6.24 |
| 2017 | 45.90 | 0 | 78.09 | 13.35 | 4.85 |
| 2018 | 93.17 | 0 | 90.68 | 1.10 | 0.69 |

Rejected score minimum/P01 changed from 0/0 through 2013 to 300/501 from 2014 onward; maximum reached 990 in 2013–2018. The score may mix reporting conventions or scoring systems. Excluded from primary regression; no claim of equivalence with accepted FICO. Employment concentrations at <1 and exactly 5 years are suspicious and may reflect recording or application-stage differences, not verified policy. Policy code perfectly separates observed classes and was excluded. DTI above 100% occurs in roughly 2–7% of rejected records annually; negative DTI is likely non-economic or sentinel-like but semantics remain unverified.

## 4. Univariate observed acceptance shares

These are issued records divided by issued plus rejected records within a band, not independently verified true approval rates. Accepted dates are issuance dates; rejected dates are application dates.

| Amount band ($) | Share % | DTI band (%) | Share % |
|---|---:|---|---:|
| <500 | 0.00 | <0 | ~0.00 |
| 500–<1000 | 6.53 | 0–<5 | 2.70 |
| 1000–<5000 | 3.01 | 5–<10 | 10.08 |
| 5000–<10000 | 7.75 | 10–<15 | 13.20 |
| 10000–<15000 | 9.34 | 15–<20 | 13.97 |
| 15000–<20000 | 12.47 | 20–<25 | 13.49 |
| 20000–<25000 | 10.91 | 25–<30 | 11.86 |
| 25000–<30000 | 9.66 | 30–<35 | 8.67 |
| 30000–<35000 | 8.70 | 35–<40 | 3.73 |
| 35000–<40001 | 5.51 | 40–<50 | 0.68 |
| >=40001 | 0.00 | 50–<75 | 0.58 |
| — | — | 75–<100 | 0.64 |
| — | — | >=100 | 0.12 |

Employment shares: <1 year 0.82%; 1 year 35.65%; 2 years 50.56%; 3 years 50.48%; 4 years 52.90%; 5 years 5.77%; 6 years 58.90%; 7 years 62.48%; 8 years 58.22%; 9 years 62.34%; 10+ years 64.24%; missing 13.38%. The discontinuity at 5 years is particularly suspicious. Amount and DTI relationships are nonlinear; low DTI does not necessarily imply low creditworthiness. 33 accepted records lacked amount and 1,744 lacked DTI (including probable metadata rows). Rejected negative DTI count 1,203,063 versus 2 accepted.

## 5. Cell 10 — Reusable sample

Class-stratified random sampling with seed 42: 100,000 accepted, 200,000 rejected; 300,000 rows, six columns, reported in-memory size 13.7+ MB (not file size). Sampling weights: accepted 22.60701, rejected 138.243705. Weight = original class count / sampled class count. This restores original record proportions approximately after exclusions; it does not correct selection bias or data coverage.

| Column | Non-null | Type |
|---|---:|---|
| loan_amount | 299,996 | float64 |
| dti | 299,916 | float64 |
| employment | 286,679 | object |
| year | 299,996 | float64 |
| accepted | 300,000 | int64 |
| weight | 300,000 | float64 |

Saved by notebook code to `/kaggle/working/acceptance_sample.parquet`. This is a sample, not the full accepted or rejected data. Four sampled rows lack date and amount. DTI missing 84; employment missing 13,321. No need to reload the full rejected data for RQ1.

## 6. Cell 11 — Weighted binomial GLM

Model: logit(P(A=1|X)) = intercept + categorical amount band + categorical DTI band + categorical employment + year fixed effects. Reference groups: $15k–<20k, DTI 15–<20%, employment 10+ years, year 2007. Amount restricted to $500–40,000 for explanatory fit; missing date/amount excluded. Normalized frequency weights, IRLS, HC0 covariance.

Observations 298,621; model df 40; residual df reported 298,580; log likelihood -37,555; deviance 75,110; Pearson chi-square ~311,000; Cox–Snell pseudo-R² 0.2492; 28 iterations. Pseudo-R² is not an OLS explained-variance measure.

### Selected coefficients and economic interpretation

| Feature band | Coefficient | Odds ratio | 95% CI (OR) | Interpretation |
|---|---:|---:|---|---|
| Amount $500–<5k | -1.1741 | 0.3091 | 0.2874–0.3325 | 69.1% lower odds |
| Amount $5k–<10k | -0.3326 | 0.7170 | 0.6712–0.7660 | 28.3% lower odds |
| Amount $10k–<15k | -0.1946 | 0.8232 | 0.7696–0.8804 | 17.7% lower odds |
| Amount $20k–<25k | -0.2333 | 0.7919 | 0.7318–0.8570 | 20.8% lower odds |
| Amount $25k–<35k | -0.3847 | 0.6806 | 0.6279–0.7377 | 31.9% lower odds |
| Amount $35k–40k | -0.8961 | 0.4081 | 0.3716–0.4483 | 59.2% lower odds |
| DTI 0–<5 | -1.4113 | 0.2438 | 0.2252–0.2640 | 75.6% lower odds |
| DTI 20–<25 | 0.0218 | 1.0221 | 0.9579–1.0905 | No significant difference (p=.5095) |
| DTI 30–<35 | -0.3834 | 0.6815 | 0.6290–0.7384 | 31.9% lower odds |
| DTI 35–<40 | -1.0514 | 0.3494 | 0.3139–0.3890 | 65.1% lower odds |
| DTI 40–<50 | -2.1589 | 0.1154 | 0.0966–0.1379 | 88.5% lower odds |
| DTI >=100 | -4.4762 | 0.0114 | 0.0077–0.0167 | 98.9% lower odds |
| Employment <1 year | -5.0649 | 0.0063 | 0.0059–0.0067 | 99.37% lower odds; suspect |
| Employment 5 years | -3.0802 | 0.0459 | 0.0427–0.0494 | 95.41% lower odds; suspect |
| Employment missing | -2.1411 | 0.1175 | 0.1093–0.1263 | 88.25% lower odds; suspect |

Odds ratios are conditional on other included covariates, not causal effects or probability reductions. The amount inverted U and DTI deterioration survive adjustment. Employment 7 and 9 years are not statistically different from 10+ at 5% (p=.5408/.2663). Year coefficients indicate changing conditional selection; 2015 OR 14.3316 versus 2007, 2018 OR 7.5572, but the early reference is sparse and time effects also capture changing data composition.

### Critical model flaw: separation

Missing DTI coefficient +31.0898 (OR ~3.18e13) and negative DTI coefficient -26.6995 (OR ~2.54e-12, displayed as zero) indicate likely complete/quasi-complete separation. The unpenalized maximum-likelihood fit may not have finite estimates for these levels; their standard errors, p-values and confidence intervals are unreliable. Check class counts or refit excluding suspect levels / using regularization if formal inference is revisited. HC0 normalized frequency-weight inference is approximate, not design-based inference. Treat remaining coefficients as exploratory estimates, not definitive statistical proof. Rounded p=0.0000 does not mean exactly zero.

## 7. Cell 12 — Out-of-time validation

Train 2007–2016; test 2017–2018. One-hot encoding and weighted regularized logistic regression. Year omitted from prediction to avoid unseen categorical years; amount and DTI bands with/without employment. Weighted evaluation.

| Model | ROC-AUC | Average precision | Brier | Log loss | Predicted share % | Observed share % |
|---|---:|---:|---:|---:|---:|---:|
| With employment | 0.9403 | 0.5870 | 0.0296 | 0.1072 | 6.4962 | 5.3907 |
| Without employment | 0.7392 | 0.1134 | 0.0540 | 0.2078 | 10.1342 | 5.3907 |

Employment improves AUC by 0.2011 and AP by 0.4736. No-skill AP baseline approximately 0.053907. Brier and log loss are lower with employment. Mean predicted acceptance exceeds observed by 1.1055 percentage points with employment and 4.7435 without. Aggregate bias is not a complete calibration assessment. Strong performance with employment may reflect source-specific recording, not genuine underwriting knowledge; temporal holdout does not eliminate a persistent source artifact. Without-employment model is a more conservative descriptive benchmark, not a validated operational model. Neither predicts default. No evidence of true approval probabilities beyond the observed record population.

## 8. Final RQ1 conclusion and decision

The evidence supports a conceptual framework of product eligibility (amount bounds), credit eligibility (FICO floor), affordability screening (DTI), and additional borrower assessment. The sequence and internal rules are not verified. High-confidence observed boundaries and conditional amount/DTI patterns are the most defensible findings. Employment is a powerful classifier but suspect as an economic explanation. Policy code, rejected score comparability and DTI sentinel effects preclude a claim that we have recovered the actual underwriting algorithm.

RQ1 is closed for exploratory project purposes; no further full rejected-data processing, tuning or formal inference is planned now. Preserve sample and results for possible later reject inference. Next: accepted-only analysis of loan status, maturity/censoring, target definition, application-time feature availability and leakage, then econometric and ML default modelling. Do not transfer acceptance-model scores as PD. No rejected applicant is labelled a defaulter or a good borrower.

## 9. Parquet persistence on Kaggle

Parquet is a compressed columnar binary format with schema metadata; it avoids repeated text parsing and supports column selection. CSV.gz compression does not remove the need to decompress and parse text. Actual speed and size depend on data and hardware. Use pandas/pyarrow to save the sample and the full accepted dataset separately; do not silently change mixed-type raw columns if export fails.

```python
from pathlib import Path
import pandas as pd
out = Path('/kaggle/working/lending-club-parquet')
out.mkdir(exist_ok=True)
acceptance_df.to_parquet(out/'acceptance_sample.parquet', index=False, compression='snappy')
accepted.to_parquet(out/'accepted.parquet', index=False, compression='snappy')
for p in out.glob('*.parquet'):
    print(p.name, round(p.stat().st_size / 1024**2, 2), 'MiB')
```

Save a notebook version with outputs enabled; use its Output tab to download files or create a Kaggle dataset from notebook outputs. Alternatively create a private dataset by uploading downloaded files. Attach the saved dataset to a new notebook via Add Input and copy its actual mounted path. Example (placeholder path):

```python
accepted = pd.read_parquet('/kaggle/input/lending-club-parquet/accepted.parquet')
# Optional: load only needed columns
subset = pd.read_parquet('/kaggle/input/lending-club-parquet/accepted.parquet', columns=['loan_status','issue_d','term'])
```

`/kaggle/working` is session storage unless outputs are persisted. Keep original CSVs as source of truth, verify row/column counts and dtypes on export, and check redistribution terms before publishing. Official documentation: https://www.kaggle.com/docs/notebooks and https://www.kaggle.com/docs/datasets .

## Appendix — full supplied GLM output

```text
```
                 Generalized Linear Model Regression Results                  
==============================================================================
Dep. Variable:               accepted   No. Observations:               298621
Model:                            GLM   Df Residuals:                298580.00
Model Family:                Binomial   Df Model:                           40
Link Function:                  Logit   Scale:                          1.0000
Method:                          IRLS   Log-Likelihood:                -37555.
Date:                Thu, 17 Dec 2026   Deviance:                       75110.
Time:                        05:54:46   Pearson chi2:                 3.11e+05
No. Iterations:                    28   Pseudo R-squ. (CS):             0.2492
Covariance Type:                  HC0                                         
===================================================================================================================================================
                                                                                      coef    std err          z      P>|z|      [0.025      0.975]
---------------------------------------------------------------------------------------------------------------------------------------------------
Intercept                                                                          -0.8244      0.538     -1.532      0.126      -1.879       0.230
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[10000.0, 15000.0)]    -0.1946      0.034     -5.674      0.000      -0.262      -0.127
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[20000.0, 25000.0)]    -0.2333      0.040     -5.792      0.000      -0.312      -0.154
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[25000.0, 35000.0)]    -0.3847      0.041     -9.361      0.000      -0.465      -0.304
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[35000.0, 40001.0)]    -0.8961      0.048    -18.718      0.000      -0.990      -0.802
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[500.0, 5000.0)]       -1.1741      0.037    -31.588      0.000      -1.247      -1.101
C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[5000.0, 10000.0)]     -0.3326      0.034     -9.871      0.000      -0.399      -0.267
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.Missing]                        31.0898      0.394     78.829      0.000      30.317      31.863
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[-inf, 0.0)]                   -26.6995      0.043   -626.925      0.000     -26.783     -26.616
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[0.0, 5.0)]                     -1.4113      0.040    -34.886      0.000      -1.491      -1.332
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[10.0, 15.0)]                   -0.0860      0.032     -2.664      0.008      -0.149      -0.023
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[100.0, inf)]                   -4.4762      0.196    -22.785      0.000      -4.861      -4.091
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[20.0, 25.0)]                    0.0218      0.033      0.660      0.510      -0.043       0.087
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[25.0, 30.0)]                   -0.1285      0.036     -3.579      0.000      -0.199      -0.058
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[30.0, 35.0)]                   -0.3834      0.041     -9.371      0.000      -0.464      -0.303
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[35.0, 40.0)]                   -1.0514      0.055    -19.226      0.000      -1.159      -0.944
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[40.0, 50.0)]                   -2.1589      0.091    -23.811      0.000      -2.337      -1.981
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[5.0, 10.0)]                    -0.4132      0.035    -11.725      0.000      -0.482      -0.344
C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[50.0, 100.0)]                  -2.1398      0.098    -21.945      0.000      -2.331      -1.949
C(employment, Treatment(reference='10+ years'))[T.1 year]                          -0.7953      0.041    -19.375      0.000      -0.876      -0.715
C(employment, Treatment(reference='10+ years'))[T.2 years]                         -0.3839      0.041     -9.419      0.000      -0.464      -0.304
C(employment, Treatment(reference='10+ years'))[T.3 years]                         -0.3930      0.042     -9.352      0.000      -0.475      -0.311
C(employment, Treatment(reference='10+ years'))[T.4 years]                         -0.3636      0.048     -7.549      0.000      -0.458      -0.269
C(employment, Treatment(reference='10+ years'))[T.5 years]                         -3.0802      0.037    -83.440      0.000      -3.153      -3.008
C(employment, Treatment(reference='10+ years'))[T.6 years]                         -0.1580      0.060     -2.652      0.008      -0.275      -0.041
C(employment, Treatment(reference='10+ years'))[T.7 years]                          0.0394      0.064      0.612      0.541      -0.087       0.166
C(employment, Treatment(reference='10+ years'))[T.8 years]                         -0.2739      0.061     -4.482      0.000      -0.394      -0.154
C(employment, Treatment(reference='10+ years'))[T.9 years]                         -0.0734      0.066     -1.112      0.266      -0.203       0.056
C(employment, Treatment(reference='10+ years'))[T.< 1 year]                        -5.0649      0.032   -157.400      0.000      -5.128      -5.002
C(employment, Treatment(reference='10+ years'))[T.Missing]                         -2.1411      0.037    -58.122      0.000      -2.213      -2.069
C(year)[T.2008]                                                                     0.3629      0.595      0.610      0.542      -0.803       1.529
C(year)[T.2009]                                                                     0.3795      0.560      0.677      0.498      -0.719       1.478
C(year)[T.2010]                                                                     1.2139      0.552      2.199      0.028       0.132       2.296
C(year)[T.2011]                                                                     1.6749      0.547      3.060      0.002       0.602       2.748
C(year)[T.2012]                                                                     2.2879      0.542      4.217      0.000       1.225       3.351
C(year)[T.2013]                                                                     2.3212      0.539      4.308      0.000       1.265       3.377
C(year)[T.2014]                                                                     2.4765      0.538      4.605      0.000       1.423       3.531
C(year)[T.2015]                                                                     2.6625      0.537      4.955      0.000       1.609       3.716
C(year)[T.2016]                                                                     2.1450      0.537      3.993      0.000       1.092       3.198
C(year)[T.2017]                                                                     1.9666      0.537      3.662      0.000       0.914       3.019
C(year)[T.2018]                                                                     2.0225      0.537      3.766      0.000       0.970       3.075
===================================================================================================================================================

```

|                                                                                 | Coefficient | Odds Ratio   | CI Lower     | CI Upper     | P-value |
| ------------------------------------------------------------------------------- | ----------- | ------------ | ------------ | ------------ | ------- |
| Intercept                                                                       | -0.8244     | 4.385000e-01 | 1.527000e-01 | 1.259000e+00 | 0.1255  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[10000.0, 15000.0)] | -0.1946     | 8.232000e-01 | 7.696000e-01 | 8.804000e-01 | 0.0000  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[20000.0, 25000.0)] | -0.2333     | 7.919000e-01 | 7.318000e-01 | 8.570000e-01 | 0.0000  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[25000.0, 35000.0)] | -0.3847     | 6.806000e-01 | 6.279000e-01 | 7.377000e-01 | 0.0000  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[35000.0, 40001.0)] | -0.8961     | 4.081000e-01 | 3.716000e-01 | 4.483000e-01 | 0.0000  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[500.0, 5000.0)]    | -1.1741     | 3.091000e-01 | 2.874000e-01 | 3.325000e-01 | 0.0000  |
| C(amount_band, Treatment(reference='[15000.0, 20000.0)'))[T.[5000.0, 10000.0)]  | -0.3326     | 7.170000e-01 | 6.712000e-01 | 7.660000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.Missing]                     | 31.0898     | 3.177844e+13 | 1.466967e+13 | 6.884063e+13 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[-inf, 0.0)]                 | -26.6995    | 0.000000e+00 | 0.000000e+00 | 0.000000e+00 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[0.0, 5.0)]                  | -1.4113     | 2.438000e-01 | 2.252000e-01 | 2.640000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[10.0, 15.0)]                | -0.0860     | 9.176000e-01 | 8.613000e-01 | 9.775000e-01 | 0.0077  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[100.0, inf)]                | -4.4762     | 1.140000e-02 | 7.700000e-03 | 1.670000e-02 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[20.0, 25.0)]                | 0.0218      | 1.022100e+00 | 9.579000e-01 | 1.090500e+00 | 0.5095  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[25.0, 30.0)]                | -0.1285     | 8.794000e-01 | 8.197000e-01 | 9.435000e-01 | 0.0003  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[30.0, 35.0)]                | -0.3834     | 6.815000e-01 | 6.290000e-01 | 7.384000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[35.0, 40.0)]                | -1.0514     | 3.494000e-01 | 3.139000e-01 | 3.890000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[40.0, 50.0)]                | -2.1589     | 1.154000e-01 | 9.660000e-02 | 1.379000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[5.0, 10.0)]                 | -0.4132     | 6.615000e-01 | 6.174000e-01 | 7.088000e-01 | 0.0000  |
| C(dti_band, Treatment(reference='[15.0, 20.0)'))[T.[50.0, 100.0)]               | -2.1398     | 1.177000e-01 | 9.720000e-02 | 1.425000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.1 year]                       | -0.7953     | 4.514000e-01 | 4.165000e-01 | 4.892000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.2 years]                      | -0.3839     | 6.812000e-01 | 6.289000e-01 | 7.379000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.3 years]                      | -0.3930     | 6.750000e-01 | 6.216000e-01 | 7.330000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.4 years]                      | -0.3636     | 6.952000e-01 | 6.326000e-01 | 7.640000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.5 years]                      | -3.0802     | 4.590000e-02 | 4.270000e-02 | 4.940000e-02 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.6 years]                      | -0.1580     | 8.539000e-01 | 7.597000e-01 | 9.596000e-01 | 0.0080  |
| C(employment, Treatment(reference='10+ years'))[T.7 years]                      | 0.0394      | 1.040200e+00 | 9.167000e-01 | 1.180300e+00 | 0.5408  |
| C(employment, Treatment(reference='10+ years'))[T.8 years]                      | -0.2739     | 7.604000e-01 | 6.745000e-01 | 8.571000e-01 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.9 years]                      | -0.0734     | 9.293000e-01 | 8.165000e-01 | 1.057600e+00 | 0.2663  |
| C(employment, Treatment(reference='10+ years'))[T.< 1 year]                     | -5.0649     | 6.300000e-03 | 5.900000e-03 | 6.700000e-03 | 0.0000  |
| C(employment, Treatment(reference='10+ years'))[T.Missing]                      | -2.1411     | 1.175000e-01 | 1.093000e-01 | 1.263000e-01 | 0.0000  |
| C(year)[T.2008]                                                                 | 0.3629      | 1.437500e+00 | 4.479000e-01 | 4.613300e+00 | 0.5419  |
| C(year)[T.2009]                                                                 | 0.3795      | 1.461500e+00 | 4.873000e-01 | 4.383400e+00 | 0.4983  |
| C(year)[T.2010]                                                                 | 1.2139      | 3.366600e+00 | 1.141100e+00 | 9.932900e+00 | 0.0279  |
| C(year)[T.2011]                                                                 | 1.6749      | 5.338400e+00 | 1.825800e+00 | 1.560870e+01 | 0.0022  |
| C(year)[T.2012]                                                                 | 2.2879      | 9.854700e+00 | 3.403100e+00 | 2.853750e+01 | 0.0000  |
| C(year)[T.2013]                                                                 | 2.3212      | 1.018740e+01 | 3.543300e+00 | 2.928990e+01 | 0.0000  |
| C(year)[T.2014]                                                                 | 2.4765      | 1.189980e+01 | 4.147500e+00 | 3.414250e+01 | 0.0000  |
| C(year)[T.2015]                                                                 | 2.6625      | 1.433160e+01 | 4.999100e+00 | 4.108620e+01 | 0.0000  |
| C(year)[T.2016]                                                                 | 2.1450      | 8.542200e+00 | 2.980700e+00 | 2.448040e+01 | 0.0001  |
| C(year)[T.2017]                                                                 | 1.9666      | 7.146500e+00 | 2.494100e+00 | 2.047740e+01 | 0.0003  |
| C(year)[T.2018]                                                                 | 2.0225      | 7.557200e+00 | 2.637400e+00 | 2.165420e+01 | 0.0002  |
```
