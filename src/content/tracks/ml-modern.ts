import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const mlcc = { title: "Google's Machine Learning Crash Course (free)", url: 'https://developers.google.com/machine-learning/crash-course', kind: 'practice' as const };

/**
 * The module's running example: will a new user of the project-management app become a paying customer?
 * Features = activity in the user's first 30 days (plus device and acquisition channel); label = ever upgraded.
 * Defines `df` (one row per user, index user_id).
 */
const PREP = `import pandas as pd

users = pd.read_csv('users.csv')
ev = pd.read_csv('events.csv').merge(users[['user_id', 'signup_date']], on='user_id')
age_days = (pd.to_datetime(ev['event_time']) - pd.to_datetime(ev['signup_date'])).dt.days
first30 = ev[age_days < 30]
counts = pd.crosstab(first30['user_id'], first30['event_name'])[['session_start', 'create_project', 'share_project']]
df = users.set_index('user_id').join(counts).fillna(0)
df['upgraded'] = df.index.isin(ev.loc[ev['event_name'] == 'upgrade', 'user_id']).astype(int)`;

/** Standard split + preprocessing for the upgrade data (after PREP). */
const SPLIT = `from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline

num = ['session_start', 'create_project', 'share_project']
cat = ['device', 'acquisition_channel']
X, y = df[num + cat], df['upgraded']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown='ignore'), cat))`;

/** Out-of-fold scores for every user (after PREP), and flags at a 0.25 threshold. */
const FAIR = `from sklearn.model_selection import cross_val_predict, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression

num = ['session_start', 'create_project', 'share_project']
cat = ['device', 'acquisition_channel']
pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown='ignore'), cat))
model = make_pipeline(pre, LogisticRegression(max_iter=1000))
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
# out-of-fold: each user is scored by a model that never saw them
df['score'] = cross_val_predict(model, df[num + cat], df['upgraded'], cv=cv, method='predict_proba')[:, 1]
df['flag'] = (df['score'] >= 0.25).astype(int)`;

/** Per-patient utilization, billed charges and payments with insurance type. */
const PATIENT_COST = `import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
p = (enc.groupby('patient_id')
        .agg(encounters=('encounter_id', 'size'), charges=('total_charge', 'sum'), paid=('paid_amount', 'sum'))
        .join(pat.set_index('patient_id')['insurance_type']))
p['insurance_type'] = p['insurance_type'].fillna('Unknown')`;

