# Lending Club — RQ3: Constrained Default Risk Minimization

**Checkpoint:** Cells 31–36 completed; RQ4 not yet executed.  
**Previous report:** `lending_club_rq2_machine_learning_final.md`.  
**Evidence:** User-provided Kaggle outputs and plots. No models or notebook experiments were independently rerun. Dollar amounts are USD; M denotes millions. Results are rounded as supplied.

## 1. Executive summary

RQ3 transitions from estimating probability of default (PD) to selecting portfolios under explicit economic constraints. Five frozen risk scores were compared on 283,026 historically originated 36-month loans from 2015, representing $3.6243 billion of original principal.

- At 80% loan retention, contract-aware LightGBM selected 567 fewer historical defaults than Lending Club's sub-grade benchmark at identical loan count, a 2.10% incremental reduction (approximate paired 95% interval: 381–752).
- Relative to retaining all historical loans, the same policy lowered the observed default rate from 14.8863% to 11.678%, a 21.553% relative reduction. This larger reduction includes the effect of lending less.
- At approximately equal 80% capital deployment, minimizing expected defaulted principal using contract-aware LightGBM selected $6.48M less original principal associated with defaulted loans than the sub-grade benchmark. This is not realized loss or savings.
- Changing the objective from expected default count to expected defaulted principal materially changed loan size, number of borrowers and dollar exposure. The latter objective selected 4,793 more defaulting loans but $36.40M less defaulted original principal in the contract-aware experiment.
- All five models breached the realized 10% risk appetite without stress adjustment. A hypothetical 20% relative PD uplift brought all five below the limit in this vintage, at substantial cost in lending volume.
- Paired tests support improvements for both hybrid models at 70%, 80%, 90% and 95% retention, but not at 50%, after Holm correction under the stated assumptions.

These are retrospective portfolio-selection results, conditional on historically funded loans and frozen scores. They do not demonstrate results on rejected applicants or prospective commercial savings.

## 2. Population, notation and implementation (Cell 31)

| Metric | Value |
|---|---:|
| Loan vintage | 2015 |
| Term | 36 months |
| Loans | 283,026 |
| Defaults | 42,132 |
| Non-defaults | 240,894 |
| Observed default rate | 14.88626% |
| Original loan principal ($M) | 3,624.3008 |
| Capital-weighted observed default rate | 14.4707% |
| 80% capital target ($M) | 2,899.44064 |

Input: `/kaggle/working/credit_risk_models/decision_population_2015.parquet`, previously saved with 283,026 rows and 49 columns. No additional model training or rejected-loan loading was necessary. The notebook asserted valid binary outcomes, positive amounts and complete bounded probabilities for each score.

Let $i=1,\ldots,N$, $a_i\in\{0,1\}$ indicate retention, $p_i$ be the frozen predicted lifetime PD, $y_i\in\{0,1\}$ the realized default indicator and $L_i$ the original loan amount. These are loan-level, not necessarily unique borrower-level, observations.

| Short label | Model | Expected defaults | Mean PD (%) | Minimum PD (%) | Maximum PD (%) |
|---|---|---:|---:|---:|---:|
| LC | Lending Club Sub-grade | 35435.6506 | 12.5203 | 2.9930 | 37.6543 |
| Logit | Linear Logistic | 36175.2070 | 12.7816 | 0.6602 | 99.9989 |
| Independent | Independent LightGBM — Calibrated | 38040.0438 | 13.4405 | 0.8932 | 58.9340 |
| Hybrid | Independent + Sub-grade — Calibrated | 37630.0317 | 13.2956 | 0.9313 | 61.9418 |
| Contract | Contract-Aware LightGBM — Calibrated | 36819.7947 | 13.0093 | 0.8814 | 60.9968 |

Every score underestimates the full portfolio's actual default frequency. LC is a benchmark constructed from historical sub-grade default frequencies, not a reconstruction of all Lending Club decision rules. Contract and Hybrid require assigned underwriting information; they are suitable for screening after that information is available, not independent pre-underwriting assessment.

## 3. Fixed-volume optimization (Cells 32–33)

### 3.1 Decision-theoretic formulation

$$\min_{a\in\{0,1\}^N}\sum_i a_i p_i\quad\text{s.t.}\quad \sum_i a_i=K.$$

For fixed $K$, sorting by ascending PD and taking the first $K$ is exact for the stated predicted-risk objective. Exchange proof: if a selected loan has a higher PD than an unselected loan, exchanging them weakly reduces the objective. Repeat until no improving exchange remains. Independence of defaults is not needed for additivity of expected counts.

For retention fraction $r$, $K=\lfloor rN\rfloor$. The notebook used a seeded random tie-breaker (42), independent of realized outcomes, particularly important for discrete LC scores. Realized outcomes were used only to measure the resulting portfolio. The rule uses the full evaluation batch's scores, so it is a batch quota simulation rather than a fixed online threshold policy.

Metrics:

- Expected defaults: $\sum_i a_i p_i$.
- Observed defaults: $\sum_i a_i y_i$.
- Portfolio observed default rate: $\sum_i a_i y_i/K$.
- Relative rate reduction: $1-(\sum_i a_i y_i/K)/(\sum_i y_i/N)$.
- Historical defaults excluded: $\sum_i(1-a_i)y_i$.
- Non-defaulting loans excluded: $\sum_i(1-a_i)(1-y_i)$.
- Capital retained: $\sum_i a_i L_i/\sum_i L_i$.

### 3.2 Observed default-rate frontier (%)

