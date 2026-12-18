# Lending Club — RQ4: Expected Profit Maximization and Robust Capital Allocation

**Checkpoint:** Cells 37–48 completed; final RQ4 report.  
**Previous report:** `lending_club_rq3_final.md`.  
**Evidence:** User-provided Kaggle outputs, including final sensitivity tables. No notebook experiments were independently rerun. All dollar amounts are USD; M denotes millions. Reported NPVs are reconstructed approximations, not audited investor profits.  
**Scope:** Historically funded, mature 36-month loans; no inference of rejected-applicant profitability.

## 1. Executive summary

RQ4 connects the default predictions developed in RQ2 and the portfolio optimization framework of RQ3 to financial economics. It estimates conditional discounted payoffs, constructs borrower-specific break-even default probabilities, and compares risk-based and profit-based lending under volume, capital and risk constraints.

- Accounting reconciliation confirms that total payments include recoveries but do not deduct collection recovery fees.
- Historical training defaults show a mean remaining-principal exposure ratio of 58.64%, mean LGD proxy of 89.59%, and mean net principal loss/original principal of 52.87%.
- At a 5% annual discount rate, 1% upfront expense and six-month recovery delay, the 2015 accept-all portfolio produces approximate NPV of −$7.9343M on $3.6243B funded principal.
- The positive-expected-profit policy retains 203,617 loans and improves approximate NPV to +$7.8781M, an improvement of $15.8124M against accept-all. Its expected profit of $73.1952M is substantially too optimistic.
- The $65.3171M forecast gap in that selected portfolio decomposes into $33.9797M PD/outcome error and $31.3375M conditional payoff error. Neither component alone explains the discrepancy.
- At identical loan volume, the contract-aware PD ranking produces $14.8204M approximate NPV, exceeding unstressed profit selection by $6.9423M. At scarce capital or low retention, profit-based rankings can instead perform better.
- A 20% relative PD uplift improves the original profit policy to $13.9285M approximate NPV. The highest observed joint-policy NPV is $14.9704M, but that policy breaches its realized 10% risk appetite. The highest observed compliant joint policy produces $14.4752M at a 50% capital budget and 12.5% risk appetite.
- Both risk-based and profit-based policies improve upon accept-all in all 12 financial scenarios. Neither dominates the other; each has positive approximate NPV in seven scenarios. In adverse scenarios, reducing losses does not mean generating profit.

The main conclusion is that optimizing an estimated objective is not equivalent to optimizing the true economic objective. Probability calibration, conditional payoff estimation, financial assumptions and constraints materially affect decisions.

## 2. Research question, data and notation

**RQ4:** Can expected-profit-based selection improve the economics of lending relative to historical sub-grade ranking, PD minimization and retaining all historical loans?

| Population | Years | Loans | Defaults | Default rate (%) | Issued principal ($M) | Funded principal ($M) | Total payments ($M) |
|---|---|---:|---:|---:|---:|---:|---:|
| Training | 2007–2013 | 175426 | 22157 | 12.6304 | 2080.5039 | 2076.3980 | 2293.8239 |
| Validation | 2014 | 162570 | 22315 | 13.7264 | 2046.0408 | 2046.0408 | 2230.0974 |
| Test | 2015 | 283026 | 42132 | 14.8863 | 3624.3008 | 3624.3008 | 3861.7339 |

The analysis uses 621,022 resolved 36-month loans. Payoffs are estimated using historical training observations unless explicitly identified as a recency experiment. The main profit PD is calibrated Independent + Sub-grade LightGBM (2015 AUC 0.68434, mean PD 13.29561%); risk minimization uses calibrated Contract-Aware LightGBM (AUC 0.68564, mean PD 13.00933%). Hence comparisons between those policies change both ranking objective and PD model; they do not isolate a pure objective effect. The Lending Club benchmark is training-estimated sub-grade PD, not its actual deployed decision rule.

Let $F_i$ be funded principal, $p_i$ estimated lifetime default probability, $y_i$ realized binary default, $G_i$ and $B_i$ estimated discounted net payoff conditional on non-default and default before upfront cost, $C_i$ upfront cost, and $a_i$ a binary selection indicator. $K$ denotes a loan count and $H$ a capital budget, avoiding confusion with default payoff $B_i$.

The economic perspective is a hypothetical whole-loan funder. Platform revenue, individual investor fees, tax, regulatory capital and actual financing arrangements are not observed. Initial capital is funded principal rather than issued amount.

## 3. Financial audit (Cell 37)

All 16 required columns were available: `loan_amnt`, `funded_amnt`, `int_rate`, `installment`, `term_months`, `total_pymnt`, `total_rec_prncp`, `total_rec_int`, `total_rec_late_fee`, `recoveries`, `collection_recovery_fee`, `out_prncp`, `last_pymnt_d`, `issue_date`, `issue_year`, `default`.

| Variable | Missing | Negative | Zero | Mean | Median | P01 | P99 | Maximum |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| loan_amnt | 0 | 0 | 0 | 12480.7905 | 10000 | 1500 | 35000 | 35000 |
| funded_amnt | 0 | 0 | 0 | 12474.1789 | 10000 | 1500 | 35000 | 35000 |
| int_rate | 0 | 0 | 0 | 12.0177 | 11.99 | 5.32 | 21.99 | 28.99 |
| installment | 0 | 0 | 0 | 413.5060 | 342.28 | 51.6021 | 1207.13 | 1445.46 |
| total_pymnt | 0 | 0 | 110 | 13502.9922 | 11313.4539 | 1196.3505 | 41637.1997 | 51912.5192 |
| total_rec_prncp | 0 | 0 | 513 | 11492.1194 | 10000 | 641.0542 | 35000 | 35000 |
| total_rec_int | 0 | 0 | 499 | 1883.5352 | 1468.34 | 76.5342 | 7898.38 | 16602.70 |
| total_rec_late_fee | 0 | 3 | 598358 | 1.2111 | 0 | 0 | 34.42 | 1098.36 |
| recoveries | 0 | 0 | 552830 | 126.1264 | 0 | 0 | 2728.4618 | 34294.10 |
| collection_recovery_fee | 0 | 0 | 558333 | 20.3642 | 0 | 0 | 470.5442 | 7002.19 |
| out_prncp | 0 | 0 | 621022 | 0 | 0 | 0 | 0 | 0 |

All mature resolved loans have zero remaining recorded outstanding principal at snapshot. This does not mean default exposure was zero at charge-off. There are 873 loans with issued/funded differences above one cent; aggregate difference $4,105,925, maximum absolute difference $21,025. The reported 2014 and 2015 aggregate funded and issued amounts agree.

## 4. Accounting and undiscounted economics (Cell 38)

Payment identity tested:

$$TP_i=PR_i+IR_i+LF_i+REC_i.$$