export const mlModernLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'ml-16',
    title: 'Neural networks and embeddings',
    minutes: 60,
    objectives: [
      'Explain a neural network as layers of weighted sums plus nonlinear activations, trained by gradient descent',
      'Fit and evaluate an MLPClassifier in a scikit-learn pipeline, and count its parameters',
      'Recognize overfitting in a network that is too large for the data',
      'Explain what an embedding is and compare items with cosine similarity',
      'Decide when deep learning is worth it for tabular data (usually not) and what to try first',
    ],
    body: `
## Why this lesson

"Should we use deep learning?" comes up in every data science team, and in interviews. You need to know enough to answer it well: what a neural network actually is, how to try one in a few lines of scikit-learn, and why, for the tables of rows and columns that healthcare, finance and product teams mostly work with, the honest answer is usually "not first".

## The running example for this module

Through ml-16 to ml-22 we reuse one product question from the practice data: **will a new user of the project-management app become a paying customer?**

- **Features:** the user's activity in their **first 30 days** (\`session_start\`, \`create_project\`, \`share_project\` counts) plus \`device\` and \`acquisition_channel\`.
- **Label:** \`upgraded\` = 1 if the user ever has an \`upgrade\` event. About 20% do.

\`\`\`pyrun
${PREP}

print(df.shape, 'upgrade rate:', round(df['upgraded'].mean(), 3))
df[['device', 'acquisition_channel', 'session_start', 'create_project', 'share_project', 'upgraded']].head()
\`\`\`

(For a production version you would score users on day 30 and leave out those who already upgraded before that day. We keep it simple here; the lesson on production models comes back to this kind of detail.)

## A neural network in one picture

You already know logistic regression: a **weighted sum** of the features, pushed through the sigmoid to get a probability. A neural network stacks that idea:

1. **Input layer:** your features (after scaling and one-hot encoding).
2. **Hidden layer(s):** each **neuron** computes its own weighted sum of the inputs plus a bias, then applies a nonlinear **activation**, usually **ReLU**: \`max(0, z)\`.
3. **Output layer:** a weighted sum of the hidden neurons, through the sigmoid (binary) or softmax (multiclass).

Without the activation, stacked layers collapse into one big linear model. The nonlinearity is what lets a network learn curves and interactions you didn't engineer by hand.

**Training** is the same recipe as the Math for ML lessons: define a loss (log loss for classification), compute its gradient with respect to every weight (**backpropagation** is just the chain rule applied layer by layer), and take small gradient-descent steps (scikit-learn's default optimizer is **Adam**). One pass over the training data is an **epoch**.

**Parameters** add up fast. A layer from \`a\` inputs to \`b\` neurons has \`a × b\` weights plus \`b\` biases. With 11 encoded inputs, one hidden layer of 16 and one output: 11×16 + 16 + 16×1 + 1 = **209** parameters, versus 12 for logistic regression.

## Hands-on: an MLP versus logistic regression

scikit-learn's \`MLPClassifier\` (multi-layer perceptron) is a plain feed-forward network. It is sensitive to feature scale, so it always goes in a pipeline with \`StandardScaler\`.

\`\`\`pyrun
${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

mlp = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)).fit(X_train, y_train)
lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)

for name, model in [('MLP (16)', mlp), ('Logistic regression', lr)]:
    print(f"{name:20s} test AUC = {roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]):.3f}")
net = mlp[-1]
print('weight shapes:', [w.shape for w in net.coefs_], '| epochs run:', net.n_iter_)
\`\`\`

The MLP wins on this split (about 0.72 vs 0.68). Before you announce "deep learning wins", remember the evaluation lessons: one split is noisy. Cross-validate, and ask **why** it wins.

\`\`\`pyrun
${PREP}
import numpy as np
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier

df['log_sessions'] = np.log1p(df['session_start'])     # one engineered feature
cat = ['device', 'acquisition_channel']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

def cv_auc(num_cols, clf):
    pre = make_column_transformer((StandardScaler(), num_cols), (OneHotEncoder(handle_unknown='ignore'), cat))
    return cross_val_score(make_pipeline(pre, clf), df[num_cols + cat], df['upgraded'], cv=cv, scoring='roc_auc').mean()

base = ['session_start', 'create_project', 'share_project']
print('Logistic regression          ', round(cv_auc(base, LogisticRegression(max_iter=1000)), 3))
print('MLP (16)                     ', round(cv_auc(base, MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)), 3))
print('Logistic + log1p(sessions)   ', round(cv_auc(base + ['log_sessions'], LogisticRegression(max_iter=1000)), 3))
\`\`\`

The network's edge came from a **curve**: going from 0 to 1 session matters much more than going from 10 to 11 (check \`df.groupby('session_start')['upgraded'].mean()\`). One \`log1p\` feature gives logistic regression the same curve, and it matches the MLP (about 0.73 vs 0.73) while staying interpretable, faster and easier to validate. That is the typical tabular-data story.

## Bigger is not better: overfitting

\`\`\`pyrun
${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score

for sizes in [(16,), (32, 32, 32)]:
    m = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=sizes, max_iter=1000, random_state=42)).fit(X_train, y_train)
    tr = roc_auc_score(y_train, m.predict_proba(X_train)[:, 1])
    te = roc_auc_score(y_test, m.predict_proba(X_test)[:, 1])
    n_params = sum(w.size for w in m[-1].coefs_) + sum(b.size for b in m[-1].intercepts_)
    print(f"{str(sizes):9s} params={n_params:5d}  train AUC={tr:.3f}  test AUC={te:.3f}")
\`\`\`

The (32, 32, 32) network has about 2,500 parameters for about 1,000 training rows. It memorizes the training set (train AUC above 0.9) and does much worse on new users (test AUC below 0.6). The levers are the ones you know from regularization: fewer or smaller layers, a larger \`alpha\` (L2 penalty), \`early_stopping=True\` (holds out 10% of the training data and stops when it stops improving), and more data.

## Embeddings

An **embedding** is a learned, dense vector of numbers that represents an item (a word, a product, a diagnosis code, a customer) so that **similar items end up close together**. Instead of a one-hot column per category (sparse, every pair equally different), each item gets, say, 64 or 768 numbers learned from data: words that appear in similar contexts, products bought together, codes that co-occur in the same patients.

Closeness is usually measured with **cosine similarity**: the cosine of the angle between two vectors, from −1 (opposite) to 1 (same direction).

\`\`\`pyrun
import numpy as np

# Toy 4-number "embeddings" for diagnoses (real ones are learned and have hundreds of dimensions)
emb = {
    'Heart failure':          np.array([0.9, 0.8, 0.1, 0.0]),
    'Essential hypertension': np.array([0.8, 0.6, 0.2, 0.1]),
    'Chest pain':             np.array([0.7, 0.7, 0.3, 0.0]),
    'Low back pain':          np.array([0.1, 0.2, 0.9, 0.3]),
    'Fracture of forearm':    np.array([0.0, 0.1, 0.8, 0.6]),
}

def cosine(a, b):
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))

q = emb['Heart failure']
sorted(((round(cosine(q, v), 3), name) for name, v in emb.items() if name != 'Heart failure'), reverse=True)
\`\`\`

Where you meet embeddings on the job:

- **Text:** sentence embeddings power semantic search and retrieval for LLM apps (next lesson). Searching notes for "shortness of breath" also finds "SOB" and "dyspnea".
- **High-cardinality categories:** merchant IDs, diagnosis or procedure codes, product SKUs. A network can learn an embedding per category (**entity embeddings**) instead of thousands of one-hot columns.
- **As features for classic models:** a common, practical pattern is to compute embeddings with a pretrained model and feed them (or a similarity score) into gradient boosting or logistic regression.

## When is deep learning worth it?

| Usually yes | Usually not (start elsewhere) |
|---|---|
| Images (radiology, check scans), audio, free text | Tables of rows and columns: claims, transactions, user activity |
| Very large datasets (millions of rows) with complex interactions | Thousands to hundreds of thousands of rows |
| Pretrained models you can reuse (text and image embeddings) | Regulated decisions that need simple, stable explanations |
| Sequences with rich structure (event streams at huge scale) | Small teams that must validate, monitor and explain the model |

Benchmarks keep finding that **gradient-boosted trees match or beat deep networks on typical tabular data** (for example the NeurIPS 2022 paper "Why do tree-based models still outperform deep learning on tabular data?"), and they are cheaper to train and tune. A sensible order: a baseline, then logistic regression with good features, then gradient boosting (\`HistGradientBoostingClassifier\`), then, only if there is a clear reason, a network.

## Common mistakes

- Forgetting to scale inputs. MLPs train badly on raw counts and dollar amounts.
- Reading a \`ConvergenceWarning\` as harmless. It means training stopped at \`max_iter\` before the loss settled: raise \`max_iter\`, scale the inputs, or use early stopping.
- Comparing a tuned network against an untuned baseline, on one split.
- Forgetting \`random_state\`: weight initialization is random, so results change run to run.
- Treating cosine similarity of embeddings as meaning "clinically equivalent". Embeddings encode co-occurrence patterns in the training data, including its biases.

> **Interview tip:** If asked "Would you use a neural network for churn (or readmission, or fraud) on tabular data?", say: "I'd start with a baseline, logistic regression and gradient boosting, compare with cross-validation, and only try a network if it adds clear value. On tabular data, trees usually win, and they're easier to explain and monitor." Then mention where networks shine: text, images, embeddings.

> **On the job:**
> - **Healthcare:** deep learning is common in imaging (radiology, pathology) and clinical text; readmission and no-show models on EHR tables are mostly logistic regression or gradient boosting.
> - **Finance:** card-fraud teams use gradient boosting on engineered features; some large issuers add networks over transaction sequences. Credit decisions favor explainable models (see ml-18).
> - **Product:** recommendations and search use embeddings heavily; churn and conversion models are usually trees.

> **AI in practice:** If an assistant suggests "use a deep neural network" for a small table, ask it to compare against logistic regression and gradient boosting with the same cross-validation folds. Check the code scales features and fixes \`random_state\`.
`,
    resources: [
      { title: 'scikit-learn: Neural network models (supervised)', url: 'https://scikit-learn.org/stable/modules/neural_networks_supervised.html', kind: 'docs' },
      mlcc,
      yt('3Blue1Brown but what is a neural network', 'Neural networks, visually (3Blue1Brown)'),
    ],
    practice: [
      {
        id: 'ml-16-p1', type: 'python', concept: 'mlp-classifier',
        prompt: 'Fit `MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)` in a pipeline after the given preprocessor `pre`, on the training split. Set `result` to the **test ROC AUC** (unrounded).',
        starter: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score

result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score

mlp = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)).fit(X_train, y_train)
result = roc_auc_score(y_test, mlp.predict_proba(X_test)[:, 1])`,
        hint: '`make_pipeline(pre, MLPClassifier(...)).fit(X_train, y_train)`, then `roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])`.',
        explanation: 'About **0.724**. Using `predict_proba(...)[:, 1]` (the probability of class 1) is essential: AUC needs scores, not 0/1 predictions.',
      },
      {
        id: 'ml-16-p2', type: 'python', concept: 'network-parameters',
        prompt: 'The starter fits the (16,) MLP. Set `result` to its **total number of parameters**: all weights in `coefs_` plus all biases in `intercepts_` (an integer).',
        starter: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier

mlp = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)).fit(X_train, y_train)
net = mlp[-1]   # the fitted MLPClassifier
result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier

mlp = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=(16,), max_iter=1000, random_state=42)).fit(X_train, y_train)
net = mlp[-1]
result = int(sum(w.size for w in net.coefs_) + sum(b.size for b in net.intercepts_))`,
        hint: '`net.coefs_` is a list of weight matrices and `net.intercepts_` a list of bias vectors; each NumPy array has `.size`.',
        explanation: '**209** = 11×16 + 16 (input → hidden) + 16×1 + 1 (hidden → output). The 11 inputs are 3 scaled counts + 3 device columns + 5 channel columns.',
      },
      {
        id: 'ml-16-p3', type: 'numeric', concept: 'network-parameters',
        prompt: 'A binary classifier has **20 input features**, two hidden layers of **32** and **16** neurons, and **1 output** neuron. How many parameters (weights + biases) does it have?',
        answer: 1217, tolerance: 0,
        hint: 'Each layer from a inputs to b neurons: a×b weights + b biases.',
        explanation: '20×32 + 32 = 672; 32×16 + 16 = 528; 16×1 + 1 = 17. Total **1,217**. Compare with 21 for logistic regression on the same inputs.',
      },
      {
        id: 'ml-16-p4', type: 'python', concept: 'cosine-similarity',
        prompt: 'Using the toy embeddings, set `result` to the **name of the item most similar to `"Low back pain"`** by cosine similarity (excluding itself), as a string.',
        starter: `import numpy as np

emb = {
    'Heart failure':          np.array([0.9, 0.8, 0.1, 0.0]),
    'Essential hypertension': np.array([0.8, 0.6, 0.2, 0.1]),
    'Chest pain':             np.array([0.7, 0.7, 0.3, 0.0]),
    'Low back pain':          np.array([0.1, 0.2, 0.9, 0.3]),
    'Fracture of forearm':    np.array([0.0, 0.1, 0.8, 0.6]),
}

result = None  # your code here`,
        solution: `import numpy as np

emb = {
    'Heart failure':          np.array([0.9, 0.8, 0.1, 0.0]),
    'Essential hypertension': np.array([0.8, 0.6, 0.2, 0.1]),
    'Chest pain':             np.array([0.7, 0.7, 0.3, 0.0]),
    'Low back pain':          np.array([0.1, 0.2, 0.9, 0.3]),
    'Fracture of forearm':    np.array([0.0, 0.1, 0.8, 0.6]),
}
cos = lambda a, b: a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
q = emb['Low back pain']
result = max((n for n in emb if n != 'Low back pain'), key=lambda n: cos(q, emb[n]))`,
        hint: 'cosine(a, b) = a @ b / (‖a‖ ‖b‖), with `np.linalg.norm`. Use `max(..., key=...)` over the other names.',
        explanation: '**Fracture of forearm** (cosine ≈ 0.93): both vectors point mostly along the third, "musculoskeletal" dimension. In real embeddings no dimension has a clean label like that; similarity is what you can use.',
      },
      {
        id: 'ml-16-p5', type: 'mcq', concept: 'feature-scaling',
        prompt: 'A teammate fits `MLPClassifier` directly on raw features: session counts (0–40) and annual spend in dollars (0–250,000). Training is slow, throws a `ConvergenceWarning`, and the AUC is poor. What is the **first** fix?',
        choices: [
          'Put a `StandardScaler` before the MLP in a pipeline',
          'Add two more hidden layers so the network can learn the scale',
          'Switch the activation from ReLU to identity',
          'Lower `max_iter` so the warning goes away',
        ],
        answer: 0,
        explanation: 'Gradient-based training needs inputs on similar scales; the dollar feature dominates the gradients. More layers add parameters without fixing that; an identity activation removes the nonlinearity (it becomes a linear model); lowering `max_iter` only hides an unfinished fit.',
      },
    ],
    quiz: [
      {
        id: 'ml-16-q1', type: 'python', concept: 'feature-engineering',
        prompt: 'Add `log_sessions = np.log1p(session_start)` to `df`, then compute the **mean 5-fold cross-validated ROC AUC** of logistic regression (`max_iter=1000`) using numeric features `session_start, create_project, share_project, log_sessions` (scaled) and `device, acquisition_channel` (one-hot), with `cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`. Set `result` to the mean AUC (unrounded).',
        starter: `${PREP}
import numpy as np
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
result = None  # your code here`,
        solution: `${PREP}
import numpy as np
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
df['log_sessions'] = np.log1p(df['session_start'])
num = ['session_start', 'create_project', 'share_project', 'log_sessions']
cat = ['device', 'acquisition_channel']
pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown='ignore'), cat))
model = make_pipeline(pre, LogisticRegression(max_iter=1000))
result = cross_val_score(model, df[num + cat], df['upgraded'], cv=cv, scoring='roc_auc').mean()`,
        explanation: 'About **0.730**, slightly above the (16,) MLP (about 0.725) and well above plain logistic regression (about 0.705). One well-chosen feature closed the gap, and the model stays a readable set of coefficients.',
      },
      {
        id: 'ml-16-q2', type: 'python', concept: 'overfitting',
        prompt: 'Fit `MLPClassifier(hidden_layer_sizes=(32, 32, 32), max_iter=1000, random_state=42)` after `pre` on the training split. Set `result` to **train AUC minus test AUC** (unrounded).',
        starter: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score

result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score

big = make_pipeline(pre, MLPClassifier(hidden_layer_sizes=(32, 32, 32), max_iter=1000, random_state=42)).fit(X_train, y_train)
train_auc = roc_auc_score(y_train, big.predict_proba(X_train)[:, 1])
test_auc = roc_auc_score(y_test, big.predict_proba(X_test)[:, 1])
result = train_auc - test_auc`,
        explanation: 'A gap of about **0.36** (train ≈ 0.92, test ≈ 0.57): textbook overfitting. With about 2,500 parameters and 1,050 training rows, the network memorizes noise. The (16,) network has a gap of about 0.06.',
      },
      {
        id: 'ml-16-q3', type: 'mcq', concept: 'activation',
        prompt: 'Why do hidden layers use a nonlinear activation such as ReLU?',
        choices: [
          'Without it, any stack of layers is equivalent to a single linear model, so the network could not learn curves or interactions',
          'It makes training deterministic, so `random_state` is not needed',
          'It converts the output into a probability between 0 and 1',
          'It removes the need to scale the input features',
        ],
        answer: 0,
        explanation: 'A composition of linear maps is linear; the nonlinearity is what adds expressive power. Training is still random (weight initialization); the sigmoid or softmax on the output, not ReLU in hidden layers, produces probabilities; and scaling is still needed.',
      },
      {
        id: 'ml-16-q4', type: 'mcq', concept: 'deep-learning-choice',
        prompt: 'A health plan wants a model to predict which of its 40,000 members will have an ER visit next quarter, from a table of claims-derived features (age, prior visits, chronic conditions, pharmacy fills). Care managers must see why each member was flagged. What should the team try first?',
        choices: [
          'A baseline, then logistic regression and gradient boosting compared with cross-validation, with explanations for flagged members',
          'A deep neural network, because 40,000 rows is a large dataset',
          'A large language model reading the claims table row by row',
          'Skip validation and use whichever model the vendor recommends',
        ],
        answer: 0,
        explanation: 'Tabular data, a moderate number of rows and an explanation requirement all point to classic models first. 40,000 rows is not "large" for deep learning; an LLM is the wrong tool for a numeric table and costly at this scale; and skipping validation is never acceptable for a model that drives care decisions.',
      },
      {
        id: 'ml-16-q5', type: 'multi', concept: 'overfitting',
        prompt: 'Your MLP has train AUC 0.95 and test AUC 0.62. Which changes are reasonable to try? Select all that apply.',
        choices: [
          'Use fewer or smaller hidden layers',
          'Increase `alpha` (the L2 penalty)',
          'Set `early_stopping=True`',
          'Evaluate on the training set instead, since it is larger',
          'Add more hidden layers so it can learn the test set too',
        ],
        answers: [0, 1, 2],
        explanation: 'A big train/test gap is overfitting: reduce capacity, add regularization or stop early (and get more data if you can). Scoring on training data hides the problem, and more layers increase capacity, making it worse.',
      },
      {
        id: 'ml-16-q6', type: 'mcq', concept: 'embeddings',
        prompt: 'Which statement about embeddings is accurate?',
        choices: [
          'They are dense learned vectors that place similar items close together, often compared with cosine similarity',
          'They are one-hot vectors with a 1 in the position of the item',
          'Each dimension has a fixed human-readable meaning, such as "cardiac"',
          'They can only be used inside neural networks, never as features for other models',
        ],
        answer: 0,
        explanation: 'Embeddings are dense and learned. One-hot vectors are sparse and treat every pair of items as equally different. Dimensions rarely have a clean meaning. And embeddings are commonly fed as features to logistic regression or gradient boosting.',
      },
      {
        id: 'ml-16-q7', type: 'mcq', concept: 'deep-learning-choice',
        prompt: 'A bank wants to use the **free-text notes** that agents write during customer calls to improve its churn model, which is a gradient-boosting model on account features. What is a sensible, practical design?',
        choices: [
          'Turn each note into a text embedding with a pretrained model and add it (or a few summary features from it) to the existing model, then compare with cross-validation',
          'Replace the whole churn model with a deep network trained from scratch on the 2,000 notes',
          'Ignore the notes because tree models cannot use text',
          'Add the raw note text as a single categorical column with one-hot encoding',
        ],
        answer: 0,
        explanation: 'Pretrained embeddings bring text into a tabular model: the hybrid pattern. Training a network from scratch on 2,000 notes would overfit; trees can use text once it is turned into numbers; one-hot encoding of whole notes gives one useless column per unique note.',
      },
    ],
    takeaways: [
      'A neural network stacks weighted sums with nonlinear activations and is trained by gradient descent with backpropagation; parameter counts grow fast.',
      'On tabular data, try logistic regression with good features and gradient boosting first; networks rarely win by much and cost more to explain and monitor.',
      'Large networks on small data overfit: compare train and test AUC, and regularize (smaller layers, alpha, early stopping).',
      'Embeddings are dense learned vectors where similar items are close; they power semantic search and can be features for classic models.',
    ],
    tips: [
      'When a network beats your linear model, ask what pattern it found (a curve, an interaction) and whether one engineered feature gives the simple model the same edge.',
      'Always scale inputs and set random_state for MLPs, and treat ConvergenceWarning as a sign the fit is unfinished.',
    ],
    reflection: 'Explain to a product manager, without jargon, why you did not use deep learning for the upgrade model, and name one kind of data where you would.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-17',
    title: 'How LLMs work and when classic ML is the better choice',
    minutes: 60,
    objectives: [
      'Explain tokens, next-token prediction, temperature and the context window in plain language',
      'Describe how embeddings and retrieval-augmented generation (RAG) ground an LLM in your own documents',
      'Estimate the cost of an LLM workload from token counts and per-token prices',
      'Choose between an LLM and a classic model using accuracy, cost, latency and auditability',
    ],
    body: `
## Why this lesson

Every team now asks "can't we just use an LLM for this?". Sometimes yes: LLMs are remarkable at reading and writing text. But for many prediction problems in healthcare, finance and product, a logistic regression or gradient-boosting model is cheaper, faster, more accurate and far easier to audit. Your value as a data scientist is knowing which is which, and explaining why.

## Tokens

LLMs read and write **tokens**, not words or characters. A tokenizer splits text into frequent pieces: common words are one token, rarer words are split into sub-word pieces, and numbers, punctuation and spaces count too. "readmission" might be one token or two, depending on the tokenizer.

Why you care:

- **Pricing and limits are in tokens.** A rough rule of thumb for English is about 3/4 of a word per token (so 1,000 words is roughly 1,300 tokens), but it varies by model and language, and code, tables and numbers use more tokens per word.
- The **context window** (the maximum tokens the model can consider at once: instructions + documents + its own answer) is finite. Long clinical histories or a year of transactions may not fit.

## Next-token prediction

At its core, an LLM is a very large neural network (a **transformer**) trained to do one thing: **given the tokens so far, output a probability for every possible next token.** It is trained on enormous amounts of text, then further tuned to follow instructions and to give answers people rate as helpful. To write an answer it picks a token, appends it, and repeats, one token at a time.

A tiny version of the idea, with counts instead of a neural network (a **bigram** model: the next word depends only on the previous word):

\`\`\`pyrun
from collections import Counter, defaultdict

corpus = [
    'the claim was denied for missing documentation',
    'the claim was paid in full',
    'the claim was paid after appeal',
    'the patient was readmitted within thirty days',
    'the patient was discharged home',
    'the payment was flagged for review',
    'the payment was approved',
]

next_counts = defaultdict(Counter)
for sentence in corpus:
    words = sentence.split()
    for prev, nxt in zip(words, words[1:]):
        next_counts[prev][nxt] += 1

total = sum(next_counts['was'].values())
{w: round(c / total, 3) for w, c in next_counts['was'].most_common()}
\`\`\`

After "was", the model predicts "paid" with probability 2/7 because that is what the training text contained. Real LLMs condition on thousands of previous tokens and learn far richer patterns, but the principle holds: **they generate likely text, not verified facts.** That is why they can produce a fluent, confident and wrong answer (a **hallucination**), such as a citation that does not exist or a policy limit that sounds right.

## Temperature: how the next token is chosen

The model outputs a score (logit) per candidate token; a softmax turns scores into probabilities. **Temperature** divides the scores before the softmax: low temperature sharpens the distribution (more deterministic), high temperature flattens it (more varied).

\`\`\`pyrun
import numpy as np

tokens = ['paid', 'denied', 'pending']
logits = np.array([2.0, 1.0, 0.5])

def softmax(z, temperature=1.0):
    z = z / temperature
    e = np.exp(z - z.max())
    return e / e.sum()

for t in [0.5, 1.0, 2.0]:
    print(f"T={t}:", {tok: round(float(p), 3) for tok, p in zip(tokens, softmax(logits, t))})

rng = np.random.default_rng(42)          # sampling is random: same prompt, different outputs
print('5 samples at T=1:', [str(t) for t in rng.choice(tokens, size=5, p=softmax(logits))])
\`\`\`

Even at low temperature, outputs can vary between runs and between model versions. For audit purposes that is a big difference from a fitted logistic regression, which returns the same number for the same input every time.

## Embeddings and RAG

The previous lesson's embeddings are the bridge between LLMs and your own data. **Retrieval-augmented generation (RAG)** works like this:

1. **Chunk** your documents (policies, clinical guidelines, product docs) into passages.
2. **Embed** each passage and store the vectors (a "vector database" or just an array).
3. At question time, embed the question and **retrieve** the top-k most similar passages (cosine similarity).
4. Put those passages into the prompt and ask the LLM to **answer only from them, citing which passage it used**.

RAG reduces (does not eliminate) hallucinations, keeps answers current without retraining, and makes answers checkable. Retrieval is an ordinary information-retrieval problem you can evaluate: did the right passage come back in the top k?

Here is the retrieval step with TF-IDF (word-overlap vectors) standing in for neural embeddings:

\`\`\`pyrun
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

docs = [
    'Prior authorization is required for MRI and CT imaging ordered in outpatient settings.',
    'Claims must be submitted within 90 days of the date of service to be eligible for payment.',
    'Telehealth visits are reimbursed at the same rate as in-person office visits.',
    'Card transactions over 5,000 dollars require additional fraud review before settlement.',
    'Users on the Team plan can share projects with unlimited collaborators.',
    'Members can appeal a denied claim within 180 days of the denial notice.',
]

vec = TfidfVectorizer(stop_words='english')
doc_vectors = vec.fit_transform(docs)

question = 'how long do I have to appeal a denied claim'
scores = cosine_similarity(vec.transform([question]), doc_vectors)[0]
best = scores.argmax()
print(scores.round(3))
prompt = f"Answer using only this policy text, and quote it.\\nPolicy: {docs[best]}\\nQuestion: {question}"
print(prompt)
\`\`\`

Try the question "does a CT scan need approval first": TF-IDF finds the imaging policy only through the word "CT", because "approval" and "authorization" share no letters. Neural embeddings are trained so that synonyms land close together, which is why real RAG systems use them (often combined with keyword search).

## Cost, latency and auditability

\`\`\`pyrun
# Illustrative prices only: real prices differ by model and change often. Check the provider's pricing page.
price_in, price_out = 3.00, 15.00          # dollars per 1 million tokens (hypothetical)
notes_per_month = 50_000
tokens_in, tokens_out = 1_200, 150         # per note: instructions + note, and a short structured answer

monthly = notes_per_month * (tokens_in * price_in + tokens_out * price_out) / 1_000_000
print(f"LLM: about \${monthly:,.2f} per month")
print("Logistic regression scoring the same 50,000 rows: well under a second of CPU")
\`\`\`

| | Classic model (logistic regression, gradient boosting) | LLM |
|---|---|---|
| Best input | Structured tables | Unstructured text (notes, emails, transcripts, documents) |
| Cost per prediction | Tiny | Per-token fees or GPU hosting; adds up at millions of rows |
| Latency | Microseconds to milliseconds | Hundreds of milliseconds to many seconds, longer for long outputs |
| Output | Calibrated probability you can threshold | Text you must parse and validate |
| Reproducibility | Same input, same output | Can vary by run, prompt wording and model version |
| Explainability and audit | Coefficients, SHAP, reason codes, stable validation | Hard to validate exhaustively; explanations it writes may not reflect how it decided |
| Data governance | Runs inside your environment | Sending PHI/PII to a vendor needs approval and contracts (in healthcare, for example a business associate agreement under HIPAA) |

**Classic ML is usually the better choice** for: readmission or no-show risk from EHR tables, credit and fraud scoring, churn and conversion propensity, demand forecasting. These need calibrated probabilities, high volume, low latency and stable explanations.

**LLMs shine** for: summarizing or extracting fields from clinical notes, prior-authorization letters, or call transcripts; classifying free-text complaints; drafting SQL or code (with review); answering questions over policy documents (RAG).

**Hybrids are common:** an LLM extracts structured features from text ("mentions financial hardship: yes/no"), a human spot-checks a sample, and a classic model makes the scored decision.

## Common mistakes

- Using an LLM to "predict" from a table of numbers that a gradient-boosting model would handle better, at a fraction of the cost.
- Evaluating an LLM feature with a few impressive examples instead of a labeled test set with accuracy, precision and recall, just like any classifier.
- Assuming the model "knows" your policies. Without retrieval it only knows its training data, up to a cutoff date.
- Pasting PHI or customer data into a tool your organization has not approved.
- Ignoring that a vendor can update the model behind the same name, changing outputs: pin versions and re-run your test set.

> **Interview tip:** If asked "Would you use an LLM for this?", structure the answer around the input type (text or table), the cost per prediction at the expected volume, latency needs, and auditability. Then propose a test: "I'd label 300 examples and compare the LLM against a simple classifier on precision and recall."

> **On the job:**
> - **Healthcare:** LLMs draft visit summaries and extract fields from notes for human review; risk scores for care management stay with validated classic models.
> - **Finance:** LLMs help analysts search policies and summarize complaints; credit and fraud decisions stay with models that can produce specific reasons (next lesson).
> - **Product:** LLMs classify support tickets and app reviews by theme; churn and conversion models stay tabular.

> **AI in practice:** Treat an LLM feature like any model: define the task, build a labeled evaluation set, measure error rates, monitor after launch, and keep a human in the loop where errors are costly.
`,
    resources: [
      yt('3Blue1Brown large language models explained briefly', 'LLMs explained briefly (3Blue1Brown)'),
      yt('retrieval augmented generation explained', 'Retrieval-augmented generation (RAG) explained'),
      { title: 'scikit-learn: Text feature extraction (TF-IDF)', url: 'https://scikit-learn.org/stable/modules/feature_extraction.html', kind: 'docs' },
    ],
    practice: [
      {
        id: 'ml-17-p1', type: 'python', concept: 'next-token-prediction',
        prompt: 'Using the bigram counts built in the starter, set `result` to the probability that the word after **"the"** is **"claim"** (a float, unrounded).',
        starter: `from collections import Counter, defaultdict

corpus = [
    'the claim was denied for missing documentation',
    'the claim was paid in full',
    'the claim was paid after appeal',
    'the patient was readmitted within thirty days',
    'the patient was discharged home',
    'the payment was flagged for review',
    'the payment was approved',
]

next_counts = defaultdict(Counter)
for sentence in corpus:
    words = sentence.split()
    for prev, nxt in zip(words, words[1:]):
        next_counts[prev][nxt] += 1

result = None  # your code here`,
        solution: `from collections import Counter, defaultdict

corpus = [
    'the claim was denied for missing documentation',
    'the claim was paid in full',
    'the claim was paid after appeal',
    'the patient was readmitted within thirty days',
    'the patient was discharged home',
    'the payment was flagged for review',
    'the payment was approved',
]

next_counts = defaultdict(Counter)
for sentence in corpus:
    words = sentence.split()
    for prev, nxt in zip(words, words[1:]):
        next_counts[prev][nxt] += 1

result = next_counts['the']['claim'] / sum(next_counts['the'].values())`,
        hint: 'Divide the count of "claim" after "the" by the total count of all words after "the".',
        explanation: '"the" is followed by claim 3 times, patient 2 and payment 2, so P = 3/7 ≈ **0.429**. An LLM does the same job, predicting a probability for every next token, with a neural network instead of a count table.',
      },
      {
        id: 'ml-17-p2', type: 'python', concept: 'rag-retrieval',
        prompt: 'Retrieval step of RAG: using the TF-IDF vectors, set `result` to the **index** (an int) of the document most similar to the question `"deadline to submit claims for payment"`.',
        starter: `from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

docs = [
    'Prior authorization is required for MRI and CT imaging ordered in outpatient settings.',
    'Claims must be submitted within 90 days of the date of service to be eligible for payment.',
    'Telehealth visits are reimbursed at the same rate as in-person office visits.',
    'Card transactions over 5,000 dollars require additional fraud review before settlement.',
    'Users on the Team plan can share projects with unlimited collaborators.',
    'Members can appeal a denied claim within 180 days of the denial notice.',
]

vec = TfidfVectorizer(stop_words='english')
doc_vectors = vec.fit_transform(docs)
question = 'deadline to submit claims for payment'
result = None  # your code here`,
        solution: `from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

docs = [
    'Prior authorization is required for MRI and CT imaging ordered in outpatient settings.',
    'Claims must be submitted within 90 days of the date of service to be eligible for payment.',
    'Telehealth visits are reimbursed at the same rate as in-person office visits.',
    'Card transactions over 5,000 dollars require additional fraud review before settlement.',
    'Users on the Team plan can share projects with unlimited collaborators.',
    'Members can appeal a denied claim within 180 days of the denial notice.',
]

vec = TfidfVectorizer(stop_words='english')
doc_vectors = vec.fit_transform(docs)
question = 'deadline to submit claims for payment'
scores = cosine_similarity(vec.transform([question]), doc_vectors)[0]
result = int(scores.argmax())`,
        hint: 'Transform the question with the same `vec`, then `cosine_similarity(q_vec, doc_vectors)[0].argmax()`.',
        explanation: 'Index **1** (the 90-day claims submission policy), matched through "claims" and "payment". Note "submit" does not match "submitted": keyword methods need exact word forms, one reason production RAG uses neural embeddings.',
      },
      {
        id: 'ml-17-p3', type: 'numeric', concept: 'llm-cost',
        prompt: 'A hospital wants an LLM to summarize **20,000 discharge notes per month**. Each call uses about **2,000 input tokens** and **300 output tokens**. With hypothetical prices of **$3 per million input tokens** and **$15 per million output tokens**, what is the monthly cost in dollars?',
        answer: 210, tolerance: 0.01,
        hint: 'Input: 20,000 × 2,000 tokens. Output: 20,000 × 300 tokens. Multiply each by its price per million.',
        explanation: 'Input: 40 million tokens × $3 = $120. Output: 6 million × $15 = $90. Total **$210** per month. Cheap here, but the same arithmetic at millions of calls per day (for example scoring every card transaction) gets expensive fast, and latency matters too.',
      },
      {
        id: 'ml-17-p4', type: 'multi', concept: 'llm-vs-classic',
        prompt: 'For which tasks is an LLM a **reasonable first choice** (with evaluation and human review)? Select all that apply.',
        choices: [
          'Extracting medication names and doses from free-text clinical notes',
          'Grouping 8,000 app-store reviews into complaint themes',
          'Scoring every card transaction for fraud in under 50 milliseconds',
          'Predicting 30-day readmission risk from a table of 40 structured EHR features',
          'Drafting a first version of a SQL query that an analyst then tests',
        ],
        answers: [0, 1, 4],
        explanation: 'Text extraction, text classification and drafting code are LLM strengths. Real-time fraud scoring needs very low latency and cost per call, and readmission risk from structured features is a classic tabular problem where logistic regression or gradient boosting give calibrated, explainable probabilities.',
      },
      {
        id: 'ml-17-p5', type: 'mcq', concept: 'hallucination',
        prompt: 'A chatbot confidently tells a member that their plan covers 30 physical-therapy visits per year. The real limit is 20. What best explains this behavior?',
        choices: [
          'The model generates likely-sounding text from patterns in its training data; without retrieval from the actual plan documents it has no way to know this plan\'s limit',
          'The model looked up the plan database and found a stale record',
          'The temperature was set to 0, which forces the model to invent numbers',
          'LLMs always answer numeric questions incorrectly',
        ],
        answer: 0,
        explanation: 'This is a hallucination: fluent, plausible and unverified. A model does not query a database unless the system is built to (that is what RAG or tool use adds). Temperature 0 makes output more deterministic, not more inventive. And LLMs often get numbers right; the problem is you cannot tell when they do not, without grounding and checks.',
      },
    ],
    quiz: [
      {
        id: 'ml-17-q1', type: 'mcq', concept: 'tokens',
        prompt: 'Which statement about tokens is accurate?',
        choices: [
          'They are the text pieces a model reads and writes; usage, prices and context limits are counted in them, and one word can be one or several tokens',
          'One token is always exactly one word',
          'Tokens only count the model\'s output, so long prompts are free',
          'Tokens are the model\'s internal parameters',
        ],
        answer: 0,
        explanation: 'Tokenizers split text into frequent pieces, so the words-per-token ratio varies. Input tokens are usually billed too (often at a lower rate than output). Parameters are the network\'s weights, a separate concept.',
      },
      {
        id: 'ml-17-q2', type: 'python', concept: 'temperature',
        prompt: 'Candidate next tokens have logits `[2.0, 1.0, 0.5]`. Set `result` to the **probability of the first token at temperature 0.5** (softmax of logits / temperature, unrounded).',
        starter: `import numpy as np

logits = np.array([2.0, 1.0, 0.5])
temperature = 0.5
result = None  # your code here`,
        solution: `import numpy as np

logits = np.array([2.0, 1.0, 0.5])
temperature = 0.5
z = logits / temperature
p = np.exp(z) / np.exp(z).sum()
result = float(p[0])`,
        explanation: 'About **0.844**, up from 0.629 at temperature 1. Lower temperature concentrates probability on the top token, so outputs vary less; higher temperature flattens the distribution.',
      },
      {
        id: 'ml-17-q3', type: 'mcq', concept: 'rag',
        prompt: 'A bank builds an assistant that answers employee questions about lending policy. Why add retrieval-augmented generation (RAG) rather than relying on the LLM alone?',
        choices: [
          'Retrieval puts the current, relevant policy passages in the prompt so answers are grounded in them, can cite them and stay current without retraining',
          'RAG retrains the LLM\'s weights on the policy documents every night',
          'RAG guarantees the model can never give a wrong answer',
          'RAG is only needed when the policies are written in another language',
        ],
        answer: 0,
        explanation: 'RAG adds relevant passages at question time; no retraining happens. It reduces hallucinations but does not eliminate them (retrieval can miss, and the model can still misread), so you still evaluate it. Language has nothing to do with it.',
      },
      {
        id: 'ml-17-q4', type: 'mcq', concept: 'llm-vs-classic',
        prompt: 'A card issuer must decide **approve/decline** for each transaction in under 100 ms, for millions of transactions a day, and must explain declines to regulators. Which approach fits best?',
        choices: [
          'A gradient-boosting or logistic model on engineered transaction features, with monitored thresholds and reason codes',
          'Send each transaction to an LLM with the prompt "Is this fraud?"',
          'A RAG system over the fraud policy manual',
          'Manual review of every transaction',
        ],
        answer: 0,
        explanation: 'Latency, volume, cost and auditability all favor a classic model. An LLM call per transaction would be slow, expensive and hard to validate; RAG answers questions about documents rather than scoring transactions; manual review of millions per day is impossible.',
      },
      {
        id: 'ml-17-q5', type: 'multi', concept: 'llm-auditability',
        prompt: 'Which are real **auditability or governance** challenges of using an LLM in a regulated workflow? Select all that apply.',
        choices: [
          'Outputs can change with prompt wording, sampling, or a vendor model update under the same name',
          'The explanation an LLM writes for its answer may not reflect how it actually produced it',
          'Sending PHI or customer data to an external vendor needs approval and contracts',
          'LLMs cannot be evaluated at all, so no testing is possible',
        ],
        answers: [0, 1, 2],
        explanation: 'Variability, unfaithful self-explanations and data governance are real issues. But LLM features can and should be evaluated: label a test set and measure accuracy, precision and recall, then monitor.',
      },
      {
        id: 'ml-17-q6', type: 'numeric', concept: 'tokens',
        prompt: 'Using the rough rule of thumb of **0.75 words per token**, about how many tokens is a **3,000-word** policy document?',
        answer: 4000, tolerance: 1,
        explanation: '3,000 / 0.75 = **4,000** tokens. Treat it as an estimate: the real count depends on the tokenizer, and tables, numbers and code use more tokens per word.',
      },
      {
        id: 'ml-17-q7', type: 'python', concept: 'rag-retrieval',
        prompt: 'Set `result` to the **cosine similarity score of the best-matching document** (a float, unrounded) for the question `"does a CT scan need approval first"`, using the TF-IDF setup in the starter.',
        starter: `from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

docs = [
    'Prior authorization is required for MRI and CT imaging ordered in outpatient settings.',
    'Claims must be submitted within 90 days of the date of service to be eligible for payment.',
    'Telehealth visits are reimbursed at the same rate as in-person office visits.',
    'Card transactions over 5,000 dollars require additional fraud review before settlement.',
    'Users on the Team plan can share projects with unlimited collaborators.',
    'Members can appeal a denied claim within 180 days of the denial notice.',
]

vec = TfidfVectorizer(stop_words='english')
doc_vectors = vec.fit_transform(docs)
question = 'does a CT scan need approval first'
result = None  # your code here`,
        solution: `from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

docs = [
    'Prior authorization is required for MRI and CT imaging ordered in outpatient settings.',
    'Claims must be submitted within 90 days of the date of service to be eligible for payment.',
    'Telehealth visits are reimbursed at the same rate as in-person office visits.',
    'Card transactions over 5,000 dollars require additional fraud review before settlement.',
    'Users on the Team plan can share projects with unlimited collaborators.',
    'Members can appeal a denied claim within 180 days of the denial notice.',
]

vec = TfidfVectorizer(stop_words='english')
doc_vectors = vec.fit_transform(docs)
question = 'does a CT scan need approval first'
scores = cosine_similarity(vec.transform([question]), doc_vectors)[0]
result = float(scores.max())`,
        explanation: 'About **0.333**, for the imaging policy, and only because of the word "CT". "approval" never matches "authorization". A low top score is a useful signal: a RAG system should say "I could not find this in the policies" rather than answer from a weak match.',
      },
      {
        id: 'ml-17-q8', type: 'mcq', concept: 'hybrid-ml',
        prompt: 'A health plan wants to use case-manager notes to improve its existing logistic-regression model for ER visits, and the model must stay explainable. Which design is most sensible?',
        choices: [
          'Use an LLM to extract a few yes/no features from the notes (for example "mentions housing instability"), validate them on a labeled sample, and add them to the logistic regression',
          'Replace the model with an LLM that reads the notes and outputs a risk score from 1 to 10',
          'Ignore the notes because text cannot be used in a regulated model',
          'Append the raw note text as a new column and refit the logistic regression',
        ],
        answer: 0,
        explanation: 'The hybrid keeps the explainable, calibrated model and uses the LLM for what it is good at: reading text. Its extracted features are checked like any data source. An LLM risk score is uncalibrated and hard to audit; text can be used once it is validated; and logistic regression cannot take raw text.',
      },
    ],
    takeaways: [
      'An LLM predicts the next token from the tokens so far, again and again; it generates likely text, not verified facts.',
      'Prices, limits and context windows are counted in tokens; estimate cost as volume × tokens × price before you build.',
      'RAG retrieves relevant passages (via embeddings) and puts them in the prompt so answers are grounded, citable and current.',
      'For structured prediction at volume with explanation requirements, classic ML usually wins on accuracy, cost, latency and auditability; LLMs shine on unstructured text, often feeding classic models.',
    ],
    tips: [
      'Evaluate any LLM feature like a classifier: a labeled test set, precision and recall, and monitoring after launch.',
      'Never paste PHI, PII or customer data into an AI tool your organization has not approved.',
    ],
    reflection: 'Your manager asks whether to replace the upgrade model with an LLM. Write a three-sentence answer covering input type, cost and latency, and auditability.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-18',
    title: 'Interpreting models: importance, SHAP and reason codes',
    minutes: 70,
    objectives: [
      'Distinguish global explanations (what drives the model overall) from local ones (why this person got this score)',
      'Compute permutation importance on held-out data and explain why impurity importance can mislead',
      'Explain SHAP values conceptually, including additivity and what they do not tell you',
      'Produce local contributions for a linear model and reason codes from a scorecard',
      'Describe, with appropriate hedging, why credit decisions need specific adverse action reasons',
    ],
    body: `
## Why this lesson

In regulated industries "the model said so" is never enough. A care manager asks why a patient is flagged as high risk. A loan applicant is legally entitled to the main reasons they were declined. A product VP wants to know what actually drives upgrades before funding a feature. Interpretation is how a model earns trust, and how you catch a model that learned something wrong.

Two questions, two kinds of tools:

| Question | Scope | Tools |
|---|---|---|
| What does the model rely on overall? | **Global** | coefficients, permutation importance, partial dependence, mean absolute SHAP |
| Why did *this* person get *this* score? | **Local** | per-feature contributions, SHAP values, reason codes |

## Global: coefficients

For a logistic regression on **standardized** features, coefficient size is comparable across numeric features: the change in log-odds for a one-standard-deviation increase. (On unscaled features, coefficients depend on units and can't be compared.)

\`\`\`pyrun
${PREP}
${SPLIT}
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
coefs = pd.Series(lr[-1].coef_[0], index=lr[0].get_feature_names_out())
coefs.round(3).sort_values()
\`\`\`

## Global: permutation importance

**Permutation importance** asks: if I shuffle one feature's values in the **test set** (breaking its link with the label) how much does the score drop? Big drop = the model relies on it. It works for any model, uses held-out data, and is in scikit-learn.

\`\`\`pyrun
${PREP}
${SPLIT}
from sklearn.linear_model import LogisticRegression
from sklearn.inspection import permutation_importance

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
pi = permutation_importance(lr, X_test, y_test, scoring='roc_auc', n_repeats=10, random_state=42)
pd.DataFrame({'mean_drop_in_auc': pi.importances_mean, 'std': pi.importances_std}, index=X_test.columns).round(4).sort_values('mean_drop_in_auc', ascending=False)
\`\`\`

Because the pipeline receives raw columns, \`device\` is shuffled as one feature even though it becomes three one-hot columns: convenient for reporting. \`session_start\` dominates (shuffling it costs about 0.14 AUC). \`acquisition_channel\` comes out slightly **negative**: shuffling it did not hurt, so the model gains nothing reliable from it on new data. Always read the \`std\` column: importances within about two standard deviations of zero are noise.

Caveats:

- **Correlated features share credit.** If two features carry the same information, shuffling one barely hurts (the other covers for it), so both can look unimportant.
- It explains the **model**, not the world. High importance does not mean the feature **causes** upgrades.

## Why not the built-in \`feature_importances_\`?

Tree ensembles expose **impurity-based** importance (how much each feature reduced impurity in the training splits). It is computed on **training data** and is biased toward continuous and high-cardinality features, which offer many possible split points. Watch it reward pure noise:

\`\`\`pyrun
${PREP}
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance

rng = np.random.default_rng(42)
df['random_noise'] = rng.normal(size=len(df))          # carries no information at all
cols = ['session_start', 'create_project', 'share_project', 'random_noise']
X_train, X_test, y_train, y_test = train_test_split(df[cols], df['upgraded'], test_size=0.3, random_state=42, stratify=df['upgraded'])

rf = RandomForestClassifier(n_estimators=200, random_state=42).fit(X_train, y_train)
pi = permutation_importance(rf, X_test, y_test, scoring='roc_auc', n_repeats=10, random_state=42)
pd.DataFrame({'impurity (train)': rf.feature_importances_, 'permutation (test)': pi.importances_mean}, index=cols).round(3)
\`\`\`

Impurity importance ranks the random column **first** (above 0.6!) because fully grown trees split on it endlessly to memorize the training set. Permutation importance on the test set gives it almost nothing. A random-noise column is a cheap sanity check: any feature that ranks below it is not useful.

## SHAP, conceptually

**SHAP** (SHapley Additive exPlanations) borrows the Shapley value from cooperative game theory: treat the features as players who together produce the prediction, and pay each one its average marginal contribution across all the orders in which features could be added. The result, for one prediction:

**prediction = baseline (average prediction) + sum of the SHAP values of all features**

- **Local and additive:** each person gets their own contributions, and they add up exactly to their score (in the model's output units; for classifiers usually log-odds).
- **Global from local:** the mean absolute SHAP value per feature gives a global ranking; a "beeswarm" plot shows direction and spread.
- **Fast for trees:** the \`shap\` Python package has an efficient exact algorithm for tree ensembles (TreeSHAP) and slower model-agnostic approximations for other models.
- **Limits:** SHAP explains the model, not causation; with correlated features, credit can be split in ways that are mathematically valid but unintuitive; the answer depends on the baseline (background data) you choose.

The \`shap\` package is not available in this browser Python, but for a **linear model** you can compute the same idea by hand: with independent features, a feature's SHAP value is its coefficient times how far this person is from the average, \`coef × (x − mean(x))\`, on the model's scaled, encoded inputs.

\`\`\`pyrun
${PREP}
${SPLIT}
import numpy as np
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
enc, clf = lr[0], lr[-1]
Z_train, Z_test = np.asarray(enc.transform(X_train)), np.asarray(enc.transform(X_test))
names = enc.get_feature_names_out()

baseline = clf.intercept_[0] + clf.coef_[0] @ Z_train.mean(axis=0)            # log-odds of an "average" user
contrib = pd.DataFrame(clf.coef_[0] * (Z_test - Z_train.mean(axis=0)), index=X_test.index, columns=names)

# group one-hot columns back to their original feature
original = {n: next(c for c in num + cat if c in n) for n in names}
by_feature = contrib.T.groupby(original).sum().T

uid = 1384
logit = baseline + by_feature.loc[uid].sum()
print(X_test.loc[uid].to_dict())
print('model probability   :', round(float(lr.predict_proba(X_test.loc[[uid]])[0, 1]), 4))
print('rebuilt from parts  :', round(float(1 / (1 + np.exp(-logit))), 4))
by_feature.loc[uid].round(3).sort_values()
\`\`\`

User 1384 scores about 0.33, well above the average of about 0.18. Six sessions in the first month push the score up the most; being on Android pulls it down. The pieces add back exactly to the model's probability: that **additivity** is what makes contributions usable as reasons.

## Reason codes and adverse action notices in credit

In US consumer lending, when a creditor takes **adverse action** (for example, declines an application), the **Equal Credit Opportunity Act (ECOA) and Regulation B** require telling the applicant, and giving the **specific principal reasons** (or telling them how to request them). The **Fair Credit Reporting Act (FCRA)** adds notice requirements when a credit report or score was used. The Consumer Financial Protection Bureau (CFPB) has stated that using a complex algorithm does not excuse a creditor from giving specific and accurate reasons. Details, interpretations and guidance change (some CFPB guidance has been revised or withdrawn in recent years), so treat this as orientation and check **consumerfinance.gov**, the regulation text, and your compliance team for current requirements.

Models therefore produce **reason codes**: the top few factors that hurt this applicant's score, mapped to plain-language statements. One common approach with a **points-based scorecard** is "points below maximum": for each characteristic, how many points did the applicant lose compared with the best possible attribute? The biggest losses are the principal reasons.

\`\`\`pyrun
import pandas as pd

# Hypothetical points-based scorecard (illustration only). Higher points = lower risk.
max_points = {'credit_utilization': 60, 'delinquency_history': 55, 'length_of_history': 50, 'recent_inquiries': 45}
apps = pd.DataFrame({
    'applicant':           ['A-101', 'A-102', 'A-103', 'A-104'],
    'credit_utilization':  [60, 15, 40, 40],
    'delinquency_history': [55, 40, 10, 55],
    'length_of_history':   [50, 20, 35, 20],
    'recent_inquiries':    [45, 30, 10, 10],
}).set_index('applicant')
cutoff = 150

reason_text = {
    'credit_utilization': 'Balances are high relative to credit limits',
    'delinquency_history': 'Recent or serious delinquency',
    'length_of_history': 'Length of credit history is limited',
    'recent_inquiries': 'Number of recent credit inquiries',
}
apps['total'] = apps[list(max_points)].sum(axis=1)
apps['decision'] = apps['total'].ge(cutoff).map({True: 'approve', False: 'decline'})
print(apps[['total', 'decision']])

lost = pd.Series(max_points) - apps.loc['A-102', list(max_points)]
top2 = lost.sort_values(ascending=False).head(2)
print('\\nA-102 reasons:', [reason_text[k] for k in top2.index])
\`\`\`

With a machine-learning model, the same idea uses local contributions (often SHAP values) relative to a reference: the features that pushed this applicant's risk up the most. Practical requirements: the reasons must be **accurate** (they really drove the decision), **specific** ("balances are high relative to limits", not "insufficient credit score"), **actionable where possible**, and **stable** (two similar applicants should not get unrelated reasons). Features that are hard to explain to a consumer are a reason to keep the model simpler.

## Common mistakes

- Ranking features with impurity importance from training data and presenting it as "what drives the outcome".
- Comparing raw coefficients across features measured in different units.
- Reading importance or SHAP as causal: "sessions drive upgrades, so let's force more sessions" needs an experiment.
- Reporting tiny permutation importances as real without looking at their standard deviation.
- Writing reason codes from a different, simpler model than the one that made the decision.

> **Interview tip:** "How would you explain a model's prediction to a stakeholder?" Answer in two layers: global (permutation importance or mean |SHAP|, with a sanity check against a random-noise feature) and local (SHAP or contributions for the specific case, translated into plain language). Mention that explanations describe the model, not causation.

> **On the job:**
> - **Healthcare:** risk scores in the EHR show the top contributing factors (recent admissions, missed appointments, specific lab values) so clinicians can judge whether the flag makes sense for this patient.
> - **Finance:** model validators review global importance; adverse action notices need per-applicant reasons; fair lending reviews check that no feature acts as a proxy (next lesson).
> - **Product:** importance analysis guides which behaviors to test in experiments, not which to declare causal.

> **AI in practice:** AI assistants often write \`model.feature_importances_\` and call it "the drivers". Ask for permutation importance on a held-out set with a noise feature as a baseline, and check whether the explanation code explains the same fitted model that is deployed.
`,
    resources: [
      { title: 'scikit-learn: Permutation feature importance', url: 'https://scikit-learn.org/stable/modules/permutation_importance.html', kind: 'docs' },
      { title: 'Interpretable Machine Learning (free online book by Christoph Molnar)', url: 'https://christophm.github.io/interpretable-ml-book/', kind: 'reading' },
      yt('SHAP values explained shapley additive explanations', 'SHAP values explained'),
    ],
    practice: [
      {
        id: 'ml-18-p1', type: 'python', concept: 'permutation-importance',
        prompt: 'Compute permutation importance of the fitted logistic regression on the **test set** with `scoring="roc_auc", n_repeats=10, random_state=42`. Set `result` to a **Series of the mean importances indexed by the 5 original column names** (any order).',
        starter: `${PREP}
${SPLIT}
from sklearn.linear_model import LogisticRegression
from sklearn.inspection import permutation_importance

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
from sklearn.linear_model import LogisticRegression
from sklearn.inspection import permutation_importance

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
pi = permutation_importance(lr, X_test, y_test, scoring='roc_auc', n_repeats=10, random_state=42)
result = pd.Series(pi.importances_mean, index=X_test.columns)`,
        hint: '`permutation_importance(model, X_test, y_test, ...)` returns an object with `.importances_mean`, in the order of `X_test.columns`.',
        explanation: '`session_start` ≈ 0.138 dominates; device ≈ 0.010, create_project ≈ 0.007, share_project ≈ 0.001, and acquisition_channel ≈ −0.012 (no reliable value on new data). Passing the whole pipeline means each raw column is shuffled as one unit.',
      },
      {
        id: 'ml-18-p2', type: 'python', concept: 'impurity-importance',
        prompt: 'The starter adds a pure-noise column and fits a random forest. Set `result` to the **impurity-based importance of `random_noise`** from `rf.feature_importances_` (a float, unrounded).',
        starter: `${PREP}
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

rng = np.random.default_rng(42)
df['random_noise'] = rng.normal(size=len(df))
cols = ['session_start', 'create_project', 'share_project', 'random_noise']
X_train, X_test, y_train, y_test = train_test_split(df[cols], df['upgraded'], test_size=0.3, random_state=42, stratify=df['upgraded'])
rf = RandomForestClassifier(n_estimators=200, random_state=42).fit(X_train, y_train)
result = None  # your code here`,
        solution: `${PREP}
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

rng = np.random.default_rng(42)
df['random_noise'] = rng.normal(size=len(df))
cols = ['session_start', 'create_project', 'share_project', 'random_noise']
X_train, X_test, y_train, y_test = train_test_split(df[cols], df['upgraded'], test_size=0.3, random_state=42, stratify=df['upgraded'])
rf = RandomForestClassifier(n_estimators=200, random_state=42).fit(X_train, y_train)
result = float(pd.Series(rf.feature_importances_, index=cols)['random_noise'])`,
        hint: '`rf.feature_importances_` is an array in the order of `cols`.',
        explanation: 'About **0.63**: the noise column gets the largest impurity importance, because deep trees use its many unique values to memorize training rows. Its permutation importance on the test set is about 0.02. Use permutation importance (or SHAP) on held-out data instead.',
      },
      {
        id: 'ml-18-p3', type: 'python', concept: 'local-explanation',
        prompt: 'Using the contributions `by_feature` built in the starter (coefficient × distance from the training mean, grouped by original feature), set `result` to the **name of the feature that pulls user 945\'s score down the most** (the most negative contribution), as a string.',
        starter: `${PREP}
${SPLIT}
import numpy as np
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
enc, clf = lr[0], lr[-1]
Z_train, Z_test = np.asarray(enc.transform(X_train)), np.asarray(enc.transform(X_test))
names = enc.get_feature_names_out()
contrib = pd.DataFrame(clf.coef_[0] * (Z_test - Z_train.mean(axis=0)), index=X_test.index, columns=names)
original = {n: next(c for c in num + cat if c in n) for n in names}
by_feature = contrib.T.groupby(original).sum().T

result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
import numpy as np
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
enc, clf = lr[0], lr[-1]
Z_train, Z_test = np.asarray(enc.transform(X_train)), np.asarray(enc.transform(X_test))
names = enc.get_feature_names_out()
contrib = pd.DataFrame(clf.coef_[0] * (Z_test - Z_train.mean(axis=0)), index=X_test.index, columns=names)
original = {n: next(c for c in num + cat if c in n) for n in names}
by_feature = contrib.T.groupby(original).sum().T

result = by_feature.loc[945].idxmin()`,
        hint: '`by_feature.loc[945]` is a Series of contributions; `.idxmin()` returns the label of the smallest value.',
        explanation: '**session_start**: user 945 had 2 sessions in the first month, below the average, so that feature lowers the score (log-odds) the most, while being a Web user raises it. This is the local, per-user view that reason codes are built from.',
      },
      {
        id: 'ml-18-p4', type: 'python', concept: 'reason-codes',
        prompt: 'Applicant **A-103** is declined by the scorecard. Using "points below maximum", set `result` to a **list of the 2 characteristic names with the most points lost**, largest loss first (e.g. `["x", "y"]`).',
        starter: `import pandas as pd

# Hypothetical points-based scorecard (illustration only). Higher points = lower risk.
max_points = {'credit_utilization': 60, 'delinquency_history': 55, 'length_of_history': 50, 'recent_inquiries': 45}
apps = pd.DataFrame({
    'applicant':           ['A-101', 'A-102', 'A-103', 'A-104'],
    'credit_utilization':  [60, 15, 40, 40],
    'delinquency_history': [55, 40, 10, 55],
    'length_of_history':   [50, 20, 35, 20],
    'recent_inquiries':    [45, 30, 10, 10],
}).set_index('applicant')
cutoff = 150

result = None  # your code here`,
        solution: `import pandas as pd

# Hypothetical points-based scorecard (illustration only). Higher points = lower risk.
max_points = {'credit_utilization': 60, 'delinquency_history': 55, 'length_of_history': 50, 'recent_inquiries': 45}
apps = pd.DataFrame({
    'applicant':           ['A-101', 'A-102', 'A-103', 'A-104'],
    'credit_utilization':  [60, 15, 40, 40],
    'delinquency_history': [55, 40, 10, 55],
    'length_of_history':   [50, 20, 35, 20],
    'recent_inquiries':    [45, 30, 10, 10],
}).set_index('applicant')
cutoff = 150

lost = pd.Series(max_points) - apps.loc['A-103', list(max_points)]
result = list(lost.sort_values(ascending=False).head(2).index)`,
        hint: 'Subtract the applicant\'s points from `pd.Series(max_points)`, sort descending, take the first two labels.',
        explanation: 'A-103 lost 45 points on delinquency history and 35 on recent inquiries (20 on utilization, 15 on history length), so the reasons are **["delinquency_history", "recent_inquiries"]**, which would map to statements such as "Recent or serious delinquency".',
      },
      {
        id: 'ml-18-p5', type: 'mcq', concept: 'shap',
        prompt: 'For one applicant, a credit model\'s baseline log-odds of default is −2.0, and the SHAP values are: utilization +0.9, inquiries +0.4, income −0.3. What is the model\'s log-odds output for this applicant?',
        choices: ['−1.0', '−2.0', '+1.0', '−3.6'],
        answer: 0,
        explanation: 'SHAP values are additive: −2.0 + 0.9 + 0.4 − 0.3 = **−1.0**. −2.0 ignores the contributions, +1.0 drops the baseline, and −3.6 subtracts the positive contributions instead of adding them.',
      },
    ],
    quiz: [
      {
        id: 'ml-18-q1', type: 'mcq', concept: 'impurity-importance',
        prompt: 'Why can a random forest\'s built-in `feature_importances_` be misleading?',
        choices: [
          'It is computed from training-data splits and is biased toward continuous or high-cardinality features, even pure noise',
          'It is computed on the test set, so it leaks the labels',
          'It only works for linear models',
          'It always sums to more than 1, so values cannot be compared',
        ],
        answer: 0,
        explanation: 'Impurity importance reflects how splits reduced impurity while fitting the training data, which rewards features with many split points. It does not use test data, it is specific to trees, and it is normalized to sum to 1.',
      },
      {
        id: 'ml-18-q2', type: 'python', concept: 'permutation-importance',
        prompt: 'Fit `HistGradientBoostingClassifier(random_state=42)` after the preprocessor `pre` on the training split, then compute permutation importance on the test set (`scoring="roc_auc", n_repeats=10, random_state=42`). Set `result` to the **name of the column with the largest mean importance**, as a string.',
        starter: `${PREP}
${SPLIT}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance

result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance

hgb = make_pipeline(pre, HistGradientBoostingClassifier(random_state=42)).fit(X_train, y_train)
pi = permutation_importance(hgb, X_test, y_test, scoring='roc_auc', n_repeats=10, random_state=42)
result = pd.Series(pi.importances_mean, index=X_test.columns).idxmax()`,
        explanation: '**session_start** again. Permutation importance is model-agnostic, so you can compare what different models rely on with the same method.',
      },
      {
        id: 'ml-18-q3', type: 'mcq', concept: 'permutation-importance',
        prompt: 'A readmission model uses both `prior_admissions_12m` and `prior_admissions_6m`, which are highly correlated. Permutation importance shows both as small. What is the most likely explanation?',
        choices: [
          'When one is shuffled the other still carries most of the same information, so the score barely drops; the pair together may still be important',
          'Prior admissions do not matter for readmission',
          'Permutation importance cannot be computed for correlated features',
          'The model must be overfitting',
        ],
        answer: 0,
        explanation: 'Correlated features "cover" for each other. Shuffle them together (or drop one) to see their joint importance. That does not show prior admissions are unimportant, the method still runs, and nothing here indicates overfitting.',
      },
      {
        id: 'ml-18-q4', type: 'python', concept: 'reason-codes',
        prompt: 'For every **declined** applicant (total points below `cutoff`), find their top reason: the characteristic with the most points lost. Set `result` to a **dict** mapping applicant id to that characteristic name, e.g. `{"A-10X": "..."}`.',
        starter: `import pandas as pd

# Hypothetical points-based scorecard (illustration only). Higher points = lower risk.
max_points = {'credit_utilization': 60, 'delinquency_history': 55, 'length_of_history': 50, 'recent_inquiries': 45}
apps = pd.DataFrame({
    'applicant':           ['A-101', 'A-102', 'A-103', 'A-104'],
    'credit_utilization':  [60, 15, 40, 40],
    'delinquency_history': [55, 40, 10, 55],
    'length_of_history':   [50, 20, 35, 20],
    'recent_inquiries':    [45, 30, 10, 10],
}).set_index('applicant')
cutoff = 150

result = None  # your code here`,
        solution: `import pandas as pd

# Hypothetical points-based scorecard (illustration only). Higher points = lower risk.
max_points = {'credit_utilization': 60, 'delinquency_history': 55, 'length_of_history': 50, 'recent_inquiries': 45}
apps = pd.DataFrame({
    'applicant':           ['A-101', 'A-102', 'A-103', 'A-104'],
    'credit_utilization':  [60, 15, 40, 40],
    'delinquency_history': [55, 40, 10, 55],
    'length_of_history':   [50, 20, 35, 20],
    'recent_inquiries':    [45, 30, 10, 10],
}).set_index('applicant')
cutoff = 150

total = apps[list(max_points)].sum(axis=1)
declined = total[total < cutoff].index
lost = pd.Series(max_points) - apps[list(max_points)]
result = {a: lost.loc[a].idxmax() for a in declined}`,
        explanation: 'Totals: A-101 210 (approved), A-102 105, A-103 95, A-104 125. Top reasons: A-102 **credit_utilization** (lost 45), A-103 **delinquency_history** (45), A-104 **recent_inquiries** (35). Each declined applicant gets reasons specific to them.',
      },
      {
        id: 'ml-18-q5', type: 'mcq', concept: 'adverse-action',
        prompt: 'A lender moves to a gradient-boosting credit model. A product manager suggests the decline letter say only "you did not meet our model\'s criteria" because the model is too complex to explain. What is the best response?',
        choices: [
          'US rules (ECOA/Regulation B, plus FCRA when a credit report is used) call for specific principal reasons, and regulators have said complexity is no excuse; generate accurate per-applicant reasons and confirm current requirements with compliance',
          'That is fine, because machine-learning models are exempt from notice rules',
          'List all 300 features in the letter so nothing is hidden',
          'Switch the decline letter to a generic credit-education brochure',
        ],
        answer: 0,
        explanation: 'Specific, accurate reasons are expected regardless of model type, so the model must support them (for example with SHAP-based reason codes). There is no ML exemption, a list of 300 features is not "specific principal reasons", and a brochure is not a notice. Rules and guidance evolve: always confirm with compliance and official sources.',
      },
      {
        id: 'ml-18-q6', type: 'multi', concept: 'shap',
        prompt: 'Which statements about SHAP values are correct? Select all that apply.',
        choices: [
          'For one prediction, the baseline plus the sum of the SHAP values equals the model output',
          'The mean absolute SHAP value per feature can be used as a global importance ranking',
          'A large SHAP value proves that changing the feature would change the real-world outcome',
          'With correlated features, how credit is split between them can be unintuitive',
          'SHAP can only be used with linear models',
        ],
        answers: [0, 1, 3],
        explanation: 'Additivity, global ranking from local values, and the correlated-feature caveat are all correct. SHAP explains the model, not causal effects in the world. And it works for any model; TreeSHAP is fast for tree ensembles.',
      },
      {
        id: 'ml-18-q7', type: 'mcq', concept: 'explanation-causality',
        prompt: 'Permutation importance shows `session_start` is by far the most important feature in the upgrade model. The VP says: "Great, let\'s send more push notifications to increase sessions, and upgrades will follow." What should you say?',
        choices: [
          'The model shows sessions predict upgrades, not that adding sessions causes upgrades; engaged users may differ in other ways, so test the notification idea with an A/B test',
          'Agreed: high importance proves a causal effect',
          'Importance is meaningless, so the analysis should be ignored',
          'Remove session_start from the model so the VP stops focusing on it',
        ],
        answer: 0,
        explanation: 'Importance is about the model\'s reliance on a feature, which reflects correlation. The A/B testing lessons give the way to measure the causal effect of the intervention. The analysis is still useful for generating hypotheses, and removing a predictive feature only weakens the model.',
      },
      {
        id: 'ml-18-q8', type: 'python', concept: 'local-explanation',
        prompt: 'Additivity check. Using the starter\'s `baseline` (log-odds) and `by_feature` contributions, **rebuild the predicted probability for user 1072** as `1 / (1 + exp(-(baseline + sum of contributions)))`. Set `result` to that probability (a float, unrounded).',
        starter: `${PREP}
${SPLIT}
import numpy as np
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
enc, clf = lr[0], lr[-1]
Z_train, Z_test = np.asarray(enc.transform(X_train)), np.asarray(enc.transform(X_test))
names = enc.get_feature_names_out()
baseline = clf.intercept_[0] + clf.coef_[0] @ Z_train.mean(axis=0)
contrib = pd.DataFrame(clf.coef_[0] * (Z_test - Z_train.mean(axis=0)), index=X_test.index, columns=names)
original = {n: next(c for c in num + cat if c in n) for n in names}
by_feature = contrib.T.groupby(original).sum().T

result = None  # your code here`,
        solution: `${PREP}
${SPLIT}
import numpy as np
from sklearn.linear_model import LogisticRegression

lr = make_pipeline(pre, LogisticRegression(max_iter=1000)).fit(X_train, y_train)
enc, clf = lr[0], lr[-1]
Z_train, Z_test = np.asarray(enc.transform(X_train)), np.asarray(enc.transform(X_test))
names = enc.get_feature_names_out()
baseline = clf.intercept_[0] + clf.coef_[0] @ Z_train.mean(axis=0)
contrib = pd.DataFrame(clf.coef_[0] * (Z_test - Z_train.mean(axis=0)), index=X_test.index, columns=names)
original = {n: next(c for c in num + cat if c in n) for n in names}
by_feature = contrib.T.groupby(original).sum().T

logit = baseline + by_feature.loc[1072].sum()
result = float(1 / (1 + np.exp(-logit)))`,
        explanation: 'About **0.231**, exactly `lr.predict_proba` for that user. The contributions are additive in log-odds; converting the total back with the sigmoid recovers the model\'s probability.',
      },
    ],
    takeaways: [
      'Global explanations say what the model relies on overall; local explanations say why one person got their score. Regulated uses usually need both.',
      'Use permutation importance on held-out data (with a noise-feature sanity check) rather than impurity importance from training data.',
      'SHAP values are additive per-prediction contributions; they explain the model, not causation, and need care with correlated features.',
      'Credit decisions call for specific, accurate adverse action reasons; reason codes come from scorecard points lost or from local contributions. Confirm current rules with official sources and compliance.',
    ],
    tips: [
      'Add a random-noise column during development: any feature less important than noise is a candidate to drop.',
      'Write reason statements in consumer language and check that similar applicants get similar reasons.',
    ],
    reflection: 'Explain to a care manager, in plain language, how to read the "top factors" shown next to a patient\'s risk score, and one thing those factors do not tell them.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-19',
    title: 'Fairness: subgroup metrics, proxies and trade-offs',
    minutes: 70,
    objectives: [
      'Compute selection rate, TPR, FPR and PPV by subgroup from model scores',
      'Name the main fairness definitions and explain why they cannot all hold when base rates differ',
      'Recognize proxy bias, including a biased choice of label, and test for it on data',
      'Weigh mitigation options (features, labels, thresholds, process) and document the trade-offs',
    ],
    body: `
## Why this lesson

A model can be accurate overall and still work much worse for one group: missing more high-risk patients in one community, declining more qualified applicants of one age group, or showing an offer mostly to one kind of user. In healthcare and lending this is an ethical problem and can be a legal one; in product it is a trust and brand problem. Fairness work is mostly **measurement**: compute the same evaluation metrics you already know, **by group**, and decide deliberately what to do about the gaps.

## Measure: the confusion matrix by group

Every fairness metric is a confusion-matrix rate computed within a group:

| Metric | Within each group | Fairness idea when equal across groups |
|---|---|---|
| **Selection rate** | share flagged | **Demographic parity** |
| **TPR** (recall) | flagged among true positives | **Equal opportunity**: qualified people are found at the same rate |
| **FPR** | flagged among true negatives | with TPR: **equalized odds** |
| **PPV** (precision) | true positives among flagged | **Predictive parity**: a flag means the same thing |
| Mean score vs actual rate | calibration | **Calibration within groups** |

Our scenario: the upgrade model picks users to receive a **free month of Pro**, a benefit. We audit it by \`device\` (in many markets, device type correlates with income, so a gap here could be a gap by income). To audit honestly we need a score for every user from a model that did not train on them: \`cross_val_predict\` gives **out-of-fold** scores.

\`\`\`pyrun
${PREP}
${FAIR}

def group_metrics(g):
    pos, neg, flagged = g['upgraded'] == 1, g['upgraded'] == 0, g['flag'] == 1
    return pd.Series({
        'users': len(g),
        'base_rate': g['upgraded'].mean(),
        'selection_rate': g['flag'].mean(),
        'TPR': g.loc[pos, 'flag'].mean(),
        'FPR': g.loc[neg, 'flag'].mean(),
        'PPV': g.loc[flagged, 'upgraded'].mean(),
        'mean_score': g['score'].mean(),
    })

audit = df.groupby('device')[['upgraded', 'flag', 'score']].apply(group_metrics)
audit.round(3)
\`\`\`

Read it like an auditor:

- **Base rates differ:** about 16% of Android users upgrade vs 25% on Web. Real differences in outcomes are common, and they are where the trouble starts.
- **Selection and TPR gaps:** Web users who will upgrade get the offer about 53% of the time; Android users who will upgrade, about 24%.
- **Calibration is good:** mean score matches the base rate within each group. The model is "right on average" for every group, and the gaps still exist.

A common summary is the **selection-rate ratio** (lowest group ÷ highest group). Here it is about 0.44. In US employment, the EEOC's "four-fifths rule" treats a ratio below 0.8 as a sign of possible adverse impact worth investigating; it is a rule of thumb from employment selection, not a universal legal test, and lending and healthcare use other frameworks. Check with legal or compliance before quoting any threshold.

## The trade-off you can't escape

When base rates differ between groups, a model that is **calibrated within each group** generally **cannot also have equal TPR and FPR** across groups, unless it predicts perfectly (results by Kleinberg, Mullainathan and Raghavan, and by Chouldechova, 2016–2017). This is what the 2016 ProPublica analysis of the COMPAS recidivism score and the vendor's rebuttal were really arguing about: each side was right about a different metric.

Watch it happen: drop \`device\` from the model.

\`\`\`pyrun
${PREP}
from sklearn.model_selection import cross_val_predict, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

num = ['session_start', 'create_project', 'share_project']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

def oof_scores(cat):
    pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown='ignore'), cat))
    model = make_pipeline(pre, LogisticRegression(max_iter=1000))
    return cross_val_predict(model, df[num + cat], df['upgraded'], cv=cv, method='predict_proba')[:, 1]

for label, cat in [('with device', ['device', 'acquisition_channel']), ('without device', ['acquisition_channel'])]:
    d = df.assign(score=oof_scores(cat))
    d['flag'] = (d['score'] >= 0.25).astype(int)
    g = d.groupby('device')
    tpr = d[d['upgraded'] == 1].groupby('device')['flag'].mean()
    ppv = d[d['flag'] == 1].groupby('device')['upgraded'].mean()
    calib = g['score'].mean() - g['upgraded'].mean()
    sel = g['flag'].mean()
    print(f"{label}: AUC={roc_auc_score(d['upgraded'], d['score']):.3f}  selection ratio={sel.min() / sel.max():.2f}")
    print(pd.DataFrame({'TPR': tpr, 'PPV': ppv, 'score_minus_actual': calib}).round(3), '\\n')
\`\`\`

Without \`device\`, overall AUC is unchanged, selection rates and TPRs become similar (ratio about 0.88), but the model is now **miscalibrated by group** (it over-predicts for Android and under-predicts for Web) and PPV still differs (a flag on Web is right about 42% of the time vs 27% on Android). You moved the unfairness from one metric to another. Which metric should be equal is a **policy decision** about the use case, made with stakeholders, not a technical default:

- A benefit with a limited budget (free month, care-management slot): equal opportunity (TPR) is often the focus: "people who qualify should have an equal chance".
- A score that people read as a probability (clinical risk): calibration within groups usually matters most.
- Decisions that harm when wrong (fraud holds, denials): compare FPRs: who bears the false alarms?

## Proxy bias

Removing a protected attribute ("fairness through unawareness") rarely removes bias, because other features act as **proxies**: ZIP code for race, first name for sex or ethnicity, device or email domain for income, gaps in employment for disability or caregiving. In US lending, the Equal Credit Opportunity Act prohibits discrimination on bases including race, color, religion, national origin, sex, marital status and age (with some exceptions), and models are reviewed for **disparate impact** even when protected attributes are not inputs.

The most damaging proxy is often the **label** itself. A widely cited 2019 study in *Science* (Obermeyer and colleagues) found that a commercial algorithm used to pick patients for care-management programs predicted **health costs** as a stand-in for **health needs**. Because less money had historically been spent on Black patients with the same level of illness, the algorithm under-selected them. Changing the label removed much of the gap.

You can see the same mechanism in our data: payers pay different shares of billed charges, so ranking patients by **paid dollars** is not the same as ranking them by **care used**.

\`\`\`pyrun
${PATIENT_COST}

top_by_paid = p.nlargest(100, 'paid')['insurance_type'].value_counts()
top_by_charges = p.nlargest(100, 'charges')['insurance_type'].value_counts()
pd.DataFrame({'all patients (%)': (p['insurance_type'].value_counts(normalize=True) * 100).round(1),
              'top 100 by paid': top_by_paid, 'top 100 by charges': top_by_charges}).fillna(0)
\`\`\`

Selecting the "highest-need" 100 patients by paid amount picks only 10 Medicaid and 2 self-pay patients; by billed charges (closer to care used) it picks 15 and 15. In our data, Medicaid and self-pay patients have about as many encounters as everyone else, but less is paid for their care. A model trained to predict paid cost would learn that pattern and inherit it.

## Mitigation options and their costs

- **Fix the data and label first:** choose a label that measures what you care about (need, not cost); check representation and data quality by group.
- **Feature review:** remove or constrain features that act as proxies without a legitimate business justification. Document the reasoning.
- **Group-specific thresholds:** can equalize TPR, but using a protected attribute at decision time may be prohibited in some domains (lending, for example). Get legal review.
- **Process:** human review for borderline cases, appeal paths, and monitoring of subgroup metrics after launch (next lesson).
- **Report uncertainty:** subgroup metrics on a few dozen positives are noisy. Show counts and confidence intervals (bootstrap, from the stats lessons) before claiming a gap.

## Common mistakes

- Reporting only overall metrics.
- Declaring a model "fair" because protected attributes are not inputs.
- Picking a fairness metric after seeing which one makes the model look good.
- Comparing groups with tiny sample sizes without intervals.
- Auditing in-sample scores (from a model that trained on those rows) instead of out-of-fold or holdout scores.

> **Interview tip:** If asked "How would you check a model for bias?", say: define the groups and the harm; compute selection rate, TPR, FPR, PPV and calibration by group on held-out data, with sample sizes; look for proxies, including the label; then discuss the trade-off and who decides. Mentioning that calibration and equal error rates conflict when base rates differ shows depth.

> **On the job:**
> - **Healthcare:** equity reviews of risk scores by race, ethnicity, language, payer and sex; clinical calculators have been revised to remove race adjustments (for example the 2021 kidney-function eGFR equation). US health regulators have also issued nondiscrimination rules that reach patient-care decision support tools; check hhs.gov for current requirements.
> - **Finance:** fair-lending teams test models for disparate impact, document the business justification for features, and look for less discriminatory alternatives.
> - **Product:** offers, ranking and moderation models are audited by country, language, device and accessibility needs.

> **AI in practice:** When an assistant writes fairness code, check that each rate has the right denominator (TPR divides by actual positives in the group, PPV by flagged users in the group) and that it uses held-out scores.
`,
    resources: [
      { title: 'Fairness and Machine Learning (free online book by Barocas, Hardt and Narayanan)', url: 'https://fairmlbook.org/', kind: 'reading' },
      mlcc,
      yt('fairness in machine learning equalized odds calibration tradeoff', 'Fairness definitions and trade-offs'),
    ],
    practice: [
      {
        id: 'ml-19-p1', type: 'python', concept: 'subgroup-tpr',
        prompt: 'Using the out-of-fold flags from the starter, set `result` to the **true positive rate (TPR) by device**: a Series indexed by `device` (share of actual upgraders who were flagged), unrounded.',
        starter: `${PREP}
${FAIR}

result = None  # your code here`,
        solution: `${PREP}
${FAIR}

result = df[df['upgraded'] == 1].groupby('device')['flag'].mean()`,
        hint: 'Filter to `upgraded == 1` first, then `groupby("device")["flag"].mean()`.',
        explanation: 'Android ≈ 0.244, iOS ≈ 0.381, Web ≈ 0.532. Among users who will upgrade, Web users are about twice as likely as Android users to get the offer. The denominator is the actual positives in each group.',
      },
      {
        id: 'ml-19-p2', type: 'python', concept: 'selection-rate-ratio',
        prompt: 'Compute the **selection rate** (share flagged) for each device, then set `result` to the **ratio of the lowest to the highest** selection rate (a float, unrounded).',
        starter: `${PREP}
${FAIR}

result = None  # your code here`,
        solution: `${PREP}
${FAIR}

sel = df.groupby('device')['flag'].mean()
result = sel.min() / sel.max()`,
        hint: 'Selection rate = mean of `flag` within each group.',
        explanation: 'About **0.44** (Android 14.0% vs Web 32.2%). Well under the 0.8 rule-of-thumb screen, so this would be investigated. The base rates also differ, so some gap is expected; the question is whether this gap is justified for this use.',
      },
      {
        id: 'ml-19-p3', type: 'python', concept: 'label-bias',
        prompt: 'A care-management program will enroll the **100 patients with the highest total paid amount**. Set `result` to the **number of those 100 patients whose insurance is Medicaid or Self-pay** (an int). Use `p.nlargest(100, "paid")`.',
        starter: `${PATIENT_COST}

result = None  # your code here`,
        solution: `${PATIENT_COST}

top = p.nlargest(100, 'paid')
result = int(top['insurance_type'].isin(['Medicaid', 'Self-pay']).sum())`,
        hint: '`.isin([...]).sum()` counts matching rows.',
        explanation: '**12** (10 Medicaid, 2 Self-pay), although these groups are about 31% of patients and have about as many encounters. Payment rates differ by payer, so "paid" measures money, not need: the same label problem as the 2019 *Science* study.',
      },
      {
        id: 'ml-19-p4', type: 'mcq', concept: 'fairness-definitions',
        prompt: 'A hospital wants **patients who truly need intensive follow-up to have the same chance of being flagged**, whatever their preferred language. Which metric should be compared across language groups?',
        choices: [
          'True positive rate (recall) within each group: equal opportunity',
          'Selection rate within each group: demographic parity',
          'Overall accuracy for all patients combined',
          'The number of features used by the model',
        ],
        answer: 0,
        explanation: '"Of those who truly need it, what share is flagged" is TPR. Selection rate ignores who actually needs follow-up; overall accuracy hides group differences; the number of features says nothing about fairness.',
      },
      {
        id: 'ml-19-p5', type: 'multi', concept: 'proxy-bias',
        prompt: 'A lender removes race and sex from its model inputs. Which remaining features could still act as **proxies** for protected characteristics and deserve review? Select all that apply.',
        choices: [
          'Applicant ZIP code',
          'First name',
          'Gaps in employment history',
          'Debt-to-income ratio computed from verified income and debts',
        ],
        answers: [0, 1, 2],
        explanation: 'ZIP code correlates with race through residential segregation; first names correlate with sex and ethnicity; employment gaps can reflect caregiving or disability. Debt-to-income is a standard, directly relevant credit factor with a clear business justification, though it is still worth monitoring for disparate impact.',
      },
    ],
    quiz: [
      {
        id: 'ml-19-q1', type: 'python', concept: 'subgroup-fpr',
        prompt: 'Using the out-of-fold flags, set `result` to the **false positive rate by device**: a Series indexed by `device` (share of non-upgraders who were flagged), unrounded.',
        starter: `${PREP}
${FAIR}

result = None  # your code here`,
        solution: `${PREP}
${FAIR}

result = df[df['upgraded'] == 0].groupby('device')['flag'].mean()`,
        explanation: 'Android ≈ 0.120, iOS ≈ 0.204, Web ≈ 0.252. For a benefit like a free month, a higher FPR means more free months for people who would not upgrade; for a harmful action (a fraud hold) the same gap would mean one group bears more false alarms.',
      },
      {
        id: 'ml-19-q2', type: 'python', concept: 'fairness-through-unawareness',
        prompt: 'Refit with **`cat = ["acquisition_channel"]` only** (no device), get out-of-fold scores with the same `cv`, flag at 0.25, and set `result` to the **ratio of the lowest to the highest selection rate across devices** (unrounded).',
        starter: `${PREP}
from sklearn.model_selection import cross_val_predict, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression

num = ['session_start', 'create_project', 'share_project']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
result = None  # your code here`,
        solution: `${PREP}
from sklearn.model_selection import cross_val_predict, StratifiedKFold
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression

num = ['session_start', 'create_project', 'share_project']
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cat = ['acquisition_channel']
pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown='ignore'), cat))
model = make_pipeline(pre, LogisticRegression(max_iter=1000))
df['score'] = cross_val_predict(model, df[num + cat], df['upgraded'], cv=cv, method='predict_proba')[:, 1]
df['flag'] = (df['score'] >= 0.25).astype(int)
sel = df.groupby('device')['flag'].mean()
result = sel.min() / sel.max()`,
        explanation: 'About **0.88**, up from 0.44, with no loss in AUC. But the model is now miscalibrated by device and PPV still differs. Dropping the feature changed which fairness metric is unequal; it did not make the trade-off disappear.',
      },
      {
        id: 'ml-19-q3', type: 'mcq', concept: 'fairness-impossibility',
        prompt: 'Two patient groups have different true rates of the outcome. Your risk model is well calibrated in both groups. A reviewer demands that it also have equal false positive and false negative rates in both groups. What is the most accurate response?',
        choices: [
          'Except for a perfect model, calibration within groups and equal error rates cannot all hold when base rates differ; we need to decide which matters most for this use and document why',
          'This is easy: retrain with more trees',
          'Calibration implies equal error rates, so the reviewer\'s condition is already met',
          'Fairness metrics only apply in lending, not healthcare',
        ],
        answer: 0,
        explanation: 'This is the known impossibility result. More model capacity does not remove it; calibration does not imply equal error rates (usually the opposite when base rates differ); and fairness matters in every domain where decisions affect people.',
      },
      {
        id: 'ml-19-q4', type: 'python', concept: 'label-bias',
        prompt: 'Now select the **100 patients with the highest total billed charges** (`p.nlargest(100, "charges")`). Set `result` to the number of them whose insurance is **Medicaid or Self-pay** (an int).',
        starter: `${PATIENT_COST}

result = None  # your code here`,
        solution: `${PATIENT_COST}

top = p.nlargest(100, 'charges')
result = int(top['insurance_type'].isin(['Medicaid', 'Self-pay']).sum())`,
        explanation: '**30**, versus 12 when ranking by paid amount. Same patients, same care, different label. The choice of what a model predicts can create or remove bias before any algorithm runs.',
      },
      {
        id: 'ml-19-q5', type: 'mcq', concept: 'label-bias',
        prompt: 'In the 2019 *Science* study of a care-management algorithm, what was the main source of racial bias?',
        choices: [
          'The algorithm predicted future health-care costs as a proxy for health needs, and historically less was spent on Black patients with the same level of illness',
          'Race was an explicit input with a large negative coefficient',
          'The model was a deep neural network that could not be explained',
          'The training data contained too few patients overall',
        ],
        answer: 0,
        explanation: 'The problem was the label: cost is not need. Race was not an input, the issue was not the model type, and the dataset was large. Changing the label substantially reduced the bias.',
      },
      {
        id: 'ml-19-q6', type: 'mcq', concept: 'subgroup-uncertainty',
        prompt: 'In a fairness audit, one group has only **18 actual positives**, and its TPR is 0.33 versus 0.45 for a larger group. What should you do before concluding there is a disparity?',
        choices: [
          'Report the counts and a confidence interval (for example by bootstrap); with 18 positives the TPR is very uncertain, so collect more data or keep monitoring before drawing firm conclusions',
          'Conclude the model is biased, because 0.33 is lower than 0.45',
          'Drop the small group from the audit',
          'Lower the threshold until the TPRs match exactly',
        ],
        answer: 0,
        explanation: 'With 18 positives, one person moves TPR by about 0.06, so the interval is wide. A firm conclusion either way is premature; dropping the group hides it; tuning the threshold to match a noisy number is overfitting the audit.',
      },
      {
        id: 'ml-19-q7', type: 'multi', concept: 'fairness-mitigation',
        prompt: 'A readmission model under-identifies high-risk patients whose preferred language is not English. Which are reasonable next steps? Select all that apply.',
        choices: [
          'Check data quality and missingness by language group (for example, fewer recorded outpatient visits if interpreter visits are coded differently)',
          'Check whether the label (readmission to this hospital only) misses readmissions elsewhere more often for this group',
          'Add human review and outreach for borderline scores in the affected group, and monitor subgroup TPR after launch',
          'Remove language from the report so the gap is no longer visible',
        ],
        answers: [0, 1, 2],
        explanation: 'Data quality, label definition and process changes with monitoring are real mitigation steps. Hiding the metric is not mitigation.',
      },
      {
        id: 'ml-19-q8', type: 'mcq', concept: 'four-fifths-rule',
        prompt: 'A marketing model selects 30% of men and 21% of women for a credit-card offer. What is the selection-rate ratio, and how should you treat it?',
        choices: [
          '0.70: below the four-fifths (0.8) rule-of-thumb screen, so investigate the cause and get compliance input; the screen comes from employment guidance and is not a definitive legal test in lending',
          '0.70: below 0.8, so the model is automatically illegal and must be deleted',
          '1.43: above 1, so there is no concern',
          '0.09: the difference in rates, which is small, so there is no concern',
        ],
        answer: 0,
        explanation: '21 / 30 = 0.70. It is a signal to investigate (proxies, justification, alternatives), not an automatic legal verdict. 1.43 inverts the ratio; 0.09 is the difference, and a 9-point gap on a 30% base is large.',
      },
    ],
    takeaways: [
      'Fairness auditing means computing selection rate, TPR, FPR, PPV and calibration by group, on held-out scores, with sample sizes.',
      'When base rates differ, calibration within groups and equal error rates conflict; choosing the metric is a policy decision for the use case.',
      'Removing a protected attribute does not remove bias: proxies remain, and the label itself can be the proxy (cost instead of need).',
      'Mitigation spans data, label, features, thresholds and process; document the trade-offs and monitor subgroup metrics after launch.',
    ],
    tips: [
      'Write down the harm and the fairness metric before you look at the numbers, so you do not pick the metric that flatters the model.',
      'Always show group counts next to group rates; small groups need intervals.',
    ],
    reflection: 'For the free-month offer, which fairness metric would you prioritize and why? What would you tell the product team about the trade-off you found when device was removed?',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-20',
    title: 'Models in production: monitoring, drift and model risk',
    minutes: 65,
    objectives: [
      'Describe how models are deployed (batch vs real time) and what to monitor after launch',
      'Distinguish data drift, prediction drift and concept drift, and plan around label delay',
      'Compute the Population Stability Index (PSI) for numeric and categorical features and interpret it',
      'Explain model risk management (SR 11-7 concepts) and healthcare model oversight at a high level',
    ],
    body: `
## Why this lesson

Most of a model's life happens after the notebook. The world changes (new patients, new products, new fraud patterns, a new coding system) and a model that validated well can quietly decay. In banks and hospitals, models are also governed: someone independent has to check them, and someone has to own them. Data scientists who can talk about monitoring and model risk are trusted with production work much sooner.

## From notebook to production

- **Batch scoring:** score everyone on a schedule (nightly readmission risk for tomorrow's discharges, weekly churn scores) and write results to a table or the EHR/CRM. Most healthcare and product models work this way.
- **Real-time scoring:** an API returns a score in milliseconds when an event happens (card authorization, login risk). Needs low latency and careful feature engineering so training and serving compute features the same way.
- **Safe launches:** **shadow mode** (score silently, compare to outcomes before anyone acts), **champion/challenger** (a share of traffic goes to the new model), and a documented **rollback** plan.
- **Reproducibility:** version the data snapshot, code, model file and threshold; log every score with the model version.

## What to monitor

| Layer | Examples | Why |
|---|---|---|
| **Data quality** | row counts, missing rates, new categories, out-of-range values | Pipelines break more often than models |
| **Data drift** (inputs) | PSI or distribution plots per feature | The population changed |
| **Prediction drift** | score distribution, share above threshold | Alert volume or approvals changed |
| **Performance** | AUC, precision/recall at the threshold, calibration, **by subgroup** | Did it stay accurate and fair? |
| **Business outcome** | readmissions avoided, fraud losses, conversions | Is it still worth running? |

**Concept drift** is when the relationship between inputs and outcome changes (fraudsters adapt; a new treatment lowers readmissions for the same risk profile). Input distributions may look stable while performance drops, so input drift alone is not enough.

**Label delay** makes this harder: a 30-day readmission label is only known 30 days after discharge; card chargebacks arrive weeks later; an upgrade may happen 45 days after signup. Until labels arrive, data drift and prediction drift are your early-warning signals.

## Population Stability Index (PSI)

PSI compares a feature's (or score's) distribution now against a baseline, usually the training data:

1. Cut the **baseline** into bins (often deciles, so each baseline bin holds 10%).
2. Compute the share of baseline (\`b\`) and current (\`c\`) values in each bin.
3. **PSI = Σ (c − b) × ln(c / b)** over bins. Replace empty bins with a tiny share (for example 0.0001) to avoid dividing by zero.

Common industry rules of thumb (conventions, not regulations): **below 0.1** little change, **0.1 to 0.25** moderate shift worth a look, **above 0.25** major shift to investigate before trusting the model.

\`\`\`pyrun
import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]
baseline = enc.loc[year == '2024', 'total_charge']      # what the model was trained on
current = enc.loc[year == '2025', 'total_charge']       # what it scores now

def psi(base, cur, bins=10, eps=1e-4):
    edges = np.quantile(base, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf                 # catch values outside the baseline range
    b = np.histogram(base, edges)[0] / len(base)
    c = np.histogram(cur, edges)[0] / len(cur)
    b, c = np.clip(b, eps, None), np.clip(c, eps, None)
    return float(np.sum((c - b) * np.log(c / b)))

print('2025 vs 2024 charges:', round(psi(baseline, current), 4))
print('charges up 25%      :', round(psi(baseline, current * 1.25), 4))
print('charges up 50%      :', round(psi(baseline, current * 1.5), 4))
ed_site = enc.loc[(year == '2025') & enc['encounter_type'].isin(['Emergency', 'Inpatient']), 'total_charge']
print('new ED-heavy site   :', round(psi(baseline, ed_site), 4))
\`\`\`

Read the results:

- 2025 vs 2024 in our data: about 0.006. Stable, as expected from the same synthetic process.
- A 25% across-the-board price increase gives only about 0.05: PSI is coarse, and a real shift can stay under 0.1. Also watch simple statistics (mean, median, missing rate).
- A 50% increase (a chargemaster update, say) crosses 0.1.
- Deploying to a site that only sees emergency and inpatient cases: about 0.44, a major shift. The model is being asked about a different population than it learned from.

For a **categorical** feature, the bins are simply the categories:

\`\`\`pyrun
import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
mix = pd.crosstab(enc['encounter_date'].str[:4], enc['encounter_type'], normalize='index')
b, c = mix.loc['2024'], mix.loc['2025']
print(mix.round(3))
print('PSI of encounter-type mix:', round(float(((c - b) * np.log(c / b)).sum()), 4))
\`\`\`

The same formula works on the **model score** itself: a monthly PSI of the score distribution is one of the most common monitoring charts in banks.

## Model risk management (finance)

US banking supervisors' guidance on model risk management, **SR 11-7** (Federal Reserve, 2011, adopted with the OCC), shaped how banks govern models and is widely copied in other industries. Its core ideas:

- A broad definition of **model** (quantitative methods whose outputs inform decisions), kept in a **model inventory** with owners and risk tiers.
- **Sound development:** documented data, methods, assumptions and limitations.
- **Independent validation** with **effective challenge**: people who did not build the model test its conceptual soundness, run outcomes analysis (backtesting), and benchmark it.
- **Ongoing monitoring** and periodic re-validation, plus governance: policies, roles, and board and senior-management oversight.

Supervisory guidance can be updated or replaced, so check federalreserve.gov and occ.gov for the current version and ask your model risk team how it applies. In interviews, mentioning "SR 11-7", "independent validation" and "effective challenge" signals you understand bank model governance.

## Healthcare model oversight

- **Local validation matters:** a widely used proprietary sepsis prediction model, when evaluated externally at a large academic health system (published in *JAMA Internal Medicine*, 2021), performed much worse than its developer had reported and missed many sepsis cases while generating many alerts. Validate on **your** population before go-live, and monitor after.
- **Governance:** many health systems run AI or clinical decision support committees that review a model's intended use, validation, equity analysis, workflow and monitoring before go-live.
- **Regulation (hedged):** some software that informs clinical decisions is regulated by the FDA as a medical device, depending on its intended use and whether clinicians can independently review the basis for its recommendations; and US health IT certification rules now include transparency requirements for predictive decision support. These rules are evolving: check fda.gov and healthit.gov, and work with your compliance team.
- **Alert fatigue** is a monitoring metric: if clinicians ignore most alerts, the model's real-world value drops even if AUC is fine.

## Common mistakes

- Monitoring only AUC, which you can't compute until labels arrive.
- Reusing training-time feature code that differs from production code (training/serving skew).
- Retraining automatically on drifted data without checking whether the labels or the process changed.
- Treating a PSI below 0.1 as proof that nothing changed.
- No owner: the model keeps running after the person who built it has left.

> **Interview tip:** "How would you monitor this model after launch?" Answer in layers: data quality checks; input and score drift (PSI with thresholds); performance and calibration once labels arrive, by subgroup; business KPIs; and who gets alerted and what the rollback plan is. Mention label delay for the specific problem.

> **On the job:**
> - **Healthcare:** readmission and deterioration models are monitored monthly for score drift, alert volume, calibration and subgroup performance; coding changes (new ICD-10 codes each year) are a classic source of drift.
> - **Finance:** credit and fraud models have monitoring plans approved by model risk management, with PSI and outcome tracking reported to governance committees.
> - **Product:** recommendation and churn models are monitored with online metrics and retrained often; launches go through A/B tests.

> **AI in practice:** Ask an AI assistant to draft a monitoring plan, then check it covers label delay, subgroup metrics, data quality and ownership. Those are the parts generic plans usually miss.
`,
    resources: [
      { title: 'Federal Reserve (search the site for "SR 11-7" model risk management guidance)', url: 'https://www.federalreserve.gov/', kind: 'docs' },
      mlcc,
      yt('population stability index PSI model monitoring', 'Population Stability Index and model monitoring'),
    ],
    practice: [
      {
        id: 'ml-20-p1', type: 'python', concept: 'psi',
        prompt: 'The starter computes baseline (`b`, 2024) and current (`c`, 2025) bin shares for `total_charge`, using baseline deciles. Set `result` to the **PSI** = Σ (c − b) × ln(c / b) (a float, unrounded).',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]
base = enc.loc[year == '2024', 'total_charge']
cur = enc.loc[year == '2025', 'total_charge']
edges = np.quantile(base, np.linspace(0, 1, 11))
edges[0], edges[-1] = -np.inf, np.inf
b = np.histogram(base, edges)[0] / len(base)
c = np.histogram(cur, edges)[0] / len(cur)

result = None  # your code here`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]
base = enc.loc[year == '2024', 'total_charge']
cur = enc.loc[year == '2025', 'total_charge']
edges = np.quantile(base, np.linspace(0, 1, 11))
edges[0], edges[-1] = -np.inf, np.inf
b = np.histogram(base, edges)[0] / len(base)
c = np.histogram(cur, edges)[0] / len(cur)

result = float(np.sum((c - b) * np.log(c / b)))`,
        hint: 'NumPy arrays work element by element: `np.sum((c - b) * np.log(c / b))`.',
        explanation: 'About **0.0055**: far below 0.1, so the charge distribution is stable between years. Each baseline bin holds 10%, and the 2025 shares range from about 8.8% to 11.3%.',
      },
      {
        id: 'ml-20-p2', type: 'python', concept: 'psi-categorical',
        prompt: 'Compute the PSI of the **encounter_type mix**, 2025 (current) vs 2024 (baseline), using each category as a bin. Set `result` to the PSI (a float, unrounded).',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['year'] = enc['encounter_date'].str[:4]

result = None  # your code here`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['year'] = enc['encounter_date'].str[:4]
mix = pd.crosstab(enc['year'], enc['encounter_type'], normalize='index')
b, c = mix.loc['2024'], mix.loc['2025']
result = float(((c - b) * np.log(c / b)).sum())`,
        hint: '`pd.crosstab(year, encounter_type, normalize="index")` gives each year\'s shares by type.',
        explanation: 'About **0.0081**. Inpatient and telehealth shares rose a little and outpatient fell, but the mix is stable by the usual 0.1 rule of thumb.',
      },
      {
        id: 'ml-20-p3', type: 'numeric', concept: 'psi',
        prompt: 'A score is split into two bins. Baseline shares: **50% / 50%**. This month: **70% / 30%**. Compute the PSI (to 3 decimals).',
        answer: 0.169, tolerance: 0.001,
        hint: '(0.7 − 0.5) × ln(0.7 / 0.5) + (0.3 − 0.5) × ln(0.3 / 0.5)',
        explanation: '0.2 × ln(1.4) + (−0.2) × ln(0.6) = 0.0673 + 0.1022 = **0.169**: a moderate shift. Both terms are positive: PSI never goes negative, because each term multiplies two numbers with the same sign.',
      },
      {
        id: 'ml-20-p4', type: 'mcq', concept: 'label-delay',
        prompt: 'A 30-day readmission model went live 10 days ago. The VP asks for this week\'s AUC. What is the best answer?',
        choices: [
          'Outcomes for most scored patients are not known yet; for now we track data quality, input drift and the score distribution, and we\'ll report AUC and calibration as 30-day labels mature',
          'Compute AUC now treating patients not yet readmitted as negatives',
          'Report the validation AUC from development as this week\'s AUC',
          'AUC can never be computed in production',
        ],
        answer: 0,
        explanation: 'Label delay means early "negatives" may still be readmitted, so AUC now would be biased. The development AUC is not a production measurement. And AUC can be computed once labels mature.',
      },
      {
        id: 'ml-20-p5', type: 'multi', concept: 'model-risk-management',
        prompt: 'Which are core elements of model risk management as described in SR 11-7? Select all that apply.',
        choices: [
          'Independent validation with effective challenge',
          'A model inventory with owners',
          'Ongoing monitoring and outcomes analysis',
          'A requirement that all bank models be neural networks',
          'Documentation of assumptions and limitations',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Validation, inventory, monitoring and documentation are central. The guidance does not require any particular model type; if anything, complexity increases validation demands.',
      },
    ],
    quiz: [
      {
        id: 'ml-20-q1', type: 'python', concept: 'psi',
        prompt: 'The readmission model trained on 2024 encounters will be deployed at a site that sees **only Emergency and Inpatient** cases. Using the `psi` function in the starter, set `result` to the PSI of `total_charge` for **2025 Emergency + Inpatient encounters** vs **all 2024 encounters** (a float, unrounded).',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]

def psi(base, cur, bins=10, eps=1e-4):
    edges = np.quantile(base, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    b = np.histogram(base, edges)[0] / len(base)
    c = np.histogram(cur, edges)[0] / len(cur)
    b, c = np.clip(b, eps, None), np.clip(c, eps, None)
    return float(np.sum((c - b) * np.log(c / b)))

result = None  # your code here`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]

def psi(base, cur, bins=10, eps=1e-4):
    edges = np.quantile(base, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    b = np.histogram(base, edges)[0] / len(base)
    c = np.histogram(cur, edges)[0] / len(cur)
    b, c = np.clip(b, eps, None), np.clip(c, eps, None)
    return float(np.sum((c - b) * np.log(c / b)))

base = enc.loc[year == '2024', 'total_charge']
cur = enc.loc[(year == '2025') & enc['encounter_type'].isin(['Emergency', 'Inpatient']), 'total_charge']
result = psi(base, cur)`,
        explanation: 'About **0.44**, well above 0.25: a major shift. The new site\'s patients look different from the training population, so the model needs local validation (and maybe recalibration or retraining) before anyone relies on it.',
      },
      {
        id: 'ml-20-q2', type: 'mcq', concept: 'psi-interpretation',
        prompt: 'Monthly monitoring shows a credit model\'s **score PSI = 0.31** versus the development sample. What is the appropriate response?',
        choices: [
          'Treat it as a major shift: investigate which features moved and why (new channel, data pipeline change, economy), check performance as labels arrive, and escalate per the monitoring plan',
          'Ignore it, because PSI above 0.25 is normal',
          'Immediately retrain on this month\'s data without investigating',
          'Delete the model because any PSI above 0 means it is broken',
        ],
        answer: 0,
        explanation: 'Above 0.25 is the conventional "investigate" zone. Retraining blindly could bake a pipeline bug into the model; PSI above 0 is always expected from sampling noise; and the monitoring plan defines escalation.',
      },
      {
        id: 'ml-20-q3', type: 'mcq', concept: 'concept-drift',
        prompt: 'Fraudsters switch tactics: transaction amounts and categories look the same as last year, but the fraud model\'s precision has dropped sharply. What kind of drift is this?',
        choices: [
          'Concept drift: the relationship between inputs and the outcome changed while input distributions stayed similar',
          'Data drift: input distributions changed',
          'Label delay: precision cannot be measured',
          'Prediction drift caused by a new threshold',
        ],
        answer: 0,
        explanation: 'Stable inputs and worse performance is the signature of concept drift, which is why performance monitoring (once labels arrive) is essential alongside input PSI. Precision was measured, so this is not label delay, and no threshold change is mentioned.',
      },
      {
        id: 'ml-20-q4', type: 'multi', concept: 'monitoring-plan',
        prompt: 'Which belong in a monitoring plan for a hospital readmission model? Select all that apply.',
        choices: [
          'Daily data-quality checks (row counts, missing lab values, new diagnosis codes)',
          'Monthly PSI of key features and of the risk score',
          'Calibration and recall at the alert threshold by month, by unit and by patient subgroup, once 30-day labels mature',
          'Alert volume and the share of alerts care managers act on',
          'Nothing, as long as the model passed validation before launch',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Quality, drift, performance by subgroup and workflow uptake are all standard. Passing validation once does not protect against drift, coding changes or process changes.',
      },
      {
        id: 'ml-20-q5', type: 'mcq', concept: 'local-validation',
        prompt: 'A vendor reports AUC 0.83 for its sepsis prediction model. Your hospital wants to switch it on next month. What is the most important step first?',
        choices: [
          'Validate it on your own patients (for example in silent/shadow mode), measuring discrimination, calibration, alert volume and subgroup performance, before clinicians act on it',
          'Switch it on: the vendor\'s AUC proves it works everywhere',
          'Retrain the vendor\'s model on one week of local data',
          'Ask the vendor for a higher AUC',
        ],
        answer: 0,
        explanation: 'Published external validations of sepsis models have found much weaker real-world performance than developers reported. Shadow-mode local validation is the standard safeguard. A week of data is far too little to retrain on, and asking for a different number does not change performance.',
      },
      {
        id: 'ml-20-q6', type: 'python', concept: 'psi',
        prompt: 'Simulate a price update: 2025 charges are **all 50% higher**. Using the starter\'s `psi` function, set `result` to the PSI of `total_charge * 1.5` for 2025 vs the 2024 baseline (a float, unrounded).',
        starter: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]

def psi(base, cur, bins=10, eps=1e-4):
    edges = np.quantile(base, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    b = np.histogram(base, edges)[0] / len(base)
    c = np.histogram(cur, edges)[0] / len(cur)
    b, c = np.clip(b, eps, None), np.clip(c, eps, None)
    return float(np.sum((c - b) * np.log(c / b)))

result = None  # your code here`,
        solution: `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
year = enc['encounter_date'].str[:4]

def psi(base, cur, bins=10, eps=1e-4):
    edges = np.quantile(base, np.linspace(0, 1, bins + 1))
    edges[0], edges[-1] = -np.inf, np.inf
    b = np.histogram(base, edges)[0] / len(base)
    c = np.histogram(cur, edges)[0] / len(cur)
    b, c = np.clip(b, eps, None), np.clip(c, eps, None)
    return float(np.sum((c - b) * np.log(c / b)))

result = psi(enc.loc[year == '2024', 'total_charge'], enc.loc[year == '2025', 'total_charge'] * 1.5)`,
        explanation: 'About **0.128**: "moderate" by the rule of thumb, even though every charge rose by half. PSI on a skewed dollar feature is not very sensitive, so pair it with simple statistics such as the median, which is up 50%.',
      },
      {
        id: 'ml-20-q7', type: 'mcq', concept: 'training-serving-skew',
        prompt: 'In development, "number of prior visits" was computed from a cleaned warehouse table; in production, engineers recompute it from the live EHR feed, which also counts canceled appointments. The model\'s alerts jump by 40% on day one. What is the most likely cause?',
        choices: [
          'Training/serving skew: the production feature is defined differently from the training feature',
          'Concept drift in patient health overnight',
          'The model is overfitting the test set',
          'Label delay',
        ],
        answer: 0,
        explanation: 'A sudden jump at launch, with a known difference in feature logic, points to skew. Concept drift is gradual and about outcomes; overfitting would show in validation; label delay affects measuring performance, not alert volume.',
      },
    ],
    takeaways: [
      'Monitor in layers: data quality, input drift, score drift, performance and calibration by subgroup, and business outcomes.',
      'Label delay means drift metrics are your early warning; concept drift can hurt performance even when inputs look stable.',
      'PSI = Σ (c − b) ln(c / b) over baseline bins; below 0.1 stable, 0.1–0.25 moderate, above 0.25 investigate (conventions, and coarse).',
      'Model risk management (SR 11-7 concepts) and healthcare oversight both demand documentation, independent validation on the local population, ongoing monitoring and clear ownership.',
    ],
    tips: [
      'Version everything (data snapshot, code, model, threshold) and log the model version with every score.',
      'Launch in shadow mode first whenever a model will drive clinical or credit decisions.',
    ],
    reflection: 'Write a five-line monitoring plan for the upgrade model: what you check, how often, the thresholds, and who is alerted.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-21',
    title: 'Time series forecasting: baselines first',
    minutes: 65,
    objectives: [
      'Build a monthly series from event data and split it into train and test by time',
      'Produce naive, seasonal naive, moving-average and mean forecasts as baselines',
      'Fit a simple regression on lagged values and compare it fairly with the baselines',
      'Compute and interpret MAE and MAPE, and know when MAPE misleads',
    ],
    body: `
## Why this lesson

"How many patients will we see next month?", "What will card spend be in Q3?", "How many signups should we plan for?" Forecasting is one of the most common requests an analyst gets, and the most common mistake is reaching for a fancy model before checking whether it beats a **simple baseline**. In many real series, it doesn't.

## From events to a monthly series

\`\`\`pyrun
import pandas as pd
import matplotlib.pyplot as plt

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()                 # encounters per month: GROUP BY month, COUNT(*)

fig, ax = plt.subplots(figsize=(9, 3.2))
ax.plot(y.index.to_timestamp(), y.values, marker='o')
ax.axvline(pd.Timestamp('2025-07-01'), linestyle='--', color='gray')
ax.set_title('Encounters per month (dashed line: start of the test period)')
ax.set_ylabel('Encounters')
ax.set_ylim(bottom=0)
y.tail(6)
\`\`\`

Before modeling, **look**: is there a trend (steady rise or fall)? Seasonality (a repeating pattern, such as winter respiratory peaks in hospitals or December retail spend)? Outliers or level shifts? In our synthetic data the series bounces between about 93 and 144 around a flat level, with no clear trend or seasonality. Real series usually have more structure, and noise like this is still a realistic part of them.

## Split by time, never at random

A random train/test split lets the model learn from **future** months to predict past ones, which is leakage. Always train on the past and test on the future:

- **Train:** January 2024 to June 2025 (18 months). **Test:** July to December 2025 (6 months).
- For cross-validation, use \`TimeSeriesSplit\` (each fold trains on earlier data and tests on the next block), not \`KFold\`.

## Baselines

| Baseline | Forecast for month t | When it is hard to beat |
|---|---|---|
| **Naive** | last month's value, y(t−1) | random-walk-like series (prices, balances) |
| **Seasonal naive** | same month last year, y(t−12) | strong annual seasonality |
| **Moving average (3)** | mean of the last 3 months | noisy series around a stable level |
| **Mean** | mean of the training period | pure noise around a constant |

We evaluate **one step ahead**: each test month is forecast using actual data up to the month before (as you would in a monthly planning cycle). The training mean is a fixed forecast for all six months.

\`\`\`pyrun
import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

f = pd.DataFrame({'actual': y})
f['naive'] = y.shift(1)                                  # last month
f['seasonal_naive'] = y.shift(12)                        # same month last year
f['ma3'] = y.shift(1).rolling(3).mean()                  # average of the previous 3 months
f['train_mean'] = y[:'2025-06'].mean()                   # average of the training period
test = f.loc['2025-07':]

def mae(actual, pred):
    return (actual - pred).abs().mean()

def mape(actual, pred):
    return ((actual - pred).abs() / actual).mean() * 100

pd.DataFrame({m: {'MAE': mae(test['actual'], test[m]), 'MAPE %': mape(test['actual'], test[m])}
              for m in ['naive', 'seasonal_naive', 'ma3', 'train_mean']}).T.round(2)
\`\`\`

\`shift(1)\` is the pandas version of SQL's \`LAG()\` window function, and \`rolling(3).mean()\` is \`AVG() OVER (ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)\`. Shifting **before** rolling makes sure the average uses only months before the one being forecast.

**Metrics:**

- **MAE** (mean absolute error): average miss in the series' own units ("we're off by about 10 encounters a month"). Easy to explain, robust.
- **MAPE** (mean absolute percentage error): average miss as a % of the actual. Unit-free, so you can compare series, but it **explodes when actuals are near zero**, and it penalizes over-forecasts and under-forecasts asymmetrically. Don't use it for counts that can be 0 (rare-disease cases, daily fraud counts).

Here the naive forecast is worst (MAE 15.5) because it chases every random bounce; averaging more history helps, and the flat training mean wins (MAE about 10.2, MAPE about 8%). That is the honest finding for a noisy series with no trend or seasonality.

## A simple regression with lags

The machine-learning version: predict y(t) from y(t−1) and y(t−2) with linear regression, trained only on training months.

\`\`\`pyrun
import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

f = pd.DataFrame({'actual': y, 'lag1': y.shift(1), 'lag2': y.shift(2)})
train = f.loc[:'2025-06'].dropna()          # 16 usable months
test = f.loc['2025-07':]

reg = LinearRegression().fit(train[['lag1', 'lag2']], train['actual'])
pred = reg.predict(test[['lag1', 'lag2']])
print('coefficients:', reg.coef_.round(3), 'intercept:', round(float(reg.intercept_), 1))
print('MAE:', round(float((test['actual'] - pred).abs().mean()), 2))
\`\`\`

MAE about 11.3: better than naive, worse than the plain mean. The coefficients are negative (a busy month "predicts" a quieter one), which is the model fitting noise in 16 points. With more history you would add calendar features (month of year, number of business days, holidays), a trend term, and known drivers (enrolled members, marketing spend), and compare with dedicated methods (exponential smoothing, ARIMA, available in statsmodels). The rule stays the same: **beat the baselines on a time-based test set, or ship the baseline.**

## When seasonal naive shines

Seasonal naive did poorly above because our data has no seasonality. On a seasonal series it is a strong benchmark. A synthetic example (fixed seed):

\`\`\`pyrun
import numpy as np
import pandas as pd

rng = np.random.default_rng(42)
months = pd.period_range('2022-01', '2025-12', freq='M')
season = 20 * np.cos(2 * np.pi * (months.month - 1) / 12)     # winter peak, like respiratory visits
y = pd.Series(200 + season + rng.normal(0, 5, len(months)), index=months)

f = pd.DataFrame({'actual': y, 'naive': y.shift(1), 'seasonal_naive': y.shift(12), 'ma3': y.shift(1).rolling(3).mean()})
test = f.loc['2025-01':]
(test.drop(columns='actual').sub(test['actual'], axis=0).abs().mean()).round(1)
\`\`\`

## Common mistakes

- Random train/test splits or \`KFold\` on time series (leakage from the future).
- Features that would not be known at forecast time (this month's total used to predict this month).
- Reporting only in-sample fit.
- MAPE on series with zeros or tiny values.
- Forecasting a single number without a range. Planners need "between 110 and 140", for example from the spread of past errors.

> **Interview tip:** If asked to forecast something, say: "First I'd plot it and check trend and seasonality, then set up a time-based holdout and compute naive and seasonal-naive baselines. Any model has to beat those on MAE." It shows discipline, and interviewers often follow up with "why not a random split?"

> **On the job:**
> - **Healthcare:** staffing and bed planning from forecasts of ED visits and admissions (strong day-of-week and winter seasonality); revenue-cycle teams forecast monthly collections.
> - **Finance:** forecasts of card spend, deposits, call-center volume and credit losses; stress tests project losses under economic scenarios.
> - **Product:** signups, active users and revenue (MRR) forecasts for planning; anomaly alerts when actuals fall outside the forecast range.

> **AI in practice:** AI assistants often produce forecasting code with \`train_test_split(shuffle=True)\` or rolling windows that include the current month. Check every \`shift\`, \`rolling\` and split for look-ahead before trusting the error numbers.
`,
    resources: [
      { title: 'Forecasting: Principles and Practice (free online textbook by Hyndman and Athanasopoulos)', url: 'https://otexts.com/fpp3/', kind: 'reading' },
      { title: 'scikit-learn: TimeSeriesSplit and cross-validation', url: 'https://scikit-learn.org/stable/modules/cross_validation.html', kind: 'docs' },
      yt('time series forecasting naive baseline MAE MAPE', 'Forecasting baselines and error metrics'),
    ],
    practice: [
      {
        id: 'ml-21-p1', type: 'python', concept: 'naive-forecast',
        prompt: 'Using the monthly encounter series `y`, make a **naive** one-step-ahead forecast (last month\'s value) and set `result` to its **MAE over the test months July–December 2025** (a float, unrounded).',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

result = None  # your code here`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

naive = y.shift(1)
err = (y - naive).loc['2025-07':]
result = float(err.abs().mean())`,
        hint: '`y.shift(1)` is the naive forecast; slice with `.loc["2025-07":]` and average the absolute errors.',
        explanation: '**15.5** encounters per month. The naive forecast repeats each random bounce one month late, so on a noisy series it is the weakest baseline.',
      },
      {
        id: 'ml-21-p2', type: 'python', concept: 'seasonal-naive',
        prompt: 'Make a **seasonal naive** forecast (same month last year) and set `result` to its **MAPE in percent** over July–December 2025 (a float, unrounded; e.g. 9.5 means 9.5%).',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

result = None  # your code here`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

snaive = y.shift(12)
test = pd.DataFrame({'actual': y, 'pred': snaive}).loc['2025-07':]
result = float(((test['actual'] - test['pred']).abs() / test['actual']).mean() * 100)`,
        hint: 'MAPE = mean(|actual − forecast| / actual) × 100.',
        explanation: 'About **9.81%** (MAE 12.0). Better than naive here, but only by luck of the draw: this series has no real seasonality.',
      },
      {
        id: 'ml-21-p3', type: 'python', concept: 'moving-average',
        prompt: 'Make a **3-month moving-average** forecast that uses only the 3 months **before** each month, and set `result` to its **MAE** over July–December 2025 (a float, unrounded).',
        starter: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

result = None  # your code here`,
        solution: `import pandas as pd

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

ma3 = y.shift(1).rolling(3).mean()
result = float((y - ma3).loc['2025-07':].abs().mean())`,
        hint: 'Shift first, then roll: `y.shift(1).rolling(3).mean()`. Rolling without the shift would include the month you are forecasting.',
        explanation: 'About **11.56**. Without the `shift(1)` the window would include the month being forecast (leakage) and the error would look better than it really is.',
      },
      {
        id: 'ml-21-p4', type: 'numeric', concept: 'mape',
        prompt: 'Two months of actuals are **100** and **120**; the forecasts were **110** and **108**. What is the MAPE, in percent?',
        answer: 10, tolerance: 0.01,
        hint: 'Percentage errors: |100 − 110| / 100 and |120 − 108| / 120.',
        explanation: '10/100 = 10% and 12/120 = 10%, so MAPE = **10%**. MAE would be (10 + 12) / 2 = 11 visits.',
      },
      {
        id: 'ml-21-p5', type: 'mcq', concept: 'time-split',
        prompt: 'A colleague forecasts monthly ED visits by shuffling 36 months and using `train_test_split(test_size=0.2)`. The test MAE looks excellent. What is wrong?',
        choices: [
          'The model trains on months after some test months, using the future to predict the past; split by time (or use TimeSeriesSplit) instead',
          'Nothing: shuffling makes the test set more representative',
          'The test size should be 0.5',
          'MAE cannot be used for count data',
        ],
        answer: 0,
        explanation: 'Random splits leak future information (neighboring months, trend), so the error is optimistic. Shuffling does not help, test size is not the issue, and MAE works well for counts.',
      },
    ],
    quiz: [
      {
        id: 'ml-21-q1', type: 'python', concept: 'naive-forecast',
        prompt: 'Finance series: monthly **card spend** = minus the sum of `amount` for non-Deposit transactions, per month (positive dollars). Set `result` to the **MAE of the naive forecast** over July–December 2025 (a float, unrounded).',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].copy()
spend['month'] = pd.to_datetime(spend['txn_date']).dt.to_period('M')

result = None  # your code here`,
        solution: `import pandas as pd

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].copy()
spend['month'] = pd.to_datetime(spend['txn_date']).dt.to_period('M')
y = -spend.groupby('month')['amount'].sum()
result = float((y - y.shift(1)).loc['2025-07':].abs().mean())`,
        explanation: 'About **$4,167** per month (MAPE about 8.3%). On this series the training-period mean again does best (MAE about $3,433).',
      },
      {
        id: 'ml-21-q2', type: 'python', concept: 'lag-regression',
        prompt: 'Fit `LinearRegression` predicting monthly encounters from `lag1` and `lag2`, **training only on months up to June 2025** (drop rows with missing lags). Set `result` to the **MAE on July–December 2025** (a float, unrounded).',
        starter: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

result = None  # your code here`,
        solution: `import pandas as pd
from sklearn.linear_model import LinearRegression

enc = pd.read_csv('encounters.csv')
enc['month'] = pd.to_datetime(enc['encounter_date']).dt.to_period('M')
y = enc.groupby('month').size()

f = pd.DataFrame({'actual': y, 'lag1': y.shift(1), 'lag2': y.shift(2)})
train = f.loc[:'2025-06'].dropna()
test = f.loc['2025-07':]
reg = LinearRegression().fit(train[['lag1', 'lag2']], train['actual'])
result = float((test['actual'] - reg.predict(test[['lag1', 'lag2']])).abs().mean())`,
        explanation: 'About **11.28**: better than naive (15.5) but worse than the training mean (10.17). With 16 training points the regression mostly fits noise.',
      },
      {
        id: 'ml-21-q3', type: 'mcq', concept: 'mape',
        prompt: 'You forecast **daily** confirmed fraud cases for a small bank; many days have 0 or 1 case. Which metric should you avoid as the headline?',
        choices: [
          'MAPE, because dividing by actuals of 0 or 1 makes percentage errors undefined or huge',
          'MAE, because it is in the units of the series',
          'Both MAE and MAPE are equally fine',
          'Any metric, because fraud cannot be forecast',
        ],
        answer: 0,
        explanation: 'MAPE breaks down with zero or tiny actuals. MAE stays interpretable ("off by 0.8 cases a day"). Low counts can still be forecast; you just need suitable metrics (and often weekly aggregation).',
      },
      {
        id: 'ml-21-q4', type: 'mcq', concept: 'time-series-cv',
        prompt: 'Which cross-validation scheme fits a monthly forecasting model?',
        choices: [
          '`TimeSeriesSplit`: each fold trains on earlier months and tests on the following block',
          '`KFold(shuffle=True)`',
          '`StratifiedKFold` on the month number',
          'Leave-one-out on randomly chosen months',
        ],
        answer: 0,
        explanation: 'Only forward-chaining splits respect time order. The others let the model see the future during training.',
      },
      {
        id: 'ml-21-q5', type: 'python', concept: 'forecast-comparison',
        prompt: 'For the **card spend** series (as in the first quiz question), compute the test MAE (July–December 2025) of four forecasts: `naive` (lag 1), `seasonal_naive` (lag 12), `ma3` (mean of the previous 3 months) and `train_mean` (mean of January 2024–June 2025). Set `result` to the **name of the method with the lowest MAE**, as a string.',
        starter: `import pandas as pd

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].copy()
spend['month'] = pd.to_datetime(spend['txn_date']).dt.to_period('M')
y = -spend.groupby('month')['amount'].sum()

result = None  # your code here`,
        solution: `import pandas as pd

tx = pd.read_csv('transactions.csv')
spend = tx[tx['category'] != 'Deposit'].copy()
spend['month'] = pd.to_datetime(spend['txn_date']).dt.to_period('M')
y = -spend.groupby('month')['amount'].sum()

f = pd.DataFrame({
    'naive': y.shift(1),
    'seasonal_naive': y.shift(12),
    'ma3': y.shift(1).rolling(3).mean(),
    'train_mean': y[:'2025-06'].mean(),
}, index=y.index)
errors = f.sub(y, axis=0).abs().loc['2025-07':].mean()
result = errors.idxmin()`,
        explanation: '**train_mean** (MAE about $3,433, vs $3,981 for ma3, $4,167 for naive and $7,422 for seasonal naive). Seasonal naive is worst because there is no seasonality: it copies last year\'s random bumps.',
      },
      {
        id: 'ml-21-q6', type: 'mcq', concept: 'baselines',
        prompt: 'On the encounter series, a flat training-period mean beats the naive forecast, the moving average and a lag regression. What should you tell the operations manager?',
        choices: [
          'Monthly volume has been stable with random variation; plan around the average (about 124 a month) with a range based on past errors, and re-check monthly for trend or seasonality',
          'Forecasting is impossible for this series',
          'We should build a deep learning model, since simple models lost',
          'Use the naive forecast because it reacts fastest',
        ],
        answer: 0,
        explanation: 'When the mean wins, the useful message is "stable level plus noise", with a range. The series is forecastable (MAPE about 8%); more complex models fit noise; and reacting fast to noise is exactly why naive did worst.',
      },
      {
        id: 'ml-21-q7', type: 'multi', concept: 'forecast-leakage',
        prompt: 'You forecast **next month\'s** hospital admissions at the start of each month. Which features are legitimately available at forecast time? Select all that apply.',
        choices: [
          'Admissions in each of the previous 12 months',
          'The number of business days and holidays next month',
          'Next month\'s actual ED visits',
          'Current enrolled-member count from the health plan',
        ],
        answers: [0, 1, 3],
        explanation: 'Past values, the calendar and currently known drivers are available. Next month\'s ED visits are not known yet: using them is look-ahead leakage that would make the backtest look great and fail in production.',
      },
    ],
    takeaways: [
      'Split by time (train on the past, test on the future); use TimeSeriesSplit, never shuffled folds.',
      'Always compute naive, seasonal-naive, moving-average and mean baselines; a model must beat them on a time-based holdout.',
      'shift() is LAG and rolling() is a window function: shift before rolling so a forecast never sees its own month.',
      'MAE is in the series\' units and easy to explain; MAPE is unit-free but breaks with zeros and small values.',
    ],
    tips: [
      'Report forecasts as a range (for example plus or minus the typical past error), not a single number.',
      'Plot the series before modeling: trend, seasonality and level shifts decide which baseline to beat.',
    ],
    reflection: 'Explain to a clinic manager why you recommend planning around the average monthly volume instead of last month\'s number, and what would make you change your recommendation.',
  },
  // ------------------------------------------------------------------
  {
    id: 'ml-22',
    title: 'Communicating model results: executives, clinicians and model cards',
    minutes: 55,
    objectives: [
      'Translate model metrics into decisions: lift, capacity, and "out of 100 flagged" statements',
      'Check and explain calibration so a score can be read as a probability',
      'Write an executive summary and a clinician-facing explanation of the same model',
      'Write a model card with intended use, data, metrics by subgroup, limitations and monitoring',
    ],
    body: `
## Why this lesson

A model nobody understands does not get used, and a model that is over-trusted does harm. The last step of every project in this module is communication: an executive needs to know whether to fund and deploy it; a clinician or analyst needs to know how to read a score for one person; a validator or regulator needs the documentation. Same model, three audiences.

## Translate metrics into decisions

"AUC 0.70" means little to a VP. Turn scores into the decision the business actually makes: **who gets the action, given limited capacity?** A decile (lift) table does this. We use the module's out-of-fold upgrade scores and rank users from lowest to highest score.

\`\`\`pyrun
${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)   # 0 = lowest scores, 9 = highest
base_rate = df['upgraded'].mean()
table = df.groupby('decile').agg(users=('upgraded', 'size'), upgraders=('upgraded', 'sum'),
                                 actual_rate=('upgraded', 'mean'), mean_score=('score', 'mean'))
table['lift'] = table['actual_rate'] / base_rate
table['cum_share_of_upgraders_from_top'] = table['upgraders'][::-1].cumsum()[::-1] / table['upgraders'].sum()
table.round(3)
\`\`\`

How to say it:

- **Lift:** "The top 10% of users by score upgrade at about 33%, 1.7 times the overall 20%."
- **Capacity:** "If the sales team can contact 450 users a month (the top three deciles), they reach about half of all future upgraders, versus 30% by contacting users at random."
- **Natural frequencies:** "Out of every 100 users we flag, about 34 will upgrade." People understand counts better than percentages of percentages.
- **Money:** combine with the cost of the action and the value of a conversion, as in the threshold lessons, to show the expected benefit per month.

## Calibration: can the score be read as a probability?

Clinicians and credit officers often read a score as "this patient has a 46% risk". That is only fair if the model is **calibrated**: among people scored around 46%, about 46% have the outcome. Check it on held-out data:

\`\`\`pyrun
${PREP}
${FAIR}

df['quintile'] = pd.qcut(df['score'].rank(method='first'), 5, labels=False)
calib = df.groupby('quintile').agg(mean_predicted=('score', 'mean'), actual_rate=('upgraded', 'mean'), users=('upgraded', 'size'))
calib.round(3)
\`\`\`

Only the middle fifth is close. The model is over-confident at the bottom (about 10% predicted vs 5% actual) and at the top (about 39% vs 34%; in the top decile, 46% vs 33%), and under-confident in the fourth fifth (about 21% vs 32%). The real pattern is the curve you met in ml-16 (the first sessions matter most), which a plain logistic regression on raw counts flattens. Two good responses: **recalibrate** (scikit-learn's \`CalibratedClassifierCV\`), or communicate **risk groups** ("high / medium / low, with observed rates") instead of raw percentages. In a clinical setting, showing an uncalibrated "46%" next to a patient's name invites wrong decisions.

## Two audiences, one model

**Executive summary** (one page, conclusion first):

1. **Recommendation:** "Pilot the upgrade model for the free-month offer on the top 30% of new users for one quarter, as an A/B test against random selection."
2. **Why:** "Targeting reaches about half of future upgraders with 30% of the offers; random selection would reach 30%."
3. **Risks and limits:** "It favors Web users (offer rate 32% vs 14% on Android); we will monitor and decide on fairness adjustments before scaling. It predicts who upgrades, not who upgrades *because* of the offer; the A/B test measures that."
4. **Ask:** the decision and resources you need.

**Clinician-facing explanation** (for a readmission risk score, say):

- What the score predicts, for whom, and over what time window ("risk of readmission within 30 days, for adult inpatients at discharge").
- How to read it ("High risk: about 3 in 10 patients in this group were readmitted, versus 1 in 10 overall").
- The top contributing factors for this patient (ml-18), and what the model does **not** know (social support, the clinician's own assessment, data from other hospitals).
- That it supports, not replaces, clinical judgment, and how to report a score that looks wrong.

## Model cards

A **model card** (proposed by Mitchell and colleagues in 2019, now common practice and expected by many governance committees) is a short, standard document that travels with the model. A practical template:

| Section | What to write |
|---|---|
| **Model details** | name, version, owner, date, model type, training data window |
| **Intended use** | the decision it supports, the users, the population; and **out-of-scope uses** |
| **Data** | sources, time period, label definition, known gaps and quality issues |
| **Performance** | metrics on held-out data (AUC, precision and recall at the operating threshold, calibration), with intervals |
| **Subgroup performance** | the same metrics by relevant groups, with counts (ml-19) |
| **Explainability** | global drivers and how local reasons are produced (ml-18) |
| **Limitations and risks** | where it is weak, assumptions, what could go wrong, who could be harmed |
| **Monitoring** | drift and performance checks, thresholds, owner, retraining and rollback plan (ml-20) |

Many teams pair it with a **datasheet** for the dataset (Gebru and colleagues): how the data were collected, by whom, and for what. In banks, the equivalent documentation is part of the model risk process; in health systems, AI governance committees often ask for something similar.

\`\`\`pyrun
${PREP}
${FAIR}
from sklearn.metrics import roc_auc_score, precision_score, recall_score

card = {
    'model': 'Upgrade propensity v1 (logistic regression)',
    'intended_use': 'Rank new users after 30 days for a free-month Pro offer; not for pricing or account decisions',
    'data': '1,500 users who signed up in 2025; features = first-30-day activity, device, acquisition channel',
    'label': 'upgraded to a paid plan at any time in the observation window',
    'auc_out_of_fold': round(roc_auc_score(df['upgraded'], df['score']), 3),
    'threshold': 0.25,
    'precision_at_threshold': round(precision_score(df['upgraded'], df['flag']), 3),
    'recall_at_threshold': round(recall_score(df['upgraded'], df['flag']), 3),
    'tpr_by_device': df[df['upgraded'] == 1].groupby('device')['flag'].mean().round(3).to_dict(),
    'limitations': ['predicts upgrade, not the causal effect of the offer',
                    'over-confident in the top score decile; use risk groups or recalibrate',
                    'synthetic training data, one signup year; no seasonality check possible'],
    'monitoring': 'monthly score PSI and selection rate by device; quarterly AUC and calibration once labels mature',
}
for k, v in card.items():
    print(f'{k:24s}: {v}')
\`\`\`

## Writing limitations well

Good limitations are **specific and actionable**: "Trained on 2025 signups only; behavior of users acquired through the new partner channel is unknown. Monitor that segment separately for the first quarter." Weak ones are generic ("the model may not be perfect"). Name who could be harmed and how, what the model must not be used for, and what would trigger a review.

## Common mistakes

- Leading with methodology instead of the recommendation.
- Reporting AUC to executives without translating it into reach, cost and benefit.
- Showing raw probabilities that are not calibrated.
- Hiding subgroup gaps or limitations to get approval; they surface later, with less trust.
- Confusing "the model predicts X" with "acting on the model causes X". Propose an experiment.

> **Interview tip:** A favorite question: "Explain your model to a non-technical stakeholder." Use the structure: what decision it supports, how well it does in their terms (lift, "out of 100 flagged"), the main drivers, the limitations, and what you recommend next. Then offer the model card.

> **On the job:**
> - **Healthcare:** clinical leaders expect calibration plots, performance by subgroup, workflow impact (alerts per nurse per shift) and a plain-language summary; many health systems require documentation before go-live.
> - **Finance:** model documentation for validation and governance committees, plus business summaries showing approval rates, expected losses and fair-lending results.
> - **Product:** a one-page memo with the decile table, the experiment plan and the decision needed.

> **AI in practice:** AI assistants are good at turning your notes into a first draft of an executive summary or model card. Verify every number against your own outputs, and make sure the limitations are yours, not generic filler.
`,
    resources: [
      { title: 'Model Cards for Model Reporting (Mitchell et al., 2019, arXiv)', url: 'https://arxiv.org/abs/1810.03993', kind: 'reading' },
      { title: 'scikit-learn: Probability calibration', url: 'https://scikit-learn.org/stable/modules/calibration.html', kind: 'docs' },
      yt('how to explain machine learning model results to executives', 'Explaining model results to stakeholders'),
    ],
    practice: [
      {
        id: 'ml-22-p1', type: 'python', concept: 'lift',
        prompt: 'Using the deciles in the starter (9 = highest scores), set `result` to the **lift of the top decile**: its actual upgrade rate divided by the overall upgrade rate (a float, unrounded).',
        starter: `${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)
result = None  # your code here`,
        solution: `${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)
result = df.loc[df['decile'] == 9, 'upgraded'].mean() / df['upgraded'].mean()`,
        hint: 'Rate in the top decile: `df.loc[df["decile"] == 9, "upgraded"].mean()`.',
        explanation: 'About **1.69**: users in the top 10% upgrade at about 33% versus about 20% overall. "1.7 times as likely" is a sentence an executive can use.',
      },
      {
        id: 'ml-22-p2', type: 'python', concept: 'capacity',
        prompt: 'The sales team can contact the **top three deciles** (7, 8 and 9). Set `result` to the **share of all upgraders** that fall in those deciles (a float between 0 and 1, unrounded).',
        starter: `${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)
result = None  # your code here`,
        solution: `${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)
top = df['decile'] >= 7
result = df.loc[top, 'upgraded'].sum() / df['upgraded'].sum()`,
        hint: 'Sum `upgraded` in the top deciles and divide by the total number of upgraders.',
        explanation: 'About **0.52** (154 of 295 upgraders) with 30% of the outreach. Random contact would reach about 30%. That comparison is the business case.',
      },
      {
        id: 'ml-22-p3', type: 'numeric', concept: 'natural-frequencies',
        prompt: 'A readmission model flags **200 patients a month** at a threshold where precision is **0.30**. How many of the flagged patients each month would you expect to actually be readmitted?',
        answer: 60, tolerance: 0,
        explanation: '200 × 0.30 = **60**. "About 60 of the 200 flagged patients each month (3 in 10) would be readmitted without intervention" is far clearer for a care team than "precision 0.30".',
      },
      {
        id: 'ml-22-p4', type: 'mcq', concept: 'executive-summary',
        prompt: 'Which opening sentence is best for an executive summary of the upgrade model?',
        choices: [
          '"Recommendation: pilot targeted free-month offers on the top 30% of new users as an A/B test; this reaches about half of future upgraders with 30% of the offers."',
          '"We trained a logistic regression with standardized features and one-hot encoding, achieving an out-of-fold ROC AUC of 0.702."',
          '"Machine learning is transforming the subscription industry."',
          '"The data came from three tables joined on user_id."',
        ],
        answer: 0,
        explanation: 'Lead with the decision and its value in business terms. Methods and data details belong in an appendix or the model card; a generic industry statement says nothing.',
      },
      {
        id: 'ml-22-p5', type: 'multi', concept: 'model-card',
        prompt: 'Which belong in a model card? Select all that apply.',
        choices: [
          'Intended use and out-of-scope uses',
          'Performance by relevant subgroups, with counts',
          'Specific limitations and known risks',
          'Monitoring plan and owner',
          'Only the best metric from the best of 20 random seeds',
        ],
        answers: [0, 1, 2, 3],
        explanation: 'Intended use, subgroup performance, limitations and monitoring are core sections. Cherry-picking the best seed misrepresents performance; report held-out results honestly, with uncertainty.',
      },
    ],
    quiz: [
      {
        id: 'ml-22-q1', type: 'python', concept: 'calibration',
        prompt: 'Build a calibration table: split users into **score quintiles** with `pd.qcut(df["score"].rank(method="first"), 5, labels=False)`, and set `result` to a DataFrame **indexed by quintile** with two columns in this order: **mean predicted score** and **actual upgrade rate** (unrounded).',
        starter: `${PREP}
${FAIR}

result = None  # your code here`,
        solution: `${PREP}
${FAIR}

df['quintile'] = pd.qcut(df['score'].rank(method='first'), 5, labels=False)
result = df.groupby('quintile').agg(mean_predicted=('score', 'mean'), actual_rate=('upgraded', 'mean'))`,
        explanation: 'Only the middle quintile is close (0.156 predicted vs 0.167 actual). The bottom (0.100 vs 0.053) and top (0.387 vs 0.337) are over-confident and the fourth quintile is under-confident (0.213 vs 0.317). Present risk groups with observed rates, or improve the features (for example log sessions) and recalibrate before showing scores as probabilities.',
      },
      {
        id: 'ml-22-q2', type: 'python', concept: 'calibration',
        prompt: 'In the **top decile** (decile 9 from `pd.qcut(df["score"].rank(method="first"), 10, labels=False)`), set `result` to **mean predicted score minus actual upgrade rate** (a float, unrounded).',
        starter: `${PREP}
${FAIR}

result = None  # your code here`,
        solution: `${PREP}
${FAIR}

df['decile'] = pd.qcut(df['score'].rank(method='first'), 10, labels=False)
top = df[df['decile'] == 9]
result = top['score'].mean() - top['upgraded'].mean()`,
        explanation: 'About **+0.13** (about 46% predicted vs 33% actual): the model is over-confident for its highest scores. Telling a stakeholder "these users have a 46% chance" would overstate it.',
      },
      {
        id: 'ml-22-q3', type: 'mcq', concept: 'clinician-communication',
        prompt: 'Which is the best way to explain a "high risk" flag to a nurse care manager?',
        choices: [
          '"Patients flagged high risk were readmitted about 3 times in 10 in our validation, versus 1 in 10 overall. Top factors for this patient: two admissions in the last 6 months and a heart-failure diagnosis. Use it alongside your own assessment."',
          '"The model\'s AUC is 0.74 and its log loss is 0.31."',
          '"This patient will be readmitted."',
          '"The algorithm is proprietary, so no further detail is available."',
        ],
        answer: 0,
        explanation: 'Natural frequencies, patient-specific factors and the role of clinical judgment make the flag usable. Technical metrics do not help at the bedside; "will be readmitted" overstates certainty; and refusing any explanation undermines trust and safe use.',
      },
      {
        id: 'ml-22-q4', type: 'mcq', concept: 'limitations',
        prompt: 'Which is the most useful limitation statement for a model card?',
        choices: [
          '"Trained on 2024–2025 encounters from three hospitals; not validated for pediatric patients or the new rural clinic. Recall is lower for patients with Self-pay coverage (0.41 vs 0.55, n = 38 positives). Review if monthly score PSI exceeds 0.2."',
          '"Like all models, this model may have limitations."',
          '"No limitations were found."',
          '"Results may vary."',
        ],
        answer: 0,
        explanation: 'A good limitation names the scope, the populations not covered, measured weaknesses with sample sizes, and a trigger for review. The others are generic or implausible.',
      },
      {
        id: 'ml-22-q5', type: 'python', concept: 'model-card-metrics',
        prompt: 'For the model card, set `result` to a **dict** with two keys: `"precision"` and `"recall"` of the flags at threshold 0.25 (out-of-fold, all users), each **rounded to 3 decimals**.',
        starter: `${PREP}
${FAIR}
from sklearn.metrics import precision_score, recall_score

result = None  # your code here`,
        solution: `${PREP}
${FAIR}
from sklearn.metrics import precision_score, recall_score

result = {'precision': round(float(precision_score(df['upgraded'], df['flag'])), 3),
          'recall': round(float(recall_score(df['upgraded'], df['flag'])), 3)}`,
        explanation: 'Precision ≈ **0.337** and recall ≈ **0.383**: "a third of the users we flag upgrade, and we catch about 38% of all upgraders". Put these next to the subgroup TPRs from ml-19.',
      },
      {
        id: 'ml-22-q6', type: 'mcq', concept: 'prediction-vs-causation',
        prompt: 'The CFO asks: "If we send the offer to the top-scored users, how many extra upgrades will we get?" What is the most accurate answer?',
        choices: [
          'The model predicts who is likely to upgrade anyway, not who upgrades because of the offer; to measure extra upgrades we should run an A/B test (top-scored users randomly split into offer and no-offer)',
          'All upgraders in the top deciles count as extra upgrades caused by the offer',
          'The AUC of 0.70 means 70% of offers will create an upgrade',
          'It cannot be measured',
        ],
        answer: 0,
        explanation: 'Propensity is not uplift: many high scorers would upgrade without the offer. A randomized test (from the experiments lessons) measures the incremental effect. AUC is not a conversion rate, and the effect is measurable.',
      },
      {
        id: 'ml-22-q7', type: 'multi', concept: 'executive-summary',
        prompt: 'Which belong in a one-page executive summary for deploying a model? Select all that apply.',
        choices: [
          'The recommendation and the decision needed',
          'Expected impact in business terms (reach, cost, benefit), with a range',
          'Key risks, including fairness findings, and how they will be monitored',
          'The full hyperparameter grid that was searched',
        ],
        answers: [0, 1, 2],
        explanation: 'Decision, impact and risks belong up front. The hyperparameter grid belongs in the technical documentation or model card appendix.',
      },
    ],
    takeaways: [
      'Translate metrics into the decision: lift by decile, reach at the team\'s capacity, and "out of 100 flagged" statements.',
      'Check calibration on held-out data before presenting scores as probabilities; otherwise recalibrate or use risk groups with observed rates.',
      'Executives need the recommendation, impact, risks and ask; clinicians need how to read the score, patient-specific factors and its limits.',
      'A model card documents intended use, data, performance by subgroup, explainability, specific limitations and monitoring, and travels with the model.',
    ],
    tips: [
      'Write the executive summary before the slides: if you cannot state the recommendation in two sentences, the analysis is not finished.',
      'Keep a model card template in your portfolio projects; interviewers notice it.',
    ],
    reflection: 'Write the three-sentence version of the upgrade model\'s results for a VP of Growth, including one limitation and the next step you recommend.',
  },
];