| Retention (%) | LC | Logit | Independent | Hybrid | Contract |
|---:|---:|---:|---:|---:|---:|
| 10 | 3.519 | 4.247 | 3.777 | 3.056 | 3.240 |
| 20 | 4.894 | 6.058 | 5.379 | 4.561 | 4.620 |
| 30 | 6.056 | 7.271 | 6.618 | 5.839 | 5.861 |
| 40 | 7.203 | 8.367 | 7.775 | 7.078 | 6.961 |
| 50 | 8.256 | 9.344 | 8.878 | 8.255 | 8.157 |
| 60 | 9.491 | 10.307 | 9.937 | 9.337 | 9.244 |
| 70 | 10.648 | 11.286 | 10.993 | 10.452 | 10.398 |
| 80 | 11.928 | 12.329 | 12.122 | 11.692 | 11.678 |
| 90 | 13.175 | 13.423 | 13.323 | 13.069 | 13.082 |
| 95 | 13.961 | 14.093 | 14.009 | 13.892 | 13.887 |
| 100 | 14.886 | 14.886 | 14.886 | 14.886 | 14.886 |

Hybrid leads at 10–30% and 90%; Contract leads at 40–80% and 95%. Independent improves upon Logit but trails LC at every nontrivial evaluated retention level. Model rankings depend on the operating point; small differences are not automatically statistically meaningful.

### 3.3 Equal-volume business comparison: 80% retention

All models retain 226,420 loans and exclude 56,606 loans.

| Model | Expected defaults | Actual defaults | Observed PD (%) | Defaults excluded | Good loans excluded | Capital ($M) | Capital retained (%) |
|---|---:|---:|---:|---:|---:|---:|---:|
| LC | 23891.016 | 27008 | 11.928 | 15124 | 41482 | 2924.714 | 80.697 |
| Logit | 23424.282 | 27916 | 12.329 | 14216 | 42390 | 2990.189 | 82.504 |
| Independent | 24234.868 | 27447 | 12.122 | 14685 | 41921 | 2958.034 | 81.617 |
| Hybrid | 23309.428 | 26473 | 11.692 | 15659 | 40947 | 2959.371 | 81.654 |
| Contract | 22636.708 | 26441 | 11.678 | 15691 | 40915 | 2967.010 | 81.864 |

Contract vs accept-all: 21.553% relative reduction in rate; 37.242% of historical defaults excluded. Contract vs LC at identical volume: 567 fewer defaults, 567 more non-defaulting loans, $42.296M more original principal, and 2.09938% relative reduction in default count. The two baselines answer different questions. Additional capital is not additional profit.

### 3.4 Opportunity cost: Contract portfolio

| Retention (%) | Defaults excluded | Non-defaults excluded | Capital retained (%) | Observed PD (%) |
|---:|---:|---:|---:|---:|
| 10 | 41215 | 213509 | 12.611 | 3.240 |
| 20 | 39517 | 186904 | 24.420 | 4.620 |
| 30 | 37156 | 160963 | 35.045 | 5.861 |
| 40 | 34251 | 135565 | 44.993 | 6.961 |
| 50 | 30589 | 110924 | 54.689 | 8.157 |
| 60 | 26435 | 86776 | 64.131 | 9.244 |
| 70 | 21532 | 63376 | 73.108 | 10.398 |
| 80 | 15691 | 40915 | 81.864 | 11.678 |
| 90 | 8810 | 19493 | 90.669 | 13.082 |
| 95 | 4794 | 9358 | 95.295 | 13.887 |
| 100 | 0 | 0 | 100 | 14.886 |

The safest portfolio is not automatically desirable. Reducing volume sacrifices non-defaulting loans and potential revenue. Without any volume/capital constraint, minimizing expected defaults admits the trivial reject-all solution. No economically optimal retention percentage is identified in this experiment.

### 3.5 Calibration along the selection frontier

Each cell below is observed minus predicted PD in percentage points; negative means overestimation.

| Retention (%) | LC | Logit | Independent | Hybrid | Contract |
|---:|---:|---:|---:|---:|---:|
| 10 | -0.301 | 0.158 | -0.155 | -0.382 | 0.032 |
| 20 | -0.232 | 0.705 | 0.229 | -0.002 | 0.480 |
| 30 | -0.057 | 0.948 | 0.482 | 0.312 | 0.793 |
| 40 | 0.226 | 1.200 | 0.740 | 0.647 | 0.971 |
| 50 | 0.419 | 1.393 | 0.971 | 0.927 | 1.235 |
| 60 | 0.729 | 1.590 | 1.148 | 1.090 | 1.361 |
| 70 | 1.054 | 1.783 | 1.286 | 1.230 | 1.499 |
| 80 | 1.377 | 1.984 | 1.419 | 1.397 | 1.680 |
| 90 | 1.694 | 2.105 | 1.478 | 1.523 | 1.827 |
| 95 | 2.006 | 2.179 | 1.484 | 1.593 | 1.880 |
| 100 | 2.366 | 2.105 | 1.446 | 1.591 | 1.877 |

At 80% retention, Contract predicted 9.998% versus 11.678% observed, underestimating defaults by approximately 3,804. Calibration varies with selection. The lowest-risk cumulative segment is well calibrated in aggregate for Contract, but this does not imply individual-level calibration.

## 4. Capital-constrained portfolio optimization (Cell 34)

### 4.1 Objectives and fractional relaxation

For minimum capital deployment $B$, compare:

$$\text{A: }\min_a \sum_i a_i p_i,\qquad \text{B: }\min_a \sum_i a_i p_i L_i,$$

both subject to $\sum_i a_i L_i\ge B$, $a_i\in\{0,1\}$.

In the continuous relaxation $0\le a_i\le1$, sorting by objective cost per dollar of principal solves the problem: $p_i/L_i$ for A and $p_i$ for B. The notebook retains whole loans in this order until the target is reached, allowing a small capital overshoot. This is a greedy approximation to the binary covering problem, not a proof of exact integer optimality. Its fractional objective is a lower bound under nonnegative costs; a feasible rounded solution is an upper bound, but the notebook did not calculate explicit optimality gaps. There is no strict upper capital constraint in this experiment.

