import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const mlcc = { title: "Google's Machine Learning Crash Course (free)", url: 'https://developers.google.com/machine-learning/crash-course', kind: 'reading' as const };
const kaggleIntro = { title: 'Kaggle Learn: Intro to Machine Learning (free course)', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', kind: 'practice' as const };
const kaggleInter = { title: 'Kaggle Learn: Intermediate Machine Learning (free course)', url: 'https://www.kaggle.com/learn/intermediate-machine-learning', kind: 'practice' as const };

/*
 * Shared setup code. Each runnable cell and each Python question runs in a fresh namespace,
 * so every cell repeats the setup it needs. Keeping the text identical everywhere means the
 * learner reads it once and then recognizes it.
 */

/** Product: users still on Free at day 14, features from days 0-13, label = upgrades later. */
const UPGRADE_SETUP = `import numpy as np
import pandas as pd

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
ev = pd.read_csv('events.csv', parse_dates=['event_time']).merge(users[['user_id', 'signup_date']], on='user_id')
ev['day'] = (ev['event_time'] - ev['signup_date']).dt.days
early = ev[ev['day'] < 14]                                   # features use the first 14 days only
users['sessions_14d'] = users['user_id'].map(early[early['event_name'] == 'session_start'].groupby('user_id').size()).fillna(0)
users['projects_14d'] = users['user_id'].map(early[early['event_name'] == 'create_project'].groupby('user_id').size()).fillna(0)
users['is_web'] = (users['device'] == 'Web').astype(int)
users['upgrade_day'] = users['user_id'].map(ev[ev['event_name'] == 'upgrade'].groupby('user_id')['day'].min())
df = users[~(users['upgrade_day'] < 14)].copy()              # still on Free at day 14 (when we score)
df['upgraded'] = df['upgrade_day'].notna().astype(int)       # label: upgrades after day 14`;

/** Finance: card spending, label = confirmed fraud. Stratified 70/30 split. */
const FRAUD_SETUP = `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()                 # card spending only
sp['spend'] = -sp['amount']
X = pd.get_dummies(sp[['spend', 'category']], dtype=float)  # spend + one 0/1 column per category
y = sp['is_fraud']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, stratify=y, random_state=42)`;

/** Healthcare: encounter charges (regression). */
const CHARGES_SETUP = `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], drop_first=True, dtype=float)
y = enc['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)`;

export const mlSupervisedLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'ml-6',
    title: 'Linear and logistic regression',
    minutes: 70,
    objectives: [
      'Fit `LinearRegression` and read the intercept and coefficients in business units, including dummy reference levels',
      'Model a skewed cost target on the log scale and read coefficients as multipliers',
      'Fit `LogisticRegression`, turn coefficients into odds ratios and score with `predict_proba`',
      'Explain how regularization (`C`) and feature scaling change coefficients, and write scikit-learn 1.8 code that avoids the deprecated `penalty` argument',
    ],
    body: `
## Why start with linear models?

In the statistics track you fit OLS with \`smf.ols\` and read a summary table; in py-19 you previewed a logistic model with \`smf.logit\`. This lesson does the same models the **machine-learning way**: scikit-learn, a train/test split, and the question "how well does it predict new rows?" rather than "is this coefficient significant?".

Linear models are the first thing to try on any tabular problem, and often what ships:

- they train in milliseconds and are easy to debug;
- every prediction can be explained as a sum of contributions ("+$6,500 because Inpatient");
- in regulated work (credit, insurance pricing, clinical risk scores) explainability is often a hard requirement, which is why credit scorecards are still mostly logistic regressions;
- they are the **baseline** every fancier model must beat (ml-8).

Google's ML Crash Course opens with exactly these two models (its *Linear regression* and *Logistic regression* modules); this lesson follows the same path on our data.

## Linear regression: a weighted sum

\`\`\`text
ŷ = b₀ + b₁·x₁ + b₂·x₂ + … + bₖ·xₖ
\`\`\`

Training picks the weights that minimize squared error on the training rows (the same least squares as \`smf.ols\`). Here: predict an encounter's \`total_charge\` from its type and diagnosis.

\`\`\`pyrun
${CHARGES_SETUP}
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score

model = LinearRegression().fit(X_train, y_train)
print(f"Intercept (Emergency visit, Breast cancer): {model.intercept_:,.0f}")
print(f"Test R^2: {r2_score(y_test, model.predict(X_test)):.3f}")
pd.Series(model.coef_, index=X.columns, name='coefficient ($)').round(0).sort_values()
\`\`\`

How to read it:

- \`drop_first=True\` dropped the first level of each categorical (alphabetically **Emergency** and **Breast cancer**). Those are the **reference levels**: every coefficient is "compared with the reference". \`encounter_type_Inpatient\` ≈ **+6,494** means an inpatient stay is predicted about $6,500 more than an emergency visit *with the same diagnosis*.
- Test R² ≈ **0.72**: decent, but look at the coefficients. An additive model says "Inpatient adds $6,500" whether the diagnosis is a cold or cancer. That is not how hospital charges work.

### Log target: when effects multiply

Charges are skewed and effects are **multiplicative** (an inpatient stay costs about *twice* an ER visit for the same condition). Model \`log(charge)\` instead; then \`exp(coefficient)\` is a **multiplier**.

\`\`\`pyrun
${CHARGES_SETUP}
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score

log_model = LinearRegression().fit(X_train, np.log(y_train))
pred = np.exp(log_model.predict(X_test))                   # back to dollars
print(f"Test R^2 on the dollar scale: {r2_score(y_test, pred):.3f}")
pd.Series(np.exp(log_model.coef_), index=X.columns, name='multiplier').round(3).sort_values()
\`\`\`

- Test R² jumps to ≈ **0.93** with the same features: the right *shape* of model matters more than a fancier algorithm.
- \`encounter_type_Inpatient\` ≈ **2.01**: an inpatient stay is about 2× the charge of an emergency visit for the same diagnosis. Telehealth ≈ **0.22**: about 78% lower.
- One caveat: \`exp(predicted log)\` estimates something closer to the **median** than the mean, so totals come out a bit low. For budgets that need the mean, apply a correction (for example Duan's smearing estimator) or check the sum of predictions against the actual total.

## Logistic regression: a weighted sum squeezed into a probability

For a yes/no target we need a number between 0 and 1. Logistic regression computes the same weighted sum, calls it the **log-odds** (z), and passes it through the **sigmoid**:

\`\`\`text
z = b₀ + b₁·x₁ + b₂·x₂ + …        (log-odds, any number)
p = 1 / (1 + e^(−z))              (sigmoid: squeezes z into 0–1)
\`\`\`

- **Odds** = p / (1 − p). A 20% chance is odds of 0.25 ("1 to 4").
- Each coefficient adds to the log-odds, so \`exp(coefficient)\` is an **odds ratio**: how the odds are *multiplied* when that feature goes up by 1.

### Worked example: who will upgrade?

The product team wants to know, on **day 14** after signup, which free users will upgrade later. The setup below (you will reuse it all module) keeps users still on Free at day 14, counts what they did in their first 14 days, and labels whether they upgraded afterwards. Features from *after* day 14, or \`current_plan\`, would be leakage (ml-4).

\`\`\`pyrun
${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

print(f"{len(df)} users, upgrade rate {df['upgraded'].mean():.1%}")
model = LogisticRegression().fit(df[['sessions_14d', 'is_web']], df['upgraded'])
out = pd.DataFrame({'coef (log-odds)': model.coef_[0], 'odds ratio': np.exp(model.coef_[0])},
                   index=['sessions_14d', 'is_web'])
print(f"Intercept: {model.intercept_[0]:.3f}")
out.round(3)
\`\`\`

- 1,414 users, **14.8%** upgrade later.
- \`sessions_14d\` odds ratio ≈ **1.34**: each extra session in the first two weeks multiplies the odds of upgrading by about 1.34 (holding device fixed).
- \`is_web\` odds ratio ≈ **1.48**: Web users have about 48% higher **odds**, which is *not* "48% more likely". With a 15% base rate, odds and probability are close but not the same; say "odds".
- These are associations, not causes: pushing users into more sessions will not necessarily cause upgrades (engaged users both use the app more and upgrade more). Causal claims need experiments (stats track).

### predict_proba vs predict

\`\`\`pyrun
${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

X = df[['sessions_14d', 'is_web']]
model = LogisticRegression().fit(X, df['upgraded'])

profiles = pd.DataFrame({'sessions_14d': [0, 3, 8], 'is_web': [0, 1, 1]})
profiles['p_upgrade'] = model.predict_proba(profiles)[:, 1]   # column 1 = P(class 1)
profiles['predict'] = model.predict(profiles[['sessions_14d', 'is_web']])
print(f"Users predicted to upgrade by .predict(): {model.predict(X).sum()} of {len(X)}")
print(f"Mean predicted probability: {model.predict_proba(X)[:, 1].mean():.3f} (actual rate {df['upgraded'].mean():.3f})")
profiles.round(3)
\`\`\`

- \`predict_proba\` returns one column per class; \`[:, 1]\` is the probability of the positive class. A non-web user with no sessions: ≈ **10%**; a Web user with 3 sessions: ≈ **28%**.
- \`predict\` applies a **0.5 threshold**. With a 15% base rate almost nobody crosses 0.5, so \`predict\` flags just **4** users out of 1,414. The model is not useless; the default threshold is. Choosing a threshold is a business decision (ml-10), so in practice you almost always work with \`predict_proba\`.
- The average predicted probability matches the actual rate: a sign the probabilities are on a sensible scale (calibration, ml-9).

## Regularization and scaling change the coefficients

scikit-learn's \`LogisticRegression\` is **regularized by default** (L2, \`C=1.0\`; smaller \`C\` = stronger shrinkage, as in ml-3). Consequences:

- Coefficients are shrunk toward 0, so they differ slightly from statsmodels' (unpenalized) estimates. For inference (p-values, CIs), use statsmodels; for prediction, scikit-learn.
- The penalty treats all coefficients alike, so **scale features first** (\`StandardScaler\` in a pipeline, ml-5). After scaling, a coefficient means "per 1 standard deviation", which also makes features comparable.
- Coefficient size is not importance when features are on different scales (dollars vs counts).

**scikit-learn 1.8 change:** the \`penalty\` argument is **deprecated** (scheduled for removal in 1.10). Write:

| You want | Old code (warns in 1.8) | 1.8 style |
|---|---|---|
| L2 (default) | \`penalty='l2'\` | nothing: \`LogisticRegression(C=1.0)\` |
| No penalty (in practice) | \`penalty=None\` (\`'none'\` is an error) | a very large \`C\`, e.g. \`C=1e6\` (\`C=np.inf\` works but prints a UserWarning in 1.8), or statsmodels \`smf.logit\` |
| L1 (sparse) | \`penalty='l1', solver='liblinear'\` | \`l1_ratio=1, solver='liblinear'\` (or \`'saga'\`) |
| Elastic net | \`penalty='elasticnet', l1_ratio=0.5\` | \`l1_ratio=0.5, solver='saga'\` |

Most tutorials and AI assistants still write \`penalty=...\`; it runs with a \`FutureWarning\` until 1.10. Check the version your employer runs.

## scikit-learn or statsmodels?

| Question | Tool |
|---|---|
| "Does Medicaid status relate to readmission? How sure are we?" | statsmodels: p-values, CIs, summary table |
| "Score 50,000 members every night for outreach" | scikit-learn: pipelines, cross-validation, \`predict_proba\` |

## Common mistakes

- Reading a dummy coefficient without naming the **reference level**.
- Calling an odds ratio a risk ratio ("48% more likely").
- Using \`.predict()\` on an imbalanced problem and concluding "the model predicts nobody".
- Comparing raw coefficients of unscaled features to rank importance.
- Interpreting coefficients causally, or trusting them when features are highly correlated (they become unstable; predictions may still be fine).
- Modelling a skewed cost on the dollar scale without checking residuals or trying a log.

> **Interview tip:** "Why not use linear regression for a yes/no target?" Because it can predict below 0 or above 1, and a straight line is a poor shape for probabilities. Logistic regression keeps a linear model in log-odds and maps it to 0–1 with the sigmoid. Then interpret one coefficient as an odds ratio, out loud, with its reference level.

> **On the job:**
> - **Healthcare:** cost models on log charges; readmission risk scores such as LACE are additive point systems, close cousins of logistic regression.
> - **Finance:** credit scorecards are logistic regressions; lenders must explain the main reasons behind a credit denial (adverse action reasons in the US), which linear models make straightforward.
> - **Product:** upgrade and churn propensity models; the odds ratios become talking points ("Web users have ~1.5× the odds of upgrading").

> **AI in practice:** Ask an assistant for "logistic regression in sklearn" and you will usually get \`penalty='l2'\` and \`.predict()\`. Check three things: no deprecated \`penalty\` argument on 1.8, \`predict_proba(...)[:, 1]\` for scores, and features scaled inside a pipeline when the penalty is on.
`,
    resources: [
      mlcc,
      { title: 'scikit-learn: Linear models (user guide)', url: 'https://scikit-learn.org/stable/modules/linear_model.html', kind: 'docs' },
      yt('StatQuest logistic regression', 'StatQuest: logistic regression and odds ratios'),
    ],
    practice: [
      {
        id: 'ml-6-p1', type: 'python', concept: 'linear-regression',
        prompt: 'Fit `LinearRegression` of `total_charge` on **only** the `encounter_type` dummies (`pd.get_dummies(enc[[\'encounter_type\']], drop_first=True, dtype=float)`), using **all** encounters (no split). Store the coefficient of `encounter_type_Inpatient` (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type']], drop_first=True, dtype=float)
