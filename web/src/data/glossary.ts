export interface GlossaryEntry {
  term: string;
  def: string;
  formula?: string;
  context?: string;
}

/** Compact glossary (brief section 10). Units and cohorts are stated where they matter. */
export const GLOSSARY = {
  pd: {
    term: "PD (probability of default)",
    def: "The estimated chance that a loan ends in default. Here it is a lifetime PD: default at any point over the 36-month contract, not within 12 months.",
    context: "All PDs in RQ2–RQ4 refer to mature 36-month loans; the 2015 holdout observed rate is 14.88626%.",
  },
  lifetime_pd: {
    term: "Lifetime vs 12-month PD",
    def: "A 12-month PD (common in bank capital rules) covers one year; a lifetime PD covers the whole contract. This project models lifetime default on resolved loans, so its PDs are larger than typical 12-month figures.",
  },
  fico: { term: "FICO score", def: "A US consumer credit score (300–850). The data give a 5-point range; the midpoint is used in models and the lower bound in band tables." },
  dti: { term: "DTI (debt-to-income)", def: "Monthly debt payments, excluding the requested loan and mortgage, divided by monthly income, in percent as recorded by Lending Club." },
  lti: { term: "LTI (loan-to-income)", def: "Loan amount divided by annual income. A $10k loan is 40% of a $25k income but 10% of a $100k income.", formula: "LTI = loan amount / annual income" },
  woe: {
    term: "WOE (weight of evidence)",
    def: "For one bin: the log of the share of non-defaulters in that bin divided by the share of defaulters in that bin. Positive WOE = safer than average.",
    formula: "WOE = ln(dist_good / dist_bad)",
  },
  iv: {
    term: "IV (information value)",
    def: "A one-variable screening statistic summing (dist_good − dist_bad) × WOE over bins. Rules of thumb: <0.02 very weak, 0.1–0.3 medium, >0.5 suspicious. Heuristics, not inclusion rules.",
  },
  vif: { term: "VIF (variance inflation factor)", def: "How much a coefficient's variance is inflated by correlation with other predictors. 1 = none; values above 5–10 usually signal problematic collinearity." },
  smd: { term: "SMD (standardised mean difference)", def: "Difference in means between defaulters and non-defaulters divided by the pooled standard deviation. Sign here: default minus non-default." },
  auc: { term: "ROC-AUC", def: "The probability that a randomly chosen defaulter receives a higher risk score than a randomly chosen non-defaulter. 0.5 = no skill, 1 = perfect ranking. Says nothing about calibration." },
  ap: { term: "AP (average precision)", def: "Area under the precision–recall curve. Its no-skill baseline equals the default prevalence (about 0.149 in 2015), not 0.5." },
  gini: { term: "Gini", def: "A rescaled AUC used in credit scoring.", formula: "Gini = 2 × AUC − 1" },
  ks: { term: "KS statistic", def: "Largest vertical distance between the cumulative score distributions of defaulters and non-defaulters." },
  brier: { term: "Brier score", def: "Mean squared error of predicted probabilities against 0/1 outcomes. Lower is better; rewards both ranking and calibration." },
  logloss: { term: "Log loss", def: "Average negative log-likelihood of the outcomes under the predicted probabilities. A proper scoring rule; heavily penalises confident mistakes." },
  calibration: { term: "Calibration", def: "Whether predicted probabilities match observed frequencies. A model can rank well (high AUC) yet predict too-low PDs on average." },
  psi: { term: "PSI / CSI", def: "Population (score) and characteristic (feature) stability indices comparing two distributions. Heuristics: <0.10 stable, 0.10–0.25 moderate, >0.25 substantial shift." },
  shap: { term: "SHAP", def: "A decomposition of one prediction into additive feature contributions (here in log-odds). Mean |SHAP| measures magnitude, not direction or causality." },
  ead: { term: "EAD (exposure at default)", def: "Amount owed when the borrower defaults. Here a proxy: funded amount minus principal received, from a 2019 snapshot." },
  lgd: { term: "LGD (loss given default)", def: "Share of the exposure that is not recovered. Here a proxy: 1 − net recoveries / EAD proxy. Not an observed cash return." },
  recovery: { term: "Recovery", def: "Money collected after charge-off (minus collection fees). Recent vintages may show fewer recoveries simply because collection was still ongoing." },
  npv: { term: "NPV (net present value)", def: "Discounted receipts minus funded principal and upfront cost, using a 5% annual cost of capital in the base case. Not an annualised yield." },
  bp_pp: { term: "Basis points vs percentage points", def: "A change from 11.928% to 11.678% is −0.250 percentage points (−25 basis points), which is a 2.1% relative reduction. Relative % and pp are different units." },
  appetite: { term: "Risk appetite", def: "A limit on the portfolio's mean (stressed) predicted PD. Meeting it on predictions does not guarantee the realised default rate stays below it." },
  greedy: {
    term: "Greedy / fractional relaxation",
    def: "Capital problems are 0–1 knapsacks. The fractional relaxation ranks loans by a ratio (e.g. PD per dollar or profit per dollar); the greedy binary version takes whole loans in that order. Fast and feasible, not proven optimal.",
  },
  censoring: { term: "Right censoring", def: "Recent loans that are still repaying have no final outcome yet. Dropping them and treating the rest as representative biases default rates; this project uses only mature vintages." },
  subgrade: { term: "Sub-grade", def: "Lending Club's 35-level risk grade (A1–G5) assigned at underwriting. It already contains the platform's own risk assessment, so models using it are not independent of underwriting." },
  retention: { term: "Retention", def: "The share of historically originated loans a hypothetical policy keeps. It is not an approval rate over all applicants: rejected applicants have no outcomes." },
  breakeven: { term: "Break-even PD", def: "The PD at which a loan's expected NPV is zero: p* = (G − C)/(G − B), with G the good-outcome payoff, B the default payoff and C the upfront cost." },
  odds_ratio: { term: "Odds ratio", def: "The multiplicative change in the odds p/(1−p) for a stated change in a predictor, holding the other model variables fixed. Not a probability ratio and not causal." },
  issued_share: { term: "Issued-record share", def: "Accepted records divided by accepted + rejected records in a group. Not a true approval rate: records are not unique applicants and the files may be incomplete." },
} satisfies Record<string, GlossaryEntry>;

export type GlossaryKey = keyof typeof GLOSSARY;