The exposure metric $\sum_i a_i p_iL_i$ is expected original principal associated with defaults, not expected credit loss ($PD\times LGD\times EAD$). Realized counterpart $\sum_i a_i y_iL_i$ likewise ignores principal repaid before default and recoveries.

### 4.2 Results at 80% capital deployment — minimize expected defaults

| Model | Loans | Approval (%) | Capital ($M) | Avg loan ($) | Expected defaults | Actual defaults | Observed PD (%) | Expected defaulted principal ($M) | Observed defaulted principal ($M) | Capital-weighted default (%) | Overshoot ($) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Contract | 176903 | 62.5042 | 2899.4490 | 16390.0502 | 16931.2658 | 20259 | 11.4520 | 295.4295 | 357.9862 | 12.3467 | 8410 |
| Hybrid | 176546 | 62.3780 | 2899.4431 | 16423.1594 | 17633.3063 | 20274 | 11.4837 | 308.0144 | 358.4572 | 12.3630 | 2460 |
| LC | 172100 | 60.8071 | 2899.4420 | 16847.4262 | 17667.3230 | 20534 | 11.9314 | 320.3969 | 370.0450 | 12.7626 | 1410 |
| Independent | 175517 | 62.0144 | 2899.4414 | 16519.4334 | 18476.7731 | 20984 | 11.9555 | 324.7230 | 368.3374 | 12.7037 | 760 |
| Logit | 173928 | 61.4530 | 2899.4421 | 16670.3586 | 17823.4501 | 21151 | 12.1608 | 308.1764 | 372.4486 | 12.8455 | 1485 |

Contract vs LC: 275 fewer historical defaults, 4,803 more loans, $12.0588M less observed defaulted principal. Different loan counts are permitted by the capital constraint.

### 4.3 Results at 80% capital deployment — minimize expected defaulted principal

| Model | Loans | Approval (%) | Capital ($M) | Avg loan ($) | Expected defaults | Actual defaults | Observed PD (%) | Expected defaulted principal ($M) | Observed defaulted principal ($M) | Capital-weighted default (%) | Overshoot ($) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Contract | 220271 | 77.8271 | 2899.4488 | 13163.0981 | 21474.7181 | 25052 | 11.3733 | 267.4055 | 321.5846 | 11.0912 | 8135 |
| Hybrid | 221133 | 78.1317 | 2899.4491 | 13111.7883 | 22299.9413 | 25299 | 11.4406 | 278.6184 | 322.5835 | 11.1257 | 8435 |
| Logit | 218796 | 77.3060 | 2899.4607 | 13251.8908 | 22119.6606 | 26350 | 12.0432 | 283.8629 | 342.9541 | 11.8282 | 20060 |
| Independent | 221363 | 78.2130 | 2899.4548 | 13098.1909 | 23282.3377 | 26397 | 11.9248 | 295.9117 | 335.1099 | 11.5577 | 14185 |
| LC | 224294 | 79.2485 | 2899.4450 | 12926.9840 | 23517.0403 | 26532 | 11.8291 | 294.4554 | 328.0644 | 11.3147 | 4310 |

Contract vs LC: $6.4798M less defaulted original principal; 1,480 fewer defaulting loans, but 4,023 fewer total loans. Capital deployment differs only slightly due to whole-loan rounding.

### 4.4 Economic consequences of changing the objective

Holding the Contract score and capital target fixed, objective B retains 43,368 more loans than A, with average loan size falling from $16,390.05 to $13,163.10. It selects 4,793 more historical defaults but $36.4016M less observed defaulted principal. Predicted exposure falls by $28.024M. The capital-weighted default rate falls from 12.3467% to 11.0912%.

The default-count objective incentivizes larger loans because the same dollar deployment can be achieved with fewer loans. For illustration, five $5,000 loans at 5% PD have 0.25 expected defaults and $1,250 expected defaulted principal; one $25,000 loan at 10% PD has 0.10 expected defaults but $2,500 expected defaulted principal. Neither objective captures portfolio concentration risk, loss severity, returns or funding costs.

### 4.5 Capital-weighted observed default rate frontier (%) — objective B

| Capital target (%) | LC | Logit | Independent | Hybrid | Contract |
|---:|---:|---:|---:|---:|---:|
| 30 | 5.3752 | 6.8523 | 6.0857 | 5.1870 | 5.1920 |
| 50 | 7.5530 | 8.8144 | 8.2307 | 7.4995 | 7.4354 |
| 60 | 8.7096 | 9.7641 | 9.2790 | 8.6955 | 8.6051 |
| 70 | 10.0255 | 10.7910 | 10.3772 | 9.8725 | 9.7837 |
| 80 | 11.3147 | 11.8282 | 11.5577 | 11.1257 | 11.0912 |
| 90 | 12.6538 | 12.9379 | 12.8225 | 12.5666 | 12.5667 |
| 95 | 13.4956 | 13.6283 | 13.5348 | 13.4213 | 13.4065 |
| 100 | 14.4707 | 14.4707 | 14.4707 | 14.4707 | 14.4707 |

Both hybrid models beat LC at all seven nontrivial evaluated capital targets. No formal uncertainty tests were supplied for the capital-weighted differences. The 90% difference between the two hybrid scores is negligible.

## 5. Risk-appetite optimization and stress testing (Cell 35)

### 5.1 Formulation

$$\max_a \sum_i a_i\quad\text{s.t.}\quad \sum_i a_i(p_i-\tau)\le0,\quad a_i\in\{0,1\}.$$

For a nonempty portfolio this is equivalent to a mean predicted PD constraint of $\tau$. For each $K$, the lowest $K$ scores minimize predicted mean risk; therefore scanning sorted prefix means and retaining the largest feasible prefix is exact for this count objective. The empty portfolio is feasible in the linear formulation; its mean PD is undefined. This is an expected-risk constraint, not a guarantee of realized risk or a chance constraint.