model = LinearRegression().fit(X, enc['total_charge'])
result = pd.Series(model.coef_, index=X.columns)['encounter_type_Inpatient']`,
        hint: 'After fitting, `pd.Series(model.coef_, index=X.columns)` labels each coefficient.',
        explanation: 'With a single categorical predictor, each coefficient is exactly a **difference in group means** versus the reference level (Emergency): mean Inpatient charge − mean Emergency charge. Check it with `enc.groupby(\'encounter_type\')[\'total_charge\'].mean()`. Regression with dummies is a GROUP BY in disguise.',
      },
      {
        id: 'ml-6-p2', type: 'python', concept: 'odds-ratio',
        prompt: `Using the upgrade setup, fit \`LogisticRegression()\` (default settings) on **all** rows of \`df\` with features \`['sessions_14d', 'projects_14d', 'is_web']\` (in that order) and target \`upgraded\`. Store the **odds ratio** of \`is_web\` (unrounded float) in \`result\`.`,
        starter: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

result = None  # your code here
`,
        solution: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

model = LogisticRegression().fit(df[['sessions_14d', 'projects_14d', 'is_web']], df['upgraded'])
result = float(np.exp(model.coef_[0][2]))`,
        hint: '`model.coef_` has shape (1, n_features); `model.coef_[0][2]` is the third feature. The odds ratio is `np.exp(coef)`.',
        explanation: 'About 1.48: holding first-two-week sessions and projects fixed, Web users have roughly 1.5× the odds of upgrading. Adding `projects_14d` barely moves it, because projects carry little extra information once sessions are known.',
      },
      {
        id: 'ml-6-p3', type: 'python', concept: 'predict-proba',
        prompt: `Fit \`LogisticRegression()\` on all of \`df\` with features \`['sessions_14d', 'is_web']\`. Then store in \`result\` the predicted **probability of upgrading** for a **Web** user with **5** sessions in the first 14 days (unrounded float).`,
        starter: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

result = None  # your code here
`,
        solution: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression

model = LogisticRegression().fit(df[['sessions_14d', 'is_web']], df['upgraded'])
new_user = pd.DataFrame({'sessions_14d': [5], 'is_web': [1]})
result = float(model.predict_proba(new_user)[0, 1])`,
        hint: 'Build a one-row DataFrame with the **same column names** as the training data, then `model.predict_proba(new_user)[0, 1]`.',
        explanation: 'About 0.41. Passing a DataFrame with matching column names avoids the "X does not have valid feature names" warning and protects you from swapping columns. `[0, 1]` = first row, probability of class 1.',
      },
      {
        id: 'ml-6-p4', type: 'numeric', concept: 'sigmoid',
        prompt: 'A logistic model has intercept **−2.2** and a coefficient of **0.27** per session. What is the predicted probability for a user with **4** sessions? Give 3 decimals.',
        answer: 0.246, tolerance: 0.002,
        hint: 'z = −2.2 + 0.27 × 4. Then p = 1 / (1 + e^(−z)).',
        explanation: 'z = −2.2 + 1.08 = −1.12; p = 1 / (1 + e^{1.12}) = 1 / (1 + 3.065) ≈ **0.246**. Interviewers like this one: compute the log-odds, then apply the sigmoid.',
      },
      {
        id: 'ml-6-p5', type: 'mcq', concept: 'log-target',
        prompt: 'In a linear model of **log(total_charge)**, the Telehealth dummy has coefficient −1.51 (so exp(coef) ≈ 0.22, reference = Emergency). How should you report it?',
        choices: [
          'For the same diagnosis, a telehealth visit is predicted to cost about 78% less than an emergency visit',
          'A telehealth visit costs $1.51 less than an emergency visit',
          'A telehealth visit costs 22% less than an emergency visit',
          'Telehealth reduces charges by 151%',
        ],
        answer: 0,
        explanation: 'On the log scale, exp(coef) is a multiplier: 0.22× the reference, i.e. about 78% lower. The coefficient is not in dollars (that would be a dollar-scale model), 0.22 is the ratio not the reduction, and "−151%" reads the log coefficient as a percentage, which only approximately works for small coefficients (|coef| < ~0.1).',
      },
    ],
    quiz: [
      {
        id: 'ml-6-q1', type: 'mcq', concept: 'logistic-vs-linear',
        prompt: 'An interviewer asks why you would not fit ordinary linear regression to a 0/1 readmission flag. Best answer?',
        choices: [
          'A straight line can predict values below 0 or above 1 and is a poor shape for probabilities; logistic regression keeps a linear model in log-odds and maps it to 0–1',
          'Linear regression cannot use categorical features',
          'Linear regression cannot be trained on more than two features',
          'Logistic regression is always more accurate than linear regression',
        ],
        answer: 0,
        explanation: 'The core issue is the output range and shape. Linear regression handles dummies fine, any number of features, and "always more accurate" is never true; on some problems a linear probability model ranks cases about as well.',
      },
      {
        id: 'ml-6-q2', type: 'mcq', concept: 'odds-ratio',
        prompt: 'In the upgrade model, `sessions_14d` has odds ratio 1.34. Which statement is correct?',
        choices: [
          'Each additional session in the first 14 days multiplies the odds of upgrading by about 1.34, holding the other features fixed',
          'Each additional session raises the probability of upgrading by 34 percentage points',
          'Each additional session makes a user 34% more likely to upgrade',
          'Sessions cause upgrades: adding a session to every user raises upgrades by 34%',
        ],
        answer: 0,
        explanation: 'Odds ratios multiply **odds**. The probability change depends on the starting point (from 10% to about 13% for one extra session at the low end). "34% more likely" is a risk ratio claim, and the causal claim is not supported by observational data.',
      },
      {
        id: 'ml-6-q3', type: 'numeric', concept: 'odds-ratio',
        prompt: 'A patient group has a 20% readmission probability. A logistic model says a risk factor has odds ratio **2.0**. What is the predicted probability with the risk factor? Give 3 decimals.',
        answer: 0.333, tolerance: 0.002,
        hint: 'Probability → odds → multiply → back to probability.',
        explanation: 'Odds = 0.2 / 0.8 = 0.25. Times 2 → 0.5. Probability = 0.5 / 1.5 ≈ **0.333**. Not 40%: doubling the odds is not doubling the probability.',
      },
      {
        id: 'ml-6-q4', type: 'mcq', concept: 'sklearn-1-8',
        prompt: 'You need an (effectively) **unpenalized** logistic regression in scikit-learn 1.8 without any warnings. Which constructor?',
        choices: [
          'LogisticRegression(C=1e6)',
          "LogisticRegression(penalty='none')",
          'LogisticRegression(penalty=None)',
          'LogisticRegression(C=0)',
        ],
        answer: 0,
        explanation: 'scikit-learn regularizes by default, and in 1.8 `penalty` is deprecated. A very large `C` makes the L2 penalty negligible without warnings (`C=np.inf` also works but prints a UserWarning in 1.8; for inference use statsmodels). `penalty=None` raises a FutureWarning; the string `\'none\'` is an error; `C` must be positive, and a tiny C means *maximum* shrinkage, the opposite.',
      },
      {
        id: 'ml-6-q5', type: 'multi', concept: 'coefficients',
        prompt: 'Which of these can change the **coefficients** of a scikit-learn logistic regression even though the data rows are the same? Select all that apply.',
        choices: [
          'Changing `C`',
          'Standardizing the features first',
          'Adding a feature that is highly correlated with an existing one',
          'Changing the reference level of a categorical feature',
          'Changing the classification threshold from 0.5 to 0.2',
        ],
        answers: [0, 1, 2, 3],
        explanation: '`C` changes shrinkage; scaling changes units (and how the penalty bites); a correlated feature splits the effect between the two; the reference level changes what each dummy is compared with. The threshold is applied **after** the model produces probabilities, so it never changes coefficients.',
      },
      {
        id: 'ml-6-q6', type: 'python', concept: 'log-target',
        prompt: `Using the charges setup, fit \`LinearRegression\` on the **training** rows with target \`np.log(y_train)\`. Store the **multiplier** for \`encounter_type_Telehealth\` (that is, \`exp\` of its coefficient, unrounded) in \`result\`.`,
        starter: `${CHARGES_SETUP}
from sklearn.linear_model import LinearRegression

result = None  # your code here
`,
        solution: `${CHARGES_SETUP}
from sklearn.linear_model import LinearRegression

model = LinearRegression().fit(X_train, np.log(y_train))
result = float(np.exp(pd.Series(model.coef_, index=X.columns)['encounter_type_Telehealth']))`,
        explanation: 'About 0.22: for the same diagnosis, telehealth is predicted at roughly a fifth of an emergency visit (our data generator uses 0.35 / 1.6 ≈ 0.219, and the model recovers it). Log targets turn multiplicative effects into additive ones a linear model can learn.',
      },
      {
        id: 'ml-6-q7', type: 'mcq', concept: 'predict-proba',
        prompt: 'A teammate fits a logistic model for a 15%-positive outcome and reports: "`model.predict(X_test).sum()` is 4, so the model predicts almost no upgrades. It is useless." What is the best response?',
        choices: [
          '`.predict` uses a 0.5 threshold; with a 15% base rate few scores pass it. Evaluate the ranking with `predict_proba` (AUC, ml-9) and choose a threshold for the business use (ml-10)',
          'Agreed: switch to a random forest, which predicts more positives',
          'Retrain with more iterations until predict() returns about 15% positives',
          'Multiply the predictions by 4 to match the base rate',
        ],
        answer: 0,
        explanation: 'The scores may rank users well; the default threshold is the problem. Swapping algorithms or fiddling with training does not address the threshold, and scaling 0/1 predictions is meaningless.',
      },
      {
        id: 'ml-6-q8', type: 'mcq', concept: 'sklearn-vs-statsmodels',
        prompt: 'A clinical director asks: "Is Medicaid status associated with readmission, and how confident are we?" Which tool fits best?',
        choices: [
          'statsmodels `smf.logit`: it reports coefficients with standard errors, confidence intervals and p-values',
          'scikit-learn `LogisticRegression`: it is the industry standard',
          'scikit-learn `RandomForestClassifier` feature importances',
          'A confusion matrix at threshold 0.5',
        ],
        answer: 0,
        explanation: 'This is an inference question, so you need uncertainty estimates. scikit-learn\'s logistic regression is built for prediction (regularized by default, no p-values). Feature importances and confusion matrices say nothing about the size or uncertainty of an association.',
      },
    ],
    takeaways: [
      'Linear and logistic regression are weighted sums: fast, explainable, and the baseline every other model must beat.',
      'Coefficients are relative to a reference level; on a log target, exp(coef) is a multiplier; in logistic regression, exp(coef) is an odds ratio (not a risk ratio).',
      'Use `predict_proba(...)[:, 1]` for scores; `.predict()` hides a 0.5 threshold that rarely fits the business.',
      'scikit-learn regularizes by default and 1.8 deprecates `penalty`: use `C` (very large, e.g. 1e6, ≈ no penalty) and `l1_ratio`; scale features in a pipeline.',
    ],
    tips: [
      'Say odds ratios out loud with their reference: "Web users have about 1.5× the **odds** of upgrading compared with mobile users, holding sessions fixed."',
      'If your target is money, try a log target and compare test error on the dollar scale before reaching for a complex model.',
    ],
    reflection: 'Explain to a product manager, without formulas, what an odds ratio of 1.34 for "sessions in the first 14 days" means and what it does not mean.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-7',
    title: 'Decision trees and random forests',
    minutes: 65,
    objectives: [
      'Explain how a decision tree chooses splits (Gini impurity) and read a fitted tree with `export_text`',
      'Diagnose tree overfitting by comparing training and test scores, and control it with `max_depth` and `min_samples_leaf`',
      'Explain why a random forest (bagging + random feature subsets) beats a single tree, and fit one with a fixed `random_state`',
      'Choose between impurity-based and permutation feature importance, and know what trees cannot do (extrapolate)',
    ],
    body: `
## A tree is a flowchart learned from data

A decision tree asks a sequence of yes/no questions ("spend > $1,694?", "category is Dining?") and ends in a **leaf** that holds a prediction: the share of positives among the training rows that landed there (classification) or their mean (regression).

Why analysts like trees:

- they capture **non-linear** effects and **interactions** on their own (a $300 dinner is suspicious; a $300 flight is not);
- no feature scaling needed: a split on dollars works the same as a split on log-dollars;
- a shallow tree is a readable set of rules you can show a fraud-operations manager.

In scikit-learn, trees still need numbers, so categorical columns are one-hot encoded (\`pd.get_dummies\` or a \`OneHotEncoder\` in a pipeline, ml-5).

## How a split is chosen: Gini impurity

For a node with a share p of positives, **Gini impurity = 1 − (p² + (1 − p)²)**. It is 0 for a pure node and 0.5 for a 50/50 node. The tree tries every feature and threshold and keeps the split with the lowest **weighted** impurity of the two children (each child weighted by its share of rows). Regression trees do the same with squared error. This is a greedy search: the best split now, not the best tree overall.

Example: a node with 100 transactions, 20 fraud. Gini = 1 − (0.2² + 0.8²) = **0.32**. Split it into 60 rows with 2 fraud (Gini 0.064) and 40 rows with 18 fraud (Gini 0.495): weighted Gini = 0.6 × 0.064 + 0.4 × 0.495 ≈ **0.237**, an improvement of 0.083.

## Worked example: a fraud tree you can read

The fraud setup (reused all module): card spending, 5,029 transactions of which **62 are confirmed fraud (1.2%)**, split 70/30 with \`stratify=y\` so both parts keep that rate (43 fraud cases in training, 19 in test).

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier, export_text

print(f"{len(sp)} transactions, {y.sum()} fraud; train {y_train.sum()} / test {y_test.sum()} fraud")
tree = DecisionTreeClassifier(max_depth=3, random_state=42).fit(X_train, y_train)
print(export_text(tree, feature_names=list(X.columns), show_weights=True))
\`\`\`

\`weights: [legit, fraud]\` counts the training rows in each leaf. Read the rules:

- **spend > $1,694** → 6 fraud, 0 legit. Big tickets are suspicious.
- **spend $270–$1,694 and Dining** → 6 fraud, 0 legit. A $300 dinner is unusual; a $300 flight is not. That is an interaction the tree found by itself.
- The leaf "\$270–\$1,694, not Dining" still holds 16 fraud among 886 rows (1.8%): the tree needs more depth to separate fraud within each category.

Our data generator makes fraud about **4× a normal amount for its category**, so the "right" rule is a different threshold per category. A tree approximates that with a staircase of splits.

## Depth controls overfitting

A tree grown without limits keeps splitting until leaves are pure: it memorizes the training data. Compare training and test ROC-AUC (ml-9 explains AUC; here: 1.0 = perfect ranking, 0.5 = random):

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score

rows = []
for depth in [1, 2, 3, 4, 6, 8, None]:
    t = DecisionTreeClassifier(max_depth=depth, random_state=42).fit(X_train, y_train)
    rows.append({'max_depth': str(depth), 'leaves': t.get_n_leaves(),
                 'train_auc': roc_auc_score(y_train, t.predict_proba(X_train)[:, 1]),
                 'test_auc': roc_auc_score(y_test, t.predict_proba(X_test)[:, 1])})
pd.DataFrame(rows).round(3)
\`\`\`

- Training AUC climbs to a perfect **1.0** from depth 8; test AUC peaks around depth 4–6 (≈ 0.90–0.93) and falls to ≈ **0.81** for the unlimited tree. Classic **high variance**: a single deep tree changes a lot if the training rows change.
- The knobs: \`max_depth\`, \`min_samples_leaf\` (each leaf must hold at least this many rows), \`min_samples_split\`, \`ccp_alpha\` (cost-complexity pruning). Tune them with cross-validation on the training set (ml-2), not by peeking at the test set as this demo does.
- With only 19 fraud cases in the test set, differences of a few hundredths are noise. Small positive counts are the norm in fraud and readmissions; ml-11 comes back to this.

## Random forests: many decorrelated trees, averaged

A **random forest** trains many deep trees, each on a **bootstrap sample** of the rows (bagging, the same resampling idea as the bootstrap CI in the stats track) and each split considers only a **random subset of features** (\`max_features\`, by default √(number of features) for classification). Every tree overfits in its own way; averaging their probabilities cancels much of that variance while keeping the low bias of deep trees.

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, average_precision_score

models = {
    'single deep tree': DecisionTreeClassifier(random_state=42),
    'tree, max_depth=4': DecisionTreeClassifier(max_depth=4, random_state=42),
    'random forest (100 trees)': RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42),
}
rows = []
for name, m in models.items():
    p = m.fit(X_train, y_train).predict_proba(X_test)[:, 1]
    rows.append({'model': name, 'test_roc_auc': roc_auc_score(y_test, p), 'test_pr_auc': average_precision_score(y_test, p)})
pd.DataFrame(rows).round(3)
\`\`\`

- The forest is the best of the three on both metrics (ROC-AUC ≈ **0.94**, PR-AUC ≈ **0.85**) with almost no tuning. That robustness is why random forests are a strong default for tabular data.
- **Adding trees does not overfit**; it only reduces noise, with diminishing returns (100–500 is typical). Overfitting is controlled by tree size (\`min_samples_leaf\`, \`max_depth\`).
- Always set \`random_state\`: without it, the bootstrap samples change on every run and so do your metrics.
- Cost: 100 trees are slower to train and score, and the model is no longer a readable flowchart.

## Feature importance: two kinds

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance

rf = RandomForestClassifier(n_estimators=50, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
perm = permutation_importance(rf, X_test, y_test, scoring='average_precision', n_repeats=3, random_state=42)
pd.DataFrame({'impurity (train)': rf.feature_importances_, 'permutation (test)': perm.importances_mean},
             index=X.columns).sort_values('permutation (test)', ascending=False).round(3)
\`\`\`

- **Impurity importance** (\`feature_importances_\`) adds up how much each feature reduced Gini during training. It is free but computed on training data and **biased toward continuous, many-valued features**: here \`spend\` gets ≈ 0.90 and every category looks almost irrelevant.
- **Permutation importance** shuffles one column in the **test** set and measures how much the score drops. It says the categories matter a lot (shuffling Entertainment or Dining hurts PR-AUC noticeably), which matches how the data were generated: fraud is "large *for its category*".
- Neither is causal, and correlated features share or steal importance from each other. For per-prediction explanations, teams use SHAP values (ml-m4).

## What trees cannot do

- **Extrapolate.** A tree predicts the average of a training leaf, so it can never predict outside the range of training targets. A regression forest trained on 2024 charges cannot predict a price increase in 2026; a linear model can (for better or worse).
- **Produce smooth effects.** Predictions are step functions of each feature.
- **Stay stable.** A small change in data can produce a completely different single tree (forests fix this).

## Common mistakes

- Reporting a deep tree's training score (it is ≈ perfect by construction).
- Reading \`feature_importances_\` as "what drives fraud".
- Forgetting \`random_state\` and then failing to reproduce your own numbers.
- Scaling features for a tree (harmless but pointless) while forgetting to one-hot encode categories.

> **Interview tip:** Common questions: "How does a random forest reduce overfitting?" (bagging + random feature subsets → decorrelated trees → averaging cuts variance) and "Does adding more trees overfit?" (no; tree depth/leaf size controls overfitting). Mention Gini by name and that trees do not extrapolate.

> **On the job:**
> - **Finance:** fraud operations teams turn shallow trees into reviewable rules ("Dining over $270 → review"); forests and boosting models score transactions in real time.
> - **Healthcare:** shallow trees are used for triage-style rules clinicians can audit; forests for risk models where accuracy matters more than a flowchart.
> - **Product:** forests are a quick, strong baseline for churn and upgrade propensity before trying boosting.

> **AI in practice:** AI-written tree code often prints training accuracy, omits \`random_state\` and ranks features by \`feature_importances_\`. Ask for test-set metrics, a fixed seed and permutation importance on held-out data.
`,
    resources: [
      kaggleIntro,
      { title: 'scikit-learn: Decision trees (user guide)', url: 'https://scikit-learn.org/stable/modules/tree.html', kind: 'docs' },
      yt('StatQuest decision trees random forests', 'StatQuest: decision trees and random forests'),
    ],
    practice: [
      {
        id: 'ml-7-p1', type: 'python', concept: 'decision-tree',
        prompt: `Using the fraud setup, fit \`DecisionTreeClassifier(max_depth=4, random_state=42)\` on the training data and store its **test ROC-AUC** (unrounded float, from \`predict_proba\`) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score

tree = DecisionTreeClassifier(max_depth=4, random_state=42).fit(X_train, y_train)
result = roc_auc_score(y_test, tree.predict_proba(X_test)[:, 1])`,
        hint: '`roc_auc_score(y_test, tree.predict_proba(X_test)[:, 1])`. Passing `tree.predict(X_test)` (0/1 labels) gives a different, worse number.',
        explanation: 'About 0.90. A depth-4 tree has at most 16 leaves, so its scores take few distinct values; AUC uses the probability ranking, which is why you pass `predict_proba(...)[:, 1]`.',
      },
      {
        id: 'ml-7-p2', type: 'numeric', concept: 'gini',
        prompt: 'A tree node holds 100 loan applications, **30** of which defaulted. What is its **Gini impurity**? Give 2 decimals.',
        answer: 0.42, tolerance: 0.005,
        hint: 'Gini = 1 − (p² + (1 − p)²) with p = 0.3.',
        explanation: '1 − (0.3² + 0.7²) = 1 − (0.09 + 0.49) = **0.42**. A pure node scores 0; a 50/50 node scores 0.5.',
      },
      {
        id: 'ml-7-p3', type: 'python', concept: 'overfitting',
        prompt: `Fit an **unlimited-depth** \`DecisionTreeClassifier(random_state=42)\` on the fraud training data. Store \`result = [train_auc, test_auc]\` (ROC-AUC from \`predict_proba\`, unrounded floats).`,
        starter: `${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score

tree = DecisionTreeClassifier(random_state=42).fit(X_train, y_train)
result = [roc_auc_score(y_train, tree.predict_proba(X_train)[:, 1]),
          roc_auc_score(y_test, tree.predict_proba(X_test)[:, 1])]`,
        hint: 'Score the same fitted tree twice: once on `X_train, y_train`, once on `X_test, y_test`.',
        explanation: 'Train AUC = 1.0, test ≈ 0.81. The tree grew until every leaf was pure, memorizing the 43 training fraud cases. The gap between training and test performance is the signature of overfitting (high variance).',
      },
      {
        id: 'ml-7-p4', type: 'mcq', concept: 'decision-tree',
        prompt: 'A depth-3 fraud tree contains the leaf: `spend > 269.63` → `category_Dining > 0.50` → `weights: [0.00, 6.00] class: 1`. What does it mean?',
        choices: [
          'In training, all 6 Dining transactions over about $270 were fraud, so the tree scores such transactions with probability 1.0',
          'Dining transactions over $270 are 6 times more likely to be fraud',
          'The tree is 100% accurate on Dining transactions',
          'Six features were used to reach this leaf',
        ],
        answer: 0,
        explanation: 'Weights are training counts [legit, fraud] in the leaf. A pure leaf predicts probability 1.0, which is overconfident with only 6 rows: one reason to set `min_samples_leaf` or use a forest. It says nothing about other Dining transactions, ratios, or the number of features.',
      },
      {
        id: 'ml-7-p5', type: 'python', concept: 'random-forest-regression',
        prompt: `Regression with a forest: using the charges setup, fit \`RandomForestRegressor(n_estimators=50, min_samples_leaf=5, random_state=42)\` on the training rows and store its **test R²** (\`r2_score\`, unrounded) in \`result\`.`,
        starter: `${CHARGES_SETUP}
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score

result = None  # your code here
`,
        solution: `${CHARGES_SETUP}
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score

rf = RandomForestRegressor(n_estimators=50, min_samples_leaf=5, random_state=42).fit(X_train, y_train)
result = r2_score(y_test, rf.predict(X_test))`,
        hint: 'Same pattern as classification: fit on train, `predict` on test, then `r2_score(y_test, predictions)`.',
        explanation: 'About 0.93, the same as the log-target linear model in ml-6 and far above the dollar-scale linear model (0.72): the forest learns the type × diagnosis interaction without being told. A well-specified linear model can match a forest; a misspecified one cannot.',
      },
    ],
    quiz: [
      {
        id: 'ml-7-q1', type: 'mcq', concept: 'overfitting',
        prompt: 'A decision tree for readmissions scores ROC-AUC **1.00 on training** and **0.58 on test**. What is the most appropriate next step?',
        choices: [
          'Limit complexity (for example `max_depth` or `min_samples_leaf` tuned by cross-validation) or switch to a random forest',
          'Remove the test set; it is clearly unrepresentative',
          'Grow the tree deeper to capture more patterns',
          'Standardize the features before fitting the tree',
        ],
        answer: 0,
        explanation: 'A perfect training score with a weak test score is high variance: constrain the tree or average many trees. Dropping the test set hides the problem, a deeper tree makes it worse, and trees are unaffected by scaling.',
      },
      {
        id: 'ml-7-q2', type: 'multi', concept: 'random-forest',
        prompt: 'Which statements about random forests are true? Select all that apply.',
        choices: [
          'Each tree is trained on a bootstrap sample of the rows',
          'Each split considers only a random subset of the features',
          'Adding more trees does not by itself cause overfitting',
          'Features must be standardized first',
          'A regression forest can predict values above the largest target seen in training',
        ],
        answers: [0, 1, 2],
        explanation: 'Bagging + random feature subsets decorrelate the trees, and averaging more of them only reduces noise. Trees split on thresholds, so scaling is irrelevant. Each prediction is an average of training-leaf means, so a forest cannot exceed the training target range.',
      },
      {
        id: 'ml-7-q3', type: 'numeric', concept: 'gini',
        prompt: 'A node of 100 transactions with 20 fraud is split into a left child of **60 rows with 2 fraud** and a right child of **40 rows with 18 fraud**. What is the **weighted Gini impurity** of the split? Give 3 decimals.',
        answer: 0.237, tolerance: 0.002,
        hint: 'Gini each child, then weight by 60/100 and 40/100.',
        explanation: 'Left: p = 2/60 → 1 − (0.0333² + 0.9667²) ≈ 0.0644. Right: p = 0.45 → 1 − (0.2025 + 0.3025) = 0.495. Weighted: 0.6 × 0.0644 + 0.4 × 0.495 ≈ **0.237**, down from 0.32 in the parent. The tree picks the split with the largest drop.',
      },
      {
        id: 'ml-7-q4', type: 'mcq', concept: 'extrapolation',
        prompt: 'A random forest predicts hospital charges. Next year prices rise 8% across the board, and the model is fed next year\'s procedures. What will happen?',
        choices: [
          'It keeps predicting within this year\'s charge range, because trees predict averages of training leaves; it will under-predict systematically until retrained',
          'It will automatically scale predictions up by 8%',
          'It will raise an error for out-of-range inputs',
          'Nothing: forests extrapolate better than linear models',
        ],
        answer: 0,
        explanation: 'Tree-based models cannot extrapolate beyond the training targets. This is a form of drift (ml-m4): monitor errors and retrain. They do not error on new inputs; they silently return the nearest leaf\'s average.',
      },
      {
        id: 'ml-7-q5', type: 'mcq', concept: 'feature-importance',
        prompt: 'In the fraud forest, `feature_importances_` gives `spend` 0.90 and each category below 0.04, but permutation importance on the test set shows several categories matter a lot. Which explanation fits?',
        choices: [
          'Impurity importance is computed on training data and favors continuous, many-valued features; permutation importance measures the actual drop in held-out performance',
          'Permutation importance is random and should be ignored',
          'The categories only matter in the test set, so the model is overfitting',
          'Impurity importance is always correct; the permutation run used the wrong metric',
        ],
        answer: 0,
        explanation: 'Continuous features offer many split points and collect impurity credit; one-hot columns get a share of a few splits each. Permutation importance (with a fixed `random_state`) asks the practical question: how much worse is the model without this information?',
      },
      {
        id: 'ml-7-q6', type: 'python', concept: 'random-forest',
        prompt: `Fit \`RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42)\` on the fraud training data and store its **test PR-AUC** (\`average_precision_score\` on \`predict_proba(X_test)[:, 1]\`, unrounded) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score

rf = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
result = average_precision_score(y_test, rf.predict_proba(X_test)[:, 1])`,
        explanation: 'About 0.85, versus about 0.45 for the unlimited single tree: averaging 100 decorrelated trees is far more reliable. Without `random_state` you would get a slightly different number on every run.',
      },
      {
        id: 'ml-7-q7', type: 'mcq', concept: 'decision-tree',
        prompt: 'A credit-risk team must give regulators a model whose every decision can be traced by hand. Accuracy of a forest is slightly higher. What is a reasonable choice?',
        choices: [
          'A shallow decision tree or a logistic scorecard, accepting a small accuracy loss for transparency, documented as a deliberate trade-off',
          'The random forest, because higher accuracy always wins',
          'The random forest with `feature_importances_` attached as the explanation',
          'An unlimited-depth tree, since it is still a flowchart',
        ],
        answer: 0,
        explanation: 'When traceability is a requirement, interpretable models are the norm. Global feature importances do not explain individual decisions, and an unlimited tree has hundreds of leaves: technically a flowchart, practically unreadable and overfit.',
      },
    ],
    takeaways: [
      'Trees split greedily to reduce impurity (Gini); they capture non-linearity and interactions without scaling, but deep trees memorize the training data.',
      'Control a tree with `max_depth` / `min_samples_leaf` tuned by cross-validation; compare train vs test scores to spot overfitting.',
      'Random forests average many bootstrap-trained, decorrelated trees: much lower variance, strong default for tabular data; more trees never overfits.',
      'Prefer permutation importance on held-out data over `feature_importances_`; remember trees cannot extrapolate beyond training targets.',
    ],
    tips: [
      'Fit a depth-3 tree early in any classification project and print it: it is a fast sanity check of which features and thresholds carry signal (and a leak detector: a perfect one-split tree is suspicious).',
    ],
    reflection: 'Explain to a fraud-operations manager why one deep tree gives a perfect training score but a worse test score, and why a forest of 100 trees fixes most of that.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-8',
    title: 'Gradient boosting',
    minutes: 65,
    objectives: [
      'Explain boosting as trees added one at a time to fix the current errors, scaled by a learning rate, and contrast it with bagging',
      'Fit `HistGradientBoostingClassifier`/`Regressor` with native categorical and missing-value support and a fixed `random_state`',
      'Tune the few hyperparameters that matter (learning rate, number of iterations with early stopping, tree size) and compare models fairly with cross-validation',
      'Place XGBoost, LightGBM and CatBoost in the industry picture and map their parameters to scikit-learn\'s',
    ],
    body: `
## The idea: learn from your mistakes, a little at a time

A random forest (ml-7) grows many deep trees **independently** and averages them: it attacks **variance**. **Gradient boosting** grows **shallow** trees **one after another**; each new tree is trained to predict the **errors** (residuals) of the model so far, and only a fraction of its prediction (the **learning rate**) is added. It attacks **bias**: every round fixes part of what is still wrong.

For squared error, "fit the residuals" is literally what happens; for other losses (log loss for classification) each tree fits the **gradient** of the loss, which is where the name comes from. You can build it by hand in a loop:

\`\`\`pyrun
${CHARGES_SETUP}
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import root_mean_squared_error

learning_rate = 0.5
pred_train = np.full(len(y_train), y_train.mean())     # round 0: predict the mean for everyone
pred_test = np.full(len(y_test), y_train.mean())
print(f"round  0: test RMSE {root_mean_squared_error(y_test, pred_test):,.0f}")
for r in range(1, 51):
    residual = y_train - pred_train                      # what is still wrong
    tree = DecisionTreeRegressor(max_depth=3, random_state=42).fit(X_train, residual)
    pred_train += learning_rate * tree.predict(X_train)  # take a partial step toward fixing it
    pred_test += learning_rate * tree.predict(X_test)
    if r in (1, 5, 10, 20, 50):
        print(f"round {r:2d}: test RMSE {root_mean_squared_error(y_test, pred_test):,.0f}")
\`\`\`

Each round shaves off error (from ≈ $7,900 for "predict the mean" to ≈ $2,760 after 50 small trees). That loop is the whole algorithm; libraries add speed, regularization and smarter splitting.

| | Random forest (bagging) | Gradient boosting |
|---|---|---|
| Trees | deep, independent, in parallel | shallow, sequential, each fixes the last |
| Reduces mainly | variance | bias |
| More trees… | never overfits, just slower | eventually overfits: choose the count with early stopping |
| Tuning sensitivity | low: good defaults | higher: learning rate, tree size, iterations |
| Typical accuracy on tabular data | strong | often the best |

## HistGradientBoosting: scikit-learn's fast booster

\`HistGradientBoostingClassifier\` / \`Regressor\` bin each feature into at most 255 buckets (histograms) before searching splits, which makes training fast on large data. scikit-learn's docs describe it as inspired by LightGBM. Useful built-ins:

- **Missing values** are handled natively: rows with NaN learn which side of each split to go to. No imputation needed.
- **Categorical features** natively: in 1.8 the default \`categorical_features='from_dtype'\` treats pandas \`category\` columns as categorical. No one-hot needed.
- **Early stopping**: \`early_stopping='auto'\` switches on when the training set has more than 10,000 rows; otherwise turn it on yourself.
- \`class_weight\` for imbalanced data (ml-11), \`monotonic_cst\` to force a feature to only push predictions up or down (useful when a regulator or clinician expects "higher balance never lowers risk").

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

Xc = sp[['spend', 'category']].astype({'category': 'category'})   # native categorical: no dummies
Xc_train, Xc_test = Xc.loc[X_train.index], Xc.loc[X_test.index]   # same rows as the usual split

for params in [{}, {'max_depth': 3}]:
    hgb = HistGradientBoostingClassifier(random_state=42, **params).fit(Xc_train, y_train)
    p = hgb.predict_proba(Xc_test)[:, 1]
    print(f"{str(params):17} iterations={hgb.n_iter_:3d}  ROC-AUC {roc_auc_score(y_test, p):.3f}  PR-AUC {average_precision_score(y_test, p):.3f}")
\`\`\`

Default HGB: ROC-AUC ≈ **0.93**, PR-AUC ≈ **0.79**; shallower trees (\`max_depth=3\`) trade a little ROC-AUC for PR-AUC ≈ **0.82**. Compare the random forest in ml-7 (0.94 / 0.85): on 43 training fraud cases, boosting does **not** automatically win.

## The hyperparameters that matter

| Parameter (scikit-learn HGB) | What it does | Starting point |
|---|---|---|
| \`learning_rate\` | size of each step; smaller = more rounds needed, usually generalizes better | 0.05–0.1 |
| \`max_iter\` | number of trees (rounds) | large, with early stopping |
| \`max_leaf_nodes\` / \`max_depth\` | tree size = how many features can interact | 15–31 leaves, or depth 3–6 |
| \`min_samples_leaf\` | smallest leaf; larger = smoother | 20 (default); raise on small data |
| \`l2_regularization\` | shrinks leaf values | 0, then try 0.1–1 |

Learning rate and number of trees trade off: halve the learning rate and you need roughly twice the trees. Let **early stopping** pick the count: it holds out a validation slice of the training data and stops when the score stops improving.

\`\`\`pyrun
${UPGRADE_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

df['channel'] = df['acquisition_channel'].astype('category')
X = df[['sessions_14d', 'projects_14d', 'is_web', 'channel']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)

for lr in [0.3, 0.1, 0.03]:
    m = HistGradientBoostingClassifier(learning_rate=lr, max_iter=1000, early_stopping=True,
                                       validation_fraction=0.2, n_iter_no_change=20, random_state=42).fit(X_train, y_train)
    print(f"learning_rate={lr:<4}  trees used={m.n_iter_:3d}  test ROC-AUC={roc_auc_score(y_test, m.predict_proba(X_test)[:, 1]):.3f}")
\`\`\`

With default-sized trees (31 leaves) on ~1,000 training users, the validation score stops improving after only a handful of trees at every learning rate: the trees are too big for this data. That is the clue to shrink them.

## Compare fairly: cross-validation against baselines

One train/test split on a small dataset is noisy. Compare candidates with stratified 5-fold CV on the same folds (ml-2):

\`\`\`pyrun
${UPGRADE_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedKFold, cross_val_score

df['channel'] = df['acquisition_channel'].astype('category')
X = df[['sessions_14d', 'projects_14d', 'is_web', 'channel']]
X_dummies = pd.get_dummies(X, dtype=float)                       # for models without native categoricals
y = df['upgraded']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

candidates = {
    'logistic regression': (make_pipeline(StandardScaler(), LogisticRegression()), X_dummies),
    'random forest': (RandomForestClassifier(n_estimators=50, min_samples_leaf=10, random_state=42), X_dummies),
    'HGB, defaults': (HistGradientBoostingClassifier(random_state=42), X),
    'HGB, shallow + slow': (HistGradientBoostingClassifier(max_depth=2, learning_rate=0.05, random_state=42), X),
}
rows = []
for name, (model, data) in candidates.items():
    scores = cross_val_score(model, data, y, cv=cv, scoring='roc_auc')
    rows.append({'model': name, 'cv_roc_auc_mean': scores.mean(), 'cv_std': scores.std()})
pd.DataFrame(rows).round(3)
\`\`\`

- Default HGB is the **worst** (≈ 0.64): 31-leaf trees overfit 1,100 rows with weak signal. Shallow, slow boosting is the **best** (≈ 0.70), but logistic regression and the forest are within about one standard deviation.
- The honest conclusion: with four features and weak signal, the model family barely matters; **better features** (what users did, not just how often) would. On large, messy tables with many features, missing values and interactions (claims, transaction streams, clickstreams), tuned boosting usually pulls clearly ahead, which is why it dominates Kaggle tabular competitions and production tabular ML.

## XGBoost, LightGBM, CatBoost: where they fit

In industry the three big gradient-boosting libraries are:

- **XGBoost** (2014): made boosting fast and regularized; long the default in finance and Kaggle.
- **LightGBM** (Microsoft): histogram-based, grows trees leaf-wise; very fast on large data.
- **CatBoost** (Yandex): strong built-in handling of high-cardinality categoricals.

All three offer a scikit-learn-style API, so pipelines, \`cross_val_score\` and the metrics in this module work the same. They are not installed in this browser environment; on your own machine (\`pip install xgboost lightgbm\`) the code looks like this:

\`\`\`python
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier

xgb = XGBClassifier(n_estimators=500, learning_rate=0.05, max_depth=4,
                    subsample=0.8, colsample_bytree=0.8, random_state=42)
lgbm = LGBMClassifier(n_estimators=500, learning_rate=0.05, num_leaves=15, random_state=42)
xgb.fit(X_train, y_train)
p = xgb.predict_proba(X_test)[:, 1]          # same as scikit-learn
\`\`\`

| Idea | scikit-learn HGB | XGBoost | LightGBM |
|---|---|---|---|
| number of trees | \`max_iter\` | \`n_estimators\` | \`n_estimators\` |
| tree size | \`max_leaf_nodes\`, \`max_depth\` | \`max_depth\` | \`num_leaves\` |
| smallest leaf | \`min_samples_leaf\` | \`min_child_weight\` (a hessian sum, not a row count) | \`min_child_samples\` |
| L2 penalty | \`l2_regularization\` | \`reg_lambda\` | \`reg_lambda\` |
| class imbalance | \`class_weight\` | \`scale_pos_weight\` | \`class_weight\` / \`scale_pos_weight\` |

Defaults and APIs change between releases (early-stopping arguments in particular), so check each library's official docs for the version you use. For learning and most mid-size work, scikit-learn's HGB is enough; knowing that the concepts transfer is what interviews test.

## Common mistakes

- Trusting default hyperparameters on small data (31-leaf trees overfit a few thousand rows).
- Picking the number of trees by looking at the test set instead of early stopping or CV.
- Declaring a winner from one split when the gap is smaller than the CV standard deviation.
- One-hot encoding a high-cardinality column for HGB when a \`category\` dtype would do (HGB supports at most 255 categories per feature in recent versions; more must be grouped or encoded).
- Forgetting \`random_state\` (randomness enters through early-stopping validation splits and subsampling).

> **Interview tip:** "Random forest vs gradient boosting?" Bagging vs boosting; parallel deep trees vs sequential shallow trees; variance vs bias; forests are hard to overfit with more trees, boosting needs early stopping and more tuning but usually wins on tabular data. Then add: "I always compare against a logistic regression baseline with cross-validation."

> **On the job:**
> - **Finance:** boosting models score card transactions and credit applications; monotonic constraints and explanation tools (SHAP, ml-m4) help satisfy model-risk reviews.
> - **Healthcare:** claims-based risk and readmission models with hundreds of features and many missing values are a natural fit for boosting's native NaN handling.
> - **Product:** churn, conversion and ranking models; LightGBM and XGBoost are common in production feature pipelines.

> **AI in practice:** Assistants happily produce a 20-parameter XGBoost grid search. Before running it, ask: is there a baseline? Is the comparison cross-validated? Does the search use early stopping instead of a huge \`n_estimators\` grid? A good tuned HGB often matches an over-engineered search in a fraction of the time.
`,
    resources: [
      { title: 'scikit-learn: Ensembles (gradient boosting, random forests)', url: 'https://scikit-learn.org/stable/modules/ensemble.html', kind: 'docs' },
      kaggleInter,
      yt('StatQuest gradient boost', 'StatQuest: gradient boosting explained'),
    ],
    practice: [
      {
        id: 'ml-8-p1', type: 'python', concept: 'hist-gradient-boosting',
        prompt: `Fit \`HistGradientBoostingClassifier(random_state=42)\` on the fraud data using **native categoricals**: build \`Xc = sp[['spend', 'category']].astype({'category': 'category'})\` and use the **same rows** as the usual split (\`Xc.loc[X_train.index]\`, \`Xc.loc[X_test.index]\`). Store the **test PR-AUC** (\`average_precision_score\`, unrounded) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score

Xc = sp[['spend', 'category']].astype({'category': 'category'})
Xc_train, Xc_test = Xc.loc[X_train.index], Xc.loc[X_test.index]
hgb = HistGradientBoostingClassifier(random_state=42).fit(Xc_train, y_train)
result = average_precision_score(y_test, hgb.predict_proba(Xc_test)[:, 1])`,
        hint: 'With `categorical_features=\'from_dtype\'` (the 1.8 default), any pandas `category` column is treated as categorical automatically.',
        explanation: 'About 0.79. Reusing `X_train.index` guarantees the same transactions as every other model in this module, so comparisons are fair. With a `str` column instead of `category`, HGB would raise an error asking you to encode it.',
      },
      {
        id: 'ml-8-p2', type: 'python', concept: 'boosting-idea',
        prompt: `Implement boosting by hand on the charges data: start both train and test predictions at \`y_train.mean()\`; then for **10 rounds** fit \`DecisionTreeRegressor(max_depth=3, random_state=42)\` to the current **training residuals** and add **0.5 ×** its predictions to both the train and test predictions. Store the final **test RMSE** (\`root_mean_squared_error\`, unrounded) in \`result\`.`,
        starter: `${CHARGES_SETUP}
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import root_mean_squared_error

result = None  # your code here
`,
        solution: `${CHARGES_SETUP}
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import root_mean_squared_error

pred_train = np.full(len(y_train), y_train.mean())
pred_test = np.full(len(y_test), y_train.mean())
for r in range(10):
    tree = DecisionTreeRegressor(max_depth=3, random_state=42).fit(X_train, y_train - pred_train)
    pred_train += 0.5 * tree.predict(X_train)
    pred_test += 0.5 * tree.predict(X_test)
result = root_mean_squared_error(y_test, pred_test)`,
        hint: 'Residuals are always computed on the **training** predictions: `y_train - pred_train`. The test predictions just receive the same updates.',
        explanation: 'About $4,365, down from about $7,890 for "predict the mean". The trees are fit only to training residuals; test predictions get the same updates, just like `model.predict` on new data. Never compute residuals on the test set: that would be training on it.',
      },
      {
        id: 'ml-8-p3', type: 'numeric', concept: 'boosting-idea',
        prompt: 'A boosting model starts by predicting the mean claim cost, **$1,000**, for a patient whose actual cost is **$1,800**. The first tree predicts this patient\'s residual as **$600**; the learning rate is **0.1**. What is the prediction after round 1, in dollars?',
        answer: 1060, tolerance: 0.5,
        hint: 'New prediction = old prediction + learning_rate × tree prediction.',
        explanation: '1,000 + 0.1 × 600 = **$1,060**. The model moves only a little toward the target each round; many small steps generalize better than one big one.',
      },
      {
        id: 'ml-8-p4', type: 'mcq', concept: 'bagging-vs-boosting',
        prompt: 'Which statement best contrasts random forests and gradient boosting?',
        choices: [
          'Forests average deep trees trained independently on bootstrap samples (reducing variance); boosting adds shallow trees sequentially, each fitting the current errors (reducing bias)',
          'Forests use shallow trees and boosting uses deep trees',
          'Boosting trains its trees in parallel, so it is always faster',
          'Both are the same algorithm with different default parameters',
        ],
        answer: 0,
        explanation: 'The sequential, error-correcting nature of boosting is the key difference. Typical tree sizes are the reverse of the second choice; boosting is inherently sequential across rounds (libraries parallelize work within a round).',
      },
      {
        id: 'ml-8-p5', type: 'python', concept: 'early-stopping',
        prompt: `Using the upgrade setup with \`df['channel'] = df['acquisition_channel'].astype('category')\`, features \`['sessions_14d', 'projects_14d', 'is_web', 'channel']\` and the split \`train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)\`, fit \`HistGradientBoostingClassifier(max_depth=2, learning_rate=0.05, max_iter=1000, early_stopping=True, validation_fraction=0.2, n_iter_no_change=20, random_state=42)\`. Store the number of trees it kept, \`n_iter_\` (an int), in \`result\`.`,
        starter: `${UPGRADE_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import train_test_split

result = None  # your code here
`,
        solution: `${UPGRADE_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import train_test_split

df['channel'] = df['acquisition_channel'].astype('category')
X = df[['sessions_14d', 'projects_14d', 'is_web', 'channel']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
model = HistGradientBoostingClassifier(max_depth=2, learning_rate=0.05, max_iter=1000, early_stopping=True,
                                       validation_fraction=0.2, n_iter_no_change=20, random_state=42).fit(X_train, y_train)
result = int(model.n_iter_)`,
        hint: 'After fitting, `model.n_iter_` holds the number of boosting iterations actually run.',
        explanation: 'Small trees and a small learning rate let the model run for many more rounds before the validation score stalls than the default 31-leaf trees did in the lesson. `random_state` fixes which 20% of the training rows become the validation slice, so the count is reproducible.',
      },
    ],
    quiz: [
      {
        id: 'ml-8-q1', type: 'mcq', concept: 'bagging-vs-boosting',
        prompt: 'You keep adding trees to a gradient boosting model with learning rate 0.3 and no early stopping. Training loss keeps falling; validation loss falls, then rises. What is happening, and what is the fix?',
        choices: [
          'The model is overfitting as later trees fit noise; choose the number of trees with early stopping on a validation set (or CV), and consider a smaller learning rate',
          'Nothing is wrong: more trees never overfit',
          'The validation set is broken; evaluate on training loss instead',
          'The learning rate is too small; raise it to 1.0',
        ],
        answer: 0,
        explanation: '"More trees never overfit" is true for random forests, not boosting: each boosting round fits the remaining errors, and eventually those are noise. Early stopping picks the round where validation loss is lowest.',
      },
      {
        id: 'ml-8-q2', type: 'multi', concept: 'hist-gradient-boosting',
        prompt: 'Which are true of scikit-learn 1.8\'s `HistGradientBoostingClassifier`? Select all that apply.',
        choices: [
          'It handles missing values (NaN) without imputation',
          'It treats pandas `category` columns as categorical by default',
          'It bins features into at most 255 buckets to speed up split finding',
          'Early stopping turns on automatically only when the training set has more than 10,000 rows',
          'Features must be standardized first',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Native NaN support, `categorical_features=\'from_dtype\'`, histogram binning (`max_bins=255`) and `early_stopping=\'auto\'` (on above 10,000 samples) are all documented behaviors. Like all tree models it ignores feature scale.',
      },
      {
        id: 'ml-8-q3', type: 'mcq', concept: 'learning-rate',
        prompt: 'You lower `learning_rate` from 0.1 to 0.02 and keep everything else the same, including `max_iter=100` with early stopping off. What do you expect?',
        choices: [
          'The model will likely underfit: each tree contributes 5× less, so it needs roughly 5× more iterations to reach a similar fit',
          'Training becomes 5× slower per tree',
          'Nothing changes; the learning rate only affects the first tree',
          'The model overfits more because the steps are smaller',
        ],
        answer: 0,
        explanation: 'Learning rate and number of trees trade off. Smaller steps usually generalize better, but only if you allow (or early stopping finds) enough rounds. The time per tree does not depend on the learning rate.',
      },
      {
        id: 'ml-8-q4', type: 'mcq', concept: 'model-comparison',
        prompt: 'Five-fold CV ROC-AUC for the upgrade model: logistic regression 0.673 (±0.04), random forest 0.679 (±0.03), default HGB 0.638 (±0.03), shallow slow HGB 0.698 (±0.02). What is the most defensible conclusion?',
        choices: [
          'Default HGB overfits this small, weak-signal dataset; tuned boosting is slightly best but within noise of the simpler models, so prefer the simplest adequate model and invest in better features',
          'Gradient boosting is clearly superior: deploy the shallow HGB and stop',
          'Logistic regression is useless at 0.673',
          'The CV must be wrong because boosting should always win',
        ],
        answer: 0,
        explanation: 'Differences of 0.01–0.03 with standard deviations of 0.02–0.04 across folds are not decisive. The large drop for default HGB is informative (overfitting). "Boosting always wins" is a myth; small, simple problems often tie.',
      },
      {
        id: 'ml-8-q5', type: 'mcq', concept: 'xgboost-lightgbm',
        prompt: 'A job posting for a fraud data scientist lists "XGBoost/LightGBM". You have only used scikit-learn\'s HistGradientBoosting. What is accurate to say in the interview?',
        choices: [
          'They are gradient-boosted tree libraries with scikit-learn-style APIs; the concepts (learning rate, number of trees with early stopping, tree size, regularization, class imbalance) map directly, and HGB was inspired by LightGBM',
          'They are deep-learning frameworks unrelated to tree models',
          'They are only for regression, not classification',
          'They cannot be used inside scikit-learn pipelines or cross-validation',
        ],
        answer: 0,
        explanation: 'XGBoost and LightGBM implement the same family of models and expose `fit`/`predict_proba`, so they work with scikit-learn tools. Saying how parameters map (`num_leaves` ↔ `max_leaf_nodes`, `n_estimators` ↔ `max_iter`) shows real understanding.',
      },
      {
        id: 'ml-8-q6', type: 'python', concept: 'hist-gradient-boosting',
        prompt: `Using the charges setup, fit \`HistGradientBoostingRegressor(random_state=42)\` on the training rows and store the **test RMSE** (\`root_mean_squared_error\`, unrounded) in \`result\`.`,
        starter: `${CHARGES_SETUP}
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import root_mean_squared_error

result = None  # your code here
`,
        solution: `${CHARGES_SETUP}
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import root_mean_squared_error

model = HistGradientBoostingRegressor(random_state=42).fit(X_train, y_train)
result = root_mean_squared_error(y_test, model.predict(X_test))`,
        explanation: 'About $2,097: the same as the log-target linear model in ml-6 (≈ $2,081). Boosting finds the type × diagnosis interaction automatically; the linear model needed the right transformation. `root_mean_squared_error` replaced `mean_squared_error(..., squared=False)`, which was removed.',
      },
      {
        id: 'ml-8-q7', type: 'mcq', concept: 'xgboost-lightgbm',
        prompt: 'Which scikit-learn HGB parameter corresponds most closely to LightGBM\'s `num_leaves`?',
        choices: ['max_leaf_nodes', 'max_iter', 'min_samples_leaf', 'max_bins'],
        answer: 0,
        explanation: 'Both cap the number of leaves per tree. `max_iter` is the number of trees (`n_estimators`), `min_samples_leaf` the smallest leaf (`min_child_samples`), and `max_bins` the histogram resolution.',
      },
    ],
    takeaways: [
      'Boosting adds shallow trees sequentially, each fitting the current errors and scaled by a learning rate; forests average independent deep trees.',
      'HistGradientBoosting is fast and handles NaN and pandas `category` columns natively; set `random_state` and use early stopping to choose the number of trees.',
      'Tune learning rate, tree size and leaf size; on small, weak-signal data defaults overfit and simple models often tie, so compare with CV against a logistic baseline.',
      'XGBoost, LightGBM and CatBoost are the industry libraries for the same idea; their parameters map onto scikit-learn\'s.',
    ],
    tips: [
      'A solid default recipe: HGB with `learning_rate=0.05`, `max_iter=1000`, early stopping on, `max_leaf_nodes` 15–31, then tune `min_samples_leaf` and `l2_regularization` with CV.',
    ],
    reflection: 'Explain gradient boosting to a finance colleague using the "learn from your mistakes a little at a time" idea, and say when you would still ship a logistic regression instead.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-9',
    title: 'Evaluating models: the right metric for the question',
    minutes: 75,
    objectives: [
      'Build a confusion matrix at a threshold and compute accuracy, precision, recall, specificity and F1 by hand and with scikit-learn',
      'Explain ROC-AUC and PR-AUC, what each baseline is, and when PR-AUC is the better summary',
      'Check calibration with a reliability table/curve and the Brier score, and know what breaks it',
      'Choose and compute regression metrics (MAE, RMSE, R², MAPE) and compare them against a naive baseline',
    ],
    body: `
## One model, many numbers

A model outputs **scores**. Every metric answers a different question about those scores:

| Question | Metric family |
|---|---|
| At our chosen cutoff, how many alerts are right, and how many cases do we catch? | confusion matrix: precision, recall, F1 |
| Across all cutoffs, does the model **rank** positives above negatives? | ROC-AUC, PR-AUC |
| When it says 20%, does it happen about 20% of the time? | calibration, Brier score |
| For a number (cost, LOS), how far off are we, in units? | MAE, RMSE, R² |

Google's ML Crash Course covers these in its *Classification* module (thresholds, confusion matrix, ROC/AUC, prediction bias). Here we compute them on our fraud model: the random forest from ml-7, scored on the 1,509 test transactions (19 fraud).

## Confusion matrix at a threshold

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score, accuracy_score

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]          # fraud scores for the test transactions

pred = (p_test >= 0.5).astype(int)                  # flag if score >= 0.5 (what .predict does)
tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
print(f"TN={tn}  FP={fp}  FN={fn}  TP={tp}")
print(f"accuracy  {accuracy_score(y_test, pred):.4f}   (always 'legit' would score {1 - y_test.mean():.4f})")
print(f"precision {precision_score(y_test, pred):.3f}   recall {recall_score(y_test, pred):.3f}   F1 {f1_score(y_test, pred):.3f}")
\`\`\`

\`confusion_matrix(y_true, y_pred)\` puts **actual** classes in rows and **predicted** in columns, ordered [0, 1], so \`.ravel()\` gives **TN, FP, FN, TP** in that order. At 0.5 the forest flags 12 transactions, all fraud (precision 1.0), but misses 7 of 19 (recall ≈ 0.63).

| Metric | Formula | Plain words | Other names |
|---|---|---|---|
| Precision | TP / (TP + FP) | of the flagged, how many are real? | positive predictive value (PPV) |
| Recall | TP / (TP + FN) | of the real cases, how many did we catch? | sensitivity, true positive rate (TPR) |
| Specificity | TN / (TN + FP) | of the negatives, how many did we leave alone? | true negative rate |
| False positive rate | FP / (FP + TN) | share of negatives wrongly flagged | 1 − specificity |
| F1 | 2·P·R / (P + R) | harmonic mean of precision and recall | |
| Accuracy | (TP + TN) / all | share of all rows right | |

- **Accuracy is nearly useless here**: "never fraud" scores 98.7%. ml-11 goes deeper.
- F1 weights precision and recall equally; the business rarely does. \`fbeta_score(..., beta=2)\` weights recall more. Better still, use costs (ml-10).
- Healthcare uses sensitivity/specificity/PPV; ML papers use recall/precision. Same numbers.

## ROC-AUC and PR-AUC: ranking quality across all thresholds

Move the threshold from 1 down to 0 and record two curves:

- **ROC curve:** true positive rate (recall) vs false positive rate. **ROC-AUC** = the probability that a randomly chosen positive gets a higher score than a randomly chosen negative. 0.5 = coin flip, 1.0 = perfect ranking.
- **Precision-recall curve:** precision vs recall. **PR-AUC** (scikit-learn's \`average_precision_score\`) summarizes it. Its no-skill baseline is the **prevalence** (1.3% here), not 0.5.

\`\`\`pyrun
${FRAUD_SETUP}
import matplotlib.pyplot as plt
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import RocCurveDisplay, PrecisionRecallDisplay, roc_auc_score, average_precision_score

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
print(f"ROC-AUC {roc_auc_score(y_test, p_test):.3f} (random = 0.5)")
print(f"PR-AUC  {average_precision_score(y_test, p_test):.3f} (random = prevalence = {y_test.mean():.3f})")

fig, axes = plt.subplots(1, 2, figsize=(9, 3.8))
RocCurveDisplay.from_predictions(y_test, p_test, ax=axes[0], name='forest')
axes[0].plot([0, 1], [0, 1], linestyle='--', color='gray')
PrecisionRecallDisplay.from_predictions(y_test, p_test, ax=axes[1], name='forest')
axes[1].axhline(y_test.mean(), linestyle='--', color='gray')
plt.tight_layout()
\`\`\`

ROC-AUC ≈ **0.94**, PR-AUC ≈ **0.85** against a 0.013 baseline: a strong ranking.

**Which to report?** ROC-AUC does not change with prevalence, which is good for comparing populations but hides a problem with rare events: the false positive *rate* is divided by a huge number of negatives, so even 1% FPR on 1,000,000 legitimate transactions is 10,000 false alerts. PR-AUC is built from precision, which counts those alerts directly. For rare-event problems (fraud, rare diagnoses, churn among a few big accounts) report **PR-AUC alongside ROC-AUC**, and always state the prevalence.

## Calibration: can you trust the probability itself?

A model is **calibrated** if, among cases scored around 20%, about 20% turn out positive. Ranking metrics ignore this; but anything that multiplies probabilities by dollars (expected value, ml-10), sums them (expected readmissions on a unit) or shows them to a clinician needs it.

Check it on the upgrade model, which has more positives to work with (63 in the test set), and compare with the same model trained with \`class_weight='balanced'\` (ml-11):

\`\`\`pyrun
${UPGRADE_SETUP}
import matplotlib.pyplot as plt
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.calibration import CalibrationDisplay
from sklearn.metrics import brier_score_loss, roc_auc_score

X = df[['sessions_14d', 'projects_14d', 'is_web']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
plain = LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1]
weighted = LogisticRegression(class_weight='balanced').fit(X_train, y_train).predict_proba(X_test)[:, 1]

for name, p in [('plain', plain), ('balanced', weighted)]:
    print(f"{name:9} mean predicted {p.mean():.3f} vs actual {y_test.mean():.3f} | Brier {brier_score_loss(y_test, p):.3f} | ROC-AUC {roc_auc_score(y_test, p):.3f}")

fig, ax = plt.subplots(figsize=(4.5, 4))
CalibrationDisplay.from_predictions(y_test, plain, n_bins=5, strategy='quantile', ax=ax, name='plain')
CalibrationDisplay.from_predictions(y_test, weighted, n_bins=5, strategy='quantile', ax=ax, name='balanced')
plt.show()
\`\`\`

- Plain logistic regression: mean prediction 0.148 vs actual 0.148, points near the diagonal. Calibrated enough to use as probabilities.
- \`class_weight='balanced'\`: **same ROC-AUC** (identical ranking) but every probability is inflated (mean ≈ 0.48 vs 0.15) and the Brier score nearly doubles. Reweighting and resampling change *probabilities*, not just "how much the model cares about positives".
- **Brier score** = mean of (p − y)²: lower is better; it rewards both ranking and calibration.
- Fixes: \`CalibratedClassifierCV\` (sigmoid/Platt or isotonic, fit on held-out folds), or simply do not reweight when you need probabilities. Tree ensembles and boosting are often miscalibrated on small data; check before using their scores as risks.

## Regression metrics

| Metric | What it measures | Use when |
|---|---|---|
| **MAE** | average absolute error, in units | typical error a stakeholder understands ("off by $1,000 on average"); robust to outliers |
| **RMSE** | square root of mean squared error, in units | big misses are much worse than small ones (budgets, capacity) |
| **R²** | share of variance explained vs predicting the mean | comparing models on the same data; not comparable across datasets |
| **MAPE** | mean absolute % error | scale-free forecasting; **breaks** near zero (one $5 actual can dominate) |

\`\`\`pyrun
${CHARGES_SETUP}
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

preds = {
    'baseline: training mean': np.full(len(y_test), y_train.mean()),
    'linear, dollars': LinearRegression().fit(X_train, y_train).predict(X_test),
    'linear, log target': np.exp(LinearRegression().fit(X_train, np.log(y_train)).predict(X_test)),
    'HGB regressor': HistGradientBoostingRegressor(random_state=42).fit(X_train, y_train).predict(X_test),
}
rows = [{'model': k, 'MAE': mean_absolute_error(y_test, p), 'RMSE': root_mean_squared_error(y_test, p),
         'R2': r2_score(y_test, p), 'sum pred / sum actual': p.sum() / y_test.sum()} for k, p in preds.items()]
pd.DataFrame(rows).round(3)
\`\`\`

- Always include a **naive baseline**: the mean (or last year's value, or the median). R² is exactly "how much better than predicting the mean".
- RMSE > MAE always; a big gap means a few large misses.
- The last column checks **bias in totals**. The log model sums to about 2% below the actual total (it predicts closer to medians than means); part of any gap is just this particular test sample (even the training mean is 0.8% off). If finance will add predictions into a budget, check this column.
- \`root_mean_squared_error\` is the 1.4+ way; the old \`mean_squared_error(..., squared=False)\` no longer exists in 1.8.

## Common mistakes

- Reporting accuracy on imbalanced data; reporting F1 without saying which threshold.
- Computing AUC from \`.predict()\` labels instead of \`predict_proba\` scores (you get the AUC of one threshold).
- Comparing PR-AUC across datasets with different prevalence.
- Reading a ranking metric as proof the probabilities are right (or vice versa).
- Evaluating on the training data, or reusing the test set to tune many choices (ml-2).
- Reporting one number from 19 positive cases as if it were precise: add a CV spread or a bootstrap CI (stats track).

> **Interview tip:** Have a crisp example ready: "For a sepsis alert, recall is the share of septic patients we catch; precision is the share of alerts that are real. Low precision means alarm fatigue; low recall means missed patients. Which matters more depends on the cost of each error." And define ROC-AUC as a ranking probability, not "accuracy".

> **On the job:**
> - **Healthcare:** screening tests are reported as sensitivity, specificity and PPV; calibration matters when risk scores are shown to clinicians or used to staff care management.
> - **Finance:** fraud teams track precision of the alert queue and recall in **dollars** (share of fraud losses caught), not just counts; credit models are reviewed on AUC (often reported as Gini = 2·AUC − 1) plus calibration by score band.
> - **Product:** propensity models are judged on ranking (AUC, lift in the top decile) because campaigns target the top of the list.

> **AI in practice:** When an assistant reports "the model achieves 99% accuracy", ask: what is the prevalence, what are precision and recall at the threshold you will use, and what are ROC-AUC and PR-AUC on held-out data? Then recompute one number yourself from the confusion matrix.
`,
    resources: [
      mlcc,
      { title: 'scikit-learn: Metrics and scoring (user guide)', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html', kind: 'docs' },
      yt('StatQuest ROC and AUC clearly explained', 'StatQuest: ROC and AUC'),
    ],
    practice: [
      {
        id: 'ml-9-p1', type: 'numeric', concept: 'precision-recall',
        prompt: 'A readmission model flags **100** patients; **40** of them are actually readmitted. In total **50** patients were readmitted, out of **1,000** discharges. What is the model\'s **F1 score**? Give 3 decimals.',
        answer: 0.533, tolerance: 0.002,
        hint: 'TP = 40, FP = 60, FN = 10. Precision = 40/100, recall = 40/50.',
        explanation: 'Precision = 0.40, recall = 0.80, F1 = 2·0.4·0.8 / (0.4 + 0.8) = 0.64 / 1.2 ≈ **0.533**. Accuracy would be (40 + 890) / 1,000 = 0.93, which sounds great and says little.',
      },
      {
        id: 'ml-9-p2', type: 'python', concept: 'confusion-matrix',
        prompt: `Using the fraud forest, flag transactions with score **≥ 0.2**. Store \`result = [tn, fp, fn, tp]\` (four ints, in that order) from \`confusion_matrix\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
pred = (p_test >= 0.2).astype(int)
tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
result = [int(tn), int(fp), int(fn), int(tp)]`,
        hint: '`confusion_matrix(y_true, y_pred).ravel()` returns TN, FP, FN, TP for 0/1 labels.',
        explanation: '[1484, 6, 3, 16]: lowering the threshold from 0.5 to 0.2 catches 4 more fraud cases (16 of 19) at the price of 6 false alerts. Precision 16/22 ≈ 0.73, recall 16/19 ≈ 0.84. Watch the argument order: `confusion_matrix(y_pred, y_true)` silently swaps FP and FN.',
      },
      {
        id: 'ml-9-p3', type: 'python', concept: 'roc-auc',
        prompt: `Compute ROC-AUC **by its definition**: the share of (fraud, legit) pairs in the test set where the fraud transaction has the **higher** score, counting ties as half. Store it in \`result\` (unrounded float); it should equal \`roc_auc_score(y_test, p_test)\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
pos = p_test[y_test.to_numpy() == 1]   # scores of the 19 fraud cases
neg = p_test[y_test.to_numpy() == 0]   # scores of the legit transactions

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
pos = p_test[y_test.to_numpy() == 1]
neg = p_test[y_test.to_numpy() == 0]
diff = pos[:, None] - neg[None, :]          # every (fraud, legit) pair: 19 x 1,490
result = float(((diff > 0).sum() + 0.5 * (diff == 0).sum()) / diff.size)`,
        hint: 'Broadcasting: `pos[:, None] - neg[None, :]` is a 19 × 1,490 matrix of score differences. Count positives, add half the zeros, divide by the number of pairs.',
        explanation: 'About 0.944, identical to `roc_auc_score`. This is the definition interviewers want: the probability that a random positive is ranked above a random negative. It is also why AUC ignores the threshold and the calibration of the scores.',
      },
      {
        id: 'ml-9-p4', type: 'python', concept: 'regression-metrics',
        prompt: `Using the charges setup, fit \`HistGradientBoostingRegressor(random_state=42)\` on the training rows. Store \`result = [mae, rmse, r2]\` on the test rows (unrounded floats, in that order).`,
        starter: `${CHARGES_SETUP}
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

result = None  # your code here
`,
        solution: `${CHARGES_SETUP}
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

pred = HistGradientBoostingRegressor(random_state=42).fit(X_train, y_train).predict(X_test)
result = [mean_absolute_error(y_test, pred), root_mean_squared_error(y_test, pred), r2_score(y_test, pred)]`,
        hint: 'All three take `(y_true, y_pred)`.',
        explanation: 'MAE ≈ $1,006, RMSE ≈ $2,097, R² ≈ 0.93. RMSE is about twice MAE: a few expensive encounters (inpatient cancer and heart-failure stays) produce large misses. For a budget, RMSE and the bias of the total matter; for "how far off is a typical estimate", quote MAE.',
      },
      {
        id: 'ml-9-p5', type: 'mcq', concept: 'pr-auc',
        prompt: 'Two fraud models are tested on the same data (prevalence 1.3%). Model A: ROC-AUC 0.95, PR-AUC 0.30. Model B: ROC-AUC 0.93, PR-AUC 0.55. The fraud team can review only a small number of alerts per day. Which is more relevant, and why?',
        choices: [
          'Model B: PR-AUC reflects precision among the top-scored cases, which drives how many reviewed alerts are real when the queue is small',
          'Model A: higher ROC-AUC always means a better model',
          'Neither: with 1.3% prevalence both are below 0.5 and worse than random',
          'Model A, because PR-AUC is only for balanced data',
        ],
        answer: 0,
        explanation: 'ROC-AUC can be high while the top of the list is still dominated by false positives, because FPR divides by the huge number of legitimate transactions. PR-AUC\'s random baseline is the prevalence (0.013), so both are far above random; PR-AUC is precisely the metric for imbalanced data.',
      },
    ],
    quiz: [
      {
        id: 'ml-9-q1', type: 'numeric', concept: 'precision-recall',
        prompt: 'A model has precision **0.5** and recall **0.8**. What is its F1 score? Give 3 decimals.',
        answer: 0.615, tolerance: 0.002,
        explanation: 'F1 = 2·0.5·0.8 / (0.5 + 0.8) = 0.8 / 1.3 ≈ **0.615**. The harmonic mean is pulled toward the smaller value (the arithmetic mean would be 0.65).',
      },
      {
        id: 'ml-9-q2', type: 'numeric', concept: 'accuracy-paradox',
        prompt: 'In a test set of **1,509** transactions with **19** fraud cases, what accuracy does a "model" that **never** flags fraud achieve? Give 4 decimals.',
        answer: 0.9874, tolerance: 0.0001,
        explanation: '(1,509 − 19) / 1,509 = 1,490 / 1,509 ≈ **0.9874**. Any accuracy you report on this data must beat 98.7% to mean anything, and even then accuracy says nothing about how many fraud cases you catch.',
      },
      {
        id: 'ml-9-q3', type: 'mcq', concept: 'roc-auc',
        prompt: 'A readmission model has ROC-AUC 0.72. Which interpretation is correct?',
        choices: [
          'If you pick one readmitted and one non-readmitted patient at random, the model gives the readmitted patient the higher score 72% of the time',
          'The model is correct for 72% of patients',
          '72% of flagged patients are readmitted',
          'The model catches 72% of readmissions',
        ],
        answer: 0,
        explanation: 'AUC is a ranking probability across all thresholds. Accuracy, precision and recall each require choosing a threshold first.',
      },
      {
        id: 'ml-9-q4', type: 'multi', concept: 'threshold-dependence',
        prompt: 'Which metrics depend on the classification threshold you choose? Select all that apply.',
        choices: ['Precision', 'Recall', 'F1', 'ROC-AUC', 'PR-AUC (average precision)', 'Brier score'],
        answers: [0, 1, 2],
        explanation: 'Precision, recall and F1 are computed from 0/1 predictions at one cutoff. ROC-AUC and PR-AUC summarize all cutoffs; the Brier score uses the probabilities directly.',
      },
      {
        id: 'ml-9-q5', type: 'mcq', concept: 'calibration',
        prompt: 'A care-management team will use predicted readmission probabilities to estimate how many readmissions to expect per unit next month (by summing them). The model has good AUC but was trained with `class_weight=\'balanced\'`. What should you do first?',
        choices: [
          'Check calibration on held-out data (reliability curve, mean predicted vs actual, Brier); expect inflated probabilities and recalibrate (e.g. CalibratedClassifierCV) or retrain without weights',
          'Nothing: good AUC means the probabilities are accurate',
          'Divide every probability by 2',
          'Switch to accuracy as the metric',
        ],
        answer: 0,
        explanation: 'AUC only measures ranking. Class weighting shifts probabilities upward (in the lesson, mean 0.48 vs an actual 0.15), so summed "expected readmissions" would be far too high. Fix it with a proper calibration method on held-out data, not an arbitrary factor.',
      },
      {
        id: 'ml-9-q6', type: 'python', concept: 'calibration',
        prompt: `Using the upgrade setup, features \`['sessions_14d', 'projects_14d', 'is_web']\` and \`train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)\`, fit a plain \`LogisticRegression()\`. Store its **Brier score** on the test set (\`brier_score_loss\`, unrounded) in \`result\`.`,
        starter: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import brier_score_loss

result = None  # your code here
`,
        solution: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import brier_score_loss

X = df[['sessions_14d', 'projects_14d', 'is_web']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
p = LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1]
result = brier_score_loss(y_test, p)`,
        explanation: 'About 0.122. For context, always predicting the base rate (0.148) scores about 0.148 × 0.852 ≈ 0.126, so the model improves only modestly: the features carry weak signal. The balanced-weight version in the lesson scored about 0.23, worse than that constant.',
      },
      {
        id: 'ml-9-q7', type: 'mcq', concept: 'regression-metrics',
        prompt: 'You forecast monthly **paid amounts per clinic**. Some small clinics have months with nearly $0 paid. A stakeholder asks for MAPE. What is the main risk?',
        choices: [
          'MAPE divides by the actual value, so near-zero months produce enormous percentage errors that dominate the average; prefer MAE/RMSE or a weighted percentage error such as WAPE (sum of absolute errors / sum of actuals)',
          'MAPE is always lower than MAE',
          'MAPE cannot be computed for regression models',
          'MAPE ignores large errors',
        ],
        answer: 0,
        explanation: 'A $50 miss on a $5 month is a 1,000% error. WAPE or MAE keep the error in proportion to the money involved. MAPE is a percentage, so it is not comparable to MAE in dollars at all.',
      },
      {
        id: 'ml-9-q8', type: 'python', concept: 'precision-recall',
        prompt: `Using the fraud forest, store \`result = [precision, recall]\` at a threshold of **0.1** (flag if score ≥ 0.1; unrounded floats).`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import precision_score, recall_score

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import precision_score, recall_score

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
pred = (p_test >= 0.1).astype(int)
result = [precision_score(y_test, pred), recall_score(y_test, pred)]`,
        explanation: 'Precision ≈ 0.52 (16 of 31 flags), recall ≈ 0.84 (16 of 19). Compared with 0.2, the extra 9 flags are all false alarms: recall does not move. Lowering a threshold only helps if it reaches more positives; the next lesson turns this trade-off into dollars.',
      },
    ],
    takeaways: [
      'Precision, recall, F1 and accuracy depend on a threshold; the confusion matrix (TN, FP, FN, TP) is the source of all of them.',
      'ROC-AUC = probability a random positive outranks a random negative; PR-AUC\'s baseline is the prevalence and it is the better summary for rare events.',
      'Calibration is separate from ranking: check mean predicted vs actual, a reliability curve and the Brier score before using scores as probabilities.',
      'For regression, compare MAE/RMSE/R² against a naive baseline, and check whether summed predictions are biased.',
    ],
    tips: [
      'In every model write-up, put prevalence, ROC-AUC, PR-AUC, and precision/recall at the operating threshold in one small table.',
      'With few positive cases, add uncertainty: CV spread or a bootstrap CI over the test set (reuse the stats-track bootstrap code).',
    ],
    reflection: 'Explain to a hospital quality director the difference between "this model ranks patients well" (AUC) and "this model\'s 30% really means 30%" (calibration), and when each matters.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-10',
    title: 'Choosing a threshold for the business',
    minutes: 70,
    objectives: [
      'Derive a cost-based threshold (flag when p > cost of a false alarm / (cost of a false alarm + cost of a miss)) and an expected-value rule with example-specific dollars',
      'Choose a threshold on out-of-fold training predictions (or with `TunedThresholdClassifierCV`) and only then evaluate it on the test set',
      'Handle capacity constraints with top-k ranking, precision@k and lift',
      'Recognize when a model is not worth acting on, and the difference between propensity and uplift',
    ],
    body: `
## The threshold is a business decision

A model gives scores; the business needs **actions**: block the card, call the patient, send the offer. \`predict()\` uses 0.5, which is right only if a false alarm and a miss cost the same and the probabilities are calibrated. That almost never holds. Three common ways to pick a cutoff:

| Situation | Rule |
|---|---|
| You know (roughly) what each error costs | **minimize expected cost** (or maximize expected value) |
| A team can handle only k cases per day/week | **top-k**: work the k highest scores |
| A hard requirement ("catch at least 90% of sepsis cases") | pick the highest threshold that meets it on validation data, then report the precision that comes with it |

Google's ML Crash Course makes the same point in its *Thresholds and the confusion matrix* section: the threshold is a choice, not part of the model.

## Cost-based threshold

Flag a case when the expected cost of **not** flagging exceeds the expected cost of flagging. With a calibrated probability p, a cost C_FP for a false alarm and C_FN for a miss:

\`\`\`text
flag if  p × C_FN  >  (1 − p) × C_FP
   ⇔    p  >  C_FP / (C_FP + C_FN)
\`\`\`

Fraud example: a manual review costs **$15** (analyst time plus customer friction) and a missed fraud costs the transaction amount, about **$600** on average → threshold = 15 / 615 ≈ **0.024**. Misses are 40× worse than false alarms, so the cutoff is far below 0.5.

When the cost of a miss **varies by case** (a $5,000 fraud vs a $40 one), use the expected-value rule per case: **flag if p × amount > $15**. Large transactions get flagged at lower probabilities. This is how fraud and credit teams think.

## Worked example: fraud review queue

First, the cost curve on the test set: every flagged transaction costs $15; every missed fraud costs its amount.

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
amount = X_test['spend'].to_numpy()
is_fraud = y_test.to_numpy() == 1
REVIEW_COST = 15

def total_cost(flag):
    return REVIEW_COST * flag.sum() + amount[is_fraud & ~flag].sum()   # reviews + missed fraud dollars

rows = [{'rule': f'p >= {t}', 'flagged': int((p_test >= t).sum()), 'fraud caught': int((is_fraud & (p_test >= t)).sum()),
         'total cost': total_cost(p_test >= t)} for t in [0.5, 0.3, 0.2, 0.1, 0.05, 0.02]]
ev_flag = p_test * amount > REVIEW_COST                                   # expected-value rule, per transaction
rows.append({'rule': 'p x amount > $15', 'flagged': int(ev_flag.sum()), 'fraud caught': int((is_fraud & ev_flag).sum()), 'total cost': total_cost(ev_flag)})
rows.append({'rule': 'no model (review nothing)', 'flagged': 0, 'fraud caught': 0, 'total cost': amount[is_fraud].sum()})
pd.DataFrame(rows).round(0)
\`\`\`

- Reviewing nothing loses ≈ **$16,900** of fraud on these 1,509 transactions; the default 0.5 cutoff still costs ≈ **$7,200** (it misses big frauds); around 0.1–0.2 the cost falls to ≈ **$2,000**. The per-transaction EV rule lands in the same range without picking a number by hand.
- The 3 frauds no rule catches score near 0: no threshold fixes a case the model cannot see (that needs features).
- **But we just chose the threshold by looking at the test set**, which makes its cost estimate optimistic (ml-2). Do it properly:

### Choose on out-of-fold predictions, evaluate on test

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_predict

model = RandomForestClassifier(n_estimators=50, min_samples_leaf=3, random_state=42)
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
p_oof = cross_val_predict(model, X_train, y_train, cv=cv, method='predict_proba')[:, 1]   # each row scored by a model that did not see it

def total_cost(p, amount, is_fraud, t):
    flag = p >= t
    return 15 * flag.sum() + amount[is_fraud & ~flag].sum()

grid = np.round(np.arange(0.01, 1.0, 0.01), 2)
train_costs = [total_cost(p_oof, X_train['spend'].to_numpy(), y_train.to_numpy() == 1, t) for t in grid]
best_t = grid[int(np.argmin(train_costs))]

p_test = model.fit(X_train, y_train).predict_proba(X_test)[:, 1]
test_cost = total_cost(p_test, X_test['spend'].to_numpy(), y_test.to_numpy() == 1, best_t)
print(f"Threshold chosen on training folds: {best_t}")
print(f"Test cost at that threshold: {test_cost:,.0f} (review nothing: {X_test['spend'][y_test == 1].sum():,.0f})")
\`\`\`

The threshold picked on the training folds (≈ 0.24 here) gives a test cost of about **$1,945**, roughly an 89% cut versus reviewing nothing. (This cell uses a 50-tree forest to stay fast, so its numbers differ slightly from the table above.) It happens to look good on this test set, but the point is the discipline: because the test set played no part in the choice, its cost is an honest estimate of what to expect in production. A threshold tuned on the test set gives a number that is optimistic by construction.

### The scikit-learn way: TunedThresholdClassifierCV

Since 1.5, scikit-learn can tune the cutoff by cross-validation for any scorer, including a custom cost; \`FixedThresholdClassifier\` wraps a model with a threshold you chose yourself. Both then behave like a normal model whose \`.predict()\` uses your threshold:

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, TunedThresholdClassifierCV
from sklearn.metrics import confusion_matrix, make_scorer

def negative_cost(y_true, y_pred):                     # scorers are maximized, so return minus the cost
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return -(15 * fp + 600 * fn)                       # fixed costs: $15 per review, $600 per missed fraud

tuned = TunedThresholdClassifierCV(
    RandomForestClassifier(n_estimators=50, min_samples_leaf=3, random_state=42),
    scoring=make_scorer(negative_cost),
    cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42),
    random_state=42,
).fit(X_train, y_train)
tn, fp, fn, tp = confusion_matrix(y_test, tuned.predict(X_test)).ravel()
print(f"Tuned threshold: {tuned.best_threshold_:.3f}")
print(f"Test: flagged {fp + tp}, caught {tp} of {tp + fn} fraud, cost = {15 * fp + 600 * fn:,}")
\`\`\`

The tuned threshold lands near the theoretical 15 / 615 ≈ 0.024. Use the custom-cost version when errors have fixed prices; use your own loop (previous cell) when costs depend on each case's amount.

## Capacity constraints: top-k, precision@k and lift

Often the constraint is **people**, not dollars: two nurses can call 50 discharged patients a week; the sales team can contact 50 trial users. Then you do not need a threshold at all: rank by score and work down the list. What matters is **precision@k** (share of real positives in the top k) and **lift** = precision@k / base rate.

\`\`\`pyrun
${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X = df[['sessions_14d', 'projects_14d', 'is_web']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
scores = pd.DataFrame({'user_id': df.loc[X_test.index, 'user_id'], 'p': LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1], 'upgraded': y_test})
ranked = scores.sort_values(['p', 'user_id'], ascending=[False, True])     # ties broken by user_id
base_rate = ranked['upgraded'].mean()

rows = []
for k in [25, 50, 100, 200]:
    top = ranked.head(k)
    rows.append({'k': k, 'precision@k': top['upgraded'].mean(), 'lift': top['upgraded'].mean() / base_rate,
                 'share of all upgraders reached': top['upgraded'].sum() / ranked['upgraded'].sum()})
print(f"Test users: {len(ranked)}, base rate {base_rate:.3f}")
pd.DataFrame(rows).round(3)
\`\`\`

- The top 25 users upgrade at about **2.2×** the base rate; the top 100 reach about 40% of all upgraders. Lift fades as k grows, as it must (at k = all users, lift = 1).
- This "lift table" (often by decile) is how marketing and care-management leaders read a model. It also tells you the value of extra capacity: going from 50 to 100 calls adds fewer upgrades per call.
- Break ties deterministically (here by \`user_id\`): models with few features produce many identical scores.

### When the honest answer is "don't act on this model"

Our synthetic readmission flag barely depends on any patient feature (in the stats track the chi-square test by insurance gave p ≈ 0.675). See what a model does with it:

\`\`\`pyrun
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
inp['age'] = (pd.to_datetime(inp['encounter_date']) - pd.to_datetime(inp['birth_date'])).dt.days / 365.25
X = pd.get_dummies(inp[['age', 'length_of_stay', 'insurance_type']], dtype=float)
y = inp['readmitted_30d']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, stratify=y, random_state=42)
p = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train).predict_proba(X_test)[:, 1]

top20 = pd.DataFrame({'p': p, 'y': y_test.to_numpy(), 'id': inp.loc[X_test.index, 'encounter_id']}).sort_values(['p', 'id'], ascending=[False, True]).head(20)
print(f"{len(y_test)} test stays, {y_test.sum()} readmitted (base rate {y_test.mean():.3f})")
print(f"ROC-AUC {roc_auc_score(y_test, p):.3f}; top-20 readmission rate {top20['y'].mean():.2f}, lift {top20['y'].mean() / y_test.mean():.2f}")
\`\`\`

ROC-AUC ≈ 0.42 (no better than chance; below 0.5 is noise, not a hidden signal) and a top-20 lift near 1: calling the model's top 20 finds readmissions at about the rate of calling 20 random patients. Real readmission models do carry signal (published scores commonly report AUCs in roughly the 0.6–0.75 range), but always check lift on held-out data **before** a program is staffed around a list.

## Expected value: what is acting worth?

Careful: for **interventions** the value comes from changing the outcome, not from predicting it. A care-management call that costs **$300** and cuts a patient's readmission risk by **20%** (relative), when a readmission costs **$15,000**:

\`\`\`text
expected value of calling = p × 0.20 × $15,000 − $300   > 0   ⇔   p > 0.10
\`\`\`

- This needs a **calibrated** p (ml-9) and an **effect size** that comes from an experiment or the literature, not from the model.
- A propensity model ranks who is likely to upgrade or be readmitted; it does not tell you who will **respond** to the action. Users who would upgrade anyway do not need a discount. Estimating who responds is **uplift modeling**, built on randomized experiments (the A/B testing lessons).

## Common mistakes

- Shipping 0.5 because it is the default.
- Choosing the threshold on the test set and reporting the test result as expected performance.
- Using the cost formula with uncalibrated scores (class-weighted or boosted models): pick the threshold empirically on validation data instead.
- Forgetting that prevalence and costs drift: a threshold chosen last year may flag twice as many cases this year. Monitor the flag rate and precision.
- Equating "high risk" with "will benefit from the intervention".

> **Interview tip:** Product and fraud interviews often ask "How would you set the threshold?" A strong answer: "It depends on the cost of each error and on capacity. I'd get rough costs from the business, choose the threshold on validation data to minimize expected cost or to fill the review capacity, show precision and recall at that point, and monitor the flag rate after launch."

> **On the job:**
> - **Finance:** fraud systems often use several cutoffs: auto-decline above a high score, send to manual review in a middle band, approve below. Amount-weighted costs are standard.
> - **Healthcare:** care-management programs are sized by staff capacity (top-k) and justified by expected avoided readmissions; clinical alerts are tuned against alarm fatigue (precision) with a minimum sensitivity.
> - **Product:** campaigns target the top deciles by propensity, ideally with a holdout group to measure true uplift.

> **AI in practice:** If an assistant writes \`model.predict(X)\` for an imbalanced business problem, ask it to show the cost curve or the lift table instead, and to choose the cutoff on cross-validated training predictions. Check the costs it assumes: they are a business input, not something a model or an assistant can know.
`,
    resources: [
      mlcc,
      { title: 'scikit-learn: Tuning the decision threshold (user guide)', url: 'https://scikit-learn.org/stable/modules/classification_threshold.html', kind: 'docs' },
      yt('choosing classification threshold cost sensitive precision recall tradeoff', 'Choosing a classification threshold'),
    ],
    practice: [
      {
        id: 'ml-10-p1', type: 'numeric', concept: 'cost-threshold',
        prompt: 'A false fraud alert costs **$15** to review; a missed fraud costs **$600** on average. With calibrated probabilities, above what probability should a transaction be flagged? Give 4 decimals.',
        answer: 0.0244, tolerance: 0.0002,
        hint: 'Flag if p > C_FP / (C_FP + C_FN).',
        explanation: '15 / (15 + 600) = 15 / 615 ≈ **0.0244**. When misses are 40× costlier than false alarms, you flag anything with even a 2.4% chance of fraud.',
      },
      {
        id: 'ml-10-p2', type: 'python', concept: 'cost-threshold',
        prompt: `Using the fraud forest's test scores, compute the **total cost** of flagging transactions with score **≥ 0.1**: $15 per flagged transaction plus the **spend amount** of every fraud transaction **not** flagged. Store it (a float) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier

model = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train)
p_test = model.predict_proba(X_test)[:, 1]
flag = p_test >= 0.1
missed = (y_test.to_numpy() == 1) & ~flag
result = float(15 * flag.sum() + X_test['spend'].to_numpy()[missed].sum())`,
        hint: 'Build a boolean `flag` array, then the missed frauds are `(y_test == 1) & ~flag`. Use `.to_numpy()` so the masks line up by position.',
        explanation: 'About $2,140: 31 reviews ($465) plus the 3 frauds the model scores near 0 ($1,675). Compare $16,925 if nothing is reviewed. Writing the cost as a function makes it easy to sweep thresholds and to show stakeholders the curve.',
      },
      {
        id: 'ml-10-p3', type: 'python', concept: 'precision-at-k',
        prompt: `Capacity: the sales team can contact **50** test users. Using the upgrade model from the lesson (features \`['sessions_14d', 'projects_14d', 'is_web']\`, \`test_size=0.3, stratify, random_state=42\`, plain \`LogisticRegression()\`), rank test users by score **descending**, breaking ties by \`user_id\` **ascending**. Store **precision@50** (share of the top 50 who upgraded, unrounded) in \`result\`.`,
        starter: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X = df[['sessions_14d', 'projects_14d', 'is_web']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
p = LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1]

result = None  # your code here
`,
        solution: `${UPGRADE_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X = df[['sessions_14d', 'projects_14d', 'is_web']]
X_train, X_test, y_train, y_test = train_test_split(X, df['upgraded'], test_size=0.3, stratify=df['upgraded'], random_state=42)
p = LogisticRegression().fit(X_train, y_train).predict_proba(X_test)[:, 1]
scores = pd.DataFrame({'user_id': df.loc[X_test.index, 'user_id'], 'p': p, 'upgraded': y_test})
top = scores.sort_values(['p', 'user_id'], ascending=[False, True]).head(50)
result = float(top['upgraded'].mean())`,
        hint: 'Put `user_id`, the score and the label in one DataFrame (`df.loc[X_test.index, \'user_id\']`), then `sort_values([\'p\', \'user_id\'], ascending=[False, True]).head(50)`.',
        explanation: 'Precision@50 = 0.30, a lift of about 2.0 over the 14.8% base rate. Without a tie-breaker, users with identical scores can swap in and out of the top 50 between runs or tools, changing the number: always make top-k deterministic (the same rule as top-N per group in SQL).',
      },
      {
        id: 'ml-10-p4', type: 'numeric', concept: 'expected-value',
        prompt: 'A care-management call costs **$250** and reduces a patient\'s readmission probability by **25% (relative)**. A readmission costs **$16,000**. Above what predicted readmission probability does a call have positive expected value? Give 4 decimals.',
        answer: 0.0625, tolerance: 0.0002,
        hint: 'Expected saving = p × 0.25 × 16,000. Set it equal to 250.',
        explanation: 'p × 0.25 × 16,000 > 250 ⇔ p > 250 / 4,000 = **0.0625**. The effect size (25%) must come from a trial or the literature; the model only supplies p, and only if it is calibrated.',
      },
      {
        id: 'ml-10-p5', type: 'mcq', concept: 'capacity',
        prompt: 'Two nurses can make **40** outreach calls per week to recently discharged patients. You have a readmission model with good held-out lift. How should you turn scores into a weekly list?',
        choices: [
          'Rank this week\'s discharges by score and call the top 40 (with a deterministic tie-break), then track precision@40 and readmission outcomes over time',
          'Call everyone with a predicted probability above 0.5',
          'Choose the threshold that maximizes F1 on the test set, and call however many patients pass it',
          'Call 40 random patients; models should not decide care',
        ],
        answer: 0,
        explanation: 'With fixed capacity the decision is top-k, not a probability cutoff: a 0.5 or F1-optimal threshold could produce 5 or 500 names in a given week. Random selection wastes capacity when the model has real lift (although a random holdout is a good way to measure the program\'s effect).',
      },
    ],
    quiz: [
      {
        id: 'ml-10-q1', type: 'mcq', concept: 'threshold',
        prompt: 'When is the default 0.5 threshold the cost-minimizing choice?',
        choices: [
          'When probabilities are calibrated and a false positive costs the same as a false negative',
          'Whenever the classes are balanced in the training data',
          'Always, because probabilities above 0.5 mean "more likely than not"',
          'When the model has ROC-AUC above 0.5',
        ],
        answer: 0,
        explanation: 'From p > C_FP / (C_FP + C_FN): equal costs give 0.5. Class balance and AUC do not enter the formula; "more likely than not" is the right rule only when both errors are equally bad.',
      },
      {
        id: 'ml-10-q2', type: 'numeric', concept: 'cost-threshold',
        prompt: 'At a candidate threshold the fraud model produces **40 false positives** and **5 false negatives**. A review costs **$15** and a missed fraud **$800**. What is the total error cost in dollars?',
        answer: 4600, tolerance: 0.5,
        explanation: '40 × 15 + 5 × 800 = 600 + 4,000 = **$4,600**. Compute this for every candidate threshold and pick the lowest (on validation data).',
      },
      {
        id: 'ml-10-q3', type: 'python', concept: 'threshold-selection',
        prompt: `Choose a threshold the right way. Using the fraud setup, get **out-of-fold** probabilities on the **training** set with \`cross_val_predict(RandomForestClassifier(n_estimators=50, min_samples_leaf=3, random_state=42), X_train, y_train, cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=42), method='predict_proba')[:, 1]\`. For each threshold in \`np.round(np.arange(0.01, 1.0, 0.01), 2)\`, compute the cost \`15 × (#flagged) + 600 × (#fraud not flagged)\` on the training rows (flag if p ≥ t). Store the threshold with the **lowest** cost (first one if tied) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_predict

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_predict

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
p_oof = cross_val_predict(RandomForestClassifier(n_estimators=50, min_samples_leaf=3, random_state=42),
                          X_train, y_train, cv=cv, method='predict_proba')[:, 1]
fraud = y_train.to_numpy() == 1
grid = np.round(np.arange(0.01, 1.0, 0.01), 2)
costs = [15 * (p_oof >= t).sum() + 600 * (fraud & (p_oof < t)).sum() for t in grid]
result = float(grid[int(np.argmin(costs))])`,
        tolerance: 0.001,
        hint: '`np.argmin` returns the first index of the minimum, which handles ties as required.',
        explanation: 'A low threshold (a few hundredths), close to the theoretical 15 / 615 ≈ 0.024. Each training row was scored by a model that never saw it, so the choice is honest; the test set stays untouched for the final cost estimate.',
      },
      {
        id: 'ml-10-q4', type: 'numeric', concept: 'lift',
        prompt: 'Members in the top decile of a readmission model are readmitted at **36%**; the overall rate is **12%**. What is the **lift** of the top decile?',
        answer: 3, tolerance: 0.01,
        explanation: 'Lift = 0.36 / 0.12 = **3.0**: calling the top decile finds readmissions three times as often as calling random members. A lift near 1 means the ranking adds nothing.',
      },
      {
        id: 'ml-10-q5', type: 'mcq', concept: 'threshold-selection',
        prompt: 'A colleague tries 99 thresholds on the **test** set, picks the one with the lowest cost, and reports that cost as the expected savings. What is wrong?',
        choices: [
          'The threshold was tuned on the test set, so the reported cost is optimistically biased; choose it on validation or out-of-fold training predictions and report the test cost at that fixed threshold',
          'Nothing; this is the standard procedure',
          'They should have used accuracy instead of cost',
          'They should have tried 999 thresholds for more precision',
        ],
        answer: 0,
        explanation: 'Any choice made using the test set leaks information into the estimate (ml-2): the minimum of 99 noisy costs is lower than what that threshold will deliver on new data. Choosing on out-of-fold training predictions keeps the test cost honest.',
      },
      {
        id: 'ml-10-q6', type: 'mcq', concept: 'drift',
        prompt: 'Six months after launch, a fraud model\'s alert volume doubles while confirmed fraud stays flat. The threshold has not changed. What is the most likely issue and response?',
        choices: [
          'The score distribution has shifted (data or population drift); investigate the inputs, check precision at the current threshold, and recalibrate or re-tune the threshold (or retrain)',
          'Fraud has doubled; hire more reviewers',
          'Raise the threshold until alert volume halves, without further analysis',
          'Nothing; thresholds never need revisiting',
        ],
        answer: 0,
        explanation: 'More alerts with the same fraud means falling precision, a classic drift signal (ml-m4). Diagnose before adjusting: blindly raising the threshold may cut real fraud catches too.',
      },
      {
        id: 'ml-10-q7', type: 'multi', concept: 'threshold-selection',
        prompt: 'Which practices are sound when choosing a decision threshold? Select all that apply.',
        choices: [
          'Get rough costs of each error type from the business owner',
          'Use calibrated probabilities if you apply the formula p > C_FP / (C_FP + C_FN)',
          'For fixed review capacity, use top-k ranking instead of a probability cutoff',
          'Report precision and recall at the chosen threshold, not just AUC',
          'Pick the threshold that maximizes accuracy',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Costs, calibration, capacity and operating-point metrics are the essentials. Maximizing accuracy on rare-event data pushes the threshold up until the model flags almost nothing.',
      },
      {
        id: 'ml-10-q8', type: 'mcq', concept: 'uplift',
        prompt: 'Marketing wants to send a 30% discount to the users your model ranks as **most likely to upgrade**. What is the main concern?',
        choices: [
          'High-propensity users may upgrade anyway, so the discount may buy little extra; the value is in users whose behavior changes (uplift), which needs a randomized holdout to measure',
          'Propensity models cannot rank users',
          'The discount should go to the users least likely to upgrade, always',
          'There is no concern; targeting the top scores is always optimal',
        ],
        answer: 0,
        explanation: 'Predicting an outcome is not the same as predicting the effect of an action. Run the campaign with a random holdout (as in the A/B testing lessons) to estimate the incremental effect; uplift models target persuadable users.',
      },
    ],
    takeaways: [
      'With calibrated probabilities, flag when p > C_FP / (C_FP + C_FN); when costs vary per case, flag when p × amount at stake > cost of acting.',
      'Choose thresholds on out-of-fold or validation predictions (or `TunedThresholdClassifierCV`), then report test performance at that fixed threshold.',
      'Under fixed capacity, rank and take the top k; report precision@k and lift, with deterministic tie-breaks.',
      'Expected value needs calibrated risk and a measured effect of the action; propensity is not uplift, and a lift ≈ 1 model should not drive a program.',
    ],
    tips: [
      'Bring a one-page cost curve (cost vs threshold, with "review nothing" and "review everything" lines) to the stakeholder meeting: it turns a modeling debate into a business decision.',
    ],
    reflection: 'A hospital VP asks: "Why not just call every patient the model scores above 50%?" Explain how you would choose who to call instead, using capacity, costs and lift.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-11',
    title: 'Imbalanced data',
    minutes: 65,
    objectives: [
      'Explain why accuracy misleads on rare events and which metrics to report instead (PR-AUC, precision/recall at a threshold, with uncertainty)',
      'Use stratified splits and stratified cross-validation so every fold contains the rare class',
      'Apply `class_weight` and explain what it does to rankings, probabilities and the default threshold',
      'Resample only inside the training folds, and know when resampling (including SMOTE) is and is not worth it',
    ],
    body: `
## Rare events are the norm

Most valuable prediction problems are imbalanced: fraud (1.2% of our card transactions), 30-day readmissions (about 17% of our inpatient stays), upgrades (15%), churn of large accounts, rare diagnoses. Three things go wrong by default:

1. **Accuracy rewards doing nothing.** Predicting "never fraud" scores 98.7% on our test set.
2. **Too few positives to learn from and to evaluate on.** 62 fraud cases in total, 19 in the test set: every metric is noisy.
3. **\`.predict()\` at 0.5 flags almost nothing**, because few cases ever reach 0.5 (ml-6, ml-10).

The fixes, in order of importance: right metrics, stratified evaluation, a business threshold, and only then reweighting or resampling. Google's ML Crash Course covers the same ground in its *Datasets: class-imbalanced datasets* section (downsampling and upweighting).

## Stratify every split

With a random split, the number of rare cases that lands in the test set varies a lot. \`stratify=y\` keeps the class ratio the same in both parts; \`StratifiedKFold\` does the same for each CV fold.

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
y = tx.loc[tx['category'] != 'Deposit', 'is_fraud']

rows = []
for seed in range(8):
    _, plain_test = train_test_split(y, test_size=0.3, random_state=seed)
    _, strat_test = train_test_split(y, test_size=0.3, random_state=seed, stratify=y)
    rows.append({'random_state': seed, 'fraud in test (random)': int(plain_test.sum()), 'fraud in test (stratified)': int(strat_test.sum())})
pd.DataFrame(rows)
\`\`\`

Without stratification, the test set's fraud count swings by several cases between seeds; with it, it is always 19. With 5-fold CV and 43 training positives, each validation fold holds only about 8–9 fraud cases: stratification keeps every fold usable, and the spread across folds tells you how noisy your estimates are. (For regression targets or grouped data, use \`GroupKFold\`/\`StratifiedGroupKFold\` or time-based splits as in ml-2; stratification is about the label distribution, not a replacement for those.)

## class_weight: make each positive count more

\`class_weight='balanced'\` weights each class by n_samples / (n_classes × n_in_class). On the fraud training set (3,520 rows, 43 fraud) a fraud row counts about **41×** and a legit row about **0.5×**. Most scikit-learn classifiers accept it (logistic regression, trees, forests, HistGradientBoosting).

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score, average_precision_score, precision_score, recall_score

Xl = X.assign(spend=np.log(X['spend']))                        # log spend works better for a linear model
Xl_train, Xl_test = Xl.loc[X_train.index], Xl.loc[X_test.index]

rows = []
for cw in [None, 'balanced']:
    model = make_pipeline(StandardScaler(), LogisticRegression(class_weight=cw)).fit(Xl_train, y_train)
    p = model.predict_proba(Xl_test)[:, 1]
    pred = model.predict(Xl_test)                              # threshold 0.5
    rows.append({'class_weight': str(cw), 'ROC-AUC': roc_auc_score(y_test, p), 'PR-AUC': average_precision_score(y_test, p),
                 'mean p': p.mean(), 'flagged at 0.5': int(pred.sum()),
                 'precision at 0.5': precision_score(y_test, pred, zero_division=0), 'recall at 0.5': recall_score(y_test, pred)})
pd.DataFrame(rows).round(3)
\`\`\`

What changed and what did not:

- **Ranking barely moves** (ROC-AUC and PR-AUC are similar). Weighting mostly shifts the scores up.
- **Probabilities are inflated**: the mean predicted fraud probability jumps from about the real 1.3% to many times that (ml-9's calibration warning, again).
- **At 0.5 the balanced model flags far more** and catches more fraud, at much lower precision. In effect, weighting moved the threshold for you, to a place nobody chose on purpose.

So \`class_weight\` is a legitimate tool, especially for models that struggle to learn from very few positives, but it is **not a substitute** for choosing the threshold with costs or capacity (ml-10), and if you need probabilities, recalibrate or do not reweight.

## Resampling: useful, easy to get wrong

Resampling changes the training data itself:

- **Random undersampling** drops majority rows: faster training on huge data, throws information away.
- **Random oversampling** duplicates minority rows: same effect as weighting, plus a risk of memorizing duplicates.
- **SMOTE** (in the \`imbalanced-learn\` package, not installed here) creates synthetic minority points between neighbors. Popular in tutorials; in practice, for strong learners like gradient boosting, it often does not beat class weights plus a tuned threshold, and its synthetic points can be unrealistic for mixed categorical data.

The cardinal rule: **resample only the training data, inside each CV fold. Never the test set, never before splitting.** Here is what goes wrong otherwise:

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

# WRONG: oversample fraud 40x on the whole dataset, THEN split
fraud_rows = sp[sp['is_fraud'] == 1]
leaky = pd.concat([sp] + [fraud_rows] * 40)
Xw = pd.get_dummies(leaky[['spend', 'category']], dtype=float)
Xw_train, Xw_test, yw_train, yw_test = train_test_split(Xw, leaky['is_fraud'], test_size=0.3, stratify=leaky['is_fraud'], random_state=42)
p = DecisionTreeClassifier(random_state=42).fit(Xw_train, yw_train).predict_proba(Xw_test)[:, 1]
print(f"WRONG (resample, then split): ROC-AUC {roc_auc_score(yw_test, p):.3f}, PR-AUC {average_precision_score(yw_test, p):.3f}")

# RIGHT: split first, oversample only the training rows, test on untouched data
train = X_train.assign(is_fraud=y_train)
train_os = pd.concat([train] + [train[train['is_fraud'] == 1]] * 40)
tree = DecisionTreeClassifier(random_state=42).fit(train_os.drop(columns='is_fraud'), train_os['is_fraud'])
p = tree.predict_proba(X_test)[:, 1]
print(f"RIGHT (split, then resample train): ROC-AUC {roc_auc_score(y_test, p):.3f}, PR-AUC {average_precision_score(y_test, p):.3f}")
\`\`\`

The wrong way reports a near-perfect model: copies of the same fraud transactions sit in both train and test, so the tree just recognizes them. The honest number is far lower. In a real project, use \`imblearn.pipeline.Pipeline\` (which applies samplers only during \`fit\`) so cross-validation resamples each training fold separately.

Also remember: resampling changes the base rate the model sees, so its probabilities no longer match reality. If you undersample negatives you must correct the probabilities (or recalibrate) before using them for expected value.

## Evaluate with uncertainty

With 19 positives, PR-AUC can swing a lot from one test set to another. A bootstrap over the test rows (the stats-track recipe) shows how much:

\`\`\`pyrun
${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score

p_test = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train).predict_proba(X_test)[:, 1]
y_arr = y_test.to_numpy()
rng = np.random.default_rng(42)
boot = []
for _ in range(300):
    idx = rng.integers(0, len(y_arr), len(y_arr))          # resample test rows with replacement
    if y_arr[idx].sum() > 0:
        boot.append(average_precision_score(y_arr[idx], p_test[idx]))
low, high = np.percentile(boot, [2.5, 97.5])
print(f"PR-AUC {average_precision_score(y_arr, p_test):.3f}, 95% bootstrap CI ({low:.2f}, {high:.2f})")
\`\`\`

The interval is wide: claims like "model B's PR-AUC is 0.03 higher" are meaningless at this sample size. Getting **more labeled positives** (a longer time window, more sites, chargeback data) usually beats any modeling trick.

## A practical recipe

1. Report prevalence; use PR-AUC (plus ROC-AUC) and precision/recall at the operating point. Never accuracy alone.
2. Stratify the train/test split and the CV folds (or split by time when the problem is temporal, which fraud usually is).
3. Fit a sensible model without reweighting first; choose the threshold with costs or capacity on out-of-fold predictions.
4. If the model underfits the rare class, try \`class_weight\` (and tune it); compare with CV on PR-AUC.
5. Resample only inside training folds, and only if it beats step 4. Recalibrate if probabilities matter.
6. Put a confidence interval on the headline metric.

## Common mistakes

- Celebrating 99% accuracy on 1%-positive data.
- Oversampling or SMOTE **before** the train/test split, or on the test set.
- Using \`class_weight='balanced'\` and then using \`.predict()\` or the probabilities as if nothing changed.
- Forgetting \`stratify=y\`, then getting a test set with 12 positives in one run and 25 in another.
- Comparing models on a difference smaller than the noise from a handful of positives.

> **Interview tip:** "How do you handle class imbalance?" is one of the most common ML interview questions. Avoid opening with "SMOTE". A strong answer: "First, the right metric: PR-AUC and precision/recall at a business threshold, never accuracy. Stratified splits. Then I tune the threshold for the costs. If the model still underfits the minority class, class weights; resampling only inside training folds. And I check calibration if probabilities are used."

> **On the job:**
> - **Finance:** fraud rates are often well under 1%; teams use time-based splits, amount-weighted metrics and class weights in boosting models, and label delays (chargebacks arrive weeks later) complicate everything.
> - **Healthcare:** rare adverse events (sepsis, in-hospital mortality) need sensitivity floors and PPV reporting; multi-site data is often the only way to get enough positives.
> - **Product:** churn among paid accounts and rare conversions; with millions of events, teams undersample negatives to speed up training and then correct the probabilities.

> **AI in practice:** Ask an assistant about imbalanced data and it will likely suggest SMOTE first, sometimes applied before the split. Check where the resampling happens (inside the training fold only), that the test set is untouched, and that the reported metric is PR-AUC or precision/recall, not accuracy.
`,
    resources: [
      mlcc,
      { title: 'imbalanced-learn documentation', url: 'https://imbalanced-learn.org/stable/', kind: 'docs' },
      yt('handling imbalanced data machine learning class weights precision recall', 'Handling imbalanced classes'),
    ],
    practice: [
      {
        id: 'ml-11-p1', type: 'numeric', concept: 'class-weight',
        prompt: 'A training set has **3,520** rows, of which **43** are fraud. With `class_weight=\'balanced\'` (weight = n_samples / (n_classes × n_in_class)), what weight does each **fraud** row get? Give 2 decimals.',
        answer: 40.93, tolerance: 0.01,
        hint: 'n_classes = 2.',
        explanation: '3,520 / (2 × 43) ≈ **40.93**; each legit row gets 3,520 / (2 × 3,477) ≈ 0.51. Total weight is then split 50/50 between the classes, as if the data were balanced.',
      },
      {
        id: 'ml-11-p2', type: 'python', concept: 'stratification',
        prompt: 'Using card spending only (`category` ≠ `Deposit`), split `is_fraud` with `train_test_split(y, test_size=0.3, random_state=7)` **without** `stratify`, and again **with** `stratify=y` (same `random_state`). Store `result = [fraud_in_test_random, fraud_in_test_stratified]` (two ints).',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
y = tx.loc[tx['category'] != 'Deposit', 'is_fraud']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
y = tx.loc[tx['category'] != 'Deposit', 'is_fraud']
_, test_random = train_test_split(y, test_size=0.3, random_state=7)
_, test_strat = train_test_split(y, test_size=0.3, random_state=7, stratify=y)
result = [int(test_random.sum()), int(test_strat.sum())]`,
        hint: '`train_test_split` on a single Series returns two Series (train, test); sum the test one.',
        explanation: 'The stratified split always puts 19 fraud cases (30% of 62, rounded) in the test set; the random split puts a different number depending on the seed. With so few positives, a few cases more or less changes every metric noticeably.',
      },
      {
        id: 'ml-11-p3', type: 'python', concept: 'class-weight',
        prompt: `Fit the lesson's fraud logistic model with **log spend**, \`make_pipeline(StandardScaler(), LogisticRegression(class_weight='balanced'))\`, on the training rows. Store \`result = [flagged, mean_p]\`: the number of test transactions flagged by \`.predict()\` (int) and the mean predicted fraud probability on the test set (float).`,
        starter: `${FRAUD_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

Xl = X.assign(spend=np.log(X['spend']))
Xl_train, Xl_test = Xl.loc[X_train.index], Xl.loc[X_test.index]

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

Xl = X.assign(spend=np.log(X['spend']))
Xl_train, Xl_test = Xl.loc[X_train.index], Xl.loc[X_test.index]
model = make_pipeline(StandardScaler(), LogisticRegression(class_weight='balanced')).fit(Xl_train, y_train)
result = [int(model.predict(Xl_test).sum()), float(model.predict_proba(Xl_test)[:, 1].mean())]`,
        hint: '`.predict()` returns 0/1; its sum is the number flagged. `.predict_proba(...)[:, 1].mean()` is the mean score.',
        explanation: 'The balanced model flags well over a hundred transactions to catch most of the 19 frauds, and its average "probability" is far above the true 1.3%. Weighting effectively moved the decision threshold and inflated the probabilities: choose the threshold deliberately (ml-10) and recalibrate if you need real probabilities.',
      },
      {
        id: 'ml-11-p4', type: 'mcq', concept: 'resampling',
        prompt: 'You want to try random oversampling of readmitted patients with 5-fold cross-validation. Where should the oversampling happen?',
        choices: [
          'Inside each training fold only (e.g. an imbalanced-learn Pipeline), leaving every validation fold and the test set untouched',
          'On the full dataset before splitting into train and test',
          'On the training set once, before running cross-validation on it',
          'On the test set, so it has enough positives to evaluate',
        ],
        answer: 0,
        explanation: 'Oversampling before any split puts copies of the same patients in both training and validation data, inflating scores (the lesson\'s "wrong" tree looked near-perfect). Oversampling the whole training set before CV leaks the same way between folds. Test data must reflect reality.',
      },
      {
        id: 'ml-11-p5', type: 'python', concept: 'metric-uncertainty',
        prompt: `Bootstrap the fraud forest's test **PR-AUC**: with \`rng = np.random.default_rng(42)\`, draw **300** resamples of test-row positions with \`rng.integers(0, n, n)\` (n = number of test rows), skip any resample without a fraud case, and compute \`average_precision_score\` on each. Store \`result = [low, high]\`, the 2.5th and 97.5th percentiles (unrounded floats).`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score

p_test = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train).predict_proba(X_test)[:, 1]
y_arr = y_test.to_numpy()

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score

p_test = RandomForestClassifier(n_estimators=100, min_samples_leaf=3, random_state=42).fit(X_train, y_train).predict_proba(X_test)[:, 1]
y_arr = y_test.to_numpy()
rng = np.random.default_rng(42)
n = len(y_arr)
boot = []
for _ in range(300):
    idx = rng.integers(0, n, n)
    if y_arr[idx].sum() > 0:
        boot.append(average_precision_score(y_arr[idx], p_test[idx]))
low, high = np.percentile(boot, [2.5, 97.5])
result = [float(low), float(high)]`,
        tolerance: 0.001,
        hint: 'Index both `y_arr` and `p_test` with the same `idx` so labels and scores stay paired.',
        explanation: 'A wide interval around 0.85: with 19 positives, a few cases decide the metric. Report the interval with the headline number, and treat small differences between models as noise unless CV or a bigger test set confirms them.',
      },
    ],
    quiz: [
      {
        id: 'ml-11-q1', type: 'mcq', concept: 'accuracy-paradox',
        prompt: 'A candidate says: "My churn model is 97% accurate." Churn among the accounts is 3%. What is the best follow-up question?',
        choices: [
          'What are precision and recall for churners at your threshold, and the PR-AUC? A model that predicts "no churn" for everyone is also 97% accurate',
          'Did you use more than 1,000 rows?',
          'Was the model a neural network?',
          'Is 97% higher than last quarter\'s accuracy?',
        ],
        answer: 0,
        explanation: 'At 3% prevalence the trivial model already scores 97% accuracy. Only metrics focused on the positive class show whether the model finds churners.',
      },
      {
        id: 'ml-11-q2', type: 'multi', concept: 'resampling',
        prompt: 'Which statements about resampling are correct? Select all that apply.',
        choices: [
          'Resampling must be applied only to training data (inside each CV training fold)',
          'Over- or undersampling changes the base rate the model sees, so its predicted probabilities need correction or recalibration',
          'Random undersampling discards information but can make training on very large data much faster',
          'SMOTE reliably beats class weights for gradient boosting models',
          'Resampling the test set makes evaluation more reliable',
        ],
        answers: [0, 1, 2],
        explanation: 'SMOTE has no reliable edge over class weights + threshold tuning for strong learners; test it with CV rather than assume. Resampling the test set makes it unrepresentative of the real prevalence, so its metrics no longer describe production.',
      },
      {
        id: 'ml-11-q3', type: 'mcq', concept: 'class-weight',
        prompt: 'Compared with an unweighted logistic regression, the `class_weight=\'balanced\'` version on the fraud data has similar ROC-AUC, much higher mean predicted probability, and flags many more transactions at 0.5. What is the best summary?',
        choices: [
          'Weighting mostly shifted the scores (like lowering the threshold) and broke calibration; the ranking is about the same, so choose the operating threshold explicitly either way',
          'The balanced model is strictly better because it flags more fraud',
          'The balanced model learned new fraud patterns the plain model missed',
          'The unweighted model is broken because it flags few transactions at 0.5',
        ],
        answer: 0,
        explanation: 'Similar AUC means similar ranking; with a well-chosen threshold the two models perform similarly. "Flags more" is not "better": precision fell. The plain model\'s few flags at 0.5 reflect the default threshold, not a broken model.',
      },
      {
        id: 'ml-11-q4', type: 'numeric', concept: 'class-weight',
        prompt: 'With `class_weight=\'balanced\'` on a training set of **3,520** rows with **43** fraud, what weight does each **legit** row get? Give 3 decimals.',
        answer: 0.506, tolerance: 0.001,
        explanation: '3,520 / (2 × 3,477) ≈ **0.506**. Combined with ≈ 40.9 per fraud row, both classes carry half the total weight (3,477 × 0.506 ≈ 43 × 40.9 ≈ 1,760).',
      },
      {
        id: 'ml-11-q5', type: 'python', concept: 'class-weight',
        prompt: `Using native categoricals (\`Xc = sp[['spend', 'category']].astype({'category': 'category'})\`, rows \`Xc.loc[X_train.index]\` / \`Xc.loc[X_test.index]\`), fit \`HistGradientBoostingClassifier(max_depth=3, class_weight='balanced', random_state=42)\`. Store its **test PR-AUC** (unrounded) in \`result\`.`,
        starter: `${FRAUD_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score

result = None  # your code here
`,
        solution: `${FRAUD_SETUP}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import average_precision_score

Xc = sp[['spend', 'category']].astype({'category': 'category'})
hgb = HistGradientBoostingClassifier(max_depth=3, class_weight='balanced', random_state=42).fit(Xc.loc[X_train.index], y_train)
result = average_precision_score(y_test, hgb.predict_proba(Xc.loc[X_test.index])[:, 1])`,
        explanation: 'Compare with about 0.82 for the same model without weights (ml-8). Whether weighting helps PR-AUC is an empirical question with a noisy answer on 19 test positives: decide with cross-validation, not one split.',
      },
      {
        id: 'ml-11-q6', type: 'mcq', concept: 'resampling',
        prompt: 'A notebook oversamples fraud 40× on the full dataset, then splits, and reports test ROC-AUC 0.99 for a decision tree. Splitting first and oversampling only the training rows gives about 0.8. Why the difference?',
        choices: [
          'Duplicated fraud rows ended up in both train and test, so the tree recognized test cases it had memorized: leakage',
          'Oversampling always improves models; the second notebook has a bug',
          'The second split had a different random_state',
          'Decision trees are not affected by duplicates',
        ],
        answer: 0,
        explanation: 'Exact copies of test rows in training are the purest form of leakage (ml-4). The honest estimate is the one where the test set never touched the resampling.',
      },
      {
        id: 'ml-11-q7', type: 'mcq', concept: 'imbalanced-metrics',
        prompt: 'A sepsis model is evaluated on a hospital where **0.5%** of admissions develop sepsis. Which summary is most useful for the clinical committee?',
        choices: [
          'Prevalence, sensitivity and PPV at the proposed alert threshold (alerts per day), plus PR-AUC and ROC-AUC with confidence intervals',
          'Accuracy',
          'ROC-AUC alone',
          'Training-set F1',
        ],
        answer: 0,
        explanation: 'Clinicians need to know how many cases are caught (sensitivity), how many alerts are real (PPV, which drives alarm fatigue) and the volume. Accuracy is dominated by the 99.5% negatives; ROC-AUC alone hides the precision problem; training metrics are optimistic.',
      },
      {
        id: 'ml-11-q8', type: 'mcq', concept: 'stratification',
        prompt: 'Why pass `stratify=y` to `train_test_split` for a 1%-positive problem?',
        choices: [
          'So the train and test sets have the same positive rate, avoiding a test set with too few (or too many) positives by chance',
          'So the model trains on balanced 50/50 data',
          'Because it removes the need for a threshold',
          'Because it prevents leakage between duplicate rows',
        ],
        answer: 0,
        explanation: 'Stratification preserves the class ratio; it does not rebalance the classes, choose a threshold, or deal with duplicates/groups (that needs group-aware splits).',
      },
    ],
    takeaways: [
      'On rare events accuracy rewards doing nothing: report prevalence, PR-AUC and precision/recall at the operating threshold, with confidence intervals.',
      'Stratify train/test splits and CV folds so the rare class is represented consistently.',
      '`class_weight` mostly shifts scores and breaks calibration while ranking stays similar; it never replaces choosing the threshold.',
      'Resample only inside training folds (never before splitting, never the test set); SMOTE is optional, not a default. More labeled positives beat clever tricks.',
    ],
    tips: [
      'Lead imbalance answers in interviews with metrics and thresholds, then weights, then resampling. That order signals experience.',
    ],
    reflection: 'A teammate proposes SMOTE to "fix" the 1.2% fraud rate before splitting the data. Explain what could go wrong and what you would do first instead.',
  },
];
