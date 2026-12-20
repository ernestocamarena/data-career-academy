import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const mlcc = (note: string) => ({ title: "Google's Machine Learning Crash Course", url: 'https://developers.google.com/machine-learning/crash-course', kind: 'reading' as const, note });

export const mlFoundationsLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'ml-1',
    title: "What ML is (and isn't)",
    minutes: 50,
    objectives: [
      'Define features, labels, training and inference, and tell supervised from unsupervised learning',
      'Classify a business question as regression, classification or not an ML problem at all',
      'Use the scikit-learn estimator API: fit, predict, predict_proba, score and learned attributes',
      'Compare every model with a baseline (DummyRegressor, DummyClassifier or a simple rule)',
      'Recognize when a SQL rule or a dashboard beats a model',
    ],
    body: `
## Rules written by people vs rules learned from data

Everything you have built so far (SQL queries, DAX measures, pandas pipelines) follows rules **you** wrote: "flag a claim if the charge is over $10,000". **Machine learning** turns this around: you give the computer many **examples** with the right answer, and an algorithm finds the rule (the **model**) that maps inputs to answers. Put simply: a model is a mathematical relationship learned from past data and used to make predictions on data it has not seen.

| Term | Meaning | In our data |
|---|---|---|
| **Example** | one row | one encounter |
| **Feature** (X) | an input column | \`encounter_type\`, \`diagnosis\` |
| **Label** / target (y) | the answer to predict | \`total_charge\` |
| **Training** | finding the model's parameters from labeled examples | \`model.fit(X, y)\` |
| **Inference** | using the trained model on new rows | \`model.predict(X_new)\` |

## The main kinds of ML

- **Supervised learning**: every training row has a label.
  - **Regression** predicts a number: the charge of a visit, next month's spend, days until churn.
  - **Classification** predicts a category: readmitted yes/no, fraud yes/no, which plan a user picks. Most classifiers also output a **probability** you can threshold.
- **Unsupervised learning**: no label. The algorithm finds structure, such as customer **segments** (clustering) or unusual transactions (anomaly detection). This track covers it in the Unsupervised learning module.
- Also out there: **reinforcement learning** (an agent learns from rewards, e.g. bidding systems) and **generative models** (LLMs). Analysts and most entry-level data scientists spend their time on supervised problems.

The type depends on the **label**, not the algorithm: "will this patient be readmitted?" is classification; "how many days until readmission?" is regression.

## The scikit-learn API in one picture

Every scikit-learn model (an **estimator**) works the same way:

\`\`\`python
from sklearn.linear_model import LinearRegression

model = LinearRegression()        # 1. choose a model; settings (hyperparameters) go here
model.fit(X_train, y_train)       # 2. learn from data; returns the model itself
preds = model.predict(X_test)     # 3. predict for new rows
model.score(X_test, y_test)       # R² for regressors, accuracy for classifiers
model.coef_, model.intercept_     # learned parameters end with an underscore
\`\`\`

- \`X\` is **2-D** (a DataFrame or a matrix: rows × features). \`y\` is **1-D** (a Series). \`df['age']\` is 1-D and fails as X; \`df[['age']]\` is 2-D and works.
- Models need **numbers**: text categories are turned into 0/1 columns first (\`pd.get_dummies\` for now; the right way, \`OneHotEncoder\`, is in ml-4).
- Classifiers add \`predict_proba(X)\`: one column per class, the second column is P(class = 1).
- **Transformers** (scalers, encoders) use \`fit\` then \`transform\`. Same idea: learn from training data, apply to any data.

We hold back 25% of rows as a **test set** to measure the model on data it did not see (\`train_test_split\`; ml-2 covers it in depth).

## Worked example 1: predict the charge of a visit (regression)

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)   # features: 2-D, numeric
y = enc['total_charge']                                               # label: 1-D
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

baseline = DummyRegressor(strategy='mean').fit(X_train, y_train)      # always predicts the training mean
model = LinearRegression().fit(X_train, y_train)
print('Baseline MAE:', round(mean_absolute_error(y_test, baseline.predict(X_test))))
print('Model MAE:   ', round(mean_absolute_error(y_test, model.predict(X_test))))
\`\`\`

**MAE** (mean absolute error) is the average size of the miss in dollars. Guessing the average charge for every visit misses by about $5,286; the model misses by about $2,519. That comparison is the whole point of a **baseline**: a model's score means nothing alone. "MAE of $2,519" sounds bad until you see the naive guess is twice as bad.

\`\`\`pyrun
import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
model = LinearRegression().fit(X, enc['total_charge'])
print('features seen:', model.n_features_in_)
coefs = pd.Series(model.coef_, index=X.columns).round(0)
print(coefs.sort_values().tail(4))

# Inference on one new row: an inpatient heart-failure stay
new = pd.DataFrame(0, index=[0], columns=X.columns)
new[['encounter_type_Inpatient', 'diagnosis_Heart failure']] = 1
print('predicted charge:', model.predict(new).round(0))
print('actual average:  ', enc.query("encounter_type == 'Inpatient' and diagnosis == 'Heart failure'")['total_charge'].mean().round(0))
\`\`\`

The prediction (about $20.5k) is far below the real average (about $30k). A linear model **adds** effects ("inpatient adds X dollars, heart failure adds Y"), but in our data an inpatient stay **multiplies** the charge. That is a modeling lesson you will fix in ml-4 with a log transform: models are only as good as their assumptions.

## Worked example 2: readmission (classification), and a model that is worthless

\`\`\`pyrun
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'total_charge', 'insurance_type']], dtype=int)
y = ip['readmitted_30d']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)

for m in [DummyClassifier(strategy='most_frequent'), LogisticRegression(max_iter=1000)]:
    m.fit(X_train, y_train)
    print(f'{type(m).__name__:>20} accuracy: {accuracy_score(y_test, m.predict(X_test)):.3f}')
\`\`\`

Both score 0.827. About 17% of stays are readmitted, so "nobody is readmitted" is right 83% of the time, and the logistic regression learned nothing better: these features carry almost no signal in our data. With **imbalanced** labels, accuracy flatters everything; later lessons use recall, precision and AUC. The habit to build now: **always print the baseline next to the model.**

> **Interview tip:** "How would you start this modeling problem?" A strong first sentence: "Define the label and the decision it drives, then build a simple baseline (the majority class, last period's value, or the current business rule) so we know what the model has to beat."

## When a SQL rule or a dashboard beats a model

Fraud in our data is rare (1.2% of card spending). Watch a two-line business rule compete with a decision tree:

\`\`\`pyrun
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']
# Rule: flag spend above 2x the typical (median) spend in its category
sp['rule_flag'] = (sp['spend'] > 2 * sp.groupby('category')['spend'].transform('median')).astype(int)

X = pd.get_dummies(sp[['spend', 'category']], dtype=int)
X_train, X_test, y_train, y_test = train_test_split(X, sp['is_fraud'], test_size=0.25, random_state=42, stratify=sp['is_fraud'])
tree = DecisionTreeClassifier(max_depth=3, random_state=0).fit(X_train, y_train)
pred = tree.predict(X_test)
rule = sp.loc[X_test.index, 'rule_flag']
print('Tree: recall', round(recall_score(y_test, pred), 3), ' precision', round(precision_score(y_test, pred), 3))
print('Rule: recall', round(recall_score(y_test, rule), 3), ' precision', round(precision_score(y_test, rule), 3))
\`\`\`

**Recall** = share of real fraud we caught; **precision** = share of flags that were real fraud. The rule catches about 81% of fraud with no false alarms; the quick tree catches 19%. The rule encodes domain knowledge ("compare to what is normal for that category") that the tree would need far more fraud examples to discover. (The tree is not hopeless: give it a \`spend / category median\` feature and it does much better. That is feature engineering, ml-4.)

Prefer a rule, a SQL query or a dashboard when:

- **The logic is known and stable** (eligibility rules, HEDIS measure definitions, "subscription ended → churned").
- **There is little labeled data** (a few dozen fraud cases) or no label at all.
- **The decision is not per-row.** "Which region is underperforming?" is a GROUP BY and a chart, not a model.
- **Explainability or regulation** demands a transparent rule (credit decisions need adverse-action reasons).
- **Nobody will act on a prediction.** A churn score with no retention play attached is a science project.

Use ML when there are many interacting signals, plenty of labeled history, a repeated per-row decision (which claim to review, which user gets an offer) and a measurable payoff. Even then, the rule is your **baseline**.

> **On the job:** In healthcare, readmission risk models (like the LACE index, itself a points-based rule) drive which patients get a follow-up call. In finance, fraud teams run rules and models side by side and track both. In product, "users who do X in week 1 retain better" often starts as a SQL cohort analysis, long before anyone trains a model.

> **AI in practice:** Ask an assistant to "build a model to predict readmission" and it will happily return code with 83% accuracy and no baseline. Check: what is the label, what would the majority class score, and is any feature only known after the outcome (ml-5)?

## How this module maps to Google's ML Crash Course

This module covers the same ground as the Crash Course's early material (framing, linear and logistic regression intuition, working with numerical and categorical data, datasets, generalization and overfitting), but in scikit-learn on our practice data. Use the Crash Course for its interactive visuals; use these lessons for hands-on reps.

## Common mistakes

- Reporting a model score without a baseline.
- Passing a 1-D Series as \`X\` (\`df['age']\` instead of \`df[['age']]\`).
- Leaving text columns in \`X\` (scikit-learn needs numbers).
- Calling \`fit\` on the test set, or fitting again before predicting new data (fit learns; predict only applies).
- Choosing ML when a GROUP BY answers the question.
`,
    resources: [
      mlcc('Start with the introductory modules; the visuals pair well with this module'),
      { title: 'scikit-learn: Getting started', url: 'https://scikit-learn.org/stable/getting_started.html', kind: 'docs', note: 'fit/predict, transformers, pipelines in one page' },
      { title: 'Kaggle Learn: Intro to Machine Learning', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', kind: 'practice', note: 'Free, short, scikit-learn based' },
    ],
    practice: [
      {
        id: 'ml-1-p1', type: 'multi', concept: 'ml-problem-types',
        prompt: 'Which of these are **supervised classification** problems? Select all that apply.',
        choices: [
          'Predict whether an inpatient stay will be followed by a readmission within 30 days',
          'Predict the dollar amount a payer will reimburse for a claim',
          'Predict whether a card transaction is fraudulent, using past confirmed fraud cases',
          'Group bank customers into segments based on balances and activity, with no predefined segments',
          'Predict which of three plans (Free, Pro, Team) a new user will end up on',
        ],
        answers: [0, 2, 4],
        explanation: 'Readmitted yes/no, fraud yes/no and plan (3 classes) have labeled categories, so they are classification. The reimbursement amount is a number: **regression**. Segmenting with no predefined labels is **unsupervised** clustering.',
      },
      {
        id: 'ml-1-p2', type: 'python', concept: 'baseline',
        prompt: 'Among **Inpatient** encounters only, what accuracy would a "model" get by always predicting **not readmitted** (0)? Store the accuracy (a share 0–1, unrounded) in `result`. You can use `DummyClassifier(strategy="most_frequent")` fit on all inpatient rows, or plain pandas.',
        starter: `import pandas as pd
from sklearn.dummy import DummyClassifier

enc = pd.read_csv('encounters.csv')
ip = enc[enc['encounter_type'] == 'Inpatient']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.dummy import DummyClassifier

enc = pd.read_csv('encounters.csv')
ip = enc[enc['encounter_type'] == 'Inpatient']
y = ip['readmitted_30d']
X = ip[['length_of_stay']]          # DummyClassifier ignores X, but fit still needs a 2-D X
dummy = DummyClassifier(strategy='most_frequent').fit(X, y)
result = dummy.score(X, y)          # same as 1 - y.mean()
`,
        hint: 'The majority class is 0. Its accuracy is the share of rows with readmitted_30d == 0, i.e. `1 - y.mean()`.',
        explanation: 'About **0.830**: 62 of 364 inpatient stays were readmitted, so predicting "no" for everyone is right 83% of the time. Any readmission model must beat this, and accuracy alone can hide a model that never finds a single readmission.',
      },
      {
        id: 'ml-1-p3', type: 'python', concept: 'fit-predict',
        prompt: 'Fit a `LinearRegression` on **all** encounters with `X = pd.get_dummies(enc[["encounter_type", "diagnosis"]], dtype=int)` and `y = total_charge`. Then predict the charge for a new **Emergency** visit for **Pneumonia** (a one-row DataFrame with the same columns as X, all 0 except `encounter_type_Emergency` and `diagnosis_Pneumonia` = 1). Store the predicted charge (a float, unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
model = LinearRegression().fit(X, y)

new = pd.DataFrame(0, index=[0], columns=X.columns)
new[['encounter_type_Emergency', 'diagnosis_Pneumonia']] = 1
result = model.predict(new)[0]
`,
        tolerance: 0.01,
        hint: 'Build the new row with `pd.DataFrame(0, index=[0], columns=X.columns)`, set the two columns to 1, then `model.predict(new)[0]`.',
        explanation: 'About **$11,376**. `predict` returns an array (one value per row), so take `[0]`. The new row must have exactly the training columns in the same order: that is why we start from `X.columns`. In ml-4 `OneHotEncoder` handles this bookkeeping for you.',
      },
      {
        id: 'ml-1-p4', type: 'python', concept: 'rule-vs-model',
        prompt: 'Evaluate the business rule from the lesson on **all** spending transactions (category not `Deposit`): flag a transaction when its spend (`-amount`) is **greater than 2 × the median spend of its category**. Store the rule\'s **recall** (share of `is_fraud == 1` rows that are flagged, 0–1, unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.metrics import recall_score

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.metrics import recall_score

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].copy()
sp['spend'] = -sp['amount']
median = sp.groupby('category')['spend'].transform('median')
flag = (sp['spend'] > 2 * median).astype(int)
result = recall_score(sp['is_fraud'], flag)
`,
        hint: '`groupby("category")["spend"].transform("median")` gives each row its category median (like a window function `MEDIAN() OVER (PARTITION BY category)`).',
        explanation: 'About **0.806** (50 of 62 fraud cases), and every flag is real fraud (precision 1.0). In SQL this is a window function and a CASE WHEN: no model needed. A model has to beat this rule to justify its cost.',
      },
      {
        id: 'ml-1-p5', type: 'mcq', concept: 'when-not-ml',
        prompt: 'A clinic operations manager asks for "an ML model to find which of our 8 clinic cities has the longest average inpatient stay, so we can investigate." What is the best response?',
        choices: [
          'Write a GROUP BY on city with AVG(length_of_stay) and show it in a bar chart or dashboard',
          'Train a regression model predicting length_of_stay from city and report the coefficients',
          'Train a classifier predicting city from length_of_stay',
          'Cluster the encounters with k-means into 8 clusters',
        ],
        answer: 0,
        explanation: 'This is a **descriptive** question about 8 groups, answered exactly by an aggregate. A regression on city alone reproduces the same group means with extra steps and less clarity. Predicting city from stay length answers a different, useless question. Clustering ignores the city labels you already have.',
      },
    ],
    quiz: [
      {
        id: 'ml-1-q1', type: 'mcq', concept: 'features-labels',
        prompt: 'You are predicting whether a subscriber will cancel in the next 30 days. Which is the **label**?',
        choices: ['Whether the subscriber canceled within the 30 days after the prediction date', 'The subscriber\'s plan', 'Number of sessions in the last 14 days', 'The acquisition channel'],
        answer: 0,
        explanation: 'The label is the outcome you want to predict, measured **after** the prediction date. Plan, recent sessions and channel are candidate **features**: known at prediction time.',
      },
      {
        id: 'ml-1-q2', type: 'mcq', concept: 'sklearn-api',
        prompt: '`model.fit(df["age"], df["readmitted_30d"])` raises `ValueError: Expected a 2D array, got 1D array instead`. What is the fix?',
        choices: ['Use `df[["age"]]` so X is a one-column DataFrame', 'Use `df[["readmitted_30d"]]` for y', 'Call `model.predict` before `fit`', 'Convert age to a string'],
        answer: 0,
        explanation: 'X must be 2-D (rows × features) even with one feature; double brackets give a DataFrame. y should stay 1-D. `predict` before `fit` raises NotFittedError. Strings would make things worse: models need numbers.',
      },
      {
        id: 'ml-1-q3', type: 'python', concept: 'baseline',
        prompt: 'Using the split in the starter, fit a `DummyRegressor(strategy="median")` on the training set and compute its **mean absolute error on the test set**. Store it (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyRegressor
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
dummy = DummyRegressor(strategy='median').fit(X_train, y_train)
result = mean_absolute_error(y_test, dummy.predict(X_test))
`,
        tolerance: 0.01,
        explanation: 'About **$4,448**. Predicting the training **median** for every visit beats predicting the mean ($5,286) on MAE, because the median minimizes absolute error and charges are right-skewed. The linear model ($2,519) still clearly beats both.',
      },
      {
        id: 'ml-1-q4', type: 'multi', concept: 'when-not-ml',
        prompt: 'In which situations is a **rule, query or dashboard** likely a better first choice than a model? Select all that apply.',
        choices: [
          'The compliance team must flag every claim that breaks a documented billing rule',
          'You have 40 labeled fraud cases in total and a fraud analyst who knows the common patterns',
          'Leadership wants monthly revenue by region and product line',
          'You must rank 2 million daily card transactions by fraud risk using hundreds of behavioral signals and years of labeled history',
        ],
        answers: [0, 1, 2],
        explanation: 'A documented rule should be implemented exactly as a rule. With 40 labels, expert rules usually beat a model and become its baseline. Revenue by region is reporting (GROUP BY + dashboard). Ranking millions of transactions with many signals and lots of labels is exactly where ML pays off.',
      },
      {
        id: 'ml-1-q5', type: 'mcq', concept: 'unsupervised',
        prompt: 'Which task is **unsupervised**?',
        choices: [
          'Finding groups of app users with similar usage patterns, without predefined groups',
          'Predicting next month\'s spend for each bank customer',
          'Predicting whether a user upgrades, from their first two weeks of events',
          'Predicting a patient\'s length of stay',
        ],
        answer: 0,
        explanation: 'Clustering users without labels is unsupervised. The other three each have a known historical answer (spend, upgraded, length of stay) to learn from: supervised regression or classification.',
      },
      {
        id: 'ml-1-q6', type: 'python', concept: 'accuracy-paradox',
        prompt: 'On **all spending transactions** (category not `Deposit`), what accuracy does a model get that **never** flags fraud? Store the share (0–1, unrounded) in `result`.',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']
result = (sp['is_fraud'] == 0).mean()
`,
        explanation: 'About **0.988**. A useless model that catches zero fraud is "98.8% accurate". This is the **accuracy paradox** on imbalanced data: report recall and precision (or AUC) instead, and compare with the base rate.',
      },
      {
        id: 'ml-1-q7', type: 'mcq', concept: 'baseline',
        prompt: 'A teammate reports: "My readmission classifier has 83% test accuracy." 17% of the stays in the test set were readmitted. What do you conclude?',
        choices: [
          'Nothing good yet: always predicting "not readmitted" also scores about 83%, so the model may have learned nothing',
          'The model is strong: 83% is well above 50%',
          'The model is overfitting',
          'The model must be using a leaked feature',
        ],
        answer: 0,
        explanation: 'The baseline (majority class) accuracy is 83%, so the model has not shown any value; check recall and AUC. 50% is the baseline only for balanced binary labels. Nothing here indicates overfitting (that needs a train vs test comparison) or leakage (which usually shows up as a suspiciously **high** score).',
      },
      {
        id: 'ml-1-q8', type: 'mcq', concept: 'sklearn-api',
        prompt: 'In scikit-learn, what is the difference between `LinearRegression(fit_intercept=True)` and `model.coef_`?',
        choices: [
          '`fit_intercept` is a hyperparameter you set before training; `coef_` is a parameter learned by `fit` (trailing underscore)',
          'Both are learned from data',
          'Both are set by you before training',
          '`coef_` exists before `fit` is called and is updated by `predict`',
        ],
        answer: 0,
        explanation: 'Constructor arguments are **hyperparameters** (your choices). Attributes ending in `_` (`coef_`, `intercept_`, `classes_`) are **learned** during `fit` and do not exist before it. `predict` never changes the model.',
      },
    ],
    takeaways: [
      'Supervised learning learns a mapping from features to a labeled answer: regression for numbers, classification for categories. Unsupervised learning finds structure without labels.',
      'Every scikit-learn estimator follows fit → predict (→ predict_proba, score); X is 2-D and numeric, y is 1-D; learned attributes end in an underscore.',
      'A model score means nothing without a baseline: the mean/median, the majority class, or the current business rule.',
      'Rules, SQL and dashboards win when the logic is known, labels are scarce, the question is descriptive, or nobody acts on per-row predictions.',
    ],
    tips: [
      'Write the label definition and the decision it drives in one sentence before writing any model code.',
      'Keep a "baseline" line in every model notebook, printed right next to the model score.',
    ],
    reflection: 'Pick one problem from your target industry (for example, prioritizing claims for review). Explain whether it needs ML, what the label would be, what baseline you would compare against, and what simple rule might already work.',
  },

  // ------------------------------------------------------------------
  {
    id: 'ml-2',
    title: 'Train/test split and cross-validation',
    minutes: 55,
    objectives: [
      'Explain why models are evaluated on data they were not trained on, and the roles of training, validation and test sets',
      'Split data with train_test_split, using random_state and stratify correctly',
      'Estimate performance with KFold, StratifiedKFold and cross_val_score, and read the mean and spread',
      'Use a time-based split (or TimeSeriesSplit) for temporal data, and group-aware splits for repeated entities',
    ],
    body: `
## Why hold data back?

A model that memorized its training rows can look perfect on them and fail on tomorrow's patients. What we care about is **generalization**: performance on new data. So we always score on rows the model never saw.

Google's ML Crash Course describes three sets:

- **Training set**: the model learns its parameters here.
- **Validation set**: you compare models and tune settings here.
- **Test set**: touched **once**, at the end, for an honest final number. If you keep checking the test set while tuning, it slowly becomes a validation set, and your final number is optimistic.

Cross-validation (below) replaces a single validation set when data is small.

## train_test_split, random_state and stratify

\`\`\`python
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
\`\`\`

- \`random_state\` fixes the shuffle so results are **reproducible** (your numbers match a colleague's, and this app's grader).
- \`stratify=y\` keeps the **class proportions** the same in both parts. With rare labels this matters a lot:

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']
y = sp['is_fraud']                      # 62 fraud cases in 5,029 rows
for seed in range(5):
    _, _, _, y_plain = train_test_split(sp, y, test_size=0.2, random_state=seed)
    _, _, _, y_strat = train_test_split(sp, y, test_size=0.2, random_state=seed, stratify=y)
    print(f'seed {seed}: fraud cases in test  plain={y_plain.sum():>2}   stratified={y_strat.sum()}')
\`\`\`

Without stratification the test set gets anywhere from 7 to 16 fraud cases depending on the seed, so your recall estimate is based on a handful of examples and jumps around. Stratified: always 12. Stratify classification splits by default.

## One split is one noisy measurement

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
model = DecisionTreeRegressor(max_depth=6, random_state=0)
for seed in range(5):
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=seed)
    print('split', seed, ' test R²', round(model.fit(X_tr, y_tr).score(X_te, y_te), 3))
\`\`\`

Same model, same data: test R² ranges from 0.896 to 0.932 just from which rows landed in the test set. If you compared two models on one split, a difference of 0.02 could be pure luck.

## K-fold cross-validation

**K-fold CV** splits the data into K folds (often 5). Each fold takes one turn as the validation set while the model trains on the other K−1. You get K scores; report their **mean** (the estimate) and **standard deviation** (how stable it is).

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import KFold, cross_val_score
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
cv = KFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(DecisionTreeRegressor(max_depth=6, random_state=0), X, y, cv=cv, scoring='r2')
print('fold scores:', scores.round(3))
print(f'R² = {scores.mean():.3f} ± {scores.std():.3f}')
\`\`\`

- \`cross_val_score\` clones the model and fits it K times; it returns an array of K scores.
- \`scoring\` names a metric. Scikit-learn always **maximizes**, so error metrics are negated: \`'neg_mean_absolute_error'\` returns −MAE (flip the sign to report it).
- \`KFold\` does **not** shuffle by default. If the file is sorted (by date, by patient), unshuffled folds are not random samples. Pass \`shuffle=True, random_state=...\`.
- For classifiers, \`StratifiedKFold\` keeps class ratios in each fold (passing \`cv=5\` with a classifier uses stratified folds, unshuffled).

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import KFold, StratifiedKFold

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']
y = sp['is_fraud']
for cv in [KFold(5, shuffle=True, random_state=0), StratifiedKFold(5, shuffle=True, random_state=0)]:
    print(f'{type(cv).__name__:>16}: fraud cases per validation fold', [int(y.iloc[val].sum()) for _, val in cv.split(sp, y)])
\`\`\`

The final workflow most teams use: hold out a test set once, run cross-validation **on the training part** to choose between models and settings, then score the chosen model on the test set one time.

> **Interview tip:** "Why cross-validation instead of one split?" → One split gives one noisy estimate; K-fold uses every row for validation exactly once, gives a mean and a spread, and makes model comparisons more trustworthy. Mention the cost (K fits) and that the test set stays untouched.

## Time-based splits: never train on the future

A random split of temporal data lets the model learn from **next year** to predict **last year**. In production you always predict forward, so evaluate the same way: train on the past, test on a later period.

\`\`\`pyrun
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import TimeSeriesSplit

enc = pd.read_csv('encounters.csv').sort_values('encounter_date').reset_index(drop=True)
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']

# A single cutoff: train on 2024, test on 2025
train = enc['encounter_date'] < '2025-01-01'
model = LinearRegression().fit(X[train], y[train])
print('train rows', train.sum(), ' test rows', (~train).sum(), ' test MAE', round(mean_absolute_error(y[~train], model.predict(X[~train]))))

# Rolling-origin CV: each fold trains on everything before its validation window
for i, (tr, val) in enumerate(TimeSeriesSplit(n_splits=4).split(X)):
    print(f'fold {i}: train {len(tr):>4} rows to {enc.loc[tr[-1], "encounter_date"]}, validate {enc.loc[val[0], "encounter_date"]}..{enc.loc[val[-1], "encounter_date"]}')
\`\`\`

\`TimeSeriesSplit\` needs rows **sorted by time**; the training window grows and validation always comes later. Its \`gap\` parameter leaves space between train and validation when labels take time to arrive (a 30-day readmission label is not known until 30 days after discharge). Note that it splits by **row position**, so the same date can land on both sides of a boundary; for strict cutoffs, split on the date column as in the first part of the cell.

Use time-based evaluation for: demand and volume forecasts, churn (trained on last quarter, used next quarter), fraud (patterns shift as fraudsters adapt), credit risk, anything where the world drifts.

## Group-aware splits

Our 3,000 encounters belong to 500 patients. A random split puts most patients on **both** sides, so the model can partly recognize the patient instead of learning the pattern. When the model will be used on **new** patients (or customers, or stores), split by group: \`GroupKFold\` / \`GroupShuffleSplit\` with \`groups=patient_id\`. More on this in ml-5.

> **On the job:** Healthcare models are often validated on a later time period **and** a different hospital site before deployment. Finance model risk teams (working under model risk management guidance such as the Federal Reserve's SR 11-7) typically expect an out-of-time test sample. Product teams validate a churn model on a cohort that signed up after the training cohorts.

> **AI in practice:** AI-written notebooks often call \`train_test_split\` without \`stratify\` on imbalanced labels, or shuffle temporal data. Check how the split was made before you trust any score it prints.

## Common mistakes

- Tuning on the test set (checking it after each change).
- Forgetting \`stratify\` on rare classes, or \`shuffle=True\` on sorted data with \`KFold\`.
- Random splits on temporal data.
- Reporting the best fold instead of the mean (and hiding the spread).
- Different \`random_state\` values when comparing models: compare on the **same** folds.
`,
    resources: [
      mlcc('See the module on datasets, generalization and overfitting (training, validation and test sets)'),
      { title: 'scikit-learn User Guide: Cross-validation', url: 'https://scikit-learn.org/stable/modules/cross_validation.html', kind: 'docs', note: 'Diagrams of every splitter, incl. TimeSeriesSplit and GroupKFold' },
      yt('StatQuest cross validation', 'StatQuest: cross-validation'),
    ],
    practice: [
      {
        id: 'ml-2-p1', type: 'python', concept: 'stratify',
        prompt: 'Split the spending transactions (category not `Deposit`) with `train_test_split(sp, test_size=0.2, random_state=1, stratify=sp["is_fraud"])`. Store the **number of fraud cases in the test set** (an int) in `result`. (Try it without `stratify` too and compare.)',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit']
train, test = train_test_split(sp, test_size=0.2, random_state=1, stratify=sp['is_fraud'])
result = int(test['is_fraud'].sum())
`,
        hint: 'Passing one DataFrame returns two DataFrames: `train, test = train_test_split(sp, ...)`.',
        explanation: '**12** (62 × 0.2 ≈ 12.4). Without `stratify`, seed 1 puts only 7 fraud cases in the test set: too few to estimate recall reliably.',
      },
      {
        id: 'ml-2-p2', type: 'python', concept: 'cross-val-score',
        prompt: 'Estimate the **mean absolute error** of a `LinearRegression` that predicts `total_charge` from the one-hot `X` in the starter, using `cross_val_score` with `cv=KFold(n_splits=5, shuffle=True, random_state=0)` and `scoring="neg_mean_absolute_error"`. Store the **mean MAE as a positive number** (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import KFold, cross_val_score
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import KFold, cross_val_score
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
cv = KFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(LinearRegression(), X, y, cv=cv, scoring='neg_mean_absolute_error')
result = -scores.mean()
`,
        tolerance: 0.01,
        hint: 'The scores come back negative (scikit-learn maximizes). Flip the sign of the mean.',
        explanation: 'About **$2,544**, with fold scores between roughly $2,471 and $2,627. The single split in ml-1 gave $2,519: close, but CV tells you how much that number could move.',
      },
      {
        id: 'ml-2-p3', type: 'python', concept: 'time-split',
        prompt: 'Do an **out-of-time** evaluation: train a `LinearRegression` on encounters dated **before 2025-01-01** and test on encounters from **2025-01-01 on**. Use the `X` and `y` from the starter. Store the **test MAE** (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
train = enc['encounter_date'] < '2025-01-01'     # ISO date strings compare correctly as text
model = LinearRegression().fit(X[train], y[train])
result = mean_absolute_error(y[~train], model.predict(X[~train]))
`,
        tolerance: 0.01,
        hint: 'Make a boolean mask `train = enc["encounter_date"] < "2025-01-01"`, then use `X[train]` and `X[~train]`.',
        explanation: 'About **$2,606** on 1,520 rows from 2025. Similar to the random-split numbers because charges in our synthetic data do not drift over time; on real data, out-of-time scores are usually worse, and that gap is exactly what you need to know before deploying.',
      },
      {
        id: 'ml-2-p4', type: 'mcq', concept: 'test-set',
        prompt: 'You tried 30 model variations, checking the test-set score after each one, and kept the best: test AUC 0.81. What is the problem?',
        choices: [
          'The test set was used for model selection, so 0.81 is optimistically biased; you need a fresh holdout or proper CV on the training data',
          'Nothing: the test set was never used for training',
          'AUC cannot be computed on a test set',
          'You should have used accuracy instead',
        ],
        answer: 0,
        explanation: 'Picking the best of 30 test scores fits the test set by selection, even though no model trained on it. The test set has become a validation set. Use cross-validation on the training data to choose, then score the final model on the test set once.',
      },
      {
        id: 'ml-2-p5', type: 'multi', concept: 'time-split',
        prompt: 'For which models should the main evaluation use a **time-based** split rather than a random split? Select all that apply.',
        choices: [
          'Forecasting next month\'s emergency department visits',
          'A churn model that will score each month\'s active subscribers',
          'A card fraud model in a market where fraud patterns change',
          'A model that reads the type of document (invoice vs receipt) from scanned images, where document formats are stable',
        ],
        answers: [0, 1, 2],
        explanation: 'Forecasts, monthly churn scoring and fraud all predict forward in a world that drifts, so test on a later period. Document type from stable formats has no meaningful time order; a random (stratified) split is fine there.',
      },
    ],
    quiz: [
      {
        id: 'ml-2-q1', type: 'mcq', concept: 'validation-set',
        prompt: 'What is the **validation** set (or cross-validation) used for, as opposed to the test set?',
        choices: [
          'Comparing models and tuning settings, so the test set stays untouched for the final estimate',
          'Training the final model\'s parameters',
          'Reporting the final performance number to stakeholders',
          'Nothing: validation and test are the same thing',
        ],
        answer: 0,
        explanation: 'Training data fits parameters; validation data (or CV folds) chooses between models and hyperparameters; the test set gives one final, unbiased estimate. Using one set for two jobs biases the result.',
      },
      {
        id: 'ml-2-q2', type: 'python', concept: 'stratified-kfold',
        prompt: 'Cross-validate a `LogisticRegression(max_iter=1000)` that predicts readmission for inpatient stays, with the `X` and `y` in the starter, using `cv=StratifiedKFold(n_splits=5, shuffle=True, random_state=0)` and `scoring="roc_auc"`. Store the **mean AUC** (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.linear_model import LogisticRegression

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'insurance_type']], dtype=int)
y = ip['readmitted_30d']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.linear_model import LogisticRegression

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'insurance_type']], dtype=int)
y = ip['readmitted_30d']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
result = cross_val_score(LogisticRegression(max_iter=1000), X, y, cv=cv, scoring='roc_auc').mean()
`,
        tolerance: 0.001,
        explanation: 'About **0.41**. AUC 0.5 means ranking at random; here the folds range from 0.28 to 0.51. With 364 rows and almost no signal, the model is no better than chance (a score below 0.5 on held-out data is noise, not an "inverted" model). CV made this obvious; one lucky split might have shown 0.6.',
      },
      {
        id: 'ml-2-q3', type: 'mcq', concept: 'cross-val-score',
        prompt: '`cross_val_score(model, X, y, cv=5, scoring="neg_mean_absolute_error")` returns `[-2478, -2471, -2545, -2599, -2627]`. What should you report?',
        choices: [
          'MAE ≈ 2,544 (the negated mean), with a spread of about ±60 across folds',
          'MAE = −2,471, the best fold',
          'MAE = −2,544; lower (more negative) is better',
          'The model is invalid because the scores are negative',
        ],
        answer: 0,
        explanation: 'Scikit-learn negates error metrics so that higher is always better; flip the sign and report the mean plus the spread. Reporting the best fold cherry-picks. The negative sign is a convention, not an error.',
      },
      {
        id: 'ml-2-q4', type: 'numeric', concept: 'kfold',
        prompt: 'You run 5-fold cross-validation on all 3,000 encounters. How many rows does **each** of the 5 models train on?',
        answer: 2400,
        tolerance: 0,
        explanation: 'Each fold holds out 3,000 / 5 = 600 rows for validation and trains on the other **2,400**. Every row is used for validation exactly once and for training four times.',
      },
      {
        id: 'ml-2-q5', type: 'mcq', concept: 'time-split',
        prompt: 'What does `TimeSeriesSplit` guarantee that `KFold(shuffle=True)` does not?',
        choices: [
          'Every validation fold comes after all of its training rows (given rows sorted by time)',
          'Every fold has the same class balance',
          'Each patient appears in only one fold',
          'The training set is the same size in every fold',
        ],
        answer: 0,
        explanation: 'TimeSeriesSplit trains on earlier rows and validates on the next block, so the model never sees the future. Class balance is StratifiedKFold; one group per fold is GroupKFold. TimeSeriesSplit\'s training window **grows** each fold.',
      },
      {
        id: 'ml-2-q6', type: 'numeric', concept: 'time-split',
        prompt: '`TimeSeriesSplit(n_splits=4)` on 3,000 time-sorted rows uses validation blocks of 3,000 // (4 + 1) = 600 rows. How many rows does the **first** fold train on?',
        answer: 600,
        tolerance: 0,
        explanation: 'The four validation blocks are the last 4 × 600 = 2,400 rows, so the first fold trains on the first **600** rows and validates on rows 600–1,199; the last fold trains on 2,400 rows. (Run the lesson cell to see the dates.)',
      },
      {
        id: 'ml-2-q7', type: 'mcq', concept: 'group-split',
        prompt: 'You are building a model that will predict charges for patients the health system has **never seen before**. Many patients have several encounters. Which evaluation is most honest?',
        choices: [
          'GroupKFold (or GroupShuffleSplit) with groups = patient_id, so each patient is entirely in train or entirely in validation',
          'KFold with shuffle=True on encounters',
          'StratifiedKFold on total_charge',
          'Train and test on the same rows, since the patients are different people',
        ],
        answer: 0,
        explanation: 'Group splits mimic "new patient" deployment: the model cannot memorize patient-specific quirks seen in training. A random encounter-level split puts most patients on both sides. Stratifying on a continuous target is not what StratifiedKFold does, and train = test measures nothing.',
      },
      {
        id: 'ml-2-q8', type: 'mcq', concept: 'cv-spread',
        prompt: 'Model A: CV AUC 0.74 ± 0.01. Model B: CV AUC 0.75 ± 0.06, on the same 5 folds. What is the most reasonable reading?',
        choices: [
          'They are not clearly different; B is less stable, so prefer A unless B wins on other grounds',
          'B is clearly better because its mean is higher',
          'A is overfitting because its spread is small',
          'Neither result can be trusted because the spreads differ',
        ],
        answer: 0,
        explanation: 'A 0.01 difference in means is well inside B\'s fold-to-fold variation, so there is no clear winner; stability and simplicity favor A. A small spread is a good sign, not overfitting. Different spreads are normal and informative.',
      },
    ],
    takeaways: [
      'Always score on data the model did not train on: train to fit, validate (or cross-validate) to choose, test once at the end.',
      'Use random_state for reproducibility and stratify=y for classification, especially with rare classes.',
      'K-fold CV gives a mean and a spread; compare models on the same folds and report both numbers.',
      'Temporal data needs time-based evaluation (train on the past, test on later data); repeated entities need group-aware splits.',
    ],
    tips: [
      'Write the split code first and think about how the model will be used: new rows next month? New patients? Then pick the splitter that mimics that.',
      'Pass the same cv object (e.g. KFold(5, shuffle=True, random_state=0)) to every model you compare.',
    ],
    reflection: 'Explain to a non-technical manager why a model that scored well on a random split might still disappoint when deployed next quarter, and what evaluation you would run instead.',
  },

  // ------------------------------------------------------------------
  {
    id: 'ml-3',
    title: 'Bias-variance, overfitting and regularization',
    minutes: 55,
    objectives: [
      'Describe underfitting (high bias) and overfitting (high variance) and diagnose them from train vs validation scores',
      'Use tree depth and minimum leaf size to control model complexity',
      'Read learning curves and validation curves',
      'Explain Ridge (L2) and Lasso (L1) regularization and the role of alpha',
    ],
    body: `
## Two ways to fail

- **Underfitting (high bias)**: the model is too simple to capture the pattern. It does poorly on training data **and** new data. Example: a straight line through a curved relationship.
- **Overfitting (high variance)**: the model is so flexible it memorizes noise in the training rows. Training score is great, validation score is worse. Retrain on a different sample and you get a very different model.

The goal is the sweet spot in between. You find it by watching **two numbers**: the training score and the validation score. Google's ML Crash Course shows the same idea with loss curves: when the validation loss starts rising while training loss keeps falling, the model is overfitting.

| Training score | Validation score | Diagnosis | What helps |
|---|---|---|---|
| low | low (similar) | underfitting | more features, more flexible model, less regularization |
| high | much lower | overfitting | simpler model, more regularization, more data, fewer noisy features |
| high | high (close) | good fit | ship it (after the test set) |

## Model complexity: tree depth

A decision tree with depth 1 asks one yes/no question; with no depth limit it keeps splitting until each leaf is nearly pure, i.e. it can memorize the training set. Here we predict \`total_charge\` with some useful features (type, diagnosis) and some that should not matter (age, provider, sex, insurance):

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

rows = []
for depth in [1, 2, 3, 4, 6, 8, 10, 15, None]:
    tree = DecisionTreeRegressor(max_depth=depth, random_state=0).fit(X_train, y_train)
    rows.append({'max_depth': depth, 'train_R2': tree.score(X_train, y_train), 'test_R2': tree.score(X_test, y_test)})
pd.DataFrame(rows).round(3)
\`\`\`

Depth 1–3 underfit (both scores low). Test R² peaks around depth 6 (about 0.90). After that, training R² climbs to 1.000 while test R² **falls** to 0.86: the extra splits are fitting noise from age, provider and the random part of each charge.

\`max_depth\` is a **hyperparameter**. Others that limit trees: \`min_samples_leaf\` (each leaf must hold at least N rows, which averages out noise) and \`max_leaf_nodes\`. Choose them with cross-validation, never with the test set.

## Overfitting a noisy target

When the label is mostly noise, a flexible model memorizes it perfectly and generalizes terribly:

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'total_charge', 'insurance_type', 'diagnosis']], dtype=int)
y = ip['readmitted_30d']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)

for depth in [None, 2]:
    t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X_train, y_train)
    print(f'max_depth={depth}: leaves={t.get_n_leaves():>2}  train acc={t.score(X_train, y_train):.3f}  test acc={t.score(X_test, y_test):.3f}')
print('baseline (always 0):', round(1 - y_test.mean(), 3))
\`\`\`

The unlimited tree is 100% right on training stays and 67% on test stays: **worse than always predicting "no"** (83%). Perfect training accuracy is a warning sign, not an achievement.

## Learning curves: would more data help?

A **learning curve** plots training and validation scores as the training set grows.

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import learning_curve, KFold
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
cv = KFold(5, shuffle=True, random_state=0)
for depth in [1, 6]:
    sizes, train_scores, val_scores = learning_curve(
        DecisionTreeRegressor(max_depth=depth, random_state=0), X, y,
        train_sizes=[0.05, 0.1, 0.25, 0.5, 1.0], cv=cv, scoring='r2')
    print(f'max_depth={depth}  rows: {sizes}')
    print('   train R²:', train_scores.mean(axis=1).round(3))
    print('   valid R²:', val_scores.mean(axis=1).round(3))
\`\`\`

- **Depth 1**: both curves flat around 0.27 and close together. The model is too simple: more data will **not** help; a richer model will.
- **Depth 6**: with 120 rows the gap is large (0.94 vs 0.83, variance); as rows grow the validation score rises to 0.92 and the gap closes. More data helped until about 1,200 rows; after that it plateaus.

\`validation_curve\` does the same with a hyperparameter on the x-axis (e.g. \`max_depth\`), using cross-validation instead of one split.

> **Interview tip:** "Your model has 0.99 training accuracy and 0.70 validation accuracy. What do you do?" → It is overfitting (high variance). Options: regularize or simplify (smaller depth, larger min_samples_leaf, higher alpha), remove noisy or leaky features, get more data, use an ensemble that averages trees (random forests). Then confirm with cross-validation, not the test set.

## Regularization: Ridge and Lasso

For linear models, **regularization** adds a penalty for large coefficients to the loss the model minimizes:

- **Ridge (L2)**: penalty = alpha × sum of squared coefficients. Shrinks all coefficients toward 0, rarely exactly 0. Good when many features each matter a little, and when features are correlated.
- **Lasso (L1)**: penalty = alpha × sum of absolute coefficients. Pushes weak coefficients to **exactly 0**, so it also selects features.
- **Elastic Net** mixes both.
- **alpha** controls strength: 0 = ordinary least squares; larger alpha = simpler model (more bias, less variance). \`LogisticRegression\` regularizes by default; there the knob is \`C\` = 1 / strength, so **smaller C = stronger** regularization.

Because the penalty is on coefficient size, features must be on comparable scales: **standardize** numeric features before Ridge/Lasso (ml-4). Here all features are 0/1 dummies, so we can skip it.

Our charges are multiplicative, so we model **log(charge)** (ml-4 explains why). We include 68 dummy columns: type and diagnosis (real drivers) plus city, insurance, sex and 40 provider ids (noise).

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression, Ridge, Lasso

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['provider'] = df['provider_id'].astype(str)
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'city', 'insurance_type', 'sex', 'provider']], dtype=int)
y = np.log(df['total_charge'])
print('features:', X.shape[1])

# Small training set (80 rows): 68 features is a lot of freedom
X_train, X_test, y_train, y_test = train_test_split(X, y, train_size=80, random_state=1)
for m in [LinearRegression(), Ridge(alpha=1), Ridge(alpha=10), Lasso(alpha=0.01)]:
    m.fit(X_train, y_train)
    print(f'{type(m).__name__:>16} {str(m.get_params().get("alpha", "")):>5}  train R²={m.score(X_train, y_train):.3f}  test R²={m.score(X_test, y_test):.3f}  non-zero coefs={(m.coef_ != 0).sum()}')
\`\`\`

With only 80 training rows, plain least squares fits the training set almost perfectly (0.992) using all 68 features. Lasso keeps 17 and generalizes best (test R² 0.957). Ridge with alpha=10 is **too strong**: it underfits (0.571). Regularization is a dial, and you tune it with cross-validation (\`RidgeCV\`, \`LassoCV\`, or \`GridSearchCV\` in ml-5).

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import Lasso

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['provider'] = df['provider_id'].astype(str)
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'city', 'insurance_type', 'sex', 'provider']], dtype=int)
y = np.log(df['total_charge'])
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

for alpha in [0.001, 0.01, 0.1]:
    m = Lasso(alpha=alpha).fit(X_train, y_train)
    kept = X.columns[m.coef_ != 0]
    noise = [c for c in kept if not c.startswith(('encounter_type', 'diagnosis'))]
    print(f'alpha={alpha}: test R²={m.score(X_test, y_test):.3f}, kept {len(kept)} features, noise kept: {noise[:4]}{"..." if len(noise) > 4 else ""}')
\`\`\`

At alpha = 0.01, Lasso keeps exactly the type and diagnosis columns and drops every city, provider, sex and insurance dummy: it found the real drivers. At 0.1 it starts dropping real drivers too and R² falls.

> **On the job:** In healthcare risk adjustment and credit scoring, regularized logistic regression is still common because coefficients stay interpretable and stable. In product analytics, Lasso is a quick way to shortlist which of 200 behavioral features matter, before a more careful analysis. Remember that Lasso picks one of several correlated features somewhat arbitrarily: do not over-read which one survived.

> **AI in practice:** If an assistant shows you a model with training accuracy of 1.0, ask for the validation score and the baseline before anything else.

## Common mistakes

- Celebrating training scores.
- Tuning depth or alpha on the test set.
- Regularizing unscaled numeric features (the penalty then hits small-unit features hardest).
- Assuming more data always helps: if both curves are flat and close, you need a better model or better features.
- Reading Lasso's selected features as causal.
`,
    resources: [
      mlcc('See overfitting, L2 regularization and loss curves in the generalization module'),
      yt('StatQuest bias and variance', 'StatQuest: bias and variance'),
      yt('StatQuest ridge lasso regression', 'StatQuest: Ridge and Lasso regression'),
    ],
    practice: [
      {
        id: 'ml-3-p1', type: 'python', concept: 'tree-depth',
        prompt: 'Using the split in the starter, fit `DecisionTreeRegressor(max_depth=d, random_state=0)` for every `d` from **1 to 15** and score each on the **test** set (R²). Store the **depth with the highest test R²** (an int) in `result`. (In real work you would pick it with CV; here we just want to see the peak.)',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
scores = {}
for d in range(1, 16):
    tree = DecisionTreeRegressor(max_depth=d, random_state=0).fit(X_train, y_train)
    scores[d] = tree.score(X_test, y_test)
result = max(scores, key=scores.get)
`,
        hint: 'Store the scores in a dict `{depth: r2}` and use `max(scores, key=scores.get)`.',
        explanation: '**6** (test R² ≈ 0.899). Depths 5–8 are close (0.89–0.90); beyond that the test score drifts down to about 0.87 while training R² keeps rising: the extra depth fits noise.',
      },
      {
        id: 'ml-3-p2', type: 'python', concept: 'overfitting',
        prompt: 'Fit an **unrestricted** `DecisionTreeClassifier(random_state=0)` on the readmission data in the starter. Store the **generalization gap** = training accuracy − test accuracy (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'total_charge', 'insurance_type', 'diagnosis']], dtype=int)
y = ip['readmitted_30d']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
ip = enc[enc['encounter_type'] == 'Inpatient'].merge(pat, on='patient_id')
ip['age'] = (pd.to_datetime(ip['encounter_date']) - pd.to_datetime(ip['birth_date'])).dt.days / 365.25
X = pd.get_dummies(ip[['age', 'length_of_stay', 'total_charge', 'insurance_type', 'diagnosis']], dtype=int)
y = ip['readmitted_30d']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
tree = DecisionTreeClassifier(random_state=0).fit(X_train, y_train)
result = tree.score(X_train, y_train) - tree.score(X_test, y_test)
`,
        hint: '`.score(X, y)` returns accuracy for classifiers. Compute it on both sets and subtract.',
        explanation: 'About **0.327**: 1.000 on training rows vs 0.673 on test rows, below the 0.827 baseline. A gap this large on a noisy label is textbook overfitting.',
      },
      {
        id: 'ml-3-p3', type: 'python', concept: 'lasso',
        prompt: 'Fit `Lasso(alpha=0.01)` on the training split of the log-charge data in the starter. Store the **number of non-zero coefficients** (an int) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import Lasso

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['provider'] = df['provider_id'].astype(str)
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'city', 'insurance_type', 'sex', 'provider']], dtype=int)
y = np.log(df['total_charge'])
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import Lasso

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['provider'] = df['provider_id'].astype(str)
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'city', 'insurance_type', 'sex', 'provider']], dtype=int)
y = np.log(df['total_charge'])
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
lasso = Lasso(alpha=0.01).fit(X_train, y_train)
result = int((lasso.coef_ != 0).sum())
`,
        hint: '`(model.coef_ != 0).sum()` counts the kept features.',
        explanation: '**12** of 68: the encounter-type and diagnosis dummies that carry the signal (one level of each is absorbed by the intercept). Every city, insurance, sex and provider column was set to exactly 0.',
      },
      {
        id: 'ml-3-p4', type: 'mcq', concept: 'diagnose-fit',
        prompt: 'A churn model scores training AUC 0.62 and validation AUC 0.61. Its learning curve is flat for both. What is the most likely issue and fix?',
        choices: [
          'Underfitting (high bias): add better features or use a more flexible model; more rows alone will not help',
          'Overfitting: reduce tree depth',
          'Overfitting: collect more data',
          'Data leakage: remove the best feature',
        ],
        answer: 0,
        explanation: 'Low and similar train/validation scores with flat curves means the model cannot capture the pattern: high bias. Overfitting would show a high training score with a gap. Leakage usually produces suspiciously **high** scores.',
      },
      {
        id: 'ml-3-p5', type: 'multi', concept: 'reduce-overfitting',
        prompt: 'A gradient-boosted model has training AUC 0.99 and validation AUC 0.72. Which actions are reasonable? Select all that apply.',
        choices: [
          'Limit tree depth or require more samples per leaf',
          'Increase regularization strength',
          'Remove noisy features with no plausible relationship to the target',
          'Collect more labeled training data',
          'Pick the hyperparameters that maximize the test-set AUC',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Simplifying, regularizing, dropping noise features and adding data all reduce variance. Tuning on the test set does not fix overfitting: it overfits the test set and leaves you with no honest estimate.',
      },
    ],
    quiz: [
      {
        id: 'ml-3-q1', type: 'mcq', concept: 'bias-variance',
        prompt: 'Which statement about bias and variance is correct?',
        choices: [
          'A more complex model usually lowers bias and raises variance',
          'A more complex model lowers both bias and variance',
          'Regularization lowers bias',
          'Variance is measured by the training error alone',
        ],
        answer: 0,
        explanation: 'More flexibility fits the training pattern better (less bias) but becomes more sensitive to the particular sample (more variance). Regularization trades a bit more bias for less variance. Variance shows up as the **gap** between training and validation performance.',
      },
      {
        id: 'ml-3-q2', type: 'mcq', concept: 'ridge-lasso',
        prompt: 'What is the key practical difference between Lasso (L1) and Ridge (L2)?',
        choices: [
          'Lasso can set coefficients exactly to zero (feature selection); Ridge shrinks them toward zero but keeps them',
          'Ridge sets coefficients to zero; Lasso only shrinks them',
          'Lasso is for classification and Ridge for regression',
          'Neither needs feature scaling',
        ],
        answer: 0,
        explanation: 'The L1 penalty\'s corners push weak coefficients to exactly 0; the L2 penalty shrinks smoothly. Both exist for regression and classification (LogisticRegression supports both penalties). Both penalize coefficient size, so both need standardized numeric features.',
      },
      {
        id: 'ml-3-q3', type: 'python', concept: 'tune-with-cv',
        prompt: 'Choose `min_samples_leaf` for a `DecisionTreeRegressor(random_state=0)` with **cross-validation**: for each value in `[1, 5, 10, 20, 50]`, compute the mean R² from `cross_val_score(..., X, y, cv=KFold(5, shuffle=True, random_state=0))`. Store the **value with the highest mean R²** (an int) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import KFold, cross_val_score
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import KFold, cross_val_score
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
cv = KFold(5, shuffle=True, random_state=0)
scores = {m: cross_val_score(DecisionTreeRegressor(min_samples_leaf=m, random_state=0), X, y, cv=cv).mean()
          for m in [1, 5, 10, 20, 50]}
result = max(scores, key=scores.get)
`,
        explanation: '**20** (mean CV R² ≈ 0.923, vs 0.856 for 1, 0.916 for 10 and 0.585 for 50). Leaves of 1 row memorize noise (high variance) and leaves of 50 rows are too coarse to separate diagnosis × type combinations (high bias). `cross_val_score` uses R² by default for regressors. This is how you tune any hyperparameter: a validation curve over candidate values, on the same folds.',
      },
      {
        id: 'ml-3-q4', type: 'mcq', concept: 'scaling-regularization',
        prompt: 'You fit Ridge on `income` (in dollars, values up to 200,000) and `num_accounts` (1–3) without scaling. What goes wrong?',
        choices: [
          'The penalty treats coefficients on different scales unequally: num_accounts (large coefficient per unit) is shrunk much more than income',
          'Ridge refuses to fit unscaled data',
          'Nothing: Ridge is scale-invariant',
          'Income will be set exactly to zero',
        ],
        answer: 0,
        explanation: 'A feature measured in small units needs a large coefficient, which the penalty punishes heavily; a feature in large units gets a tiny coefficient that is barely penalized. Standardize first so the penalty is fair. Ridge fits without complaining, it is not scale-invariant, and Ridge does not zero coefficients.',
      },
      {
        id: 'ml-3-q5', type: 'python', concept: 'min-samples-leaf',
        prompt: 'Using the split in the starter, fit `DecisionTreeRegressor(min_samples_leaf=20, random_state=0)` (no depth limit) and store its **test R²** (unrounded) in `result`. Compare it with the unlimited tree\'s test R² (about 0.862).',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
X = pd.get_dummies(df[['encounter_type', 'diagnosis', 'age', 'provider_id', 'sex', 'insurance_type']], dtype=int)
y = df['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
tree = DecisionTreeRegressor(min_samples_leaf=20, random_state=0).fit(X_train, y_train)
result = tree.score(X_test, y_test)
`,
        tolerance: 0.0001,
        explanation: 'About **0.930**, better than the unlimited tree (0.862) and the best depth-limited tree (0.899). Requiring 20 rows per leaf makes each prediction an average of 20 similar visits, which cancels much of the noise while still letting the tree split on every type × diagnosis combination.',
      },
      {
        id: 'ml-3-q6', type: 'mcq', concept: 'alpha',
        prompt: 'You increase Lasso\'s `alpha` from 0.01 to 1. What do you expect?',
        choices: [
          'Fewer non-zero coefficients and, past some point, worse training and validation scores (underfitting)',
          'More non-zero coefficients',
          'Higher training score',
          'No change: alpha only affects speed',
        ],
        answer: 0,
        explanation: 'Larger alpha = stronger penalty = simpler model. In the lesson, alpha 0.1 already dropped real drivers and R² fell to about 0.53. Training score can only go down as the penalty grows.',
      },
      {
        id: 'ml-3-q7', type: 'mcq', concept: 'learning-curve',
        prompt: 'A learning curve shows training R² 0.98 and validation R² 0.70 at 500 rows; at 5,000 rows they are 0.93 and 0.86 and still converging. What does this suggest?',
        choices: [
          'The model has high variance that more data is reducing; more data (or regularization) should help further',
          'The model has high bias; more data will not help',
          'The model is perfect',
          'The validation data is leaking into training',
        ],
        answer: 0,
        explanation: 'A large gap that shrinks as rows are added is the variance signature, and the curves have not met yet, so more data is still paying off. High bias looks like two low curves that have already met.',
      },
      {
        id: 'ml-3-q8', type: 'mcq', concept: 'logistic-c',
        prompt: 'In scikit-learn\'s `LogisticRegression`, how do you make regularization **stronger**?',
        choices: ['Decrease C (e.g. from 1.0 to 0.1)', 'Increase C (e.g. from 1.0 to 10)', 'Increase max_iter', 'Set random_state'],
        answer: 0,
        explanation: '`C` is the **inverse** of regularization strength: smaller C = stronger penalty. (Ridge/Lasso use `alpha`, where larger = stronger.) `max_iter` only controls the optimizer\'s iterations, and random_state controls randomness.',
      },
    ],
    takeaways: [
      'Underfitting = low train and validation scores; overfitting = high train score with a gap to validation. Diagnose by always printing both.',
      'Model complexity is a dial (tree depth, min_samples_leaf, alpha/C); set it with cross-validation, never the test set.',
      'Learning curves tell you whether more data or a better model is the next investment.',
      'Ridge shrinks coefficients, Lasso zeroes weak ones; both need standardized numeric features, and alpha is tuned like any hyperparameter.',
    ],
    tips: [
      'If your training score is perfect, assume overfitting or leakage until proven otherwise.',
      'Plot train and validation scores against the hyperparameter (a validation curve) instead of trying values one by one.',
    ],
    reflection: 'Explain the bias-variance trade-off using the tree-depth table from this lesson, as you would in an interview, including what you would do next and why.',
  },

  // ------------------------------------------------------------------
  {
    id: 'ml-4',
    title: 'Feature engineering: numerical and categorical data',
    minutes: 60,
    objectives: [
      'Scale numeric features (StandardScaler, MinMaxScaler) and know which models need it',
      'Transform skewed values (log) and bin numbers into ranges',
      'Encode categorical features with OneHotEncoder, including handle_unknown for new categories',
      'Turn dates into useful features (age, month, weekday, days since an event)',
      'Combine numeric and categorical preprocessing with ColumnTransformer',
    ],
    body: `
## Features matter more than algorithms

On tabular business data, a good feature usually beats a fancier model. In ml-1 a decision tree caught 19% of fraud and a rule caught 81%, because the rule used the right **feature**: spend relative to the category's normal. Feature engineering is turning raw columns into inputs that make the pattern easy to learn. It is also where your SQL and pandas skills pay off directly. Google's ML Crash Course has whole modules on numerical and categorical data; this lesson covers the same ideas in scikit-learn.

## Numerical features

### Scaling

- **StandardScaler**: (x − mean) / standard deviation → mean 0, sd 1. The default choice. It uses the **population** sd (ddof=0), unlike pandas' \`.std()\` (ddof=1).
- **MinMaxScaler**: rescales to [0, 1]. Sensitive to outliers.
- **RobustScaler**: uses the median and IQR, for heavy outliers.

Which models care? Anything based on **distances** (k-nearest neighbors, k-means, SVMs), **regularized** linear models (Ridge, Lasso, LogisticRegression) and **gradient-based** training (neural networks). **Tree-based models do not**: a split at "spend > 250" works the same at any scale.

Like every transformer, a scaler is **fit on training data only** (it learns the mean and sd), then applied to validation and test data. Fitting it on all data is a subtle leak (ml-5).

### Log transforms for skewed values

Charges, spend, income and claim amounts are **right-skewed**, and their effects are often **multiplicative** (an inpatient stay costs ~3× an outpatient visit for the same diagnosis). A log turns multiplication into addition, which linear models handle:

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
print('skew of charge:', round(y.skew(), 2), '  skew of log(charge):', round(np.log(y).skew(), 2))
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

raw = LinearRegression().fit(X_train, y_train)
logm = LinearRegression().fit(X_train, np.log(y_train))
print('MAE, raw target:', round(mean_absolute_error(y_test, raw.predict(X_test))))
print('MAE, log target:', round(mean_absolute_error(y_test, np.exp(logm.predict(X_test)))))   # back to dollars
\`\`\`

Same model, same features: the error drops from about $2,519 to $1,002 just by modeling log(charge) and converting predictions back with \`np.exp\`. (Use \`np.log1p\` / \`np.expm1\` when values can be 0.)

### Binning

**Binning** turns a number into ranges: age bands, credit score tiers, spend quartiles. It helps linear models capture non-linear patterns (risk that jumps at 65), makes features robust to outliers, and matches how the business talks ("65+ members"). Tools: \`pd.cut\` (your edges), \`pd.qcut\` (equal-count quantiles), or scikit-learn's \`KBinsDiscretizer\` inside a pipeline. Then one-hot encode the bins. Do not bin just for fun: you lose information inside each bin.

\`\`\`pyrun
import pandas as pd

tx = pd.read_csv('transactions.csv')
sp = tx[tx['category'] != 'Deposit'].assign(spend=lambda d: -d['amount'])
sp['spend_quartile'] = pd.qcut(sp['spend'], q=4, labels=['Q1', 'Q2', 'Q3', 'Q4'])
sp.groupby('spend_quartile', observed=True).agg(n=('is_fraud', 'size'), max_spend=('spend', 'max'), fraud_rate=('is_fraud', 'mean')).round(4)
\`\`\`

Fraud is concentrated in the top quartile (3.6% vs under 1% elsewhere). A **ratio** feature (spend / category median) would separate it even better: domain-driven features beat generic ones.

## Categorical features

### One-hot encoding

Models need numbers, but \`provider_id = 17\` is not "more" than 3. Encoding categories as integers invents an order. **One-hot encoding** creates one 0/1 column per category instead.

\`pd.get_dummies\` is fine for exploration, but in a model it has a trap: run it separately on training and new data and you can get **different columns** (a category missing from one batch). **OneHotEncoder** learns the categories during \`fit\` and always produces the same columns:

\`\`\`pyrun
import pandas as pd
from sklearn.preprocessing import OneHotEncoder

enc = pd.read_csv('encounters.csv')
ohe = OneHotEncoder(handle_unknown='ignore', sparse_output=False)
ohe.fit(enc[['encounter_type']])
print(ohe.get_feature_names_out())

new = pd.DataFrame({'encounter_type': ['Inpatient', 'Home Health']})   # 'Home Health' never seen in training
print(ohe.transform(new))

try:
    OneHotEncoder(sparse_output=False).fit(enc[['encounter_type']]).transform(new)
except ValueError as e:
    print('Default handle_unknown="error":', str(e)[:70])
\`\`\`

- \`handle_unknown='ignore'\` encodes an unseen category as all zeros instead of crashing the nightly scoring job. (Also \`'infrequent_if_exist'\` with \`min_frequency\` to group rare levels into one "infrequent" column.)
- \`drop='first'\` removes one column per feature; useful for unregularized linear models when you want interpretable coefficients against a reference level, unnecessary for trees and regularized models.
- **Ordinal** categories with a real order (Bronze < Silver < Gold, education level) can use \`OrdinalEncoder\` with an explicit \`categories=\` order.
- **High cardinality** (merchant, ZIP code, provider among thousands): one-hot explodes into many sparse columns. Options: keep the top N and group the rest, use aggregated features (the merchant's historical fraud rate, computed only from training data), or \`TargetEncoder\` (which cross-fits internally to limit leakage).
- **Feature crosses** (Crash Course term): combine two categories (type × diagnosis) when their effect is joint. Trees find these on their own; linear models need them explicitly.

## Dates are not features until you make them features

A raw date string is useless to a model. Derive what plausibly matters:

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
pat = pd.read_csv('patients.csv', parse_dates=['birth_date'])
df = enc.merge(pat[['patient_id', 'birth_date']], on='patient_id')

df['age'] = (df['encounter_date'] - df['birth_date']).dt.days / 365.25     # age at the time of the visit
df['month'] = df['encounter_date'].dt.month                                # seasonality (flu season)
df['weekday'] = df['encounter_date'].dt.dayofweek                          # Monday = 0
df['is_weekend'] = (df['weekday'] >= 5).astype(int)
df['age_band'] = pd.cut(df['age'], bins=[0, 40, 65, 120], right=False, labels=['<40', '40-64', '65+'])
df[['encounter_date', 'age', 'month', 'weekday', 'is_weekend', 'age_band']].head()
\`\`\`

Typical date features: **age** or **tenure** at the prediction date, **days since** the last event (recency), counts in a **window** before the prediction date (visits in the last 90 days, sessions in the first 14 days), month / weekday / holiday flags. Always compute them **as of the prediction date**, never as of today (ml-5).

## ColumnTransformer: one recipe for mixed columns

Real tables mix numeric and categorical columns. \`ColumnTransformer\` applies a different transformer to each group and concatenates the results. Put it in a pipeline with the model, and the whole recipe is fit on training data and reused on new data in one call.

Problem: predict which new users **upgrade** to a paid plan, from what we know about their **first 14 days**.

\`\`\`pyrun
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')

# Features from the first 14 days after signup (a pivot: user x event_name counts)
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
first14 = ev[(ev['event_time'] - ev['signup_date']).dt.days < 14]
counts = first14.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
df = users.join(counts[['session_start', 'create_project', 'onboarding_complete']], on='user_id').fillna(0)
df['signup_month'] = df['signup_date'].dt.month
df['upgraded'] = df['user_id'].isin(subs['user_id']).astype(int)

num = ['session_start', 'create_project', 'onboarding_complete', 'signup_month']
cat = ['device', 'acquisition_channel', 'country']
pre = ColumnTransformer([
    ('num', StandardScaler(), num),
    ('cat', OneHotEncoder(handle_unknown='ignore'), cat),
])
X_train, X_test, y_train, y_test = train_test_split(df[num + cat], df['upgraded'], test_size=0.25, random_state=42, stratify=df['upgraded'])
model = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
print('test AUC:', round(roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]), 3))
print(model[0].get_feature_names_out())
\`\`\`

- Each entry is \`(name, transformer, columns)\`. Columns not listed are **dropped** by default (\`remainder='drop'\`); use \`remainder='passthrough'\` to keep them.
- \`get_feature_names_out()\` tells you what each output column is (\`num__session_start\`, \`cat__device_Web\`...).
- The model sees 17 columns; you hand it the raw 7. At scoring time you pass raw rows and the same recipe runs.
- \`set_output(transform='pandas')\` makes transformers return DataFrames, handy for debugging.

> **Interview tip:** "How do you handle categorical variables?" → One-hot for low cardinality (OneHotEncoder with handle_unknown='ignore' so production doesn't crash on new levels), ordinal encoding only when there is a true order, and grouping rare levels or target/frequency encoding for high cardinality, fit inside cross-validation to avoid leakage. Mention that trees don't need scaling but linear and distance-based models do.

> **On the job:** Healthcare features: age at admission, number of admissions in the prior 12 months, chronic condition flags from diagnosis codes, length of stay. Finance: transaction amount vs the customer's own average, time since last transaction, merchant category, distance from home. Product: activity counts in the first N days, days since last session, feature adoption flags.

> **AI in practice:** Assistants often call \`pd.get_dummies\` on train and test separately, or \`fit_transform\` a scaler on the test set. Look for \`fit\` or \`fit_transform\` on anything that isn't training data.

## Common mistakes

- Encoding IDs or codes as plain integers.
- \`get_dummies\` on train and test separately (mismatched columns).
- Fitting scalers or encoders on all data or on the test set.
- Feeding raw date strings or epoch timestamps instead of derived features.
- Building features with information from after the prediction date.
`,
    resources: [
      mlcc('See the modules on working with numerical data and categorical data'),
      { title: 'scikit-learn User Guide: Preprocessing data', url: 'https://scikit-learn.org/stable/modules/preprocessing.html', kind: 'docs', note: 'Scalers, OneHotEncoder, OrdinalEncoder, TargetEncoder, KBinsDiscretizer' },
      { title: 'Kaggle Learn: Feature Engineering', url: 'https://www.kaggle.com/learn/feature-engineering', kind: 'practice' },
    ],
    practice: [
      {
        id: 'ml-4-p1', type: 'python', concept: 'date-features',
        prompt: 'Compute each encounter\'s **patient age at the time of the visit** as `(encounter_date − birth_date).days / 365.25`, then store the **mean age across all 3,000 encounters** (unrounded) in `result`.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')

result = None  # your code here
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
pat = pd.read_csv('patients.csv', parse_dates=['birth_date'])
df = enc.merge(pat[['patient_id', 'birth_date']], on='patient_id')
df['age'] = (df['encounter_date'] - df['birth_date']).dt.days / 365.25
result = df['age'].mean()
`,
        tolerance: 0.0001,
        hint: 'Merge birth_date onto encounters by patient_id, convert both columns with `pd.to_datetime`, subtract, then `.dt.days / 365.25`.',
        explanation: 'About **53.75** years. Age **at the visit** (not today\'s age) is the right feature: a model trained in 2024 must use the age the patient had then. Using "age today" would quietly mix in time that had not happened yet.',
      },
      {
        id: 'ml-4-p2', type: 'python', concept: 'log-transform',
        prompt: 'Fit a `LinearRegression` on the training split in the starter with target **`np.log(y_train)`**, predict the test set, convert predictions back to dollars with `np.exp`, and store the **test MAE in dollars** (unrounded) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
model = LinearRegression().fit(X_train, np.log(y_train))
pred = np.exp(model.predict(X_test))
result = mean_absolute_error(y_test, pred)
`,
        tolerance: 0.01,
        hint: 'Train on `np.log(y_train)`, then compare `y_test` with `np.exp(model.predict(X_test))`, not with the log predictions.',
        explanation: 'About **$1,002**, vs $2,519 with the raw target. On the log scale, "inpatient" and "heart failure" each **multiply** the charge, which matches how the charges were generated. Always evaluate in the original units the business cares about.',
      },
      {
        id: 'ml-4-p3', type: 'python', concept: 'column-transformer',
        prompt: 'Build a pipeline: a `ColumnTransformer` with `StandardScaler()` on the `num` columns and `OneHotEncoder(handle_unknown="ignore")` on the `cat` columns, followed by `LogisticRegression(max_iter=1000)`. Fit it on the training split and store the **test ROC AUC** (`roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])`, unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
first14 = ev[(ev['event_time'] - ev['signup_date']).dt.days < 14]
counts = first14.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
df = users.join(counts[['session_start', 'create_project', 'onboarding_complete']], on='user_id').fillna(0)
df['upgraded'] = df['user_id'].isin(subs['user_id']).astype(int)

num = ['session_start', 'create_project', 'onboarding_complete']
cat = ['device', 'acquisition_channel', 'country']
X_train, X_test, y_train, y_test = train_test_split(df[num + cat], df['upgraded'], test_size=0.25, random_state=42, stratify=df['upgraded'])

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
first14 = ev[(ev['event_time'] - ev['signup_date']).dt.days < 14]
counts = first14.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
df = users.join(counts[['session_start', 'create_project', 'onboarding_complete']], on='user_id').fillna(0)
df['upgraded'] = df['user_id'].isin(subs['user_id']).astype(int)

num = ['session_start', 'create_project', 'onboarding_complete']
cat = ['device', 'acquisition_channel', 'country']
X_train, X_test, y_train, y_test = train_test_split(df[num + cat], df['upgraded'], test_size=0.25, random_state=42, stratify=df['upgraded'])
pre = ColumnTransformer([
    ('num', StandardScaler(), num),
    ('cat', OneHotEncoder(handle_unknown='ignore'), cat),
])
model = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
result = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
`,
        tolerance: 0.002,
        hint: '`ColumnTransformer([("num", StandardScaler(), num), ("cat", OneHotEncoder(handle_unknown="ignore"), cat)])`, then `make_pipeline(pre, LogisticRegression(max_iter=1000))`.',
        explanation: 'About **0.68**. Early engagement carries real but modest signal about upgrading. The pipeline takes raw columns, so scoring a new user later is just `model.predict_proba(new_rows)`: no manual dummies, no column mismatch.',
      },
      {
        id: 'ml-4-p4', type: 'multi', concept: 'scaling',
        prompt: 'For which models does **feature scaling** usually change the results? Select all that apply.',
        choices: [
          'k-nearest neighbors',
          'Logistic regression with L2 regularization',
          'Lasso regression',
          'A single decision tree',
          'A random forest',
        ],
        answers: [0, 1, 2],
        explanation: 'kNN uses distances (a feature in dollars would dominate one in years). Regularized linear models penalize coefficient size, which depends on units. Trees and forests split on thresholds within one feature at a time, so rescaling a feature just moves the threshold.',
      },
      {
        id: 'ml-4-p5', type: 'mcq', concept: 'encoding',
        prompt: 'A teammate feeds `provider_id` (1–40) into a logistic regression as a numeric column. What is wrong?',
        choices: [
          'It treats provider 40 as "40 times" provider 1 and forces one linear effect across arbitrary IDs; it should be one-hot encoded (or grouped)',
          'Nothing: IDs are numbers',
          'Logistic regression cannot take integer columns',
          'It should be scaled with StandardScaler first and then it is fine',
        ],
        answer: 0,
        explanation: 'IDs are labels, not quantities. One-hot encoding lets each provider have its own effect. Scaling an ID keeps the meaningless order. Integer columns are fine when they are real counts or measures.',
      },
    ],
    quiz: [
      {
        id: 'ml-4-q1', type: 'mcq', concept: 'handle-unknown',
        prompt: 'A pipeline uses `OneHotEncoder(handle_unknown="ignore")` on `encounter_type`. Next month a new type, "Home Health", appears. What happens when you score those rows?',
        choices: [
          'They are encoded as all zeros for the encounter_type columns, and the model still scores them',
          'Scoring raises a ValueError',
          'The encoder adds a new column automatically',
          'Those rows are dropped silently',
        ],
        answer: 0,
        explanation: 'With "ignore", an unseen category gets zeros in every column of that feature, so the model falls back to the "reference" behavior. The default (`"error"`) raises a ValueError. Encoders never add columns after `fit`, and rows are never dropped. Do monitor how often unknowns appear: many unknowns means it is time to retrain.',
      },
      {
        id: 'ml-4-q2', type: 'mcq', concept: 'get-dummies-trap',
        prompt: 'You train on `pd.get_dummies(train_df)` and score with `pd.get_dummies(new_df)`, where new_df has no Telehealth visits. What goes wrong?',
        choices: [
          'new_df lacks the encounter_type_Telehealth column, so the columns no longer match the trained model (an error, or misaligned features)',
          'Nothing: get_dummies remembers the training categories',
          'get_dummies will add Telehealth as all zeros automatically',
          'The model retrains itself',
        ],
        answer: 0,
        explanation: 'get_dummies only sees the data you pass it, so the column set depends on which categories are present. scikit-learn raises an error if feature names differ; with plain arrays the columns can silently shift. OneHotEncoder fixes this by learning categories once during fit.',
      },
      {
        id: 'ml-4-q3', type: 'python', concept: 'binning',
        prompt: 'Compute patient age at each encounter (`(encounter_date − birth_date).days / 365.25`) and bin it with `pd.cut(age, bins=[0, 40, 65, 120], right=False, labels=["<40", "40-64", "65+"])`. Store the **number of encounters in the 65+ band** (an int) in `result`.',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
pat = pd.read_csv('patients.csv', parse_dates=['birth_date'])

result = None  # your code here
`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv', parse_dates=['encounter_date'])
pat = pd.read_csv('patients.csv', parse_dates=['birth_date'])
df = enc.merge(pat[['patient_id', 'birth_date']], on='patient_id')
df['age'] = (df['encounter_date'] - df['birth_date']).dt.days / 365.25
df['age_band'] = pd.cut(df['age'], bins=[0, 40, 65, 120], right=False, labels=['<40', '40-64', '65+'])
result = int((df['age_band'] == '65+').sum())
`,
        explanation: '**975** encounters. `right=False` makes bins `[65, 120)`, so a patient who is exactly 65.0 counts as 65+, matching how Medicare eligibility is usually described. Bins like this let a linear model capture a jump at 65 that a single age coefficient would smooth over.',
      },
      {
        id: 'ml-4-q4', type: 'multi', concept: 'date-features',
        prompt: 'You are predicting at **day 14 after signup** whether a user will upgrade. Which features are valid? Select all that apply.',
        choices: [
          'Number of sessions in days 0–13',
          'Signup weekday and month',
          'Days between signup and the first created project (if within days 0–13)',
          'Number of sessions in days 0–90',
          'Days between signup and the upgrade event',
        ],
        answers: [0, 1, 2],
        explanation: 'Valid features only use information available at day 14. Sessions through day 90 include the future (and the post-upgrade period). Days until the upgrade is defined by the label itself: pure leakage.',
      },
      {
        id: 'ml-4-q5', type: 'python', concept: 'standard-scaler',
        prompt: 'Fit a `StandardScaler` on the `credit_score` of customers **with a score on file** (drop missing values). Store the **scaled value of a credit score of 750** (a float, unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.preprocessing import StandardScaler

cust = pd.read_csv('customers.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.preprocessing import StandardScaler

cust = pd.read_csv('customers.csv')
scores = cust[['credit_score']].dropna()
scaler = StandardScaler().fit(scores)
result = float(scaler.transform(pd.DataFrame({'credit_score': [750]}))[0, 0])
`,
        tolerance: 0.0001,
        hint: 'Fit on a one-column DataFrame, then transform a one-row DataFrame with the same column name. Or compute (750 − mean) / sd with the population sd (ddof=0).',
        explanation: 'About **0.74** standard deviations above the mean. StandardScaler uses the population standard deviation (ddof=0); pandas `.std()` defaults to ddof=1, so a hand calculation with `.std()` would be slightly off.',
      },
      {
        id: 'ml-4-q6', type: 'mcq', concept: 'column-transformer',
        prompt: 'In `ColumnTransformer([("num", StandardScaler(), ["age"]), ("cat", OneHotEncoder(), ["plan"])])`, what happens to a third column `"city"` in the input?',
        choices: [
          'It is dropped, because remainder defaults to "drop"',
          'It is passed through unchanged',
          'It is one-hot encoded automatically',
          'It raises an error',
        ],
        answer: 0,
        explanation: 'Unlisted columns are dropped by default; set `remainder="passthrough"` to keep them. Nothing is encoded automatically, and no error is raised. This is a common source of "why is my feature missing?" confusion; `get_feature_names_out()` shows what the model actually sees.',
      },
      {
        id: 'ml-4-q7', type: 'mcq', concept: 'log-transform',
        prompt: 'Why did modeling `log(total_charge)` help a linear regression so much in our data?',
        choices: [
          'The effects of encounter type and diagnosis multiply the charge; on the log scale they add, which is what a linear model assumes',
          'Logs remove all outliers',
          'Logs make the model a tree',
          'scikit-learn requires a normal target',
        ],
        answer: 0,
        explanation: 'log(a × b) = log a + log b, so multiplicative effects become additive. Logs compress large values but do not remove outliers. Nothing in scikit-learn requires a normal target; the benefit is matching the model\'s additive form.',
      },
    ],
    takeaways: [
      'Good features beat fancy algorithms: ratios to "normal", counts in a window, age or tenure at the prediction date.',
      'Scale for distance-based and regularized models (fit the scaler on training data only); trees do not need it. Log-transform skewed, multiplicative targets and features.',
      'Use OneHotEncoder(handle_unknown="ignore") instead of get_dummies in models; never encode IDs as plain numbers.',
      'ColumnTransformer + a model in one pipeline applies the same recipe at training and scoring time.',
    ],
    tips: [
      'Before engineering a feature, write the SQL you would use to compute it as of the prediction date: if you cannot, the model cannot use it in production either.',
      'Print `get_feature_names_out()` after building a ColumnTransformer to confirm what the model really receives.',
    ],
    reflection: 'Design five features for predicting 30-day readmission at discharge, using columns in our healthcare tables. For each, say how you would encode it and why it is available at discharge time.',
  },

  // ------------------------------------------------------------------
  {
    id: 'ml-5',
    title: 'Data leakage and scikit-learn pipelines',
    minutes: 60,
    objectives: [
      'Define data leakage and recognize target leakage, train-test contamination, temporal leakage and group leakage',
      'Spot leaky features in healthcare, finance and product scenarios with the "known at prediction time?" test',
      'Show how preprocessing outside the cross-validation loop inflates scores, and fix it with Pipeline',
      'Build a Pipeline with ColumnTransformer, cross-validate it and tune it with GridSearchCV',
    ],
    body: `
## The most expensive bug in ML

**Data leakage** is when information that will **not be available at prediction time** sneaks into training or evaluation. The model looks excellent in the notebook and fails in production. It is the most common reason "great" models never deliver, and interviewers love asking about it.

Four kinds to know:

| Type | What happens | Example |
|---|---|---|
| **Target leakage** | a feature is created after, or because of, the outcome | "subscription end_date" in a churn model |
| **Train-test contamination** | preprocessing learns from validation/test rows | scaling or selecting features on all data before CV |
| **Temporal leakage** | features or training rows come from after the prediction date | "sessions in 90 days" to predict an upgrade on day 14 |
| **Group leakage** | the same entity is in train and test | a patient's visits split across both |

## Target leakage: the "known at prediction time?" test

For every feature, ask: **at the exact moment the model makes its prediction, would this value exist, with this value?**

- **Healthcare**: predicting 30-day readmission at discharge using "number of encounters in the next 30 days", "follow-up appointment kept", or diagnosis codes that were added to the record after the readmission. A famous case: a pneumonia model learned that patients with asthma had **lower** risk, because asthmatics were sent straight to intensive care (treatment, not biology, drove the pattern). Not leakage exactly, but the same lesson: features reflect what happened in the process.
- **Finance**: fraud model with "chargeback filed" or "card blocked" (these happen **because** of confirmed fraud); default model with "number of collection calls" or "account in recovery"; using a credit score pulled **after** the loan decision.
- **Product**: churn model with \`end_date\`, number of \`cancel\` events, or "days since last login" computed today for users who left months ago; upgrade model with \`current_plan\`.

In our data, compare an honest feature with a leaky one for predicting upgrades:

\`\`\`pyrun
import pandas as pd
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.linear_model import LogisticRegression

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
ev['day'] = (ev['event_time'] - ev['signup_date']).dt.days
sessions = ev[ev['event_name'] == 'session_start']

df = users.set_index('user_id')
df['sessions_first14'] = sessions[sessions['day'] < 14].groupby('user_id').size()   # known on day 14
df['sessions_all_time'] = sessions.groupby('user_id').size()                         # includes the future
df = df.fillna({'sessions_first14': 0, 'sessions_all_time': 0})
df['paid_plan_now'] = (df['current_plan'] != 'Free').astype(int)                     # the answer itself
df['upgraded'] = df.index.isin(subs['user_id']).astype(int)

cv = StratifiedKFold(5, shuffle=True, random_state=0)
for col in ['sessions_first14', 'sessions_all_time', 'paid_plan_now']:
    auc = cross_val_score(LogisticRegression(), df[[col]], df['upgraded'], cv=cv, scoring='roc_auc').mean()
    print(f'{col:>18}: CV AUC = {auc:.3f}')
\`\`\`

The honest feature gives AUC 0.68. Counting sessions over the whole history jumps to 0.78: it uses up to 90 days of behavior you would not have on day 14. \`current_plan\` gives a perfect 1.000, because it **is** the label. Rule of thumb: **a result that looks too good is leakage until proven otherwise.** Check which single feature drives it.

## Train-test contamination: preprocessing inside the fold

Any step that **learns from data** (scaling, imputing with the mean, encoding, selecting features, target encoding, oversampling) must learn only from the training fold. Done on the full dataset first, it peeks at the validation rows.

The dramatic version: 2,000 columns of **pure random noise**, and the readmission label. No feature can truly predict anything.

\`\`\`pyrun
import numpy as np
import pandas as pd
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline

enc = pd.read_csv('encounters.csv')
y = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].to_numpy()
rng = np.random.default_rng(0)
X = rng.normal(size=(len(y), 2000))           # 2,000 columns of pure noise
cv = StratifiedKFold(5, shuffle=True, random_state=0)

# WRONG: choose the 20 "best" columns using ALL rows, then cross-validate
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
leaky = cross_val_score(LogisticRegression(), X_sel, y, cv=cv, scoring='roc_auc').mean()

# RIGHT: selection is a pipeline step, so it is re-fit inside every training fold
pipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression())
honest = cross_val_score(pipe, X, y, cv=cv, scoring='roc_auc').mean()
print(f'leaky CV AUC:  {leaky:.3f}')
print(f'honest CV AUC: {honest:.3f}')
\`\`\`

Selecting features on all 364 rows found 20 noise columns that happen to correlate with the label **in those exact rows**, including the validation rows. The leaky CV reports AUC 0.84 on random noise. Inside a pipeline the truth shows: about 0.41, i.e. chance. With scaling alone the effect is usually small, but the habit is the same: **everything that is fit goes inside the pipeline.**

## Pipeline: the fix and the professional standard

A \`Pipeline\` chains transformers and a final model into one estimator. \`fit\` fits each step on the training data in order; \`predict\` applies the fitted steps to new data. Pass the pipeline to \`cross_val_score\` and every fold refits **all** steps on its own training rows.

\`\`\`pyrun
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import Ridge
from sklearn.model_selection import KFold, cross_val_score, GridSearchCV
from sklearn.pipeline import Pipeline

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
df = enc.merge(pat, on='patient_id')
df['age'] = (pd.to_datetime(df['encounter_date']) - pd.to_datetime(df['birth_date'])).dt.days / 365.25
num, cat = ['age'], ['encounter_type', 'diagnosis', 'insurance_type']
X, y = df[num + cat], df['total_charge']

pipe = Pipeline([
    ('prep', ColumnTransformer([
        ('num', StandardScaler(), num),
        ('cat', OneHotEncoder(handle_unknown='ignore'), cat),
    ])),
    ('model', DecisionTreeRegressor(random_state=0)),
])
cv = KFold(5, shuffle=True, random_state=0)
print('CV R², default tree:', cross_val_score(pipe, X, y, cv=cv).mean().round(3))

# Tune any step's settings with step-name__parameter
grid = GridSearchCV(pipe, {'model__max_depth': [4, 6, 8], 'model__min_samples_leaf': [1, 10, 30]}, cv=cv, scoring='r2')
grid.fit(X, y)
print('best:', grid.best_params_, ' CV R²:', round(grid.best_score_, 3))
\`\`\`

- Name steps, then reach parameters with **double underscores**: \`model__max_depth\`, \`prep__cat__handle_unknown\`. You can even swap the model: \`{'model': [Ridge(), DecisionTreeRegressor()]}\`.
- \`GridSearchCV\` runs CV for every combination and refits the best one on all the data you gave it (\`grid.best_estimator_\`). Its \`best_score_\` is slightly optimistic (it is the max of many CV scores): keep a separate test set for the final number.
- \`make_pipeline\` names steps automatically (lowercase class names); \`Pipeline([...])\` lets you choose names.
- Deploy **the pipeline** (e.g. save it with \`joblib.dump\`), not just the model, so production runs the same preprocessing.

## Temporal and group leakage, revisited

- Build every feature **as of** the prediction date (point-in-time). In SQL: \`WHERE event_time < prediction_time\`, never "latest value". Snapshot tables and feature stores exist mostly to make this easy.
- Evaluate on a later period (ml-2), and use \`gap\` when labels take time to mature.
- If entities repeat, split by entity. In our data, a random 75/25 split of encounters leaves 372 of the 378 test patients also in training. Here charges do not depend on the patient, so the scores barely change; with real patient-level effects (chronic conditions, a frequent flyer's history) the random split would overstate accuracy for new patients.

> **Interview tip:** "What is data leakage and how do you prevent it?" → Information unavailable at prediction time reaching training or evaluation. Prevent it by (1) checking every feature against the prediction timestamp, (2) putting all fitted preprocessing in a Pipeline so CV refits it per fold, (3) splitting by time and by entity to match deployment, (4) treating suspiciously high scores and single dominant features as red flags.

> **On the job:** In healthcare, leakage often hides in **billing codes** (assigned after discharge) and in documentation written later. In finance, model validation teams specifically review feature timestamps and out-of-time performance. In product, beware "last known" values from current-state tables (\`users.current_plan\`, account status): use event logs or daily snapshots instead.

> **AI in practice:** When an assistant reports a stellar model, ask it to list each feature with when it becomes available, and to show the code path where scalers/encoders are fit. AI-written notebooks commonly \`fit_transform\` on the full dataset before splitting.

## Common mistakes

- Using current-state columns (status, plan, balance) to predict events that changed them.
- Preprocessing (scaling, imputing, encoding, feature selection, oversampling) before the split.
- Tuning with GridSearchCV and reporting \`best_score_\` as the final result.
- Random splits for repeated entities or temporal problems.
- Ignoring a near-perfect score.
`,
    resources: [
      { title: 'scikit-learn: Common pitfalls and recommended practices', url: 'https://scikit-learn.org/stable/common_pitfalls.html', kind: 'docs', note: 'Data leakage and inconsistent preprocessing, with code' },
      { title: 'Kaggle Learn: Intermediate Machine Learning', url: 'https://www.kaggle.com/learn/intermediate-machine-learning', kind: 'practice', note: 'Pipelines, cross-validation and data leakage lessons' },
      yt('data leakage machine learning explained', 'Data leakage explained'),
    ],
    practice: [
      {
        id: 'ml-5-p1', type: 'multi', concept: 'target-leakage',
        prompt: 'You will predict **30-day readmission at the moment of discharge**. Which candidate features are **leaky**? Select all that apply.',
        choices: [
          'Number of emergency visits in the 30 days after discharge',
          'Whether the patient attended a follow-up appointment on day 10',
          'Number of inpatient admissions in the 12 months before this admission',
          'Length of stay of the current admission',
          'Insurance type at admission',
        ],
        answers: [0, 1],
        explanation: 'Post-discharge visits and attendance at a day-10 appointment happen after the prediction moment (and the first nearly encodes the label). Prior admissions, current length of stay and insurance at admission are all known at discharge, classic legitimate readmission features.',
      },
      {
        id: 'ml-5-p2', type: 'python', concept: 'pipeline-cv',
        prompt: 'The starter builds 2,000 noise columns and the leaky estimate. Compute the **honest** estimate: put `SelectKBest(f_classif, k=20)` and `LogisticRegression()` in a pipeline and cross-validate it on the **full** `X` with the same `cv` and `scoring="roc_auc"`. Store the **mean AUC** (unrounded) in `result`.',
        starter: `import numpy as np
import pandas as pd
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline

enc = pd.read_csv('encounters.csv')
y = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].to_numpy()
X = np.random.default_rng(0).normal(size=(len(y), 2000))
cv = StratifiedKFold(5, shuffle=True, random_state=0)

X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)          # leaky: selection saw all rows
leaky = cross_val_score(LogisticRegression(), X_sel, y, cv=cv, scoring='roc_auc').mean()
print('leaky:', round(leaky, 3))

result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline

enc = pd.read_csv('encounters.csv')
y = enc.loc[enc['encounter_type'] == 'Inpatient', 'readmitted_30d'].to_numpy()
X = np.random.default_rng(0).normal(size=(len(y), 2000))
cv = StratifiedKFold(5, shuffle=True, random_state=0)
pipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression())
result = cross_val_score(pipe, X, y, cv=cv, scoring='roc_auc').mean()
`,
        tolerance: 0.0001,
        hint: 'Pass the pipeline (not X_sel) to cross_val_score: `cross_val_score(make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression()), X, y, cv=cv, scoring="roc_auc")`.',
        explanation: 'About **0.41** (chance level, as it must be for noise) vs a leaky 0.84. The only difference is **where** the feature selection is fit. Inside the pipeline, each fold selects its 20 columns from its own training rows.',
      },
      {
        id: 'ml-5-p3', type: 'python', concept: 'pipeline-cv',
        prompt: 'Build `Pipeline([("prep", ColumnTransformer(...)), ("model", LogisticRegression(max_iter=1000))])` with `StandardScaler()` on `num` and `OneHotEncoder(handle_unknown="ignore")` on `cat`. Cross-validate it on `df[num + cat]` and `df["upgraded"]` with the `cv` in the starter and `scoring="roc_auc"`. Store the **mean AUC** (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
first14 = ev[(ev['event_time'] - ev['signup_date']).dt.days < 14]
counts = first14.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
df = users.join(counts[['session_start', 'create_project']], on='user_id').fillna({'session_start': 0, 'create_project': 0})
df['upgraded'] = df['user_id'].isin(subs['user_id']).astype(int)

num = ['session_start', 'create_project']
cat = ['device', 'acquisition_channel']
cv = StratifiedKFold(5, shuffle=True, random_state=0)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import Pipeline

users = pd.read_csv('users.csv', parse_dates=['signup_date'])
events = pd.read_csv('events.csv', parse_dates=['event_time'])
subs = pd.read_csv('subscriptions.csv')
ev = events.merge(users[['user_id', 'signup_date']], on='user_id')
first14 = ev[(ev['event_time'] - ev['signup_date']).dt.days < 14]
counts = first14.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
df = users.join(counts[['session_start', 'create_project']], on='user_id').fillna({'session_start': 0, 'create_project': 0})
df['upgraded'] = df['user_id'].isin(subs['user_id']).astype(int)

num = ['session_start', 'create_project']
cat = ['device', 'acquisition_channel']
cv = StratifiedKFold(5, shuffle=True, random_state=0)
pipe = Pipeline([
    ('prep', ColumnTransformer([
        ('num', StandardScaler(), num),
        ('cat', OneHotEncoder(handle_unknown='ignore'), cat),
    ])),
    ('model', LogisticRegression(max_iter=1000)),
])
result = cross_val_score(pipe, df[num + cat], df['upgraded'], cv=cv, scoring='roc_auc').mean()
`,
        tolerance: 0.002,
        hint: 'The ColumnTransformer is the first step; cross_val_score gets the raw columns `df[num + cat]`.',
        explanation: 'About **0.678**. The scaler and encoder are refit inside each of the 5 training folds, so the estimate is honest, and the same object can be fit once on all data and deployed.',
      },
      {
        id: 'ml-5-p4', type: 'mcq', concept: 'target-leakage',
        prompt: 'A card-fraud model reaches AUC 0.995. Its top feature is `card_reissued_within_7_days`. What is the most likely explanation?',
        choices: [
          'Target leakage: cards are reissued because fraud was confirmed, so the feature is a consequence of the label',
          'The model has found a genuine early-warning signal',
          'The model is underfitting',
          'The AUC is high because fraud is rare',
        ],
        answer: 0,
        explanation: 'Reissuing a card is part of the fraud **response**; at authorization time it has not happened yet. A near-perfect score dominated by one operational feature is the classic leakage signature. Rarity does not inflate AUC (it inflates accuracy).',
      },
      {
        id: 'ml-5-p5', type: 'python', concept: 'group-leakage',
        prompt: 'Split **encounters** with `train_test_split(enc, test_size=0.25, random_state=42)`. Store the **number of distinct patients that appear in both** the training and the test set (an int) in `result`.',
        starter: `import pandas as pd
from sklearn.model_selection import train_test_split

enc = pd.read_csv('encounters.csv')

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.model_selection import train_test_split

enc = pd.read_csv('encounters.csv')
train, test = train_test_split(enc, test_size=0.25, random_state=42)
result = len(set(train['patient_id']) & set(test['patient_id']))
`,
        hint: 'Intersect the two sets of patient_id values: `set(a) & set(b)`.',
        explanation: '**372** of the 378 patients in the test set also have encounters in training. For a model meant for new patients, use `GroupShuffleSplit` / `GroupKFold` with `groups=enc["patient_id"]`, which makes this overlap 0.',
      },
    ],
    quiz: [
      {
        id: 'ml-5-q1', type: 'mcq', concept: 'contamination',
        prompt: 'A notebook runs `X = StandardScaler().fit_transform(X)` on the full dataset, then `cross_val_score(LogisticRegression(), X, y, cv=5)`. What is the issue?',
        choices: [
          'The scaler learned means and standard deviations from the validation rows too; put it in a Pipeline so each fold fits its own scaler',
          'Nothing: scaling is not a model, so it cannot leak',
          'cross_val_score cannot be used with scaled data',
          'LogisticRegression requires MinMaxScaler',
        ],
        answer: 0,
        explanation: 'Any fitted step learns from the rows it sees. Here the effect is usually small, but with imputation, encoding, feature selection or oversampling it can be large; the fix is the same: a Pipeline. cross_val_score works with any data, and logistic regression has no required scaler.',
      },
      {
        id: 'ml-5-q2', type: 'multi', concept: 'target-leakage',
        prompt: 'You are building a model on the 1st of each month to predict which active subscribers will **cancel during that month**. Which features leak? Select all that apply.',
        choices: [
          'subscriptions.end_date',
          'Number of cancel events for the user',
          'Days since last session, computed as of the 1st of the month',
          'Status = "canceled" from the current subscriptions table',
          'Plan and monthly price at the start of the month',
        ],
        answers: [0, 1, 3],
        explanation: 'end_date, cancel events and current status are recorded when (or because) the user cancels. Recency computed as of the prediction date and the plan at the start of the month are legitimate, point-in-time features.',
      },
      {
        id: 'ml-5-q3', type: 'python', concept: 'grid-search',
        prompt: 'Tune the pipeline in the starter with `GridSearchCV(pipe, {"model__min_samples_leaf": [1, 5, 10, 20, 50]}, cv=cv, scoring="r2")` and fit it on `X, y`. Store the **best min_samples_leaf** (an int, from `best_params_`) in `result`.',
        starter: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import KFold, GridSearchCV
from sklearn.pipeline import Pipeline

enc = pd.read_csv('encounters.csv')
cat = ['encounter_type', 'diagnosis', 'insurance_type']
enc = enc.merge(pd.read_csv('patients.csv')[['patient_id', 'insurance_type']], on='patient_id')
X, y = enc[cat], enc['total_charge']
pipe = Pipeline([
    ('prep', ColumnTransformer([('cat', OneHotEncoder(handle_unknown='ignore'), cat)])),
    ('model', DecisionTreeRegressor(random_state=0)),
])
cv = KFold(5, shuffle=True, random_state=0)

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import KFold, GridSearchCV
from sklearn.pipeline import Pipeline

enc = pd.read_csv('encounters.csv')
cat = ['encounter_type', 'diagnosis', 'insurance_type']
enc = enc.merge(pd.read_csv('patients.csv')[['patient_id', 'insurance_type']], on='patient_id')
X, y = enc[cat], enc['total_charge']
pipe = Pipeline([
    ('prep', ColumnTransformer([('cat', OneHotEncoder(handle_unknown='ignore'), cat)])),
    ('model', DecisionTreeRegressor(random_state=0)),
])
cv = KFold(5, shuffle=True, random_state=0)
grid = GridSearchCV(pipe, {'model__min_samples_leaf': [1, 5, 10, 20, 50]}, cv=cv, scoring='r2').fit(X, y)
result = int(grid.best_params_['model__min_samples_leaf'])
`,
        explanation: '**20** (mean CV R² ≈ 0.924; 50 collapses to about 0.59). GridSearchCV fits the whole pipeline (encoder + tree) 5 times per candidate and picks the value with the highest mean validation R²; `model__min_samples_leaf` reaches the `min_samples_leaf` of the step named `model`. Remember that `best_score_` is the maximum over candidates, so it is slightly optimistic: confirm on a held-out test set.',
      },
      {
        id: 'ml-5-q4', type: 'mcq', concept: 'leakage-red-flags',
        prompt: 'Your first readmission model scores AUC 0.97, while published models on similar data reach about 0.70. What should you do first?',
        choices: [
          'Look at feature importances and each top feature\'s timestamp relative to discharge; check the split for patients in both sets',
          'Ship it: you beat the literature',
          'Add more features to push it to 0.99',
          'Switch to accuracy, which is easier to explain',
        ],
        answer: 0,
        explanation: 'A score far above what the problem usually allows is a leakage alarm. Find the feature(s) driving it and check when they become known; check for group or temporal leakage in the split. Adding features or changing metrics hides the problem.',
      },
      {
        id: 'ml-5-q5', type: 'mcq', concept: 'pipeline-syntax',
        prompt: 'In `Pipeline([("prep", ColumnTransformer([("cat", OneHotEncoder(), cols)])), ("clf", LogisticRegression())])`, which parameter name sets the logistic regression\'s `C` in GridSearchCV?',
        choices: ['clf__C', 'C', 'LogisticRegression__C', 'clf.C'],
        answer: 0,
        explanation: 'Use the **step name**, two underscores, then the parameter: `clf__C`. Nested steps chain the same way (`prep__cat__handle_unknown`). Plain `C` or the class name is not recognized, and dots are not the syntax.',
      },
      {
        id: 'ml-5-q6', type: 'python', concept: 'group-kfold',
        prompt: 'Cross-validate `LinearRegression()` on the charge features in the starter with **`GroupKFold(n_splits=5)`** and `groups=enc["patient_id"]`, so no patient appears in both training and validation. Store the **mean R²** (unrounded) in `result`.',
        starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GroupKFold, cross_val_score

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']

result = None  # your code here
`,
        solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import GroupKFold, cross_val_score

enc = pd.read_csv('encounters.csv')
X = pd.get_dummies(enc[['encounter_type', 'diagnosis']], dtype=int)
y = enc['total_charge']
scores = cross_val_score(LinearRegression(), X, y, cv=GroupKFold(n_splits=5), groups=enc['patient_id'])
result = scores.mean()
`,
        tolerance: 0.0001,
        explanation: 'About **0.708**, nearly the same as a shuffled KFold (0.707), because in our synthetic data charges do not depend on who the patient is. On real data with patient-level effects, the group-aware score is typically lower, and it is the honest one for new patients.',
      },
      {
        id: 'ml-5-q7', type: 'mcq', concept: 'temporal-leakage',
        prompt: 'To predict on each user\'s day 14 whether they will upgrade, an analyst computes `days_since_last_session` using the most recent session in the whole events table. Why is this leaky?',
        choices: [
          'It uses sessions after day 14 (and after any upgrade); it must be computed only from events before the prediction time',
          'Recency features are never allowed',
          'It should be measured in hours',
          'It is fine because sessions are not the label',
        ],
        answer: 0,
        explanation: 'Point-in-time correctness: features must be computed from data before the prediction moment. Recency is a great feature when computed as of day 14. A feature can leak without being the label itself: it just has to carry future information.',
      },
      {
        id: 'ml-5-q8', type: 'mcq', concept: 'pipeline-deploy',
        prompt: 'Why save and deploy the **whole fitted pipeline** rather than only the final model?',
        choices: [
          'So new data goes through exactly the same fitted preprocessing (encoder categories, scaler means) as the training data',
          'Pipelines make predictions faster than models',
          'Models cannot be saved on their own',
          'It retrains automatically on new data',
        ],
        answer: 0,
        explanation: 'The model\'s coefficients only make sense for inputs prepared the same way. Shipping the pipeline removes the risk of re-implementing preprocessing differently in production. Speed and auto-retraining are not what pipelines provide, and models can be saved alone (that is the risky part).',
      },
    ],
    takeaways: [
      'Leakage = information not available at prediction time reaching training or evaluation; it produces great notebooks and failed deployments.',
      'Test every feature with "would I know this value, at that moment?"; beware current-state columns and post-outcome process data.',
      'Put every fitted step (scaling, imputing, encoding, selection) in a Pipeline so cross-validation refits it per fold; tune with step__param in GridSearchCV.',
      'Match the split to deployment: by time for forward predictions, by group for new patients or customers, and treat too-good scores as a red flag.',
    ],
    tips: [
      'Keep a feature table with a column for "available at" for each feature; review it with a domain expert (a nurse, a fraud analyst, a PM).',
      'When a single feature dominates importances, investigate it before celebrating.',
    ],
    reflection: 'Describe a leakage risk you could imagine in a model at a hospital, bank or app company you would like to work for, how you would detect it, and how you would restructure the data or split to prevent it.',
  },
];