Stress: $p_i^{(s)}=\min(1,s p_i)$, with $s=1,1.1,1.2$. Multipliers are hypothetical, not estimated macroeconomic forecasts or statistically calibrated safety factors. With the tested limits, selected prefixes were reported at the stated expected risk threshold except where the full population qualified. A positive monotone uplift generally preserves rank (clipping may induce ties).

### 5.2 All models at 10% risk appetite

| Model | Stress | Loans | Approval (%) | Stressed PD (%) | Original PD (%) | Observed PD (%) | Capital ($M) | Breach? |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Contract | 1.0 | 226477 | 80.0199 | 10 | 10.0000 | 11.6820 | 2967.6494 | Yes |
| Hybrid | 1.0 | 218972 | 77.3682 | 10 | 10.0000 | 11.3384 | 2874.7141 | Yes |
| Logit | 1.0 | 215164 | 76.0227 | 10 | 10.0000 | 11.9258 | 2855.6006 | Yes |
| LC | 1.0 | 209632 | 74.0681 | 10 | 10.0000 | 11.1443 | 2725.4548 | Yes |
| Independent | 1.0 | 206720 | 73.0392 | 10 | 10.0000 | 11.3453 | 2725.6718 | Yes |
| Contract | 1.1 | 203252 | 71.8139 | 10 | 9.0909 | 10.6119 | 2708.0843 | Yes |
| Hybrid | 1.1 | 194427 | 68.6958 | 10 | 9.0909 | 10.3067 | 2594.9172 | Yes |
| Logit | 1.1 | 183439 | 64.8135 | 10 | 9.0909 | 10.7992 | 2473.0264 | Yes |
| LC | 1.1 | 181301 | 64.0581 | 10 | 9.0909 | 9.9420 | 2390.8760 | No |
| Independent | 1.1 | 179314 | 63.3560 | 10 | 9.0909 | 10.2842 | 2399.6905 | Yes |
| Contract | 1.2 | 182580 | 64.5100 | 10 | 8.3333 | 9.7617 | 2472.2281 | No |
| Hybrid | 1.2 | 172386 | 60.9082 | 10 | 8.3333 | 9.4370 | 2338.8674 | No |
| LC | 1.2 | 156058 | 55.1391 | 10 | 8.3333 | 8.8820 | 2094.3875 | No |
| Logit | 1.2 | 155627 | 54.9868 | 10 | 8.3333 | 9.7997 | 2133.9036 | No |
| Independent | 1.2 | 155286 | 54.8663 | 10 | 8.3333 | 9.4175 | 2107.5080 | No |

All five breach without stress; only LC avoids breach at 1.1; all five avoid breach at 1.2. Contract at 1.2 retains 26,522 more loans and $377.8406M more original principal than LC. However, observed risk is 9.7617% versus 8.8820%; this is a comparison under a common ceiling, not identical realized risk. Calibration differences may explain part of the volume gap. Relative to its own unstressed scenario, Contract gives up 43,897 loans and $495.4213M capital, or 15.5099 percentage points of retention.

### 5.3 Contract model across all risk-appetite scenarios

| Appetite (%) | Stress | Loans | Approval (%) | Stressed PD (%) | Original PD (%) | Observed PD (%) | Capital ($M) | Breach? |
|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 5 | 1.0 | 82830 | 29.2659 | 5.0000 | 5.0000 | 5.7769 | 1242.7791 | Yes |
| 7.5 | 1.0 | 158714 | 56.0775 | 7.5000 | 7.5000 | 8.8177 | 2191.6694 | Yes |
| 10 | 1.0 | 226477 | 80.0199 | 10.0000 | 10.0000 | 11.6820 | 2967.6494 | Yes |
| 12.5 | 1.0 | 276704 | 97.7663 | 12.5000 | 12.5000 | 14.3948 | 3549.7926 | Yes |
| 15 | 1.0 | 283026 | 100 | 13.0093 | 13.0093 | 14.8863 | 3624.3008 | No |
| 5 | 1.1 | 68981 | 24.3727 | 5.0000 | 4.5454 | 5.1449 | 1057.5055 | Yes |
| 7.5 | 1.1 | 138404 | 48.9015 | 7.5000 | 6.8182 | 8.0113 | 1943.6942 | Yes |
| 10 | 1.1 | 203252 | 71.8139 | 10.0000 | 9.0909 | 10.6119 | 2708.0843 | Yes |
| 12.5 | 1.1 | 256926 | 90.7782 | 12.5000 | 11.3636 | 13.2030 | 3311.6107 | Yes |
| 15 | 1.1 | 283026 | 100 | 14.3103 | 13.0093 | 14.8863 | 3624.3008 | No |
| 5 | 1.2 | 57423 | 20.2889 | 5.0000 | 4.1666 | 4.6723 | 896.6218 | No |
| 7.5 | 1.2 | 121157 | 42.8077 | 7.5000 | 6.2500 | 7.3021 | 1729.3188 | No |
| 10 | 1.2 | 182580 | 64.5100 | 10.0000 | 8.3333 | 9.7617 | 2472.2281 | No |
| 12.5 | 1.2 | 236420 | 83.5330 | 12.5000 | 10.4166 | 12.1631 | 3077.4218 | No |
| 15 | 1.2 | 276704 | 97.7663 | 15.0000 | 12.5000 | 14.3948 | 3549.7926 | No |

The 20% uplift avoids all five observed breaches for Contract in this vintage. It should not be selected using these outcomes and then described as independently validated. Additional model vintages and stress calibration would be needed for prospective use. Full 75-row appetite output was not supplied; the tables above preserve all supplied rows (with overlap).

## 6. Paired statistical comparison (Cell 36)

For LC selection $a_i^{LC}$ and challenger selection $a_i^C$ at the same quota, define $d_i=y_i(a_i^{LC}-a_i^C)\in\{-1,0,1\}$. The observed improvement is $\Delta D=\sum_i d_i=n_+-n_-$. Positive values mean fewer selected defaults under the challenger. The null is equal marginal probability of selecting a default under the two policies, under an independent paired-observation model.