| Reconstruction | Mean difference ($) | Median difference ($) | MAE ($) | P99 absolute error ($) | Within $1 (%) | Within $10 (%) |
|---|---:|---:|---:|---:|---:|---:|
| Without recoveries | 126.1264 | 0 | 126.1278 | 2728.4618 | 89.2976 | 89.8139 |
| Including recoveries | 0 | 0 | 0.0015 | 0.0049 | 100 | 100 |
| Including recoveries less collection fees | 20.3642 | 0 | 20.3657 | 470.5442 | 89.9743 | 91.0082 |

Gross cash surplus is $TP_i-F_i$; net cash surplus after recorded collection fees is $TP_i-F_i-CRF_i$. Recoveries must not be added to total payments again. This accounting identity supports deducting collection fees once under our assumed whole-loan economic perspective.

| Period | Outcome | Loans | Mean funded ($) | Mean interest ($) | Mean principal received ($) | Mean recoveries ($) | Mean gross surplus ($) | Median gross surplus ($) | Total gross surplus ($M) | Capital-weighted gross return (%) | Negative gross surplus (%) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Training | Good | 153269 | 11887.8712 | 2024.8289 | 11887.8711 | 0 | 2025.4150 | 1626.530 | 310.4333 | 17.0377 | 0 |
| Training | Default | 22157 | 11479.7073 | 1725.9657 | 4785.8423 | 767.1283 | -4197.6527 | -3143.810 | -93.0074 | -36.5659 | 86.7672 |
| Validation | Good | 140255 | 12656.5185 | 1976.6731 | 12656.5184 | 0 | 1977.2829 | 1547.160 | 277.3238 | 15.6226 | 0 |
| Validation | Default | 22315 | 12139.8499 | 1794.8534 | 5210.4255 | 951.6786 | -4179.5739 | -3105.810 | -93.2672 | -34.4285 | 86.9639 |
| Test | Good | 240894 | 12868.0657 | 1800.4232 | 12868.0657 | 0 | 1801.4272 | 1385.474 | 433.9530 | 13.9992 | 0 |
| Test | Default | 42132 | 12448.0436 | 1664.5186 | 5162.9765 | 951.6115 | -4664.3858 | -3396.670 | -196.5199 | -37.4708 | 89.0463 |

Aggregate gross surplus declines as a percentage of funded capital: approximately 10.47%, 9.00%, and 6.55% for training, validation and test. These are lifetime, undiscounted returns, not annualized yields. About 10.95% of test defaults have nonnegative gross cash surplus before collection fees and other costs. Default status is therefore not equivalent to economic loss.

## 5. Exposure and loss severity (Cell 39)

For defaulted loans, define the proxies:

$$\widehat{EAD}_i=F_i-PR_i,\quad NR_i=REC_i-CRF_i,$$
$$\widehat{Loss}_i=\widehat{EAD}_i-NR_i,\quad \widehat{LGD}_i=\widehat{Loss}_i/\widehat{EAD}_i.$$

These are snapshot-based approximations, not balances observed on an exact default date. Recovery receipts may include nonprincipal amounts. Negative proxy losses are retained for cash-flow accounting, not assumed to be conventional negative credit losses.

| Diagnostic | Count |
|---|---:|
| Negative EAD proxy | 0 |
| Near-zero EAD proxy | 2 |
| Negative net recoveries | 0 |
| Negative net principal loss | 50 |
| LGD below zero | 50 |
| LGD above one | 0 |
| EAD/original principal above one | 0 |

Training defaults (22,157):

| Measure | Mean | SD | Min | P01 | P05 | P25 | Median | P75 | P95 | P99 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| EAD ($) | 6693.8650 | 5284.8604 | 2.19 | 343.4768 | 931.4540 | 2881.44 | 5365.87 | 8907.34 | 17315.3960 | 25432.7536 | 35000 |
| Net recoveries ($) | 679.8386 | 1129.4972 | 0 | 0 | 0.02 | 7.64 | 344.6430 | 885.1788 | 2464.7977 | 5002.4268 | 28169.1620 |
| Net loss ($) | 6014.0264 | 4849.1617 | -6350.40 | 241.2635 | 760.4526 | 2540.2724 | 4747.5754 | 8083.45 | 15665.2092 | 23200.3112 | 35000 |
| EAD/F | .5864 | .2461 | .0004 | .0629 | .1395 | .4030 | .6142 | .7902 | .9360 | .9803 | 1 |
| LGD | .8959 | .1259 | -.4009 | .2627 | .6896 | .8583 | .9025 | .9981 | 1 | 1 | 1 |
| Recovery/EAD | .1041 | .1259 | 0 | 0 | 0 | .0019 | .0975 | .1417 | .3104 | .7373 | 1.4009 |
| Loss/F | .5287 | .2402 | -.2540 | .0341 | .1148 | .3443 | .5469 | .7233 | .8960 | .9554 | 1 |

A $10,000 illustrative loan conditional on default has mean-ratio loss of approximately $5,287 when using the direct joint loss ratio. Multiplying the separate mean exposure and LGD ratios gives approximately $5,254; their difference reflects covariance and rounding. In general:

$$EL_i=p_i E[EAD_i LGD_i\mid D_i=1,X_i].$$

A fixed 60% LGD applied to outstanding exposure is not equivalent to a 60% loss applied to original principal. The final profit model uses joint conditional cash payoffs instead of independently multiplying mean EAD and LGD.

### Vintage severity

