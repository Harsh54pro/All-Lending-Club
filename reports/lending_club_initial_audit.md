# Lending Club — Initial Data Audit and Default Outcomes

## Scope

Raw data understanding and sanity checks only. No rows or columns have been removed, imputed, encoded, winsorized or engineered.

## 1. Dataset overview

Source directory: `/kaggle/input/datasets/wordsforthewise/lending-club/`

- Accepted: `accepted_2007_to_2018Q4.csv.gz`
- Rejected: `rejected_2007_to_2018Q4.csv.gz`

| Metric | Accepted | Rejected |
|---|---:|---:|
| Rows | 2,260,701 | 27,648,741 |
| Columns | 151 | 9 |
| Share of combined records | 7.56% | 92.44% |
| Duplicate rows | 0 | 157,954 |
| Duplicate percentage | 0% | 0.57% |

The rejected dataset is approximately 12.23 times larger. The accepted share is a dataset-level proportion, not necessarily the historical approval rate.

## 2. Accepted dataset: structural findings

- Core loan fields contain 2,260,668 non-null observations, suggesting 33 non-loan or malformed rows. Inspect before removing them.
- An example non-numeric ID is `Total amount funded in policy code 2: 521953170`, suggesting embedded summary rows.
- `member_id` is entirely missing.
- `policy_code`, `hardship_type`, `deferral_term` and `hardship_length` each have only one observed non-null value. Missingness may still carry information.
- No exact duplicate rows or completely empty rows were reported.

## 3. Missingness

| Variable/group | Missing % | Possible interpretation |
|---|---:|---|
| member_id | 100 | Unavailable information |
| desc | 94.42 | Optional description |
| emp_title | 7.39 | Employment information unavailable |
| emp_length | 6.50 | Employment history unavailable |
| mths_since_last_delinq | 51.25 | Possibly no prior delinquency |
| mths_since_last_record | 84.11 | Possibly no relevant public record |
| mths_since_last_major_derog | 74.31 | Possibly no major derogatory event |
| annual_inc_joint, dti_joint | 94.66 | Joint application information |
| Secondary applicant fields | ~95.22 | No secondary applicant or unavailable data |
| open_acc_6m and related fields | ~38.31 | Potential historical reporting changes |
| tot_cur_bal and related fields | ~3.11 | Potential historical reporting changes |
| hardship_type | 99.52 | Event-dependent, post-origination information |

Identical missingness rates across groups suggest systematic missingness. These explanations are hypotheses, not verified mechanisms. Do not apply a blanket missingness threshold.

## 4. Numerical sanity checks

| Variable | Median | Minimum | Maximum |
|---|---:|---:|---:|
| Loan amount | $12,900 | $500 | $40,000 |
| Interest rate | 12.62% | 5.31% | 30.99% |
| Annual income | $65,000 | $0 | $110 million |
| DTI | 17.84% | -1% | 999% |
| FICO lower bound | 690 | 610 | 845 |
| FICO upper bound | 694 | 614 | 850 |
| Revolving balance | $11,324 | $0 | $2,904,836 |
| Revolving utilization | 50.30% | 0% | 892.30% |
| Installment utilization | 72% | 0% | 1,000% |
| Settlement percentage | 45% | 0.2% | 521.35% |

Income mean is $77,992 versus median $65,000, suggesting right-skewness. Negative DTI may be a sentinel value. Utilization above 100% can be possible, but extreme values require investigation. These are flags, not confirmed errors.

### Representative accepted borrower (marginal medians)

Loan amount $12,900; annual income $65,000; monthly installment $377.99; interest rate 12.62%; DTI 17.84%; approximate FICO midpoint 692; 11 open accounts; 22 total accounts; revolving balance $11,324; revolving utilization 50.30%; zero delinquencies in the previous two years. These medians do not necessarily describe one actual borrower.

## 5. Rejected dataset

| Column | Missing count | Missing % | Interpretation |
|---|---:|---:|---|
| Amount Requested | 0 | 0 | Requested principal |
| Application Date | 0 | 0 | Application date |
| Loan Title | 1,305 | <0.01 | Free-text title |
| Risk_Score | 18,497,630 | 66.90 | Credit risk score; definition requires verification |
| Debt-To-Income Ratio | 0 | 0 | Percentage stored as text |
| Zip Code | 293 | <0.01 | Masked ZIP code |
| State | 22 | <0.01 | Applicant state |
| Employment Length | 951,355 | 3.44 | Ordinal employment history |
| Policy Code | 918 | <0.01 | Policy classification |

There are 157,954 exact duplicate rows, but no unique application identifier. Identical recorded characteristics may belong to different applicants, so duplicates should not automatically be deleted. Investigate risk-score missingness by year and policy code.

## 6. Cross-dataset comparability

| Accepted | Rejected | Caveat |
|---|---|---|
| loan_amnt | Amount Requested | Verify definitions |
| issue_d | Application Date | Different events and date granularity |
| fico_range_low/high | Risk_Score | Score equivalence unverified |
| dti | Debt-To-Income Ratio | Different storage formats |
| emp_length | Employment Length | Verify categories |
| addr_state | State | Comparable geographic field |
| zip_code | Zip Code | Verify masking |
| title | Loan Title | Text standardization needed |
| policy_code | Policy Code | Verify policy definitions |

## 7. Defaulters and repayment outcomes

**Accepted does not mean successfully repaid. Rejected does not mean defaulted.** Accepted loans have repayment status information; rejected applications have no observed repayment outcome in these files.

The accepted dataset contains nine observed `loan_status` categories, with 2,260,668 non-null statuses and 1,076,751 `Fully Paid` records. The exact number of defaulters is not yet established.

| Potential status | Interpretation | Provisional classification |
|---|---|---|
| Fully Paid | Completely repaid | Non-default |
| Charged Off | Written off by lender | Default |
| Default | Recorded default | Default |
| Current | Ongoing repayment | Unresolved |
| In Grace Period | Temporarily overdue | Unresolved |
| Late (16-30 days) | Early delinquency | Unresolved |
| Late (31-120 days) | Serious delinquency | Depends on target definition |

This table is illustrative, not a verified list of all nine categories. Run the following notebook cell to establish the actual distribution:

```python
loan_status_summary = accepted['loan_status'].value_counts(dropna=False).to_frame('Count')
loan_status_summary['Percentage'] = (
    loan_status_summary['Count'] / len(accepted) * 100
).round(4)
display(loan_status_summary)
```

Additional outcome fields: `recoveries`, `collection_recovery_fee`, `total_rec_prncp`, `total_rec_int`, `out_prncp`, `total_pymnt`, `last_pymnt_d`, `debt_settlement_flag`. These describe repayment and financial consequences, not application-time predictors.

## 8. Leakage awareness

- Application-time candidates: `annual_inc`, `dti`, `emp_length`, original FICO scores, `home_ownership`.
- Decision/contract fields: `grade`, `sub_grade`, `int_rate`, `funded_amnt`, `installment`. Eligibility depends on prediction timing.
- Post-origination fields: payments, recoveries, outstanding principal, updated FICO, hardship and settlement information. These would leak future information into an origination-time default model.

## 9. Current state and next step

The initial audit identifies structural contamination, systematic missingness, numerical anomalies, duplicate ambiguity and information asymmetry. Next, inspect the actual loan-status distribution and suspicious records before defining the default target or making cleaning decisions. Active loans cannot automatically be labelled non-default; loan maturity and censoring must be considered.

Source: user-provided accepted/rejected column summaries and sanity-check outputs, and the subsequent discussion. Findings are based on summary statistics rather than independent inspection of the raw CSV files.