The notebook used a two-sided exact binomial test on $n_+$ successes in $n_++n_-$ discordant default-selection observations, with null probability 0.5. A paired bootstrap generated 10,000 multinomial draws with size $N$ and probabilities $(n_-/N,n_0/N,n_+/N)$, obtaining percentile intervals for the difference. This reproduces a row bootstrap of fixed per-row contributions; it does not rerank the loans or refit models. Holm adjustment covered the 20 tests (four challengers by five retention levels). Reported intervals are pointwise, not simultaneous or Holm-adjusted. P-values displayed as zero are rounded, not exactly zero.

| Challenger | Retention (%) | LC defaults | Challenger defaults | Net fewer defaults | Relative reduction (%) | 95% CI | Removed | Introduced | Decisions differ | Raw p | Holm p |
|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|
| Logit | 50 | 11683 | 13223 | -1540 | -13.18155 | [-1751,-1330] | 4865 | 6405 | 79586 | <0.00001 | <0.00001 |
| Independent | 50 | 11683 | 12564 | -881 | -7.54087 | [-1077,-683.975] | 4810 | 5691 | 76562 | <0.00001 | <0.00001 |
| Hybrid | 50 | 11683 | 11682 | 1 | 0.00856 | [-154,154.025] | 3097 | 3096 | 45762 | 1 | 1 |
| Contract | 50 | 11683 | 11543 | 140 | 1.19832 | [-3,282] | 2650 | 2510 | 38108 | 0.05297 | 0.15892 |
| Logit | 70 | 21096 | 22359 | -1263 | -5.98692 | [-1491,-1034.975] | 6373 | 7636 | 73712 | <0.00001 | <0.00001 |
| Independent | 70 | 21096 | 21780 | -684 | -3.24232 | [-915,-454.975] | 6420 | 7104 | 72026 | <0.00001 | <0.00001 |
| Hybrid | 70 | 21096 | 20708 | 388 | 1.83921 | [210,570] | 4467 | 4079 | 45742 | 0.00003 | 0.00028 |
| Contract | 70 | 21096 | 20600 | 496 | 2.35116 | [318,674] | 4288 | 3792 | 43366 | <0.00001 | <0.00001 |
| Logit | 80 | 27008 | 27916 | -908 | -3.36197 | [-1139,-684] | 6251 | 7159 | 60920 | <0.00001 | <0.00001 |
| Independent | 80 | 27008 | 27447 | -439 | -1.62544 | [-666,-214] | 6389 | 6828 | 60216 | 0.00014 | 0.00125 |
| Hybrid | 80 | 27008 | 26473 | 535 | 1.98089 | [344,723] | 4900 | 4365 | 42328 | <0.00001 | <0.00001 |
| Contract | 80 | 27008 | 26441 | 567 | 2.09938 | [381,752] | 4753 | 4186 | 40748 | <0.00001 | <0.00001 |
| Logit | 90 | 33560 | 34192 | -632 | -1.88319 | [-829,-437] | 4612 | 5244 | 37290 | <0.00001 | <0.00001 |
| Independent | 90 | 33560 | 33936 | -376 | -1.12038 | [-570,-177] | 4708 | 5084 | 37146 | 0.00015 | 0.00125 |
| Hybrid | 90 | 33560 | 33290 | 270 | 0.80453 | [98,436.025] | 3907 | 3637 | 28080 | 0.00195 | 0.01367 |
| Contract | 90 | 33560 | 33322 | 238 | 0.70918 | [73,404] | 3705 | 3467 | 26968 | 0.00513 | 0.03078 |
| Logit | 95 | 37537 | 37892 | -355 | -0.94573 | [-512,-201] | 2999 | 3354 | 21742 | 0.00001 | 0.00010 |
| Independent | 95 | 37537 | 37666 | -129 | -0.34366 | [-286,30] | 3146 | 3275 | 21770 | 0.11017 | 0.22035 |
| Hybrid | 95 | 37537 | 37352 | 185 | 0.49285 | [42,322] | 2773 | 2588 | 17674 | 0.01196 | 0.04785 |
| Contract | 95 | 37537 | 37338 | 199 | 0.53014 | [57,338] | 2671 | 2472 | 16936 | 0.00576 | 0.03078 |

At 80% retention, Contract removes 4,753 defaults selected by LC and introduces 4,186 others, net 567. The selection decisions differ on 40,748 loans (20,374 replacements in each direction). Hybrid improves by 535 defaults. Both reject the paired null after Holm adjustment at this operating point. At 50%, neither hybrid's improvement is significant. Independent is significantly worse than LC at 50–90%, but not at 95% after adjustment. Logit is worse at all five tested points.

These tests are conditional approximations. Fixed quota selection induces dependence between decisions; the resampling does not re-estimate quantile cutoffs or model parameters, handle repeated borrowers, or represent common macroeconomic shocks. The intervals and p-values should not be interpreted as unconditional evidence of future policy effects. No direct test comparing Contract to Hybrid was performed.

## 7. Synthesis and interpretation

| Research question | Answer within the experiment |
|---|---|
| Does risk-based selection lower default rates? | Yes, in these historical portfolios; reducing loan volume itself contributes. |
| Does improved ranking matter at equal volume? | Yes, hybrid scores improve on LC at most evaluated points, with conditional paired evidence at four tested quotas. |
| Does minimizing default count minimize dollar exposure? | No; fixed-capital objectives yield different loan-size composition and exposure. |
| Can a model retain the same capital with less defaulted principal? | Hybrid scores did so at every nontrivial evaluated capital target. |
| Does better discrimination guarantee compliance with a risk ceiling? | No; all unstressed scores underestimated the realized 10% risk ceiling. |
| Can a stress buffer help? | In this vintage, yes, with material reductions in lending activity. |
| Does the safest portfolio maximize profit? | Unanswered; RQ4 will examine this. |