| Year | Defaults | Funded ($M) | EAD ($M) | Net recovery ($M) | Net loss ($M) | EAD/F (%) | EAD-weighted LGD (%) | Loss/F (%) | With recoveries (%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2007 | 158 | 1.4288 | .9046 | .0734 | .8312 | 63.3111 | 91.8844 | 58.1731 | 99.3671 |
| 2008 | 496 | 4.7080 | 3.0904 | .1767 | 2.9137 | 65.6416 | 94.2824 | 61.8885 | 96.9758 |
| 2009 | 723 | 7.6003 | 4.9970 | .3463 | 4.6507 | 65.7480 | 93.0698 | 61.1915 | 98.6169 |
| 2010 | 1000 | 9.4180 | 5.7998 | .4303 | 5.3695 | 61.5820 | 92.5813 | 57.0134 | 99.7000 |
| 2011 | 1499 | 12.6644 | 7.3466 | .5327 | 6.8139 | 58.0102 | 92.7489 | 53.8039 | 98.7992 |
| 2012 | 5903 | 68.2822 | 39.9937 | 3.6447 | 36.3490 | 58.5712 | 90.8867 | 53.2335 | 98.1874 |
| 2013 | 12378 | 150.2542 | 86.1838 | 9.8591 | 76.3248 | 57.3587 | 88.5604 | 50.7971 | 92.3655 |
| 2014 | 22315 | 270.9008 | 154.6301 | 17.6878 | 136.9423 | 57.0800 | 88.5612 | 50.5507 | 75.3619 |
| 2015 | 42132 | 524.4610 | 306.9344 | 32.9296 | 274.0048 | 58.5238 | 89.2714 | 52.2450 | 71.9572 |

Recovery frequency falls in recent vintages; incomplete recovery follow-up is a plausible explanation, not a verified deterioration in collection efficiency.

## 6. Discounted cash-flow reconstruction (Cell 40)

Base assumptions: effective annual discount rate 5%, upfront expense 1% of funded principal, six-month recovery delay after last recorded payment, no additional servicing charges. These are modelling assumptions rather than verified institutional costs.

For elapsed payment duration $n_i$ months, ordinary receipts $Q_i=PR_i+IR_i+LF_i$, and monthly discount $d=(1+0.05)^{1/12}-1$:

$$PV_i^{ordinary}=\frac{Q_i}{n_i}\frac{1-(1+d)^{-n_i}}{d},$$
$$PV_i^{recovery}=\frac{NR_i}{(1+d)^{n_i+6}},$$
$$\widetilde\Pi_i=PV_i^{ordinary}+PV_i^{recovery}-F_i-0.01F_i.$$

This assumes uniform ordinary receipts over the recorded payment interval. A conventional scheduled installment is $F_i r_m/[1-(1+r_m)^{-T}]$, but the dataset does not provide actual monthly receipts. Discounting represents the assumed opportunity cost of capital; no separate identical funding charge is subtracted.

Payment duration diagnostics: 489 missing dates, zero negative durations, 49,389 durations above 36 months; 620,533 observed durations with mean 24.600692, SD 11.102301, min 0, P01 1, P05 5, median 27, P95/P99 37, max 70. The implementation fills missing and clips zero duration to one month, leaving longer durations intact. The terminal-timing sensitivity below does not separately test these missing-date or long-duration choices; they remain limitations.

| Period | Outcome | Loans | Mean months | Funded ($M) | Net surplus ($M) | Approx NPV ($M) | Mean NPV ($) | Median NPV ($) | NPV/F (%) | Negative NPV (%) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Training | All | 175426 | 25.4394 | 2076.3980 | 215.4919 | 70.2999 | 400.7384 | 722.9903 | 3.3857 | 13.2603 |
| Training | Good | 153269 | 26.6736 | 1822.0421 | 310.4333 | 175.4702 | 1144.8512 | 854.7101 | 9.6304 | 1.6918 |
| Training | Default | 22157 | 16.9018 | 254.3559 | -94.9415 | -105.1703 | -4746.5926 | -3590.3823 | -41.3477 | 93.2843 |
| Validation | All | 162570 | 24.1883 | 2046.0408 | 180.5077 | 43.7837 | 269.3221 | 648.4913 | 2.1399 | 14.0364 |
| Validation | Good | 140255 | 25.2778 | 1775.1400 | 277.3238 | 151.6802 | 1081.4604 | 775.4605 | 8.5447 | 1.3982 |
| Validation | Default | 22315 | 17.3407 | 270.9008 | -96.8161 | -107.8965 | -4835.1572 | -3644.5285 | -39.8288 | 93.4708 |
| Test | All | 283026 | 24.2795 | 3624.3008 | 230.2694 | -7.9343 | -28.0338 | 484.4031 | -.2189 | 17.2539 |
| Test | Good | 240894 | 25.5634 | 3099.8398 | 433.9530 | 216.2378 | 897.6469 | 600.7567 | 6.9758 | 3.6016 |
| Test | Default | 42132 | 16.9389 | 524.4610 | -203.6836 | -224.1721 | -5320.7077 | -3941.5421 | -42.7433 | 95.3124 |

Under this valuation, 3.60% of fully repaid test loans have negative approximate NPV, and 4.69% of defaulted test loans have nonnegative NPV. Neither repayment nor default is a sufficient profitability label.

## 7. Conditional payoff estimation (Cell 41)

Estimate the ratio of approximate NPV before upfront cost to funded amount separately for good and defaulted loans. Segment by contractual rate (<8, 8–12, 12–16, 16–20, 20–24, 24%+) and funded amount (0–5k, 5–10k, 10–15k, 15–20k, 20–25k, 25–40k, 40k+). Fit on 2007–2013 outcomes only. The observed training table contains 72 segment/outcome combinations; the full table was truncated in the supplied output.

For segment $j$ and outcome $y$:

$$\widehat m_{jy}=\frac{n_{jy}\bar m_{jy}+100\bar m_y}{n_{jy}+100}.$$

Unseen combinations use the outcome-specific global mean. This is heuristic shrinkage, not a fitted hierarchical Bayesian model. The global loan-weighted payoff ratios before upfront expense are 0.10654 for non-defaults and −0.41014 for defaults. Segment estimates are then multiplied by funded principal to produce $G_i$ and $B_i$.

Selected visible examples:

| Rate band | Amount band | Outcome | n | Raw mean | Shrunk mean |
|---|---|---:|---:|---:|---:|
| <8% | <5k | Good | 3446 | .0316 | .0337 |
| <8% | <5k | Default | 239 | -.4544 | -.4414 |
| <8% | 5–10k | Good | 8010 | .0336 | .0345 |
| <8% | 5–10k | Default | 469 | -.4610 | -.4521 |
| <8% | 10–15k | Good | 6270 | .0337 | .0349 |
| 24%+ | 15–20k | Default | 10 | -.3493 | -.4046 |
| 24%+ | 20–25k | Good | 23 | .2290 | .1294 |
| 24%+ | 20–25k | Default | 5 | -.4791 | -.4134 |
| 24%+ | 25–40k | Good | 41 | .2735 | .1551 |
| 24%+ | 25–40k | Default | 18 | -.4556 | -.4171 |

Sparse high-rate cells are heavily shrunk and may distort the break-even thresholds. Across all 621,022 loans, good payoff ratios average .1008 (range .0337–.2179), bad payoff ratios average −.4143 (range −.4521 to −.3771), mean G $1,233.24, mean B −$5,097.71.

## 8. Expected profit and break-even PD (Cell 42)

$$EP_i=(1-p_i)G_i+p_iB_i-C_i,\qquad ER_i=EP_i/F_i.$$

For $G_i>B_i$:

$$p_i^*=\frac{G_i-C_i}{G_i-B_i},\qquad EP_i>0\iff p_i<p_i^*.$$

All test loans have G>B and break-even PD within [0,1]. No clipping was needed. The unconstrained risk-neutral additive optimum selects every loan with positive EP, assuming no interactions, capital constraint or alternative costs beyond those included.

| Test statistic | Mean | SD | Min | P01 | P05 | P25 | Median | P75 | P95 | P99 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| PD | .1330 | .0758 | .0093 | .0222 | .0354 | .0746 | .1185 | .1777 | .2792 | .3495 | .6194 |
| G ($) | 1174.8290 | 1014.6107 | 33.6951 | 122.4562 | 207.0001 | 489.8249 | 863.5943 | 1476.7459 | 3246.1985 | 5235.9037 | 7261.5991 |
| B ($) | -5248.9214 | 3201.4382 | -15004.1794 | -13877.9971 | -12003.3435 | -7009.3369 | -4327.9126 | -2890.5027 | -1324.6585 | -666.3059 | -398.3935 |
| EP ($) | 205.7167 | 444.5373 | -4538.6222 | -691.8563 | -314.4922 | -19.0745 | 122.6956 | 346.3868 | 985.7735 | 1950.7793 | 4096.0295 |
| ER | .0137 | .0273 | -.1915 | -.0591 | -.0311 | -.0023 | .0135 | .0307 | .0585 | .0802 | .1431 |
| Break-even PD | .1591 | .0734 | .0499 | .0499 | .0504 | .1279 | .1431 | .2101 | .2867 | .2967 | .3334 |
| PD safety margin | .0262 | .0514 | -.3585 | -.1115 | -.0608 | -.0046 | .0273 | .0602 | .1073 | .1428 | .2281 |
| Approx NPV ($) | -28.0338 | 3091.3292 | -35350 | -14167.3299 | -5873.2691 | 143.0079 | 484.4031 | 1026.1648 | 2619.4811 | 4618.7653 | 12843.9578 |

| Rate band | Loans | Mean PD (%) | Mean break-even PD (%) | Mean expected return (%) | Positive-profit retention (%) |
|---|---:|---:|---:|---:|---:|
| <8% | 67998 | 5.8049 | 5.9063 | .0395 | 57.5885 |
| 8–12% | 95929 | 11.0334 | 13.8872 | 1.3837 | 78.1651 |
| 12–16% | 85923 | 17.5622 | 21.0996 | 1.8950 | 74.9089 |
| 16–20% | 30309 | 23.6847 | 28.6325 | 2.8222 | 76.8848 |
| 20–24% | 2249 | 28.0494 | 32.4998 | 2.7419 | 74.8333 |
| 24%+ | 618 | 32.2266 | 25.2257 | -3.8853 | 20.2265 |

The expected-return scatter has downward linear bands because within each segment, $ER_i=(g_j-c)-(g_j-b_j)p_i$. The slope is negative and the intercept varies with estimated contractual payoffs. These bands are a consequence of the estimator, not independent evidence of a causal interest-rate effect. The 24%+ segment is particularly sparse and heavily shrunk.

| Policy | Loans | Retention (%) | Funded ($M) | Expected profit ($M) | Approx NPV ($M) | Observed default (%) |
|---|---:|---:|---:|---:|---:|---:|
| Accept all | 283026 | 100 | 3624.3008 | 58.2232 | -7.9343 | 14.8863 |
| Positive expected profit | 203617 | 71.9429 | 2770.4836 | 73.1952 | 7.8781 | 13.8427 |

The approximate improvement is $15.8124M, but the model overestimates selected-portfolio NPV by $65.3171M. Holding unused capital has zero incremental NPV by assumption; these are not actual savings.

## 9. Forecast error decomposition (Cell 43)

Define outcome-conditioned estimated profit $EP_i^{y}=(1-y_i)G_i+y_i B_i-C_i$. The exact accounting decomposition is:

$$EP_i-\widetilde\Pi_i=(y_i-p_i)(G_i-B_i)+(EP_i^y-\widetilde\Pi_i).$$

The first term reflects default outcomes relative to predicted probabilities, weighted by payoff spread. The second reflects error in conditional payoff estimation relative to reconstructed NPV. These are not causal decompositions; the first also contains realized outcome noise and the second includes valuation approximation error.

| Portfolio | EP ($M) | Outcome-conditioned ($M) | Approx NPV ($M) | PD/outcome error ($M) | Payoff error ($M) | Total error ($M) | PD share (%) | Payoff share (%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 58.2232 | 23.0782 | -7.9343 | 35.1449 | 31.0125 | 66.1575 | 53.1232 | 46.8768 |
| Positive EP | 73.1952 | 39.2155 | 7.8781 | 33.9797 | 31.3375 | 65.3171 | 52.0226 | 47.9774 |

| Rate band | Outcome | Loans | Estimated return (%) | Approx realized return (%) | Overestimation (pp) |
|---|---:|---:|---:|---:|---:|
| <8% | 0 | 64360 | 2.9904 | 2.2201 | .7704 |
| <8% | 1 | 3638 | -43.6902 | -41.4404 | -2.2498 |
| 8–12% | 0 | 84470 | 6.8138 | 6.1395 | .6742 |
| 8–12% | 1 | 11459 | -41.4687 | -41.2494 | -.2193 |
| 12–16% | 0 | 68761 | 11.3965 | 10.5101 | .8865 |
| 12–16% | 1 | 17162 | -41.6791 | -42.6509 | .9718 |
| 16–20% | 0 | 21574 | 16.3798 | 15.1099 | 1.2699 |
| 16–20% | 1 | 8735 | -40.3490 | -44.9404 | 4.5914 |
| 20–24% | 0 | 1395 | 19.4014 | 19.8164 | -.4149 |
| 20–24% | 1 | 854 | -40.8222 | -45.6095 | 4.7873 |
| 24%+ | 0 | 334 | 13.8593 | 24.9001 | -11.0409 |
| 24%+ | 1 | 284 | -42.2247 | -49.2067 | 6.9820 |

In the 16–24% rate bands the fitted default payoff understates reconstructed loss severity by roughly 4.6–4.8 percentage points. This creates potentially optimistic incentives for selecting higher-rate borrowers.

## 10. Fixed-volume policy comparison (Cell 44)

At fixed loan count K, ranking by descending EP is exact for the additive estimated objective. Lowest PD optimizes expected default count for its own score; descending ER is an alternative capital-efficiency ranking, not the exact fixed-count profit optimum. Ties are broken using seeded random values independent of outcomes.

| Policy | Loans | Capital ($M) | Defaults | Default (%) | EP ($M) | Approx NPV ($M) | Expected return (%) | Approx return (%) | Improvement vs all ($M) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Risk minimization | 203617 | 2712.5010 | 21629 | 10.6224 | 55.4417 | 14.8204 | 2.0439 | .5464 | 22.7547 |
| Expected profit | 203617 | 2770.4836 | 28186 | 13.8427 | 73.1952 | 7.8781 | 2.6420 | .2844 | 15.8124 |
| Expected return | 203617 | 2770.4836 | 28186 | 13.8427 | 73.1952 | 7.8781 | 2.6420 | .2844 | 15.8124 |
| LC sub-grade | 203617 | 2653.2230 | 22186 | 10.8959 | 39.4566 | 7.0490 | 1.4871 | .2657 | 14.9833 |

EP and ER select the same positive-profit set at this particular count because F>0. At other counts, rankings differ. Risk minimization has $6.9423M higher reconstructed NPV than profit ranking despite $17.7535M lower estimated EP. Capital differs at equal count; this motivates equal-budget analysis.

### Realized NPV frontier ($M)

| Retention (%) | EP | ER | LC | Risk |
|---:|---:|---:|---:|---:|
| 10 | 6.9791 | 5.0694 | -1.3855 | 1.5893 |
| 20 | 8.4756 | 7.9076 | -.5986 | 3.1489 |
| 30 | 9.4616 | 10.4401 | .3254 | 5.5058 |
| 40 | 10.1033 | 10.9520 | 2.1347 | 8.9696 |
| 50 | 9.3127 | 10.5514 | 5.4734 | 11.4223 |
| 60 | 8.9812 | 10.1931 | 6.4674 | 14.0744 |
| 70 | 8.1173 | 8.2430 | 7.0228 | 14.8588 |
| 71.9429 | 7.8781 | 7.8781 | 7.0490 | 14.8204 |
| 80 | 6.3058 | 5.7094 | 6.1348 | 12.3234 |
| 90 | 3.5533 | 1.5973 | 3.0985 | 6.5434 |
| 100 | -7.9343 | -7.9343 | -7.9343 | -7.9343 |

Profit rankings dominate risk ranking at 10–40% retention, whereas risk ranking dominates at 50–90%. Best observed grid values: EP $10.1033M at 40%, ER $10.9520M at 40%, LC $7.0490M at 71.94%, risk $14.8588M at 70%. These are retrospective maxima, not validated thresholds. Integer rounding of retention counts is omitted from display.

## 11. Capital-constrained optimization (Cell 45)

$$\max_{a_i\in\{0,1\}}\sum_i a_i EP_i\quad\text{s.t.}\quad\sum_i a_i F_i\le H.$$

This is a 0–1 knapsack. Fractional relaxation ranks by EP/F; the implementation greedily takes full loans and fills residual capital with fitting candidates. Profit policies exclude nonpositive EP; risk policies can fill their budget even with negative EP. Therefore a common budget does not always mean equal deployed capital. No exact integer optimality certificate was computed.

| Budget | Policy | Deployed ($M) | Utilization (%) | Loans | Default (%) | EP ($M) | Approx NPV ($M) | Approx return (%) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 60% | Risk | 2174.5801 | 100 | 157300 | 8.7597 | 41.9298 | 13.1010 | .6025 |
| 60% | ER | 2174.5800 | 100 | 156523 | 14.3717 | 69.8907 | 10.1963 | .4689 |
| 60% | EP | 2174.5802 | 100 | 134287 | 14.2061 | 68.4838 | 9.4320 | .4337 |
| 60% | LC | 2174.5800 | 100 | 162851 | 9.1298 | 24.9109 | 7.0349 | .3235 |
| 80% | LC | 2899.4396 | 100 | 224295 | 11.8286 | 44.0317 | 6.2972 | .2172 |
| 80% | Risk | 2899.4406 | 100 | 220271 | 11.3733 | 59.1739 | 13.3253 | .4596 |
| 80% | EP | 2770.4836 | 95.5523 | 203617 | 13.8427 | 73.1952 | 7.8781 | .2844 |
| 80% | ER | 2770.4836 | 95.5523 | 203617 | 13.8427 | 73.1952 | 7.8781 | .2844 |

At 60%, ER improves estimated profit over EP ranking by $1.4069M, consistent with fractional-knapsack intuition, but risk ranking wins on reconstructed NPV. At 80%, profit policies leave $128.9571M unused.

| Capital budget (%) | EP NPV ($M) | ER NPV ($M) | LC NPV ($M) | Risk NPV ($M) |
|---:|---:|---:|---:|---:|
| 10 | 4.3863 | 4.9262 | -1.5663 | 1.3123 |
| 20 | 7.0627 | 7.4425 | -1.0828 | 2.7086 |
| 30 | 7.9817 | 9.6471 | .4510 | 4.3902 |
| 40 | 9.3165 | 10.4207 | 1.5307 | 7.3085 |
| 50 | 9.9653 | 10.8441 | 4.1443 | 10.2184 |
| 60 | 9.4320 | 10.1963 | 7.0349 | 13.1010 |
| 70 | 8.9076 | 9.3744 | 7.0042 | 14.7252 |
| 80 | 7.8781 | 7.8781 | 6.2972 | 13.3253 |
| 90 | 7.8781 | 7.8781 | 3.2560 | 7.2869 |
| 100 | 7.8781 | 7.8781 | -7.9343 | -7.9343 |

## 12. Payoff recency and PD stress (Cell 46)

Use identical segmentation and shrinkage with three estimation windows. Stress is a deterministic scenario $p_i^{stress}=\min(1,sp_i)$, not a fitted confidence bound or a stochastic macroeconomic forecast. The 2012–2014 window includes lifetime outcomes not necessarily available before 2015 origination; it is only a retrospective recency diagnostic. The same issue affects strict historical availability of earlier windows and PD calibration.

| Window | Stress | All EP ($M) | Loans | Retention (%) | Capital ($M) | Selected EP ($M) | Approx NPV ($M) | Default (%) | Approx return (%) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2007–2013 | 1.0 | 58.2232 | 203617 | 71.9429 | 2770.4836 | 73.1952 | 7.8781 | 13.8427 | .2844 |
| 2007–2013 | 1.1 | 34.4191 | 178922 | 63.2175 | 2480.1187 | 58.6495 | 11.0452 | 13.2762 | .4454 |
| 2007–2013 | 1.2 | 10.6150 | 154339 | 54.5317 | 2184.3045 | 46.5210 | 13.9285 | 12.5736 | .6377 |
| 2012–2013 | 1.0 | 65.1810 | 212578 | 75.1090 | 2864.2664 | 77.9803 | 7.0405 | 13.8457 | .2458 |
| 2012–2013 | 1.1 | 41.9540 | 188508 | 66.6045 | 2586.1759 | 63.1399 | 10.6569 | 13.2859 | .4121 |
| 2012–2013 | 1.2 | 18.7269 | 164414 | 58.0915 | 2299.6060 | 50.6378 | 13.1634 | 12.6449 | .5724 |
| 2012–2014 | 1.0 | 58.9988 | 210426 | 74.3486 | 2805.3820 | 72.0826 | 7.5431 | 13.8804 | .2689 |
| 2012–2014 | 1.1 | 36.0425 | 185779 | 65.6403 | 2511.5570 | 57.7180 | 10.8200 | 13.3244 | .4308 |
| 2012–2014 | 1.2 | 13.0861 | 161236 | 56.9686 | 2209.8445 | 45.7228 | 13.4735 | 12.7050 | .6097 |

More recent payoff windows do not outperform the original in these tested scenarios. Stress improves reconstructed NPV in every window. Original 20% stress raises NPV by $6.0504M (76.80% relative to unstressed selected NPV), while reducing deployed capital by $586.1791M. This is not proof that 20% is optimal out of sample.

## 13. Joint risk–profit optimization (Cell 47)

$$\max_{a_i\in\{0,1\}}\sum_i a_i EP_i^{stress},\quad \sum_i a_i F_i\le H,\quad \sum_i a_i(p_i^{stress}-\tau)\le0.$$

For nonempty portfolios the last constraint is equivalent to mean stressed PD <= risk appetite. The Lagrangian is:

$$\mathcal L=\sum_i a_i[EP_i^{stress}-\lambda F_i-\mu(p_i^{stress}-\tau)]+\lambda H.$$

Implementation ranks by $(EP_i^{stress}-\mu(p_i^{stress}-\tau))/F_i$, scans loans in order, and admits only positive EP loans that maintain both constraints at every step. Penalties {0,500,1000,2500,5000,10000,20000} are compared by estimated stressed EP, not realized outcomes. Stress multiplier 1.2 and original payoff window are fixed.

This heuristic is feasible but not globally optimal: loans skipped early are not reconsidered, and excluding negative EP loans may prevent beneficial combinations that create risk capacity. The penalties are not estimated optimal shadow prices. Observed risk can exceed forecast constraints even with a feasible solution.

| Budget (%) | Appetite (%) | Penalty | Loans | Retention (%) | Capital ($M) | Utilization (%) | Stressed PD (%) | Observed PD (%) | EP ($M) | Approx NPV ($M) | Return (%) | Breach |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
|30|7.5|5000|62544|22.0983|1087.2902|100|7.4999|7.5051|29.0800|11.3460|1.0435|Yes|
|30|10|2500|68778|24.3009|1087.2898|100|9.1784|9.7299|34.0100|12.2979|1.1311|No|
|30|12.5|1000|73815|26.0806|1087.2901|100|10.9089|11.7131|36.0112|12.9463|1.1907|No|
|30|15|0|75558|26.6965|1087.2894|99.9999|12.6613|13.6915|36.6255|12.2584|1.1274|No|
|50|7.5|10000|69805|24.6638|1271.9494|70.1901|7.5000|7.3949|31.0465|12.7632|1.0034|No|
|50|10|2500|113530|40.1129|1811.1243|99.9434|10.0000|10.3664|43.0292|14.9704|.8266|Yes|
|50|12.5|1000|122247|43.1929|1812.1500|100|10.8794|11.3058|44.6251|14.4752|.7988|No|
|50|15|0|126113|44.5588|1812.1497|100|12.2751|12.7854|45.3352|13.8237|.7628|No|
|70|7.5|10000|69805|24.6638|1271.9494|50.1358|7.5000|7.3949|31.0465|12.7632|1.0034|No|
|70|10|2500|113530|40.1129|1811.1243|71.3881|10.0000|10.3664|43.0292|14.9704|.8266|Yes|
|70|12.5|5000|154339|54.5317|2184.3045|86.0976|12.2790|12.5736|46.5210|13.9285|.6377|Yes|
|70|15|2500|154339|54.5317|2184.3045|86.0976|12.2790|12.5736|46.5210|13.9285|.6377|No|
|90|7.5|10000|69805|24.6638|1271.9494|38.9945|7.5000|7.3949|31.0465|12.7632|1.0034|No|
|90|10|2500|113530|40.1129|1811.1243|55.5241|10.0000|10.3664|43.0292|14.9704|.8266|Yes|
|90|12.5|5000|154339|54.5317|2184.3045|66.9648|12.2790|12.5736|46.5210|13.9285|.6377|Yes|
|90|15|2500|154339|54.5317|2184.3045|66.9648|12.2790|12.5736|46.5210|13.9285|.6377|No|

Six of 16 scenarios breach realized risk limits (including a very small 0.0051 pp breach at 30% capital/7.5% appetite). Several scenarios select identical portfolios, so these are not independent tests. The highest NPV ($14.9704M, improvement $22.9047M vs all) breaches 10% risk appetite. The highest compliant NPV is $14.4752M (improvement $22.4095M) at 50% capital and 12.5% risk appetite. For a strict 10% appetite, the evaluated 30% capital scenario is compliant with $12.2979M NPV. Different appetites should not be treated as interchangeable constraints.

## 14. Financial sensitivity (Cell 48)

Recalculate both historical conditional payoff estimates and test NPV under each economic scenario; use the same original training window. Test selection uses scenario EP>0, with a same-count contract-aware risk benchmark. PD stress changes the decision rule, not realized cash flows. Terminal timing places all ordinary receipts at last payment month; it is a deliberately conservative timing approximation for positive receipts, not a realistic cash-flow reconstruction.

| Scenario | Annual discount (%) | Upfront cost (%) | Recovery delay (months) | Timing | PD multiplier |
|---|---:|---:|---:|---|---:|
| Base | 5 | 1 | 6 | Uniform | 1 |
| Funding 3% | 3 | 1 | 6 | Uniform | 1 |
| Funding 7% | 7 | 1 | 6 | Uniform | 1 |
| Funding 9% | 9 | 1 | 6 | Uniform | 1 |
| No origination cost | 5 | 0 | 6 | Uniform | 1 |
| Origination cost 2% | 5 | 2 | 6 | Uniform | 1 |
| Immediate recovery proxy | 5 | 1 | 0 | Uniform | 1 |
| Recovery delay 12 months | 5 | 1 | 12 | Uniform | 1 |
| Terminal timing | 5 | 1 | 6 | Terminal | 1 |
| PD stress 10% | 5 | 1 | 6 | Uniform | 1.1 |
| PD stress 20% | 5 | 1 | 6 | Uniform | 1.2 |
| Combined adverse | 7 | 2 | 12 | Uniform | 1.2 |

| Scenario | Accept-all NPV ($M) | Profit NPV ($M) | Risk NPV ($M) | Profit improvement ($M) | Risk improvement ($M) |
|---|---:|---:|---:|---:|---:|
| Base | -7.9343 | 7.8781 | 14.8204 | 15.8124 | 22.7547 |
| Combined adverse | -118.9449 | -6.4796 | -14.8279 | 112.4653 | 104.1170 |
| Funding 3% | 69.7008 | 73.1442 | 76.8507 | 3.4434 | 7.1500 |
| Funding 7% | -81.7238 | -18.6038 | -24.2390 | 63.1200 | 57.4848 |
| Funding 9% | -151.9396 | -12.0394 | -20.8327 | 139.9003 | 131.1069 |
| Immediate recovery | -7.1850 | 8.2965 | 15.1749 | 15.4815 | 22.3600 |
| No origination cost | 28.3087 | 36.1441 | 41.2958 | 7.8354 | 12.9871 |
| Origination cost 2% | -44.1773 | -11.8349 | -8.6352 | 32.3424 | 35.5421 |
| PD stress 10% | -7.9343 | 11.0452 | 14.9503 | 18.9795 | 22.8846 |
| PD stress 20% | -7.9343 | 13.9285 | 12.9469 | 21.8628 | 20.8812 |
| Recovery delay 12 months | -8.6655 | 7.4679 | 14.4133 | 16.1334 | 23.0788 |
| Terminal timing | -184.9126 | -8.3568 | -14.6550 | 176.5557 | 170.2576 |

Both policies improve on accept-all in 12/12 scenarios, each produces positive reconstructed NPV in 7/12, and profit ranking beats risk ranking in 5/12. The cases are dependent sensitivity experiments, not independent replications.

Cost of capital is a central determinant: profit retention falls from 91.4146% at 3% discount to 71.9429% at 5%, 37.1983% at 7%, and 12.1893% at 9%. The selected portfolio changes at every rate, so the selected-portfolio NPV need not be monotonic even though discounting positive fixed receipts reduces their present value. Higher funding-cost scenarios favour higher contractual revenue; observed default rate of selected profit portfolios rises to 15.30% and 17.85% at 7% and 9%, respectively.

The combined adverse scenario illustrates downside mitigation rather than profit: profit selection retains 33,406 loans, deploys $470.6034M, has 15.0901% observed default and −$6.4796M approximate NPV. At identical count risk ranking has 3.5233% default, $538.6490M deployed and −$14.8279M NPV. Both are negative; no lending has zero incremental NPV under the assumed outside option. Likewise the terminal timing scenario produces large relative improvements but negative absolute NPV.

## 15. Final research conclusions and limitations

1. Default probability is not a sufficient statistic for economic profitability. Conditional revenue, severity, timing and costs matter.
2. The positive-EP rule is optimal only for the estimated additive unconstrained objective. It does not guarantee superior realized economic outcomes.
3. Under base assumptions, risk ranking performs better at moderate/high loan retention, while profit ranking is useful under scarce capital. This finding is conditional on the chosen models and historical portfolio.
4. Conservative PD stress improves selected NPV retrospectively, but risk constraints can still be breached.
5. Financial assumptions materially change both the selected set and the value of outcomes. No single policy dominates the evaluated scenarios.

Key limitations:
- Historically accepted population only; rejected outcomes unobserved; no reject inference or causal effect of changing approval or pricing.
- Historical lifetime labels and 2014 calibration outcomes were not necessarily available when 2015 loans were originated. Origination-year splits are retrospective, not strictly point-in-time deployment simulations.
- 2015 outcomes have already been inspected for model and policy interpretation; best grid points are exploratory and need a new independent vintage. No RQ4 profit confidence intervals or paired statistical tests were computed.
- Residual PD underestimation, conditional payoff drift, sparse segments and arbitrary shrinkage. Stress multipliers are hypothetical, not estimated uncertainty distributions.
- Exact cash-flow timing, prepayment dates, default dates, recovery dates, actual fees and funding costs are not fully observed. Uniform and terminal timings are approximations; missing/long durations were not separately stress-tested. Recovery censoring is possible.
- Approximate NPV sums across origination dates are sums of loan-level inception values, not a common calendar-date discounted portfolio wealth measure. Returns are lifetime NPV ratios, not annualized IRRs.
- Greedy constrained solutions lack exact optimality certificates; joint greedy selection can exclude useful combinations. Correlated defaults, concentration, regulatory capital, liquidity, cash recycling and funding term structure are not explicitly modelled.
- Risk and profit rankings use different PD models. Equal-count comparisons can deploy different capital; equal-budget comparisons can leave different unused capital. Neither identifies a pure causal effect of changing objectives.
- No direct investor-level profitability or institutional commercial savings are verified. All monetary improvements refer to reconstructed historical NPVs under specified scenarios.

## 16. Project closure and handoff

| Research question | Final answer |
|---|---|
| RQ1 | Historical acceptance associations and thresholds differ across underwriting regimes; recording differences and selection limit interpretation. |
| RQ2 | Independent ML improves on independent logistic regression but does not consistently beat sub-grade; hybrid models improve test AUC to 0.68564 vs 0.67844 benchmark. |
| RQ3 | At 80% equal loan count, hybrid contract-aware ranking selects 567 fewer historical defaults than sub-grade (approximate conditional paired CI 381–752); risk objective and capital constraints change allocation. |
| RQ4 | Conditional economic payoffs permit borrower-specific profitability thresholds. Estimated-profit optimization does not always beat PD ranking; robust and joint policies improve reconstructed NPV under evaluated assumptions. |

**Final checkpoint:** Cells 37–48 complete. No additional computation is assumed. This is the eighth and final RQ-specific Markdown document. A consolidated project report is a separate potential deliverable.

## Appendix A — Complete supplied Cell 48 sensitivity outputs

The following tables preserve the detailed user-provided scenario results. The original pasted tables included a blank trailing header for the row index; headers below have been normalized to match the actual columns. Values are supplied rounded results, not independently recomputed.

| Row | Scenario | Policy | Funding Rate (%) | Origination Cost (%) | Recovery Delay | PD Stress | Loans Approved | Approval Rate (%) | Capital Deployed ($M) | Expected Profit ($M) | Approx Realized NPV ($M) | Improvement vs Accept All ($M) | Realized Return (%) | Observed Default Rate (%) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0        | Base                     | Accept All        | 5.0                  | 1.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | 58.2232                  | -7.9343                        | 0.0000              | -0.2189                   | 14.8863 |
| 1        | Base                     | Expected Profit   | 5.0                  | 1.0            | 6         | 1.0            | 203617            | 71.9429               | 2770.4836            | 73.1952                  | 7.8781                         | 15.8124             | 0.2844                    | 13.8427 |
| 2        | Base                     | Risk Minimization | 5.0                  | 1.0            | 6         | 1.0            | 203617            | 71.9429               | 2712.5010            | 55.4417                  | 14.8204                        | 22.7547             | 0.5464                    | 10.6224 |
| 3        | Funding 3%               | Accept All        | 3.0                  | 1.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | 140.6651                 | 69.7008                        | 0.0000              | 1.9232                    | 14.8863 |
| 4        | Funding 3%               | Expected Profit   | 3.0                  | 1.0            | 6         | 1.0            | 258727            | 91.4146               | 3376.0414            | 145.0602                 | 73.1442                        | 3.4434              | 2.1666                    | 14.0816 |
| 5        | Funding 3%               | Risk Minimization | 3.0                  | 1.0            | 6         | 1.0            | 258727            | 91.4146               | 3332.8828            | 139.7277                 | 76.8507                        | 7.1500              | 2.3058                    | 13.3082 |
| 6        | Funding 7%               | Accept All        | 7.0                  | 1.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | -20.0855                 | -81.7238                       | 0.0000              | -2.2549                   | 14.8863 |
| 7        | Funding 7%               | Expected Profit   | 7.0                  | 1.0            | 6         | 1.0            | 105281            | 37.1983               | 1452.3473            | 26.2931                  | -18.6038                       | 63.1200             | -1.2809                   | 15.3000 |
| 8        | Funding 7%               | Risk Minimization | 7.0                  | 1.0            | 6         | 1.0            | 105281            | 37.1983               | 1531.8850            | -7.9585                  | -24.2390                       | 57.4848             | -1.5823                   | 6.6622  |
| 9        | Funding 9%               | Accept All        | 9.0                  | 1.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | -94.5551                 | -151.9396                      | 0.0000              | -4.1922                   | 14.8863 |
| 10       | Funding 9%               | Expected Profit   | 9.0                  | 1.0            | 6         | 1.0            | 34499             | 12.1893               | 471.3962             | 7.0336                   | -12.0394                       | 139.9003            | -2.5540                   | 17.8527 |
| 11       | Funding 9%               | Risk Minimization | 9.0                  | 1.0            | 6         | 1.0            | 34499             | 12.1893               | 555.7524             | -16.0560                 | -20.8327                       | 131.1069            | -3.7486                   | 3.5566  |
| 12       | No Origination Cost      | Accept All        | 5.0                  | 0.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | 94.4662                  | 28.3087                        | 0.0000              | 0.7811                    | 14.8863 |
| 13       | No Origination Cost      | Expected Profit   | 5.0                  | 0.0            | 6         | 1.0            | 236074            | 83.4107               | 3136.4680            | 102.8928                 | 36.1441                        | 7.8354              | 1.1524                    | 13.8499 |
| 14       | No Origination Cost      | Risk Minimization | 5.0                  | 0.0            | 6         | 1.0            | 236074            | 83.4107               | 3073.6317            | 92.5034                  | 41.2958                        | 12.9871             | 1.3436                    | 12.1466 |
| 15       | Origination Cost 2%      | Accept All        | 5.0                  | 2.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | 21.9802                  | -44.1773                       | 0.0000              | -1.2189                   | 14.8863 |
| 16       | Origination Cost 2%      | Expected Profit   | 5.0                  | 2.0            | 6         | 1.0            | 158651            | 56.0553               | 2203.0141            | 48.1511                  | -11.8349                       | 32.3424             | -0.5372                   | 14.3441 |
| 17       | Origination Cost 2%      | Risk Minimization | 5.0                  | 2.0            | 6         | 1.0            | 158651            | 56.0553               | 2190.8826            | 20.4491                  | -8.6352                        | 35.5421             | -0.3941                   | 8.8105  |
| 18       | Immediate Recovery Proxy | Accept All        | 5.0                  | 1.0            | 0         | 1.0            | 283026            | 100.0000              | 3624.3008            | 58.8182                  | -7.1850                        | 0.0000              | -0.1982                   | 14.8863 |
| 19       | Immediate Recovery Proxy | Expected Profit   | 5.0                  | 1.0            | 0         | 1.0            | 204171            | 72.1386               | 2777.1229            | 73.5965                  | 8.2965                         | 15.4815             | 0.2987                    | 13.8580 |
| 20       | Immediate Recovery Proxy | Risk Minimization | 5.0                  | 1.0            | 0         | 1.0            | 204171            | 72.1386               | 2718.5560            | 55.8719                  | 15.1749                        | 22.3600             | 0.5582                    | 10.6391 |
| 21       | Recovery Delay 12 Months | Accept All        | 5.0                  | 1.0            | 12        | 1.0            | 283026            | 100.0000              | 3624.3008            | 57.6425                  | -8.6655                        | 0.0000              | -0.2391                   | 14.8863 |
| 22       | Recovery Delay 12 Months | Expected Profit   | 5.0                  | 1.0            | 12        | 1.0            | 203009            | 71.7280               | 2762.8785            | 72.8053                  | 7.4679                         | 16.1334             | 0.2703                    | 13.8230 |
| 23       | Recovery Delay 12 Months | Risk Minimization | 5.0                  | 1.0            | 12        | 1.0            | 203009            | 71.7280               | 2705.4371            | 54.9861                  | 14.4133                        | 23.0788             | 0.5328                    | 10.6015 |
| 24       | Terminal Payment Timing  | Accept All        | 5.0                  | 1.0            | 6         | 1.0            | 283026            | 100.0000              | 3624.3008            | -130.8767                | -184.9126                      | 0.0000              | -5.1020                   | 14.8863 |
| 25       | Terminal Payment Timing  | Expected Profit   | 5.0                  | 1.0            | 6         | 1.0            | 19271             | 6.8089                | 266.5233             | 3.3120                   | -8.3568                        | 176.5557            | -3.1355                   | 18.4370 |
| 26       | Terminal Payment Timing  | Risk Minimization | 5.0                  | 1.0            | 6         | 1.0            | 19271             | 6.8089                | 311.5710             | -11.6421                 | -14.6550                       | 170.2576            | -4.7036                   | 2.6984  |
| 27       | PD Stress 10%            | Accept All        | 5.0                  | 1.0            | 6         | 1.1            | 283026            | 100.0000              | 3624.3008            | 34.4191                  | -7.9343                        | 0.0000              | -0.2189                   | 14.8863 |
| 28       | PD Stress 10%            | Expected Profit   | 5.0                  | 1.0            | 6         | 1.1            | 178922            | 63.2175               | 2480.1187            | 58.6495                  | 11.0452                        | 18.9795             | 0.4454                    | 13.2762 |
| 29       | PD Stress 10%            | Risk Minimization | 5.0                  | 1.0            | 6         | 1.1            | 178922            | 63.2175               | 2429.9544            | 38.7556                  | 14.9503                        | 22.8846             | 0.6152                    | 9.5897  |
| 30       | PD Stress 20%            | Accept All        | 5.0                  | 1.0            | 6         | 1.2            | 283026            | 100.0000              | 3624.3008            | 10.6150                  | -7.9343                        | 0.0000              | -0.2189                   | 14.8863 |
| 31       | PD Stress 20%            | Expected Profit   | 5.0                  | 1.0            | 6         | 1.2            | 154339            | 54.5317               | 2184.3045            | 46.5210                  | 13.9285                        | 21.8628             | 0.6377                    | 12.5736 |
| 32       | PD Stress 20%            | Risk Minimization | 5.0                  | 1.0            | 6         | 1.2            | 154339            | 54.5317               | 2138.6337            | 25.3027                  | 12.9469                        | 20.8812             | 0.6054                    | 8.6342  |
| 33       | Combined Adverse         | Accept All        | 7.0                  | 2.0            | 12        | 1.2            | 283026            | 100.0000              | 3624.3008            | -103.7295                | -118.9449                      | 0.0000              | -3.2819                   | 14.8863 |
| 34       | Combined Adverse         | Expected Profit   | 7.0                  | 2.0            | 12        | 1.2            | 33406             | 11.8032               | 470.6034             | 6.2964                   | -6.4796                        | 112.4653            | -1.3769                   | 15.0901 |
| 35       | Combined Adverse         | Risk Minimization | 7.0                  | 2.0            | 12        | 1.2            | 33406             | 11.8032               | 538.6490             | -11.5599                 | -14.8279                       | 104.1170            | -2.7528                   | 3.5233  |