## 8. Limitations and safeguards

1. **Selection bias:** Only historically originated, mature 36-month loans are included. The experiment is a retrospective second-stage screen, not an approval policy across the full applicant pool. Rejected applicants have no observed repayment outcomes here.
2. **Temporal validity:** Scores were trained on earlier origination cohorts, but the historical availability of fully matured labels was not enforced. 2015 was previously used for descriptive exploration and observed model comparisons. It is not a pristine prospective deployment test.
3. **Batch selection:** Quotas and capital targets are relative to a known 2015 batch; real-time origination requires a threshold or rolling allocation mechanism and appropriate monitoring. Stress scenarios and operating points are not independently optimized and validated.
4. **Calibration:** The model estimates lifetime 36-month default probability, not annual regulatory PD. The portfolio-wide and selected-segment bias materially affects absolute risk and profit estimates.
5. **Optimization:** Fixed-count and mean predicted PD count problems are exact under their assumptions; whole-loan capital solutions are greedy approximations to the integer problem. No concentration limits, diversification, correlated default constraints or uncertainty-aware capital requirements were included.
6. **Financial measurement:** Defaulted original principal is not outstanding exposure at default, LGD, net credit loss, NPV or revenue. The $6.48M and $36.40M figures must not be reported as realized savings.
7. **Inference:** Paired intervals are approximate and conditional; Holm correction covers only the specified 20 tests. Capital and stress comparisons are descriptive, not independently significance-tested.
8. **Decision timing:** Hybrid/Contract use assigned terms and underwriting outputs, so changing pricing or lending terms would require additional modelling and cannot be justified from fixed-contract PDs alone.
9. **Fairness and feasibility:** No protected-group fairness, legal compliance, customer acceptance, funding availability or market feedback analysis was performed.
10. **Reproducibility:** Full fixed-volume output was supplied; only the 80% capital table, capital-weighted frontier and selected risk-appetite tables were supplied for later cells. Missing combinations are not fabricated. Models and policy outputs have not been independently rerun for this report.

## 9. Handoff to RQ4 — Profit maximization

RQ4 will adopt the perspective of an investor/lender funding the loans, rather than assuming that Lending Club platform fees are equivalent to investor profit. With conditional discounted net profits $G_i$ (nondefault) and $B_i$ (default), the expected loan profit is

$$E[\Pi_i]=(1-p_i)G_i+p_i B_i.$$

Without constraints, select positive expected-profit loans. Under a capital ceiling $C$:

$$\max_{a\in\{0,1\}^N}\sum_i a_i E[\Pi_i]\quad\text{s.t.}\quad \sum_i a_i L_i\le C.$$

A fractional-knapsack ranking uses expected profit per dollar of capital for positive-profit loans; indivisible loans and other constraints require an approximation or exact integer method. This is distinct from RQ3's minimum-deployment constraint. Estimate conditional cash-flow quantities from training data with explicit assumptions; test-loan realized outcomes are evaluation data only. Account for contractual rates, amortization, partial principal recovery, timing of repayments and default, funding/discount rates and operating costs without double counting. If timing or costs are unavailable, label any proxy and use scenarios. Preserve frozen PD scores and compare accept-all, LC, fixed-risk, and profit-based selection policies at comparable volume or capital constraints. Predefine sensitivity scenarios and avoid claiming independent policy validation after selecting on 2015 outcomes.

**Status:** RQ3 completed. RQ4 pending. No RQ4 experiment results are assumed.

## Appendix A — Complete fixed-volume notebook table

The following is the supplied Cell 32 output, with its numeric values preserved. An index column is added to the header to match the notebook's row numbering.

| Row | Model | Approval (%) | Approved | Rejected | Expected defaults | Actual defaults | Predicted PD (%) | Observed PD (%) | Relative rate reduction (%) | Historical defaults excluded | Share of defaults excluded (%) | Good loans excluded | Capital deployed ($M) | Capital retained (%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0     | Lending Club Sub-grade               | 10.0           | 28302          | 254724            | 1081.320        | 996              | 3.821           | 3.519                      | 76.360                       | 41136                          | 97.636              | 213588                | 408.290              | 11.265  |
| 1     | Lending Club Sub-grade               | 20.0           | 56605          | 226421            | 2901.127        | 2770             | 5.125           | 4.894                      | 67.127                       | 39362                          | 93.425              | 187059                | 820.419              | 22.637  |
| 2     | Lending Club Sub-grade               | 30.0           | 84907          | 198119            | 5190.404        | 5142             | 6.113           | 6.056                      | 59.318                       | 36990                          | 87.795              | 161129                | 1206.588             | 33.292  |
| 3     | Lending Club Sub-grade               | 40.0           | 113210         | 169816            | 7899.368        | 8155             | 6.978           | 7.203                      | 51.610                       | 33977                          | 80.644              | 135839                | 1569.842             | 43.314  |
| 4     | Lending Club Sub-grade               | 50.0           | 141513         | 141513            | 11089.583       | 11683            | 7.836           | 8.256                      | 44.541                       | 30449                          | 72.270              | 111064                | 1920.620             | 52.993  |
| 5     | Lending Club Sub-grade               | 60.0           | 169815         | 113211            | 14879.879       | 16117            | 8.762           | 9.491                      | 36.244                       | 26015                          | 61.746              | 87196                 | 2255.811             | 62.241  |
| 6     | Lending Club Sub-grade               | 70.0           | 198118         | 84908             | 19007.224       | 21096            | 9.594           | 10.648                     | 28.470                       | 21036                          | 49.929              | 63872                 | 2586.019             | 71.352  |
| 7     | Lending Club Sub-grade               | 80.0           | 226420         | 56606             | 23891.016       | 27008            | 10.552          | 11.928                     | 19.871                       | 15124                          | 35.897              | 41482                 | 2924.714             | 80.697  |
| 8     | Lending Club Sub-grade               | 90.0           | 254723         | 28303             | 29245.349       | 33560            | 11.481          | 13.175                     | 11.495                       | 8572                           | 20.346              | 19731                 | 3268.983             | 90.196  |
| 9     | Lending Club Sub-grade               | 95.0           | 268874         | 14152             | 32143.575       | 37537            | 11.955          | 13.961                     | 6.217                        | 4595                           | 10.906              | 9557                  | 3448.784             | 95.157  |
| 10    | Lending Club Sub-grade               | 100.0          | 283026         | 0                 | 35435.651       | 42132            | 12.520          | 14.886                     | 0.000                        | 0                              | 0.000               | 0                     | 3624.301             | 100.000 |
| 11    | Linear Logistic                      | 10.0           | 28302          | 254724            | 1157.420        | 1202             | 4.090           | 4.247                      | 71.470                       | 40930                          | 97.147              | 213794                | 443.106              | 12.226  |
| 12    | Linear Logistic                      | 20.0           | 56605          | 226421            | 3030.028        | 3429             | 5.353           | 6.058                      | 59.306                       | 38703                          | 91.861              | 187718                | 851.717              | 23.500  |
| 13    | Linear Logistic                      | 30.0           | 84907          | 198119            | 5368.918        | 6174             | 6.323           | 7.271                      | 51.153                       | 35958                          | 85.346              | 162161                | 1235.758             | 34.096  |
| 14    | Linear Logistic                      | 40.0           | 113210         | 169816            | 8113.243        | 9472             | 7.167           | 8.367                      | 43.795                       | 32660                          | 77.518              | 137156                | 1604.000             | 44.257  |
| 15    | Linear Logistic                      | 50.0           | 141513         | 141513            | 11251.988       | 13223            | 7.951           | 9.344                      | 37.231                       | 28909                          | 68.615              | 112604                | 1958.943             | 54.050  |
| 16    | Linear Logistic                      | 60.0           | 169815         | 113211            | 14803.438       | 17503            | 8.717           | 10.307                     | 30.761                       | 24629                          | 58.457              | 88582                 | 2307.034             | 63.655  |
| 17    | Linear Logistic                      | 70.0           | 198118         | 84908             | 18826.468       | 22359            | 9.503           | 11.286                     | 24.187                       | 19773                          | 46.931              | 65135                 | 2652.031             | 73.174  |
| 18    | Linear Logistic                      | 80.0           | 226420         | 56606             | 23424.282       | 27916            | 10.346          | 12.329                     | 17.177                       | 14216                          | 33.742              | 42390                 | 2990.189             | 82.504  |
| 19    | Linear Logistic                      | 90.0           | 254723         | 28303             | 28829.235       | 34192            | 11.318          | 13.423                     | 9.828                        | 7940                           | 18.846              | 20363                 | 3319.589             | 91.593  |
| 20    | Linear Logistic                      | 95.0           | 268874         | 14152             | 32032.600       | 37892            | 11.914          | 14.093                     | 5.330                        | 4240                           | 10.064              | 9912                  | 3478.942             | 95.989  |
| 21    | Linear Logistic                      | 100.0          | 283026         | 0                 | 36175.207       | 42132            | 12.782          | 14.886                     | 0.000                        | 0                              | 0.000               | 0                     | 3624.301             | 100.000 |
| 22    | Independent LightGBM — Calibrated    | 10.0           | 28302          | 254724            | 1112.880        | 1069             | 3.932           | 3.777                      | 74.627                       | 41063                          | 97.463              | 213661                | 416.909              | 11.503  |
| 23    | Independent LightGBM — Calibrated    | 20.0           | 56605          | 226421            | 2915.622        | 3045             | 5.151           | 5.379                      | 63.863                       | 39087                          | 92.773              | 187334                | 822.220              | 22.686  |
| 24    | Independent LightGBM — Calibrated    | 30.0           | 84907          | 198119            | 5210.028        | 5619             | 6.136           | 6.618                      | 55.544                       | 36513                          | 86.663              | 161606                | 1208.002             | 33.331  |
| 25    | Independent LightGBM — Calibrated    | 40.0           | 113210         | 169816            | 7964.535        | 8802             | 7.035           | 7.775                      | 47.771                       | 33330                          | 79.109              | 136486                | 1578.780             | 43.561  |
| 26    | Independent LightGBM — Calibrated    | 50.0           | 141513         | 141513            | 11189.566       | 12564            | 7.907           | 8.878                      | 40.359                       | 29568                          | 70.179              | 111945                | 1937.564             | 53.460  |
| 27    | Independent LightGBM — Calibrated    | 60.0           | 169815         | 113211            | 14924.126       | 16874            | 8.788           | 9.937                      | 33.249                       | 25258                          | 59.950              | 87953                 | 2284.488             | 63.033  |
| 28    | Independent LightGBM — Calibrated    | 70.0           | 198118         | 84908             | 19232.448       | 21780            | 9.708           | 10.993                     | 26.150                       | 20352                          | 48.305              | 64556                 | 2624.238             | 72.407  |
| 29    | Independent LightGBM — Calibrated    | 80.0           | 226420         | 56606             | 24234.868       | 27447            | 10.704          | 12.122                     | 18.568                       | 14685                          | 34.855              | 41921                 | 2958.034             | 81.617  |
| 30    | Independent LightGBM — Calibrated    | 90.0           | 254723         | 28303             | 30171.061       | 33936            | 11.845          | 13.323                     | 10.503                       | 8196                           | 19.453              | 20107                 | 3289.600             | 90.765  |
| 31    | Independent LightGBM — Calibrated    | 95.0           | 268874         | 14152             | 33675.904       | 37666            | 12.525          | 14.009                     | 5.895                        | 4466                           | 10.600              | 9686                  | 3456.196             | 95.362  |
| 32    | Independent LightGBM — Calibrated    | 100.0          | 283026         | 0                 | 38040.044       | 42132            | 13.440          | 14.886                     | 0.000                        | 0                              | 0.000               | 0                     | 3624.301             | 100.000 |
| 33    | Independent + Sub-grade — Calibrated | 10.0           | 28302          | 254724            | 973.068         | 865              | 3.438           | 3.056                      | 79.469                       | 41267                          | 97.947              | 213457                | 445.699              | 12.298  |
| 34    | Independent + Sub-grade — Calibrated | 20.0           | 56605          | 226421            | 2583.393        | 2582             | 4.564           | 4.561                      | 69.358                       | 39550                          | 93.872              | 186871                | 863.470              | 23.824  |
| 35    | Independent + Sub-grade — Calibrated | 30.0           | 84907          | 198119            | 4693.163        | 4958             | 5.527           | 5.839                      | 60.774                       | 37174                          | 88.232              | 160945                | 1254.908             | 34.625  |
| 36    | Independent + Sub-grade — Calibrated | 40.0           | 113210         | 169816            | 7280.319        | 8013             | 6.431           | 7.078                      | 52.453                       | 34119                          | 80.981              | 135697                | 1621.734             | 44.746  |
| 37    | Independent + Sub-grade — Calibrated | 50.0           | 141513         | 141513            | 10369.580       | 11682            | 7.328           | 8.255                      | 44.546                       | 30450                          | 72.273              | 111063                | 1970.645             | 54.373  |
| 38    | Independent + Sub-grade — Calibrated | 60.0           | 169815         | 113211            | 14005.617       | 15856            | 8.248           | 9.337                      | 37.276                       | 26276                          | 62.366              | 86935                 | 2308.466             | 63.694  |
| 39    | Independent + Sub-grade — Calibrated | 70.0           | 198118         | 84908             | 18271.462       | 20708            | 9.223           | 10.452                     | 29.785                       | 21424                          | 50.850              | 63484                 | 2637.526             | 72.773  |
| 40    | Independent + Sub-grade — Calibrated | 80.0           | 226420         | 56606             | 23309.428       | 26473            | 10.295          | 11.692                     | 21.458                       | 15659                          | 37.167              | 40947                 | 2959.371             | 81.654  |
| 41    | Independent + Sub-grade — Calibrated | 90.0           | 254723         | 28303             | 29410.885       | 33290            | 11.546          | 13.069                     | 12.207                       | 8842                           | 20.986              | 19461                 | 3284.395             | 90.621  |
| 42    | Independent + Sub-grade — Calibrated | 95.0           | 268874         | 14152             | 33068.107       | 37352            | 12.299          | 13.892                     | 6.679                        | 4780                           | 11.345              | 9372                  | 3453.132             | 95.277  |
| 43    | Independent + Sub-grade — Calibrated | 100.0          | 283026         | 0                 | 37630.032       | 42132            | 13.296          | 14.886                     | 0.000                        | 0                              | 0.000               | 0                     | 3624.301             | 100.000 |
| 44    | Contract-Aware LightGBM — Calibrated | 10.0           | 28302          | 254724            | 907.828         | 917              | 3.208           | 3.240                      | 78.235                       | 41215                          | 97.824              | 213509                | 457.043              | 12.611  |
| 45    | Contract-Aware LightGBM — Calibrated | 20.0           | 56605          | 226421            | 2343.416        | 2615             | 4.140           | 4.620                      | 68.966                       | 39517                          | 93.793              | 186904                | 885.050              | 24.420  |
| 46    | Contract-Aware LightGBM — Calibrated | 30.0           | 84907          | 198119            | 4303.021        | 4976             | 5.068           | 5.861                      | 60.631                       | 37156                          | 88.189              | 160963                | 1270.149             | 35.045  |
| 47    | Contract-Aware LightGBM — Calibrated | 40.0           | 113210         | 169816            | 6781.580        | 7881             | 5.990           | 6.961                      | 53.236                       | 34251                          | 81.295              | 135565                | 1630.682             | 44.993  |
| 48    | Contract-Aware LightGBM — Calibrated | 50.0           | 141513         | 141513            | 9794.871        | 11543            | 6.922           | 8.157                      | 45.206                       | 30589                          | 72.603              | 110924                | 1982.109             | 54.689  |
| 49    | Contract-Aware LightGBM — Calibrated | 60.0           | 169815         | 113211            | 13386.432       | 15697            | 7.883           | 9.244                      | 37.905                       | 26435                          | 62.743              | 86776                 | 2324.302             | 64.131  |
| 50    | Contract-Aware LightGBM — Calibrated | 70.0           | 198118         | 84908             | 17630.545       | 20600            | 8.899           | 10.398                     | 30.151                       | 21532                          | 51.106              | 63376                 | 2649.659             | 73.108  |
| 51    | Contract-Aware LightGBM — Calibrated | 80.0           | 226420         | 56606             | 22636.708       | 26441            | 9.998           | 11.678                     | 21.553                       | 15691                          | 37.242              | 40915                 | 2967.010             | 81.864  |
| 52    | Contract-Aware LightGBM — Calibrated | 90.0           | 254723         | 28303             | 28667.018       | 33322            | 11.254          | 13.082                     | 12.123                       | 8810                           | 20.910              | 19493                 | 3286.116             | 90.669  |
| 53    | Contract-Aware LightGBM — Calibrated | 95.0           | 268874         | 14152             | 32284.211       | 37338            | 12.007          | 13.887                     | 6.714                        | 4794                           | 11.379              | 9358                  | 3453.783             | 95.295  |
| 54    | Contract-Aware LightGBM — Calibrated | 100.0          | 283026         | 0                 | 36819.795       | 42132            | 13.009          | 14.886                     | 0.000                        | 0                              | 0.000               | 0                     | 3624.301             | 100.000 |
