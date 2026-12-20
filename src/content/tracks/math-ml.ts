import type { Lesson } from '../../types';

const yt = (q: string, title: string) => ({ title: `Video search: ${title}`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, kind: 'video' as const });
const khan = (q: string, title: string) => ({ title: `Khan Academy: ${title}`, url: `https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(q)}`, kind: 'practice' as const, note: 'Search results: pick the matching lesson' });
const mlcc = { title: "Google's Machine Learning Crash Course (free)", url: 'https://developers.google.com/machine-learning/crash-course', kind: 'practice' as const };
const npDocs = { title: 'NumPy: absolute basics for beginners (official)', url: 'https://numpy.org/doc/stable/user/absolute_beginners.html', kind: 'docs' as const };

/**
 * Patient feature table used throughout the track: one row per patient (500 rows).
 * Columns: patient_id, age (in 2025), visits, ed_visits, inpatient_days, total_charges ($, 2024–2025).
 */
const FEAT = `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
pat['age'] = 2025 - pat['birth_date'].str[:4].astype(int)
util = (enc.assign(ed=enc['encounter_type'].eq('Emergency'))
           .groupby('patient_id')
           .agg(visits=('encounter_id', 'size'), ed_visits=('ed', 'sum'),
                inpatient_days=('length_of_stay', 'sum'), total_charges=('total_charge', 'sum'))
           .reset_index())
pf = pat[['patient_id', 'age']].merge(util, on='patient_id')   # 500 patients × 6 columns`;

export const mathLinAlgLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'math-1',
    title: 'Vectors, dot products and distance',
    minutes: 30,
    objectives: [
      'Treat each row of a dataset (a patient, a customer, a user) as a vector of features',
      'Compute dot products, vector lengths, Euclidean distance and cosine similarity with NumPy',
      'Explain why unscaled features wreck distance-based methods such as k-NN and k-means, and fix it by standardizing',
      'Describe what an embedding is and why cosine similarity is used to compare embeddings',
    ],
    body: `
## Why this track exists

Machine learning is mostly three ideas from math you have already seen: **vectors and matrices** (how data and models are stored), **derivatives** (how models improve themselves), and **likelihood** (what "best fit" means). This short review (six lessons, about 3 hours) gives you the intuition and the NumPy to go with it, so the ML track reads as "oh, that again" instead of magic.

An honest note on interviews: **product and analyst DS interviews rarely ask you to differentiate or multiply matrices by hand.** They do ask you to *explain* things built on them: why we scale features, what PCA does, how gradient descent works, what maximum likelihood means. That is the level this track aims at.

## A row is a vector

In the SQL and pandas tracks a patient was a row. To an ML algorithm, that row is a **vector**: an ordered list of numbers, one per feature. We'll use one patient feature table for the whole track (built from \`patients\` and \`encounters\`):

| feature | meaning |
|---|---|
| \`age\` | age in 2025 |
| \`visits\` | encounters in 2024–2025 |
| \`ed_visits\` | Emergency encounters |
| \`inpatient_days\` | total length of stay |
| \`total_charges\` | total billed $ |

Patient 1 is the vector \`[76, 12, 3, 0, 37520.53]\`: a point in 5-dimensional space. You can't draw 5 dimensions, but every rule that works for arrows on paper (length, angle, distance) works the same way in 5 or 5,000 dimensions.

\`\`\`pyrun
${FEAT}

pf.head()
\`\`\`

## Vector arithmetic in NumPy

NumPy arrays do math **element by element**, with no loops:

\`\`\`pyrun
import numpy as np

a = np.array([76, 12, 37520.53])   # patient 1: age, visits, total charges ($)
b = np.array([54, 5, 23119.29])    # patient 2

print('a - b        =', a - b)            # element-wise difference
print('2 * a        =', 2 * a)            # scaling stretches the arrow
print('a · b        =', a @ b)            # dot product: sum of element-wise products
print('same thing   =', (a * b).sum())
print('length of a  =', np.linalg.norm(a))  # √(a · a)
\`\`\`

**The dot product** \`a · b = a₁b₁ + a₂b₂ + … + aₙbₙ\` is the most important operation in ML:

- **A linear model's prediction is a dot product.** If weights are \`w = [w_age, w_visits, w_charges]\`, the prediction for patient 1 is \`a · w\`. Logistic regression, linear regression and every layer of a neural network start with exactly this.
- **Geometrically**, \`a · b = |a| |b| cos θ\`, where θ is the angle between the arrows. Positive: they point roughly the same way. Zero: perpendicular (unrelated). Negative: opposite.
- **Length** (the "norm") is \`|a| = √(a · a)\`: Pythagoras in n dimensions.

\`\`\`pyrun
import numpy as np
import matplotlib.pyplot as plt

u = np.array([3, 1])
v = np.array([1, 2])
cos = (u @ v) / (np.linalg.norm(u) * np.linalg.norm(v))

fig, ax = plt.subplots(figsize=(4, 4))
for vec, name in [(u, 'u'), (v, 'v')]:
    ax.annotate('', xy=vec, xytext=(0, 0), arrowprops=dict(arrowstyle='->', lw=2))
    ax.text(vec[0] + 0.05, vec[1] + 0.05, name, fontsize=13)
ax.plot([u[0], v[0]], [u[1], v[1]], ls='--', color='gray')   # the gap = u - v: Euclidean distance
ax.set_xlim(0, 3.5); ax.set_ylim(0, 3.5); ax.set_aspect('equal'); ax.grid(alpha=0.3)
ax.set_title(f'cos θ = {cos:.2f}, angle = {np.degrees(np.arccos(cos)):.0f}°, distance = {np.linalg.norm(u - v):.2f}')
plt.show()
\`\`\`

## Two ways to say "similar"

| | formula | asks | range |
|---|---|---|---|
| **Euclidean distance** | \`‖a − b‖ = √Σ(aᵢ − bᵢ)²\` | how far apart are the points? | 0 to ∞ (0 = identical) |
| **Cosine similarity** | \`a · b / (‖a‖ ‖b‖)\` | do the arrows point the same way? | −1 to 1 (1 = same direction) |

The difference matters when **size** and **mix** are different things. A user with 4 sessions and 2 projects and a power user with 40 sessions and 20 projects have the same *mix* of activity (cosine = 1) but are far apart in Euclidean distance. Use **Euclidean** when magnitude matters (patients with similar utilization), **cosine** when proportions or direction matter (spending mix, text, embeddings). (Manhattan distance, \`Σ|aᵢ − bᵢ|\`, is a third option you'll see in scikit-learn's \`metric=\` arguments.)

## Why scaling matters: a worked example

Find the patient most similar to patient 1 using age, visits and total charges:

\`\`\`pyrun
${FEAT}

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]

# Raw features
d_raw = np.sqrt(((X - X.loc[1]) ** 2).sum(axis=1)).drop(1)
print('Raw nearest:', d_raw.idxmin(), round(d_raw.min(), 1))

# Standardized features: z = (x - mean) / std, so every column has mean 0 and std 1
Z = (X - X.mean()) / X.std()
d_z = np.sqrt(((Z - Z.loc[1]) ** 2).sum(axis=1)).drop(1)
print('Scaled nearest:', d_z.idxmin(), round(d_z.min(), 3))

X.loc[[1, d_raw.idxmin(), d_z.idxmin()]]
\`\`\`

The raw "nearest neighbor" (patient 19) matches on charges but can be decades apart in age: the distance is measured in **dollars**, because a $1 difference counts as much as a 1-year difference and dollars come in the tens of thousands. After standardizing, a 1-SD difference in age counts the same as a 1-SD difference in charges, and the neighbor (patient 259) is close on all three features. Look at where the squared distance comes from:

\`\`\`pyrun
${FEAT}
import matplotlib.pyplot as plt

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
Z = (X - X.mean()) / X.std()

raw_share = (X.loc[1] - X.loc[2]) ** 2 / ((X.loc[1] - X.loc[2]) ** 2).sum()
z_share = (Z.loc[1] - Z.loc[2]) ** 2 / ((Z.loc[1] - Z.loc[2]) ** 2).sum()

fig, axes = plt.subplots(1, 2, figsize=(8, 3), sharey=True)
axes[0].bar(raw_share.index, raw_share.values); axes[0].set_title('Raw: share of squared distance')
axes[1].bar(z_share.index, z_share.values); axes[1].set_title('Standardized')
axes[0].set_ylabel('share (patient 1 vs patient 2)')
pd.DataFrame({'raw': raw_share, 'standardized': z_share}).round(4)
\`\`\`

**k-nearest neighbors** (predict from the k most similar rows) and **k-means** (group rows around centers) are built entirely on distances, so they inherit this problem. So do PCA (math-3), support vector machines, and regularized regression (the penalty treats all coefficients alike). **Tree-based models** (decision trees, random forests, gradient boosting) split one feature at a time and don't care about scale. In the ML track you'll use scikit-learn's \`StandardScaler\` inside a pipeline; it uses the population SD (ddof = 0) while pandas \`.std()\` uses ddof = 1, a difference too small to change any ranking.

> **On the job:** Care-management teams look for "patients like this one" to suggest interventions (healthcare); banks build look-alike audiences from their best customers (finance); product teams recommend content from similar users (product). Every one of these is a distance computation, and every one goes wrong if a dollar column dominates.

## Embeddings: a preview

An **embedding** is a vector that a model learns to represent something that isn't naturally numeric: a word, a sentence, a product, a diagnosis code, a user. A text-embedding model might turn "chest pain on exertion" and "angina symptoms" into two 768-dimensional vectors that point in nearly the same direction, and "billing address change" into one that points elsewhere. Similarity is then just **cosine similarity**:

\`\`\`pyrun
import numpy as np

# Toy 4-dimensional "embeddings" (made-up numbers; real ones have hundreds of dimensions)
emb = {
    'chest pain on exertion': np.array([0.9, 0.1, 0.4, 0.0]),
    'angina symptoms':        np.array([0.8, 0.2, 0.5, 0.1]),
    'billing address change': np.array([0.0, 0.9, 0.1, 0.7]),
}
q = emb['chest pain on exertion']
for text, v in emb.items():
    print(f"{text:24s} cosine = {q @ v / (np.linalg.norm(q) * np.linalg.norm(v)):.3f}")
\`\`\`

> **AI in practice:** Semantic search and retrieval-augmented generation (RAG) systems embed your documents, embed the question, and return the documents with the highest cosine similarity. When an AI assistant writes k-NN or clustering code for you, check two things it often skips: **are the features standardized**, and **are ID columns (patient_id, customer_id) excluded** from the feature matrix?

## Common mistakes

- **Not scaling** before k-NN, k-means or PCA (the dollar column wins).
- **Including IDs or codes as numbers**: patient 499 is not "more" than patient 12; one-hot encode categories instead.
- **Computing scaling statistics on all the data** before a train/test split: fit the scaler on training data only (the ML track covers this leakage).
- **Cosine similarity of a zero vector** is undefined (division by zero): a customer with no spend has no direction.

> **Interview tip:** "Why do you need to scale features for k-NN but not for a random forest?" is a common screening question. Answer with the mechanism: k-NN compares rows by distance, and distance adds up squared differences in each feature's units, so the feature with the biggest units dominates; trees compare one feature at a time against a threshold, so units cancel out.
`,
    resources: [
      yt('3blue1brown vectors essence of linear algebra', 'Vectors, what even are they? (Essence of linear algebra)'),
      khan('dot product vectors', 'vectors and dot products'),
      npDocs,
    ],
    practice: [
      {
        id: 'math-1-p1', type: 'python', concept: 'distance-functions',
        prompt: 'Write two functions that take NumPy arrays: `euclidean(a, b)` returns the Euclidean distance, and `cosine_sim(a, b)` returns the cosine similarity. (Graded by calling them on several small vectors.)',
        starter: `import numpy as np

def euclidean(a, b):
    return None  # your code here

def cosine_sim(a, b):
    return None  # your code here
`,
        solution: `import numpy as np

def euclidean(a, b):
    return np.sqrt(((a - b) ** 2).sum())    # or np.linalg.norm(a - b)

def cosine_sim(a, b):
    return (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))`,
        resultVar: '',
        check: `import numpy as np
assert euclidean(np.array([0, 0]), np.array([3, 4])) is not None, "euclidean returned None: replace the placeholder."
assert abs(euclidean(np.array([0, 0]), np.array([3, 4])) - 5) < 1e-9, "euclidean([0, 0], [3, 4]) should be 5 (a 3-4-5 triangle)."
assert abs(euclidean(np.array([1.0, 2, 3]), np.array([1.0, 2, 3]))) < 1e-9, "The distance from a vector to itself should be 0."
assert abs(euclidean(np.array([1, 1, 1, 1]), np.array([0, 0, 0, 0])) - 2) < 1e-9, "euclidean([1,1,1,1], [0,0,0,0]) should be 2."
assert cosine_sim(np.array([1, 0]), np.array([0, 1])) is not None, "cosine_sim returned None: replace the placeholder."
assert abs(cosine_sim(np.array([1, 0]), np.array([0, 1]))) < 1e-9, "Perpendicular vectors have cosine similarity 0."
assert abs(cosine_sim(np.array([1, 2]), np.array([10, 20])) - 1) < 1e-9, "Vectors pointing the same way have cosine similarity 1, whatever their lengths."
assert abs(cosine_sim(np.array([1, 1]), np.array([-1, -1])) + 1) < 1e-9, "Opposite vectors have cosine similarity -1."`,
        hint: 'Distance: square the element-wise differences, sum, take the square root. Cosine: dot product (`a @ b`) divided by the product of the two lengths (`np.linalg.norm`).',
        explanation: 'Both are one-liners with NumPy because arithmetic is element-wise: `np.linalg.norm(a - b)` and `a @ b / (np.linalg.norm(a) * np.linalg.norm(b))`. scikit-learn has the same in `sklearn.metrics.pairwise` (`euclidean_distances`, `cosine_similarity`), which work on whole matrices at once.',
      },
      {
        id: 'math-1-p2', type: 'python', concept: 'nearest-neighbor',
        prompt: 'Using the **raw** features `age`, `visits` and `total_charges`, find the patient closest to **patient 1** by Euclidean distance (excluding patient 1 itself). Store that patient\'s `patient_id` in `result` (an integer).',
        starter: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
result = None  # your code here
`,
        solution: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
d = np.sqrt(((X - X.loc[1]) ** 2).sum(axis=1)).drop(1)
result = int(d.idxmin())`,
        hint: '`X - X.loc[1]` subtracts patient 1\'s row from every row (broadcasting). Square, `.sum(axis=1)`, square root, then `.drop(1)` and `.idxmin()`.',
        explanation: 'Patient **19**. Subtracting a row from the whole frame lines up by column name, so one expression gives all 500 distances. Compare the two patients: their charges are close, but nothing else needs to be, because charges (in the tens of thousands) swamp age and visits.',
      },
      {
        id: 'math-1-p3', type: 'python', concept: 'feature-scaling',
        prompt: 'Repeat the previous search after **standardizing** each feature: `z = (x - x.mean()) / x.std()` (pandas `.std()`). Store the `patient_id` of the patient closest to patient 1 in `result` (an integer).',
        starter: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
result = None  # your code here
`,
        solution: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
Z = (X - X.mean()) / X.std()
d = np.sqrt(((Z - Z.loc[1]) ** 2).sum(axis=1)).drop(1)
result = int(d.idxmin())`,
        hint: '`(X - X.mean()) / X.std()` standardizes every column at once. Then reuse the distance code on `Z`.',
        explanation: 'Patient **259**, a different answer. After standardizing, every feature is measured in standard deviations, so a 1-SD gap in age costs as much as a 1-SD gap in charges. (Using StandardScaler, which divides by the ddof=0 SD, gives the same neighbor: all distances shrink by the same factor.)',
      },
      {
        id: 'math-1-p4', type: 'mcq', concept: 'feature-scaling',
        prompt: 'Patient 1 and patient 2 differ by **22 years** of age, **7 visits**, and **$14,401** in total charges. Roughly what share of the **squared** raw Euclidean distance between them comes from the charges difference?',
        choices: ['About one third, since there are three features', 'About 50%', 'About 90%', 'More than 99.9%'],
        answer: 3,
        explanation: '14,401² ≈ 207 million, versus 22² = 484 and 7² = 49. Charges contribute about 99.9997% of the squared distance. Features don\'t get equal votes just because there are three of them: each one\'s contribution depends on its units. That is why you standardize first.',
      },
      {
        id: 'math-1-p5', type: 'python', concept: 'knn',
        prompt: 'A first **k-nearest-neighbors prediction**. Standardize `age`, `visits` and `inpatient_days` (pandas `.std()`), find the **5 patients** closest to patient 1 (excluding patient 1), and store the **mean `total_charges`** of those 5 patients in `result` (unrounded). This is how k-NN regression would predict patient 1\'s charges.',
        starter: FEAT + `

P = pf.set_index('patient_id')
X = P[['age', 'visits', 'inpatient_days']]
result = None  # your code here
`,
        solution: FEAT + `

P = pf.set_index('patient_id')
X = P[['age', 'visits', 'inpatient_days']]
Z = (X - X.mean()) / X.std()
d = np.sqrt(((Z - Z.loc[1]) ** 2).sum(axis=1)).drop(1)
neighbors = d.nsmallest(5).index
result = P.loc[neighbors, 'total_charges'].mean()`,
        tolerance: 0.01,
        hint: 'Compute standardized distances as before, then `d.nsmallest(5).index` gives the neighbor ids; use them with `.loc` to average their `total_charges`.',
        explanation: 'k-NN has no "training" beyond storing the data: to predict, find the k closest rows and average their outcomes (or take a majority vote for classification). The choice of features, their scaling, and k all change the answer; in the ML track you will tune k with cross-validation.',
      },
    ],
    quiz: [
      {
        id: 'math-1-q1', type: 'numeric', concept: 'dot-product',
        prompt: 'Compute the dot product of `[2, -1, 3]` and `[4, 0, 1]`.',
        answer: 11, tolerance: 0,
        explanation: '2·4 + (−1)·0 + 3·1 = 8 + 0 + 3 = **11**. Multiply element by element, then add.',
      },
      {
        id: 'math-1-q2', type: 'mcq', concept: 'cosine-similarity',
        prompt: 'User A had 4 sessions and 2 projects; user B had 40 sessions and 20 projects. As vectors `[sessions, projects]`, what are their cosine similarity and Euclidean distance like?',
        choices: [
          'Cosine similarity exactly 1; Euclidean distance large (about 40)',
          'Cosine similarity near 0; Euclidean distance small',
          'Both say they are very similar',
          'Both say they are very different',
        ],
        answer: 0,
        explanation: 'B is A scaled by 10, so the vectors point in exactly the same direction: cosine = 1. The points themselves are far apart: √(36² + 18²) ≈ 40.2. Cosine compares **mix**, Euclidean compares **position**: pick the one that matches your question.',
      },
      {
        id: 'math-1-q3', type: 'python', concept: 'feature-scaling',
        prompt: 'Using raw `age`, `visits` and `total_charges`, compute the **share of the squared Euclidean distance** between patient 1 and patient 2 that comes from `total_charges` (a number between 0 and 1, unrounded). Store it in `result`.',
        starter: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
result = None  # your code here
`,
        solution: FEAT + `

X = pf.set_index('patient_id')[['age', 'visits', 'total_charges']]
sq = (X.loc[1] - X.loc[2]) ** 2
result = sq['total_charges'] / sq.sum()`,
        explanation: 'About 0.999997. The squared charge gap (≈ 2.07 × 10⁸) dwarfs the age (484) and visit (49) terms. Unscaled distance is effectively "charges distance".',
      },
      {
        id: 'math-1-q4', type: 'multi', concept: 'feature-scaling',
        prompt: 'For which of these methods should you standardize numeric features first? Select all that apply.',
        choices: ['k-nearest neighbors', 'k-means clustering', 'PCA', 'A random forest', 'A single decision tree', 'Logistic regression with an L2 (ridge) penalty'],
        answers: [0, 1, 2, 5],
        explanation: 'k-NN and k-means are built on distances; PCA finds directions of maximum variance, and variance depends on units; a ridge penalty shrinks all coefficients by the same rule, so a feature\'s units change how much it gets penalized. Trees and forests split one feature at a time at a threshold, so rescaling a feature does not change which splits are possible.',
      },
      {
        id: 'math-1-q5', type: 'python', concept: 'cosine-similarity',
        prompt: 'Finance: build each customer\'s **spending mix** vector: total spend (`-amount`) by `category` for non-Deposit transactions, one column per category, missing = 0 (join `transactions` → `accounts` for `customer_id`). Using **cosine similarity**, which customer\'s mix is most similar to **customer 1**\'s (excluding customer 1)? Store the `customer_id` in `result` (an integer).',
        starter: `import numpy as np
import pandas as pd

tx = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd

tx = pd.read_csv('transactions.csv')
acc = pd.read_csv('accounts.csv')
spend = tx[tx['category'] != 'Deposit'].merge(acc[['account_id', 'customer_id']], on='account_id')
spend['spend'] = -spend['amount']
M = spend.pivot_table(index='customer_id', columns='category', values='spend', aggfunc='sum', fill_value=0)

A = M.to_numpy()
a = M.loc[1].to_numpy()
cos = pd.Series(A @ a / (np.linalg.norm(A, axis=1) * np.linalg.norm(a)), index=M.index).drop(1)
result = int(cos.idxmax())`,
        explanation: 'Customer **90** (cosine ≈ 0.998). `A @ a` computes all dot products at once (a matrix-vector product, next lesson). Notice how close to 1 many customers are: Travel spend is large for almost everyone, so raw mixes all point roughly the same way. In practice you might convert each row to shares of total spend, or standardize columns, before comparing.',
      },
      {
        id: 'math-1-q6', type: 'mcq', concept: 'embeddings',
        prompt: 'A semantic search tool reports that the embeddings of two support tickets have a cosine similarity of **0.93**. What does that tell you?',
        choices: [
          'The embedding model places the two texts in nearly the same direction, so it treats their meaning as very similar',
          'The tickets share 93% of their words',
          'There is a 93% probability that the tickets are about the same issue',
          'The tickets are 0.93 units apart',
        ],
        answer: 0,
        explanation: 'Cosine similarity measures the angle between vectors. High similarity means the model maps the texts to similar directions; it is not word overlap (embeddings can match synonyms with no shared words), not a probability, and not a distance (distance would be near 0 for similar items).',
      },
      {
        id: 'math-1-q7', type: 'mcq', concept: 'feature-engineering',
        prompt: 'A colleague\'s k-NN model to find similar patients uses the columns `patient_id`, `age`, `visits` and `inpatient_days`, all standardized. What is the main problem?',
        choices: [
          '`patient_id` is an arbitrary label, so including it makes "similar" partly mean "registered around the same time"',
          'Nothing: standardizing makes every column safe to use',
          'Four features are too many for k-NN',
          'age should not be standardized because it is already in years',
        ],
        answer: 0,
        explanation: 'IDs carry no clinical meaning, but as numbers they add a distance term: patient 12 looks "close" to patient 13. Standardizing fixes units, not meaning. Four features is very few, and age needs scaling like everything else.',
      },
    ],
    takeaways: [
      'A row of features is a vector; a dataset is a stack of vectors. Length, angle and distance work the same in any number of dimensions.',
      'Dot product a · b = Σaᵢbᵢ = |a||b|cos θ. A linear model\'s prediction is a dot product of features and weights.',
      'Euclidean distance compares positions; cosine similarity compares directions (mix), and is the standard way to compare embeddings.',
      'Standardize before distance-based methods (k-NN, k-means, PCA, SVM, regularized models); trees don\'t need it. Never feed IDs in as numbers.',
    ],
    tips: [
      'Before any distance computation, print each feature\'s standard deviation: if they differ by orders of magnitude, scale first.',
      'Read `X - X.loc[1]` as "subtract patient 1 from everyone": NumPy and pandas line up the shapes for you (broadcasting, next lesson).',
    ],
    reflection: 'Explain to a care-management lead why a "find similar patients" tool built on raw age, visits and charges would mostly match patients on charges, and what you would change.',
  },
  // ------------------------------------------------------------------
  {
    id: 'math-2',
    title: 'Matrices: data as a matrix and linear models',
    minutes: 35,
    objectives: [
      'Turn a DataFrame into a feature matrix X and a target vector y, and read their shapes',
      'Compute a linear model\'s predictions for every row at once as X @ w, including the intercept column',
      'Use transpose, shape rules and broadcasting without writing loops',
      'Solve ordinary least squares with the normal equation and confirm it against np.linalg.lstsq and statsmodels',
    ],
    body: `
## A DataFrame is a matrix

Stack the row vectors from the last lesson and you have a **matrix**: a rectangle of numbers with **n rows** (observations) and **p columns** (features). By convention:

- **X** is the feature matrix, shape \`(n, p)\`.
- **y** is the target vector, shape \`(n,)\`: the thing you want to predict.
- **w** (or β) is the weight vector, shape \`(p,)\`: one coefficient per column.

\`\`\`pyrun
${FEAT}

X = pf[['visits', 'inpatient_days']].to_numpy()
y = pf['total_charges'].to_numpy()
print('X shape:', X.shape, '  y shape:', y.shape)
print(X[:3])
\`\`\`

\`.to_numpy()\` drops the labels and gives the raw array that scikit-learn, statsmodels and NumPy actually compute with.

## Matrix × vector = all predictions at once

A linear model predicts \`ŷ = w₀ + w₁·visits + w₂·inpatient_days\`. Add a **column of ones** to X so the intercept is just another weight. Then the prediction for every patient is one **matrix-vector product**: each row of X dotted with w.

\`\`\`text
        X (n×3)            w (3×1)        ŷ (n×1)
 [ 1   12   0 ]                       [ 1·w₀ + 12·w₁ + 0·w₂ ]
 [ 1    5   3 ]   @   [ w₀ ]     =    [ 1·w₀ +  5·w₁ + 3·w₂ ]
 [ 1    4   7 ]       [ w₁ ]          [ 1·w₀ +  4·w₁ + 7·w₂ ]
 [ ...        ]       [ w₂ ]          [ ...                 ]
\`\`\`

\`\`\`pyrun
${FEAT}

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
w = np.array([0, 4000, 1500])    # a guess: $4,000 per visit, $1,500 per inpatient day

y_hat = X @ w                    # 500 predictions, no loop
print(X.shape, '@', w.shape, '->', y_hat.shape)
pd.DataFrame({'visits': pf['visits'], 'inpatient_days': pf['inpatient_days'],
              'actual': pf['total_charges'], 'predicted': y_hat}).head()
\`\`\`

This is exactly how models are **scored** in production: a bank's credit scorecard, a readmission risk model, a churn model all end with "features @ weights". In SQL it is \`SELECT 0 + 4000*visits + 1500*inpatient_days\`, one column at a time; the matrix form does all columns at once.

## Shape rules

For \`A @ B\` the **inner** dimensions must match, and the result takes the **outer** ones:

\`\`\`text
(n, p) @ (p,)    -> (n,)        predictions
(n, p) @ (p, k)  -> (n, k)      e.g. k models (or k PCA directions) at once
(p, n) @ (n, p)  -> (p, p)      Xᵀ X: a small square matrix
(n, p) @ (n,)    -> ValueError: matmul: ... mismatch in its core dimension
\`\`\`

The **transpose** \`X.T\` flips rows and columns: shape \`(n, p)\` becomes \`(p, n)\`. \`X.T @ X\` is \`p × p\` (here 3 × 3), and for centered data, dividing it by n − 1 gives the **covariance matrix** you'll meet in math-3. Note \`*\` is element-wise and \`@\` is matrix multiplication: mixing them up is the most common NumPy bug.

## Broadcasting

NumPy (and pandas) stretch a smaller array across a bigger one when the trailing dimensions match. That's how you standardize every column in one line:

\`\`\`pyrun
${FEAT}

X = pf[['age', 'visits', 'inpatient_days', 'total_charges']].to_numpy()
mu = X.mean(axis=0)        # shape (4,): one mean per column
sd = X.std(axis=0)         # shape (4,)
Z = (X - mu) / sd          # (500, 4) - (4,) -> broadcast across all 500 rows
print(X.shape, mu.shape, '->', Z.shape)
print('column means:', Z.mean(axis=0).round(10), ' column SDs:', Z.std(axis=0).round(10))

row_means = X.mean(axis=1)               # shape (500,): one per ROW
# X - row_means  would fail: (500, 4) vs (500,) don't line up on the last axis
centered_rows = X - row_means[:, None]   # (500, 1) broadcasts across columns
print(centered_rows.shape)
\`\`\`

\`axis=0\` collapses rows (one result per column); \`axis=1\` collapses columns (one result per row). Same idea as \`df.mean()\` vs \`df.mean(axis=1)\`.

## The normal equation: OLS in one line

Ordinary least squares chooses w to minimize the sum of squared errors \`|y − Xw|²\`. Setting the derivative to zero (you'll do this in math-4) gives the **normal equation**:

\`\`\`text
Xᵀ X w = Xᵀ y        so        w = (Xᵀ X)⁻¹ Xᵀ y
\`\`\`

\`\`\`pyrun
${FEAT}
import statsmodels.api as sm

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy()

w_normal = np.linalg.solve(X.T @ X, X.T @ y)       # solve XᵀX w = Xᵀy
w_lstsq = np.linalg.lstsq(X, y, rcond=None)[0]     # NumPy's least-squares solver
w_sm = sm.OLS(y, X).fit().params                   # statsmodels (as in the stats track)

pd.DataFrame({'normal eq': w_normal, 'lstsq': w_lstsq, 'statsmodels': w_sm},
             index=['intercept', 'visits', 'inpatient_days']).round(2)
\`\`\`

All three agree: in our data each extra visit is associated with about **$4,152** more in total charges and each inpatient day with about **$1,624**, holding the other constant. These are the same coefficients \`smf.ols('total_charges ~ visits + inpatient_days', data=pf)\` reports; the formula interface just builds X (with the ones column) for you.

Practical notes:

- Use \`np.linalg.solve\` or \`lstsq\`, **not** \`np.linalg.inv\`: explicit inverses are slower and less numerically accurate.
- If two columns are perfectly collinear (e.g. an intercept **plus** a dummy for every insurance type: the dummy-variable trap from the regression lessons), \`XᵀX\` is **singular** (no inverse) and \`solve\` raises \`LinAlgError\`. \`lstsq\` returns one of the infinitely many solutions without complaint, which is worse: check the rank (\`np.linalg.matrix_rank(X)\`).
- The closed form costs roughly p³ to solve and needs all the data in memory. With millions of rows or features, and for models with no closed form at all (logistic regression, neural networks), we use **gradient descent** instead (math-5).

> **On the job:** In finance, a risk scorecard's final score is literally \`X @ w\` over a handful of binned features, and model-risk reviewers ask you to reproduce it outside the modeling tool. In healthcare, a vendor's risk model often arrives as a table of coefficients you apply in SQL or pandas. Being able to rebuild predictions from coefficients is how you verify a model you didn't train.

> **Interview tip:** Expect shape questions ("X is 1,000 × 20, what shape is XᵀX?" → 20 × 20) and "what is the closed-form solution for linear regression, and when wouldn't you use it?" (huge p, collinearity, models without closed forms → gradient descent). You're rarely asked to invert a matrix by hand.

> **AI in practice:** Ask an assistant for "linear regression in NumPy" and it will often write \`np.linalg.inv(X.T @ X) @ X.T @ y\` and forget the column of ones. Check by comparing against \`np.linalg.lstsq\` or statsmodels, and add \`assert X.shape[1] == len(w)\` style checks.

## Common mistakes

- **Forgetting the intercept column**: the line is forced through the origin.
- **\`*\` vs \`@\`**: \`X * w\` broadcasts and returns an (n, p) matrix instead of n predictions.
- **Shape (n,) vs (n, 1)**: subtracting an (n, 1) array from an (n,) array silently broadcasts to (n, n). Check \`.shape\` whenever a result looks oddly large.
- **Losing track of column order** after \`.to_numpy()\`: keep the column list next to the weights.
`,
    resources: [
      yt('3blue1brown matrix multiplication as composition linear transformations', 'Linear transformations and matrices (Essence of linear algebra)'),
      npDocs,
      { title: 'NumPy: broadcasting (official)', url: 'https://numpy.org/doc/stable/user/basics.broadcasting.html', kind: 'docs' as const },
    ],
    practice: [
      {
        id: 'math-2-p1', type: 'mcq', concept: 'matrix-shapes',
        prompt: '`X` has shape `(500, 3)` and `w` has shape `(3,)`. What is the shape of `X @ w`, and what does it hold?',
        choices: [
          '`(500,)`: one prediction per patient',
          '`(3,)`: one value per feature',
          '`(500, 3)`: each feature multiplied by its weight',
          'It raises an error because the shapes differ',
        ],
        answer: 0,
        explanation: 'Inner dimensions match (3 and 3), so the result has the outer dimension: 500 values, each row dotted with w. `(500, 3)` is what `X * w` (element-wise, broadcast) would give: you would still need `.sum(axis=1)` to get predictions.',
      },
      {
        id: 'math-2-p2', type: 'python', concept: 'matrix-vector-product',
        prompt: 'Build `X` with three columns: a column of **ones**, `visits` and `inpatient_days` (in that order). Using weights `w = [2000, 4000, 1500]`, compute every patient\'s predicted charges with a matrix-vector product, then store the **mean absolute error** `mean(|actual − predicted|)` in `result` (unrounded).',
        starter: FEAT + `

y = pf['total_charges'].to_numpy()
w = np.array([2000, 4000, 1500])
result = None  # your code here
`,
        solution: FEAT + `

y = pf['total_charges'].to_numpy()
w = np.array([2000, 4000, 1500])
X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y_hat = X @ w
result = np.abs(y - y_hat).mean()`,
        tolerance: 0.01,
        hint: '`np.column_stack([np.ones(len(pf)), pf[\'visits\'], pf[\'inpatient_days\']])` builds X. Then `X @ w`, and `np.abs(...).mean()`.',
        explanation: 'One `@` produces all 500 predictions. The MAE tells you how far off this hand-picked model is in dollars on average; the normal equation (next exercise) finds the weights that minimize squared error instead.',
      },
      {
        id: 'math-2-p3', type: 'python', concept: 'normal-equation',
        prompt: 'Solve the **normal equation** `XᵀX w = Xᵀy` for the same X (ones, `visits`, `inpatient_days`) and y = `total_charges`. Store the weight vector (3 numbers, in column order) in `result` as a NumPy array or list.',
        starter: FEAT + `

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy()
result = None  # your code here
`,
        solution: FEAT + `

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy()
result = np.linalg.solve(X.T @ X, X.T @ y)`,
        tolerance: 0.001,
        orderMatters: true,
        hint: '`np.linalg.solve(A, b)` solves `A w = b`. Here A = `X.T @ X` and b = `X.T @ y`.',
        explanation: 'About `[8.68, 4151.67, 1624.07]`. `solve` is preferred over `np.linalg.inv(X.T @ X) @ X.T @ y`: same answer here, but more accurate and faster. The intercept is near zero, which makes sense: a patient with no visits has no charges.',
      },
      {
        id: 'math-2-p4', type: 'python', concept: 'broadcasting',
        prompt: 'Standardize the four columns `age`, `visits`, `inpatient_days`, `total_charges` **with NumPy broadcasting** (no loop): `Z = (X − column means) / column SDs`, using `X.std(axis=0)` (ddof = 0). Store `Z` (a 500 × 4 NumPy array) in `result`.',
        starter: FEAT + `

X = pf[['age', 'visits', 'inpatient_days', 'total_charges']].to_numpy()
result = None  # your code here
`,
        solution: FEAT + `

X = pf[['age', 'visits', 'inpatient_days', 'total_charges']].to_numpy()
result = (X - X.mean(axis=0)) / X.std(axis=0)`,
        orderMatters: true,
        hint: '`X.mean(axis=0)` has shape (4,), one value per column, and broadcasts across the 500 rows.',
        explanation: 'Shapes `(500, 4) − (4,)` broadcast along rows. This is exactly what `StandardScaler().fit_transform(X)` returns. Using `axis=1` would give per-row statistics with shape (500,), which does not broadcast against (500, 4).',
      },
    ],
    quiz: [
      {
        id: 'math-2-q1', type: 'mcq', concept: 'matrix-shapes',
        prompt: 'X is a feature matrix with **1,000 rows and 20 columns**. What is the shape of `X.T @ X`?',
        choices: ['(20, 20)', '(1000, 1000)', '(1000, 20)', 'It is undefined: the shapes do not match'],
        answer: 0,
        explanation: '`X.T` is (20, 1000); (20, 1000) @ (1000, 20) → **(20, 20)**, one entry per pair of features. That small square matrix is why the normal equation is cheap when p is small. `X @ X.T` would be (1000, 1000).',
      },
      {
        id: 'math-2-q2', type: 'python', concept: 'least-squares',
        prompt: 'Use `np.linalg.lstsq` to fit `total_charges` on an intercept, `visits`, `ed_visits` and `inpatient_days` (X columns in that order). Store the **coefficient on `ed_visits`** in `result` (unrounded).',
        starter: FEAT + `

result = None  # your code here
`,
        solution: FEAT + `

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['ed_visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy()
w = np.linalg.lstsq(X, y, rcond=None)[0]
result = w[2]`,
        tolerance: 0.01,
        explanation: 'Index 2 of the weight vector is the `ed_visits` coefficient: the extra charges associated with an ED visit **on top of** the per-visit amount, holding inpatient days constant (an ED visit is also counted in `visits`). Statsmodels or `smf.ols` gives the same number with standard errors.',
      },
      {
        id: 'math-2-q3', type: 'python', concept: 'normal-equation',
        prompt: 'Product: for each user, count their `session_start` events and their `create_project` events (users with none count as 0; all 1,500 users). Fit `projects = w₀ + w₁·sessions` with the **normal equation** and store the slope `w₁` in `result` (unrounded).',
        starter: `import numpy as np
import pandas as pd

ev = pd.read_csv('events.csv')
result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd

ev = pd.read_csv('events.csv')
counts = ev.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
X = np.column_stack([np.ones(len(counts)), counts['session_start']])
y = counts['create_project'].to_numpy()
w = np.linalg.solve(X.T @ X, X.T @ y)
result = w[1]`,
        tolerance: 0.0001,
        explanation: 'Every user has a `signup` event, so pivoting events gives all 1,500 users with zeros filled in. The slope is the expected number of extra projects per extra session (about 0.50 in our data). Forgetting the ones column would force the line through the origin and change the slope.',
      },
      {
        id: 'math-2-q4', type: 'numeric', concept: 'matrix-vector-product',
        prompt: 'A fitted model is `charges = 8.68 + 4151.67·visits + 1624.07·inpatient_days`. What does it predict for a patient with **6 visits** and **2 inpatient days**? (Dollars, 2 decimals.)',
        answer: 28166.84, tolerance: 0.02,
        explanation: '8.68 + 4151.67 × 6 + 1624.07 × 2 = 8.68 + 24,910.02 + 3,248.14 = **$28,166.84**. As a dot product: `[1, 6, 2] · [8.68, 4151.67, 1624.07]`.',
      },
      {
        id: 'math-2-q5', type: 'mcq', concept: 'broadcasting',
        prompt: '`X` has shape `(500, 4)`. `m = X.mean(axis=1)` has shape `(500,)`. What happens with `X - m`?',
        choices: [
          'A ValueError: shapes (500, 4) and (500,) cannot be broadcast; use `X - m[:, None]`',
          'Each row has its own mean subtracted, as intended',
          'Each column has its mean subtracted',
          'It returns a (500, 500) matrix',
        ],
        answer: 0,
        explanation: 'Broadcasting lines up shapes from the **right**: 4 vs 500 don\'t match, so NumPy raises an error. `m[:, None]` (shape (500, 1)) broadcasts across the 4 columns. Column centering would use `X.mean(axis=0)`, shape (4,), which does line up.',
      },
      {
        id: 'math-2-q6', type: 'mcq', concept: 'collinearity',
        prompt: 'You add an intercept column plus one dummy column for **each** of the four insurance types, then call `np.linalg.solve(X.T @ X, X.T @ y)`. It raises `LinAlgError: Singular matrix`. Why?',
        choices: [
          'The four dummies always sum to 1, exactly equal to the intercept column, so XᵀX has no inverse (the dummy-variable trap)',
          'Dummy variables cannot be used in a linear model',
          'The matrix is too large for NumPy',
          'y contains negative values',
        ],
        answer: 0,
        explanation: 'Perfectly collinear columns mean infinitely many weight vectors fit equally well, so XᵀX is singular. Drop one dummy (the reference category), as `pd.get_dummies(drop_first=True)` or the `C()` formula syntax does.',
      },
      {
        id: 'math-2-q7', type: 'mcq', concept: 'normal-equation',
        prompt: 'When would you **not** fit a linear regression with the normal equation?',
        choices: [
          'With an enormous number of features or rows that don\'t fit in memory, or for a model like logistic regression that has no closed-form solution',
          'Whenever the data has more than 100 rows',
          'Whenever the target is in dollars',
          'Never: the normal equation is always the best method',
        ],
        answer: 0,
        explanation: 'Solving XᵀX w = Xᵀy costs about p³ and needs XᵀX in memory, which is fine for hundreds of features and millions of rows, but not for very wide data or streaming data. Logistic regression and neural networks have no closed form, so they are fitted iteratively (gradient descent and its relatives).',
      },
    ],
    takeaways: [
      'Data is a matrix X (n rows × p features); the target is a vector y; the model is a weight vector w.',
      'Predictions for every row are one matrix-vector product, X @ w; add a column of ones for the intercept.',
      'Shapes: (n, p) @ (p,) → (n,); XᵀX is p × p. Broadcasting lines shapes up from the right; axis=0 gives per-column results.',
      'OLS solves XᵀX w = Xᵀy; use np.linalg.solve or lstsq (not inv) and confirm against statsmodels. No closed form or too big → gradient descent.',
    ],
    tips: [
      'Print `.shape` after every matrix step while learning; most linear-algebra bugs are shape bugs.',
      'Keep `cols = [...]` next to your weights so you always know which coefficient belongs to which feature.',
    ],
    reflection: 'Explain in your own words why `X @ w` gives every patient\'s prediction, and what the column of ones is for.',
  },
  // ------------------------------------------------------------------
  {
    id: 'math-3',
    title: 'Eigenvectors and PCA, intuitively',
    minutes: 35,
    objectives: [
      'Build a covariance matrix and explain what its entries mean (and why it equals the correlation matrix for standardized data)',
      'Describe eigenvectors as directions a matrix only stretches, and eigenvalues as how much',
      'Compute principal components by hand with np.linalg.eigh and match scikit-learn\'s PCA',
      'Read explained variance ratios to decide how many components to keep, and say when PCA helps',
    ],
    body: `
## The covariance matrix

In the stats track you computed the covariance of two variables. With p features there are p × p pairs, and you collect them in the **covariance matrix**:

- the **diagonal** holds each feature's variance;
- **off-diagonal** entry (i, j) is cov(feature i, feature j), so the matrix is **symmetric**.

For **standardized** features (mean 0, SD 1), every variance is 1 and each covariance is a correlation, so the covariance matrix **is** the correlation matrix. In matrix form it is \`ZᵀZ / (n − 1)\`: the XᵀX from last lesson, on centered data.

\`\`\`pyrun
${FEAT}

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = (pf[cols] - pf[cols].mean()) / pf[cols].std()
C = Z.T @ Z / (len(Z) - 1)          # same as np.cov(Z, rowvar=False) and pf[cols].corr()
C.round(2)
\`\`\`

Utilization features move together (visits with charges: 0.51; inpatient days with charges: 0.45), while age is nearly uncorrelated with everything in our synthetic data.

## Eigenvectors: directions a matrix only stretches

A matrix acts on vectors: \`C @ v\` usually points in a **new** direction. For a few special directions it doesn't turn the vector at all, only stretches it:

\`\`\`text
C v = λ v        v = eigenvector (a direction),  λ = eigenvalue (the stretch factor)
\`\`\`

For a covariance matrix, these special directions have a statistical meaning: **the eigenvector with the largest eigenvalue is the direction along which the data varies most, and the eigenvalue is the variance along it.** The next eigenvector is the direction of most remaining variance, perpendicular to the first, and so on. Those directions are the **principal components**.

Here it is in 2D with two correlated features. The arrows are the eigenvectors, scaled by √λ (the SD along each direction):

\`\`\`pyrun
${FEAT}
import matplotlib.pyplot as plt

Z = (pf[['visits', 'total_charges']] - pf[['visits', 'total_charges']].mean()) / pf[['visits', 'total_charges']].std()
C = np.cov(Z, rowvar=False)
vals, vecs = np.linalg.eigh(C)       # eigh: for symmetric matrices; returns ASCENDING eigenvalues
print('eigenvalues:', vals.round(3), ' share of variance:', (vals / vals.sum()).round(3))

fig, ax = plt.subplots(figsize=(5, 5))
ax.scatter(Z['visits'], Z['total_charges'], s=8, alpha=0.4)
for lam, v in zip(vals, vecs.T):
    ax.annotate('', xy=2 * np.sqrt(lam) * v, xytext=(0, 0), arrowprops=dict(arrowstyle='->', lw=2.5, color='crimson'))
ax.set_xlabel('visits (z)'); ax.set_ylabel('total charges (z)'); ax.set_aspect('equal')
ax.set_title('Principal directions of the covariance matrix')
plt.show()
\`\`\`

With two standardized features correlated at r = 0.51, the eigenvalues are 1 + r and 1 − r: the long diagonal direction ("overall utilization") carries about 75% of the variance.

## PCA by hand, then with scikit-learn

**Principal component analysis** = standardize, compute the covariance matrix, take its eigenvectors sorted by eigenvalue, and project the data onto the top k:

\`\`\`pyrun
${FEAT}

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = ((pf[cols] - pf[cols].mean()) / pf[cols].std()).to_numpy()

vals, vecs = np.linalg.eigh(np.cov(Z, rowvar=False))
order = np.argsort(vals)[::-1]               # largest first
vals, vecs = vals[order], vecs[:, order]

print('eigenvalues:', vals.round(3), ' sum =', vals.sum().round(3), '(= number of standardized features)')
print('explained variance ratio:', (vals / vals.sum()).round(3))
print('cumulative:', np.cumsum(vals / vals.sum()).round(3))

scores = Z @ vecs[:, :2]                     # each patient's coordinates on PC1, PC2: (500, 5) @ (5, 2)
pd.DataFrame(vecs[:, :2], index=cols, columns=['PC1', 'PC2']).round(2)
\`\`\`

The **loadings** (eigenvector entries) say what each component means. PC1 loads on visits, ED visits, inpatient days and charges together: a "how much care does this patient use" axis. It explains about 40% of the variance, PC2 about 23%. It takes **3 components to pass 80%**: these five features are not very redundant, so PCA can't compress them much. That's a finding too.

scikit-learn does the same thing (via the SVD, a closely related decomposition, which is more numerically stable):

\`\`\`pyrun
${FEAT}
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = StandardScaler().fit_transform(pf[cols])
pca = PCA().fit(Z)
print('explained_variance_ratio_:', pca.explained_variance_ratio_.round(3))
pd.DataFrame(pca.components_[:2].T, index=cols, columns=['PC1', 'PC2']).round(2)
\`\`\`

The ratios match the hand computation exactly. The loadings match **up to sign**: an eigenvector times −1 is the same direction, so libraries may flip it. Never interpret the sign of a component on its own, only the pattern of signs within it.

## Why you must standardize first

Without scaling, variance is measured in each feature's units, and \`total_charges\` has a variance around 5.6 × 10⁸ dollars² while visits have about 5. PC1 becomes "total charges" with essentially 100% of the variance, which tells you about units, not about structure. (The exception: features already on a common scale, like pixel intensities or a panel of interest rates, are often left unscaled.)

## When is PCA useful?

- **Visualization**: plot 20 features as 2 component scores to spot clusters or outliers.
- **Many correlated features**: 30 engagement metrics that mostly measure "how active is this user" compress into a few components; this also tames multicollinearity before a regression.
- **Classic finance example**: the daily moves of interest rates at different maturities are explained mostly by three components, usually read as level, slope and curvature of the yield curve.
- **Costs**: components are blends of features, so they are harder to explain to a stakeholder or regulator; PCA is unsupervised, so the top components are the ones with the most variance, **not** necessarily the most predictive.

> **On the job:** In healthcare, dozens of lab values or comorbidity flags can be summarized into a few components for segmentation; in product analytics, PCA on engagement metrics often reveals that most metrics are one underlying "activity" factor, which is a useful thing to tell a team tracking 25 KPIs.

> **Interview tip:** A common prompt is "explain PCA to a non-technical stakeholder." Try: "It finds new summary measures, each a weighted mix of the originals, ordered by how much of the differences between customers they capture, so we can keep the first few and drop the rest with little information lost." Then mention: standardize first, choose k with the cumulative explained variance (for example 80–90%) or a scree plot, and components are hard to interpret.

> **AI in practice:** If an assistant's PCA code skips \`StandardScaler\` on mixed-unit data, PC1 will explain ~100% of the variance. Treat "PC1 explains 99.9%" as a red flag to check scaling, not as a discovery.

## Common mistakes

- Forgetting that \`np.linalg.eigh\` returns eigenvalues in **ascending** order.
- Using \`np.linalg.eig\` on a covariance matrix: it works, but \`eigh\` is made for symmetric matrices, always returns real values, and is more stable.
- Fitting PCA on all the data before a train/test split (leakage, as with scalers).
- Reading a component's sign as meaningful.
`,
    resources: [
      yt('StatQuest PCA step by step', 'StatQuest: PCA, step by step'),
      yt('3blue1brown eigenvectors and eigenvalues', 'Eigenvectors and eigenvalues (Essence of linear algebra)'),
      { title: 'scikit-learn: decomposing signals in components (PCA)', url: 'https://scikit-learn.org/stable/modules/decomposition.html', kind: 'docs' as const },
    ],
    practice: [
      {
        id: 'math-3-p1', type: 'python', concept: 'covariance-matrix',
        prompt: 'Standardize `age`, `visits`, `ed_visits`, `inpatient_days`, `total_charges` with pandas (`(x - x.mean()) / x.std()`), compute the **covariance matrix** with `np.cov(Z, rowvar=False)`, and store the entry for (**visits**, **total_charges**) in `result` (unrounded).',
        starter: FEAT + `

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
result = None  # your code here
`,
        solution: FEAT + `

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = (pf[cols] - pf[cols].mean()) / pf[cols].std()
C = np.cov(Z, rowvar=False)
result = C[cols.index('visits'), cols.index('total_charges')]`,
        hint: '`np.cov` returns a 5 × 5 array in the same column order as `cols`; visits is index 1 and total_charges index 4.',
        explanation: 'About 0.51: the same as `pf["visits"].corr(pf["total_charges"])`. For standardized data, covariance = correlation. `rowvar=False` tells NumPy that columns (not rows) are the variables.',
      },
      {
        id: 'math-3-p2', type: 'python', concept: 'eigendecomposition',
        prompt: 'Using the covariance matrix from the previous exercise, compute its eigenvalues with `np.linalg.eigh` and store the **explained variance ratio of the first principal component** (largest eigenvalue ÷ sum of eigenvalues) in `result` (unrounded).',
        starter: FEAT + `

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = (pf[cols] - pf[cols].mean()) / pf[cols].std()
C = np.cov(Z, rowvar=False)
result = None  # your code here
`,
        solution: FEAT + `

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = (pf[cols] - pf[cols].mean()) / pf[cols].std()
C = np.cov(Z, rowvar=False)
vals, vecs = np.linalg.eigh(C)
result = vals.max() / vals.sum()`,
        hint: '`vals, vecs = np.linalg.eigh(C)`. Eigenvalues come back in ascending order, so the largest is `vals[-1]` (or `vals.max()`).',
        explanation: 'About 0.399: PC1 captures about 40% of the total variance. The eigenvalues sum to 5 (the trace of a correlation matrix is the number of features), so each standardized feature contributes 1 unit of variance to share out.',
      },
      {
        id: 'math-3-p3', type: 'python', concept: 'pca',
        prompt: 'Now use scikit-learn: `StandardScaler` then `PCA()` on the same five features. Store the **cumulative explained variance of the first two components** in `result` (unrounded).',
        starter: FEAT + `
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
result = None  # your code here
`,
        solution: FEAT + `
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
Z = StandardScaler().fit_transform(pf[cols])
pca = PCA().fit(Z)
result = pca.explained_variance_ratio_[:2].sum()`,
        hint: '`pca.explained_variance_ratio_` is sorted from largest to smallest; sum the first two.',
        explanation: 'About 0.627. It matches the eigenvalue computation exactly: the ratios do not depend on whether you scale with ddof 0 or 1, since that multiplies every eigenvalue by the same constant.',
      },
      {
        id: 'math-3-p4', type: 'python', concept: 'pca-scaling',
        prompt: 'See what happens **without** scaling: fit `PCA()` directly on the raw five features and store the explained variance ratio of the first component in `result` (unrounded).',
        starter: FEAT + `
from sklearn.decomposition import PCA

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
result = None  # your code here
`,
        solution: FEAT + `
from sklearn.decomposition import PCA

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
pca = PCA().fit(pf[cols])
result = pca.explained_variance_ratio_[0]`,
        hint: 'Same as before without the StandardScaler step.',
        explanation: 'Essentially 1.0 (0.99999…): PC1 is just the `total_charges` axis, because its variance in dollars² dwarfs the others. This "discovery" is an artifact of units. Check `pca.components_[0]`: nearly all weight is on total_charges.',
      },
      {
        id: 'math-3-p5', type: 'mcq', concept: 'eigendecomposition',
        prompt: 'You run `vals, vecs = np.linalg.eigh(C)` on a covariance matrix and take `vecs[:, 0]` as the first principal component. What went wrong?',
        choices: [
          '`eigh` returns eigenvalues in ascending order, so `vecs[:, 0]` is the direction of **least** variance',
          'Eigenvectors are stored in rows, so it should be `vecs[0]`',
          'Nothing: column 0 is always the largest component',
          '`eigh` only works on 2 × 2 matrices',
        ],
        answer: 0,
        explanation: '`eigh` sorts ascending, and eigenvectors are the **columns** of `vecs`. Use `vecs[:, -1]` or reorder with `np.argsort(vals)[::-1]`. scikit-learn\'s `components_` is different again: one component per **row**, sorted largest first.',
      },
    ],
    quiz: [
      {
        id: 'math-3-q1', type: 'mcq', concept: 'eigendecomposition',
        prompt: 'For a covariance matrix, what does the **largest eigenvalue** represent?',
        choices: [
          'The variance of the data along the direction of greatest spread (the first principal component)',
          'The largest variance of any single original feature',
          'The number of components to keep',
          'The correlation between the two most correlated features',
        ],
        answer: 0,
        explanation: 'Eigenvalue = variance along its eigenvector. The largest is at least as large as any single feature\'s variance, usually larger, because the best direction can blend correlated features. Choosing k is a separate decision based on these values.',
      },
      {
        id: 'math-3-q2', type: 'python', concept: 'explained-variance',
        prompt: 'With standardized `age`, `visits`, `ed_visits`, `inpatient_days`, `total_charges` and scikit-learn `PCA()`, what is the **smallest number of components** whose cumulative explained variance is **at least 0.80**? Store it in `result` (an integer).',
        starter: FEAT + `
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
result = None  # your code here
`,
        solution: FEAT + `
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

cols = ['age', 'visits', 'ed_visits', 'inpatient_days', 'total_charges']
pca = PCA().fit(StandardScaler().fit_transform(pf[cols]))
cum = np.cumsum(pca.explained_variance_ratio_)
result = int(np.argmax(cum >= 0.80) + 1)`,
        explanation: '**3** (cumulative ≈ 0.40, 0.63, 0.81). scikit-learn can do this for you: `PCA(n_components=0.80)` keeps the smallest number of components reaching 80%. Needing 3 of 5 means modest redundancy among these features.',
      },
      {
        id: 'math-3-q3', type: 'python', concept: 'pca',
        prompt: 'Product: build one row per user with counts of `session_start`, `create_project` and `share_project` events (0 if none; all 1,500 users). Standardize and fit `PCA()`. Store the **explained variance ratio of PC1** in `result` (unrounded).',
        starter: `import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

ev = pd.read_csv('events.csv')
result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

ev = pd.read_csv('events.csv')
counts = ev.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
U = counts[['session_start', 'create_project', 'share_project']]
pca = PCA().fit(StandardScaler().fit_transform(U))
result = pca.explained_variance_ratio_[0]`,
        explanation: 'Much higher than for the patient features (≈ 0.89): sessions, projects and shares are strongly correlated, so they are largely one "activity" factor. PC1\'s loadings are all the same sign and similar size, the signature of an overall-level component. This is the situation where PCA compresses well.',
      },
      {
        id: 'math-3-q4', type: 'mcq', concept: 'pca-interpretation',
        prompt: 'Your PC1 loadings are `[0.55, 0.52, 0.48, 0.45]`. A colleague reruns the analysis on another machine and gets `[-0.55, -0.52, -0.48, -0.45]`. What does that mean?',
        choices: [
          'Nothing important: an eigenvector and its negative describe the same direction, so the sign is arbitrary',
          'The data changed between runs',
          'One of the runs forgot to standardize',
          'PC1 now explains negative variance',
        ],
        answer: 0,
        explanation: 'If v is an eigenvector, so is −v, with the same eigenvalue. Libraries pick a sign by convention, and it can differ between versions. Interpret the relative signs within a component ("all four move together"), never the overall sign.',
      },
      {
        id: 'math-3-q5', type: 'numeric', concept: 'explained-variance',
        prompt: 'PCA on **4 standardized** features gives eigenvalues 2.2, 1.0, 0.5 and 0.3. What share of the total variance does **PC1** explain? (A proportion, e.g. 0.42.)',
        answer: 0.55, tolerance: 0.005,
        explanation: 'For standardized data the eigenvalues sum to the number of features: 2.2 + 1.0 + 0.5 + 0.3 = 4. PC1 explains 2.2 / 4 = **0.55**; PC1 and PC2 together explain 3.2 / 4 = 0.80.',
      },
      {
        id: 'math-3-q6', type: 'multi', concept: 'pca',
        prompt: 'Which statements about PCA are true? Select all that apply.',
        choices: [
          'Principal components are uncorrelated with one another',
          'The first component is the direction of maximum variance in the (scaled) data',
          'The top components are guaranteed to be the most useful for predicting a target',
          'PCA results depend on the units of the features unless you standardize',
          'Each component is a weighted combination of the original features',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'Components are orthogonal directions, so their scores are uncorrelated; they are linear blends ordered by variance; and variance depends on units. PCA never looks at the target, so a low-variance direction can be the predictive one: that is why it is "unsupervised".',
      },
      {
        id: 'math-3-q7', type: 'mcq', concept: 'pca-interpretation',
        prompt: 'A product director asks why you replaced 25 engagement metrics with 3 "components" in a churn analysis. Which explanation is best?',
        choices: [
          'Most of the 25 metrics move together; three weighted summaries capture most of how users differ, so the model is simpler and less affected by redundant metrics, at the cost of components being blends that need labels',
          'PCA picks the 3 metrics that best predict churn and drops the other 22',
          'PCA removes outliers from the data',
          'The math requires fewer than 5 inputs',
        ],
        answer: 0,
        explanation: 'This answers the "why" in business terms and is honest about the trade-off (interpretability). PCA does not select original metrics, does not look at churn, and is not an outlier filter.',
      },
    ],
    takeaways: [
      'The covariance matrix holds variances on the diagonal and covariances off it; for standardized data it is the correlation matrix (ZᵀZ / (n−1)).',
      'Eigenvectors of the covariance matrix are the principal directions; eigenvalues are the variance along each. Ratio λ / Σλ = explained variance.',
      'PCA = standardize → covariance → eigenvectors sorted by eigenvalue → project (Z @ V[:, :k]). np.linalg.eigh (ascending!) matches sklearn PCA up to sign.',
      'Use it for visualization and compressing correlated features; choose k by cumulative explained variance; components are unsupervised and harder to explain.',
    ],
    tips: [
      'Always print the explained variance ratios before using components: they tell you whether there is any redundancy worth compressing.',
      'Label components by their loadings ("overall utilization", "acute vs chronic") before showing them to anyone.',
    ],
    reflection: 'Explain PCA to a hospital operations manager in three sentences, including why you standardized the features first.',
  },
];

/** One-feature regression data for math-4: x = visits, y = total charges in $ thousands. */
const XY = FEAT + `

x = pf['visits'].to_numpy(dtype=float)
y = pf['total_charges'].to_numpy() / 1000       # $ thousands keeps the numbers readable`;

/** Gradient-descent setup for math-5: intercept + standardized visits and inpatient_days; y in $ thousands. */
const GD = FEAT + `

Xraw = pf[['visits', 'inpatient_days']].to_numpy(dtype=float)
y = pf['total_charges'].to_numpy() / 1000                  # $ thousands
Z = (Xraw - Xraw.mean(axis=0)) / Xraw.std(axis=0)          # standardize each feature
X = np.column_stack([np.ones(len(Z)), Z])                  # intercept + 2 standardized features: (500, 3)`;

/** Inpatient stays with insurance, for math-6. */
const INP = `import numpy as np
import pandas as pd

enc = pd.read_csv('encounters.csv')
pat = pd.read_csv('patients.csv')
inp = (enc[enc['encounter_type'] == 'Inpatient']
         .merge(pat[['patient_id', 'insurance_type']], on='patient_id', how='left'))
inp['medicaid'] = (inp['insurance_type'] == 'Medicaid').astype(int)   # unknown insurance counts as 0
y = inp['readmitted_30d'].to_numpy()                                    # 364 stays, 1 = readmitted`;

export const mathCalcLessons: Lesson[] = [
  // ------------------------------------------------------------------
  {
    id: 'math-4',
    title: 'Derivatives, partial derivatives and gradients',
    minutes: 30,
    objectives: [
      'Read a derivative as sensitivity: how much the output moves per unit change in one input',
      'Compute partial derivatives and assemble them into a gradient vector, and say what the gradient points toward',
      'Derive the gradient of mean squared error for a linear model, in sum and matrix form',
      'Verify an analytic gradient with a numerical (finite-difference) gradient check',
    ],
    body: `
## The derivative is sensitivity

You learned derivatives as slopes of tangent lines. For ML, read them as **sensitivity**: if I nudge this input a little, how much does the output move, and in which direction?

\`\`\`text
f'(x) ≈ (f(x + h) − f(x − h)) / (2h)     for a small h   (the "central difference")
\`\`\`

The rules you'll actually need:

| function | derivative | where it shows up |
|---|---|---|
| \`x²\` | \`2x\` | squared error |
| \`(a·x + b)²\` | \`2a(a·x + b)\` | chain rule: outer × inner |
| \`ln x\` | \`1/x\` | log-likelihood, log loss |
| \`eˣ\` | \`eˣ\` | logistic function |
| \`σ(z) = 1/(1 + e⁻ᶻ)\` | \`σ(z)(1 − σ(z))\` | logistic regression, neural nets |

\`\`\`pyrun
import numpy as np

f = lambda x: x ** 2
for h in [1e-1, 1e-3, 1e-5, 1e-12]:
    approx = (f(3 + h) - f(3 - h)) / (2 * h)
    print(f"h = {h:<6g}  slope at x = 3 ≈ {approx:.10f}   (exact: 6)")
\`\`\`

Smaller h is better, until floating-point round-off takes over (look at h = 1e-12). Something around 1e-5 is a safe default.

## A loss is a function of the weights

Fit \`charges = b + w·visits\` (charges in $ thousands). For fixed data, the **mean squared error** depends only on the weights:

\`\`\`text
L(b, w) = (1/n) Σ (b + w·xᵢ − yᵢ)²
\`\`\`

Fix b and look at L as a function of w alone. Its derivative tells you which way to move w:

\`\`\`pyrun
${XY}
import matplotlib.pyplot as plt

b = 5.0
L = lambda w: np.mean((b + w * x - y) ** 2)
dL = lambda w: np.mean(2 * (b + w * x - y) * x)     # chain rule: 2·error·(inner derivative = x)

ws = np.linspace(0, 8, 200)
w0 = 2.0
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.plot(ws, [L(w) for w in ws], label='MSE as a function of w')
ax.plot(ws, L(w0) + dL(w0) * (ws - w0), '--', label=f'tangent at w = {w0}: slope {dL(w0):.0f}')
ax.scatter([w0], [L(w0)], zorder=3)
ax.set_ylim(0, L(0) * 1.1); ax.set_xlabel('w ($k per visit)'); ax.set_ylabel('MSE'); ax.legend()
plt.show()
\`\`\`

At w = 2 the slope is negative: increasing w lowers the loss. The minimum is where the slope is **zero**.

## Partial derivatives and the gradient

With two weights, a **partial derivative** asks the same question about one weight while **holding the others fixed**: ∂L/∂w treats b as a constant. You've used this idea since the regression lessons: in \`charges = 8.68 + 4151.67·visits + 1624.07·inpatient_days\`, the coefficient 4,151.67 **is** ∂(prediction)/∂visits, "holding inpatient days constant".

The **gradient** collects all partial derivatives into one vector:

\`\`\`text
∇L = [ ∂L/∂b , ∂L/∂w ]
\`\`\`

It points in the direction of **steepest increase** of L, and its length says how steep. So **−∇L points downhill**: that's the entire idea behind gradient descent (next lesson).

\`\`\`pyrun
${XY}
import matplotlib.pyplot as plt

xs = (x - x.mean()) / x.std()                      # standardized visits (rounder bowl, easier to see)
L = lambda b, w: np.mean((b + w * xs - y) ** 2)
def grad(b, w):
    e = b + w * xs - y                              # errors (prediction − actual)
    return np.array([2 * e.mean(), 2 * (e * xs).mean()])

B, W = np.meshgrid(np.linspace(0, 60, 120), np.linspace(-15, 35, 120))
fig, ax = plt.subplots(figsize=(5.5, 4.5))
ax.contour(B, W, np.vectorize(L)(B, W), levels=20)
for b0, w0 in [(5, -10), (50, 25), (10, 25), (55, -5)]:
    g = grad(b0, w0)
    step = -g / np.linalg.norm(g) * 6               # unit arrow in the downhill direction
    ax.annotate('', xy=(b0 + step[0], w0 + step[1]), xytext=(b0, w0), arrowprops=dict(arrowstyle='->', color='crimson', lw=2))
ax.set_xlabel('b (intercept)'); ax.set_ylabel('w (slope)'); ax.set_title('Loss contours and −gradient (downhill) arrows')
plt.show()
\`\`\`

Each red arrow crosses the contour lines at a right angle: the steepest way down.

## The gradient of MSE

Apply the chain rule to \`L = (1/n) Σ eᵢ²\` with error \`eᵢ = b + w·xᵢ − yᵢ\`:

\`\`\`text
∂L/∂b = (2/n) Σ eᵢ            (average error, times 2)
∂L/∂w = (2/n) Σ eᵢ · xᵢ       (error weighted by the feature, times 2)

Matrix form, with X including a column of ones:   ∇L = (2/n) Xᵀ (X w − y)
\`\`\`

Set the gradient to zero and you get \`XᵀX w = Xᵀy\`: the **normal equation** from math-2. The closed-form solution is simply "the point where the gradient vanishes".

## A numerical gradient check

Hand-derived gradients are easy to get subtly wrong (a missing 2, a sign, a forgotten chain-rule factor). The standard safeguard: compare with finite differences, one weight at a time.

\`\`\`pyrun
${XY}

X = np.column_stack([np.ones(len(x)), x])
w = np.array([5.0, 3.0])

def loss(w):
    return np.mean((X @ w - y) ** 2)

analytic = 2 / len(y) * X.T @ (X @ w - y)

h = 1e-5
numeric = np.array([(loss(w + h * e) - loss(w - h * e)) / (2 * h) for e in np.eye(len(w))])

print('analytic:', analytic)
print('numeric: ', numeric)
print('relative error:', np.linalg.norm(analytic - numeric) / np.linalg.norm(analytic + numeric))
\`\`\`

A relative error around 1e-7 or smaller means the formula is right; something like 1e-2 means a bug. (\`np.eye(2)\` gives the unit vectors [1, 0] and [0, 1]: nudge one weight at a time.)

> **On the job:** Derivatives show up as **sensitivities** far more than as calculus homework: "how much does predicted readmission risk rise per extra inpatient day?" (a marginal effect), "if we raise the price 1%, what happens to conversions?" (an elasticity, in product and finance pricing), or a bank's "how much does portfolio value move per 1-point rate change?" (duration). For a linear model the answer is the coefficient; for a logistic model it is \`p(1 − p)·β\`, which changes with the patient's baseline risk.

> **Interview tip:** Honest calibration: analyst and product DS interviews **rarely** ask you to differentiate anything. They may ask "what is a gradient?" (the vector of partial derivatives; points uphill; we step the opposite way) or "why do we square errors instead of taking absolute values?" (squares are differentiable everywhere and give a closed form; absolute value has a kink at 0). ML engineer and research roles go deeper. Be able to explain, not to grind algebra.

> **AI in practice:** If an assistant derives a gradient or a custom loss for you, don't trust the algebra: run the numeric check above. It takes five lines and catches the usual slips.

## Common mistakes

- **Dropping the chain-rule factor** (the x in ∂L/∂w).
- **Sign confusion**: with e = prediction − actual, the gradient is +2·mean(e·x). If you define e = actual − prediction, the sign flips.
- **Forgetting the 1/n**: the direction is the same but the size scales with n, which breaks a learning rate tuned on a different dataset size.
- **h too small** in finite differences (round-off) or too big (truncation error).
`,
    resources: [
      yt('3blue1brown essence of calculus derivative paradox', 'Essence of calculus: the paradox of the derivative'),
      khan('gradient multivariable calculus', 'partial derivatives and the gradient'),
      mlcc,
    ],
    practice: [
      {
        id: 'math-4-p1', type: 'numeric', concept: 'derivative',
        prompt: 'f(x) = 3x² + 2x. What is f\'(2)?',
        answer: 14, tolerance: 0,
        explanation: 'f\'(x) = 6x + 2, so f\'(2) = 12 + 2 = **14**. Check numerically: (f(2.00001) − f(1.99999)) / 0.00002 ≈ 14.',
      },
      {
        id: 'math-4-p2', type: 'python', concept: 'numeric-derivative',
        prompt: 'Write `numeric_derivative(f, x, h=1e-5)` that returns the **central-difference** approximation of f\'(x). (Graded by calling it on x³, sin and exp.)',
        starter: `import numpy as np

def numeric_derivative(f, x, h=1e-5):
    return None  # your code here
`,
        solution: `import numpy as np

def numeric_derivative(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)`,
        resultVar: '',
        check: `import numpy as np
v = numeric_derivative(lambda t: t ** 3, 2.0)
assert v is not None, "numeric_derivative returned None: replace the placeholder."
assert abs(v - 12) < 1e-4, f"d/dx x³ at x = 2 should be about 12; got {v}."
assert abs(numeric_derivative(np.sin, 0.0) - 1) < 1e-6, "d/dx sin(x) at 0 should be about 1."
assert abs(numeric_derivative(np.exp, 1.0) - np.e) < 1e-5, "d/dx eˣ at 1 should be about e (2.71828)."
assert abs(numeric_derivative(lambda t: 5.0, 3.0)) < 1e-9, "The derivative of a constant is 0."`,
        hint: 'Evaluate f a little to the right and a little to the left of x, subtract, divide by the total width 2h.',
        explanation: 'The central difference `(f(x + h) − f(x − h)) / (2h)` has error proportional to h², much smaller than the one-sided `(f(x + h) − f(x)) / h` (error proportional to h). It is the workhorse of gradient checking.',
      },
      {
        id: 'math-4-p3', type: 'python', concept: 'mse-gradient',
        prompt: 'For the model `ŷ = b + w·x` with x = `visits` and y = `total_charges / 1000`, compute the **analytic gradient of the MSE** at **b = 5, w = 3**: `∂L/∂b = 2·mean(e)` and `∂L/∂w = 2·mean(e·x)`, where `e = ŷ − y`. Store `[∂L/∂b, ∂L/∂w]` in `result` (a list or array, in that order).',
        starter: XY + `

b, w = 5.0, 3.0
result = None  # your code here
`,
        solution: XY + `

b, w = 5.0, 3.0
e = b + w * x - y
result = np.array([2 * e.mean(), 2 * (e * x).mean()])`,
        tolerance: 1e-6,
        orderMatters: true,
        hint: 'Compute the error vector `e = b + w * x - y` first; both partial derivatives are averages of it.',
        explanation: 'Both partials are negative (≈ −15.6 and ≈ −116.8): increasing b or w would lower the loss, so the current model under-predicts. ∂L/∂w is larger because each error is multiplied by x (visits are around 6).',
      },
      {
        id: 'math-4-p4', type: 'mcq', concept: 'gradient',
        prompt: 'At the current weights, ∂L/∂w = −120 and ∂L/∂b = +4. To reduce the loss with a small step, you should…',
        choices: [
          'increase w a lot and decrease b a little (move along −∇L)',
          'decrease w and increase b (move along ∇L)',
          'change only b, because its partial derivative is positive',
          'stop: a negative partial derivative means you are at the minimum',
        ],
        answer: 0,
        explanation: 'The gradient [4, −120] points uphill, so step in the direction of −∇L = [−4, +120]: b down slightly, w up a lot. A minimum has **all** partials equal to zero, not negative.',
      },
      {
        id: 'math-4-p5', type: 'python', concept: 'gradient-check',
        prompt: 'Write `mse_grad(w, X, y)` returning the gradient of `mean((X @ w − y)²)` as a NumPy array, using the matrix formula `(2/n) Xᵀ(Xw − y)`. The check compares it with a numerical gradient at several random weight vectors on the practice data (X = ones, `visits`, `inpatient_days`; y in $ thousands).',
        starter: `import numpy as np

def mse_grad(w, X, y):
    return None  # your code here
`,
        solution: `import numpy as np

def mse_grad(w, X, y):
    return 2 / len(y) * X.T @ (X @ w - y)`,
        resultVar: '',
        check: FEAT + `
X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy() / 1000
loss = lambda w: np.mean((X @ w - y) ** 2)
rng = np.random.default_rng(0)
for _ in range(3):
    w = rng.normal(0, 5, size=3)
    g = mse_grad(w, X, y)
    assert g is not None, "mse_grad returned None: replace the placeholder."
    g = np.asarray(g, dtype=float)
    assert g.shape == (3,), f"The gradient should have one entry per weight (shape (3,)); got shape {g.shape}."
    num = np.array([(loss(w + 1e-5 * e) - loss(w - 1e-5 * e)) / 2e-5 for e in np.eye(3)])
    rel = np.linalg.norm(g - num) / np.linalg.norm(g + num)
    assert rel < 1e-5, f"Your gradient disagrees with the numerical gradient (relative error {rel:.2g}). Check the factor 2/n, the sign of the error, and X.T."`,
        hint: '`X @ w - y` is the error vector (n,); `X.T @ errors` gives one number per weight (p,). Multiply by 2/n.',
        explanation: '`X.T @ (X @ w − y)` sums, for each weight, the errors weighted by that feature: exactly the per-weight formulas, stacked. This one line works for any number of features, and the numerical check is how you would catch a bug in it.',
      },
    ],
    quiz: [
      {
        id: 'math-4-q1', type: 'numeric', concept: 'chain-rule',
        prompt: 'g(x) = (2x − 1)². What is g\'(2)?',
        answer: 12, tolerance: 0,
        explanation: 'Chain rule: g\'(x) = 2(2x − 1) · 2 = 4(2x − 1). At x = 2: 4 × 3 = **12**. Forgetting the inner derivative (the ·2) gives 6.',
      },
      {
        id: 'math-4-q2', type: 'mcq', concept: 'partial-derivative',
        prompt: 'A model predicts `charges = 8.68 + 4151.67·visits + 1624.07·inpatient_days`. What is the partial derivative of predicted charges with respect to `inpatient_days`?',
        choices: [
          '1,624.07: the change in predicted charges per extra inpatient day, holding visits fixed',
          '4,151.67 + 1,624.07, because both features change together',
          '8.68, the intercept',
          'It depends on how many visits the patient has',
        ],
        answer: 0,
        explanation: 'In a linear model each partial derivative is the coefficient, constant everywhere: that is what "holding the other features constant" means. In a model with interactions or a logistic link, the partial would depend on the other features.',
      },
      {
        id: 'math-4-q3', type: 'python', concept: 'mse-gradient',
        prompt: 'With X = [ones, `visits`, `inpatient_days`] (in that order) and y = `total_charges / 1000`, compute the MSE gradient `(2/n) Xᵀ(Xw − y)` at **w = [0, 4, 1]**. Store it in `result` (3 numbers, in column order).',
        starter: FEAT + `

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy() / 1000
result = None  # your code here
`,
        solution: FEAT + `

X = np.column_stack([np.ones(len(pf)), pf['visits'], pf['inpatient_days']])
y = pf['total_charges'].to_numpy() / 1000
w = np.array([0, 4, 1])
result = 2 / len(y) * X.T @ (X @ w - y)`,
        tolerance: 1e-6,
        orderMatters: true,
        explanation: 'The last entry is the most negative: at w = [0, 4, 1] the model under-weights inpatient days (the least-squares value is about 1.62 in $ thousands), so the loss drops fastest by raising that weight. The matrix form gives all partials in one expression.',
      },
      {
        id: 'math-4-q4', type: 'multi', concept: 'gradient',
        prompt: 'Which statements about the gradient of a loss function are true? Select all that apply.',
        choices: [
          'It has one entry per model weight',
          'It points in the direction of steepest increase of the loss',
          'At a minimum of a smooth loss, every entry is zero',
          'Its entries are always negative when the model is underfitting',
          'Setting the MSE gradient to zero for a linear model gives the normal equation',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'The gradient is the vector of partials (one per weight), points uphill, and vanishes at a smooth minimum; zeroing the MSE gradient gives XᵀXw = Xᵀy. The signs depend on which direction each weight needs to move, not on "underfitting" in general.',
      },
      {
        id: 'math-4-q5', type: 'numeric', concept: 'derivative',
        prompt: 'The logistic (sigmoid) function σ(z) = 1 / (1 + e⁻ᶻ) has derivative σ(z)(1 − σ(z)). What is the derivative at **z = 0**?',
        answer: 0.25, tolerance: 0.001,
        explanation: 'σ(0) = 0.5, so the derivative is 0.5 × 0.5 = **0.25**, its maximum: a logistic model is most sensitive to its inputs when the predicted probability is near 50%, and flattens out near 0 or 1.',
      },
      {
        id: 'math-4-q6', type: 'mcq', concept: 'gradient-check',
        prompt: 'Your hand-derived gradient and a central-difference numerical gradient have a **relative error of 0.5**. What is the most likely explanation?',
        choices: [
          'The analytic gradient has a bug (for example a missing factor or wrong sign)',
          'This is normal floating-point round-off',
          'The step size h was 1e-5, which is too small',
          'The loss function has no minimum',
        ],
        answer: 0,
        explanation: 'Round-off with a sensible h gives relative errors around 1e-7 or smaller. 0.5 means the two disagree substantially: the derivation (or code) is wrong. Typical culprits are a missing 2, a missing chain-rule factor, or a sign.',
      },
      {
        id: 'math-4-q7', type: 'mcq', concept: 'interview',
        prompt: 'In a product data scientist interview you are asked: "Why is mean squared error so common as a training loss?" Which answer is strongest?',
        choices: [
          'It is differentiable everywhere, which makes gradient-based optimization and a closed-form solution possible, and it penalizes large errors more heavily; the trade-off is sensitivity to outliers',
          'It is the only loss that scikit-learn supports',
          'Squared errors are always smaller than absolute errors',
          'It guarantees the model is unbiased',
        ],
        answer: 0,
        explanation: 'Name the mathematical convenience (smooth, closed form), the behavior (large errors dominate) and the trade-off (outliers). scikit-learn supports many losses; squared errors are larger than absolute errors whenever |e| > 1; and MSE says nothing about bias by itself.',
      },
    ],
    takeaways: [
      'A derivative is sensitivity: the change in output per unit change in an input. A partial derivative holds the other inputs fixed.',
      'The gradient is the vector of partial derivatives; it points uphill, so −∇L is the fastest way down.',
      'For MSE: ∇L = (2/n) Xᵀ(Xw − y). Setting it to zero gives the normal equation.',
      'Always verify a hand-derived gradient with a central-difference check (relative error ≈ 1e-7 or less).',
    ],
    tips: [
      'When an expression has nested pieces (a square of a linear function, a log of a sigmoid), write the chain rule as outer derivative × inner derivative before simplifying.',
      'In interviews, explain derivatives as "sensitivity" with a business example (price elasticity, marginal effect of length of stay) rather than with symbols.',
    ],
    reflection: 'Explain what the gradient of a loss function is and why its negative is the direction a model should move its weights, using the charges-per-visit model as your example.',
  },
  // ------------------------------------------------------------------
  {
    id: 'math-5',
    title: 'Gradient descent',
    minutes: 35,
    objectives: [
      'Implement batch gradient descent for linear regression with NumPy',
      'Diagnose learning rates that are too small, about right, or too large from the loss curve',
      'Explain why standardizing features makes gradient descent converge much faster',
      'Compare gradient descent with the closed-form solution, and describe stochastic and mini-batch variants',
    ],
    body: `
## The idea

You're on a foggy hillside and want to reach the valley floor. You can't see the valley, but you can feel the slope under your feet. So: take a step downhill, feel again, repeat. That is **gradient descent**:

\`\`\`text
repeat:
    g = ∇L(w)          # gradient at the current weights (last lesson)
    w = w − η · g      # step downhill; η (eta) is the learning rate
until the loss stops improving
\`\`\`

It's how logistic regression (no closed form), neural networks and large-scale linear models are fitted. You'll rarely write it yourself on the job, but understanding it explains learning rates, convergence warnings, epochs and why scaling matters.

## Gradient descent for linear regression

Same problem as math-2 (charges on visits and inpatient days, now in $ thousands), with the two features **standardized**:

\`\`\`pyrun
${GD}

def mse(w):
    return np.mean((X @ w - y) ** 2)

w = np.zeros(3)
lr = 0.1
for step in range(1, 201):
    grad = 2 / len(y) * X.T @ (X @ w - y)
    w = w - lr * grad
    if step in (1, 5, 20, 50, 200):
        print(f"step {step:3d}  MSE = {mse(w):9.2f}  w = {w.round(3)}")

w_closed = np.linalg.lstsq(X, y, rcond=None)[0]
print('closed form:            ', w_closed.round(3), f'MSE = {mse(w_closed):.2f}')
\`\`\`

Within about 50 steps gradient descent lands on the closed-form answer. The weights are in **standardized units**: about 9.63 ($ thousands) per standard deviation of visits. To report them in original units, divide by each feature's SD (and adjust the intercept):

\`\`\`pyrun
${GD}

w = np.linalg.lstsq(X, y, rcond=None)[0]
mu, sd = Xraw.mean(axis=0), Xraw.std(axis=0)
slopes = w[1:] / sd                         # $k per visit, $k per inpatient day
intercept = w[0] - (w[1:] * mu / sd).sum()
print('original units ($k):', round(intercept, 4), slopes.round(4))   # matches math-2: 0.0087, 4.1517, 1.6241
\`\`\`

## The learning rate

\`\`\`pyrun
${GD}
import matplotlib.pyplot as plt

def run(lr, steps=60):
    w, losses = np.zeros(3), []
    for _ in range(steps):
        w = w - lr * 2 / len(y) * X.T @ (X @ w - y)
        losses.append(np.mean((X @ w - y) ** 2))
    return losses

fig, ax = plt.subplots(figsize=(7, 4))
for lr in [0.005, 0.1, 0.5, 0.8]:
    ax.plot(run(lr), label=f'learning rate {lr}')
ax.set_yscale('log'); ax.set_xlabel('iteration'); ax.set_ylabel('MSE (log scale)')
ax.set_ylim(300, 1e5); ax.legend(); ax.set_title('Too small crawls, too big blows up')
plt.show()
\`\`\`

- **Too small** (0.005): every step is safe but tiny; you'd need thousands of iterations.
- **About right** (0.1, 0.5): the loss drops quickly and flattens at the minimum.
- **Too large** (0.8): each step overshoots the valley and lands higher on the other side; the loss grows without bound (diverges).

For MSE there's a precise limit: the learning rate must be below 2 / (largest eigenvalue of the Hessian \`(2/n)XᵀX\`), about 0.77 here. That's the eigenvalue idea from math-3 showing up again. In practice you try a few values on a log scale (0.001, 0.01, 0.1, 1) and watch the loss curve.

## Why standardize first?

When features have very different scales, the loss surface is a long, narrow valley instead of a round bowl. Gradient descent zigzags across the narrow direction and crawls along the long one, and the largest safe learning rate is set by the steepest direction. On our data:

\`\`\`pyrun
${GD}

def iterations_to_converge(A, lr, tol=1e-6, max_iter=5000):
    best = np.mean((A @ np.linalg.lstsq(A, y, rcond=None)[0] - y) ** 2)
    w = np.zeros(A.shape[1])
    for i in range(1, max_iter + 1):
        w = w - lr * 2 / len(y) * A.T @ (A @ w - y)
        if np.mean((A @ w - y) ** 2) - best < tol:
            return i
    return f'not converged after {max_iter}'

A_raw = np.column_stack([np.ones(len(Xraw)), Xraw])
print('standardized, lr = 0.5  :', iterations_to_converge(X, 0.5))
print('raw features, lr = 0.015:', iterations_to_converge(A_raw, 0.015), '(lr = 0.02 already diverges)')
\`\`\`

Standardized features converge in single digits; raw features need well over a thousand iterations at the largest learning rate that doesn't diverge. With dollar-scale features it would be far worse. This is why scikit-learn's \`LogisticRegression\` sometimes prints **\`ConvergenceWarning: lbfgs failed to converge\`**: the first fix is to scale the features (a \`StandardScaler\` in the pipeline), and only then raise \`max_iter\`.

## Closed form vs gradient descent

| | normal equation / lstsq | gradient descent |
|---|---|---|
| answer | exact, one shot | approximate, iterative |
| tuning | none | learning rate, iterations |
| cost | about p³ (fine for hundreds or thousands of features) | about n·p per step |
| works for | linear regression (and ridge) | any differentiable loss: logistic regression, neural nets |
| data | must fit in memory | can stream in batches |

## Stochastic and mini-batch gradient descent

Batch gradient descent uses **all n rows** for every step. With 100 million rows that is slow, so:

- **Stochastic gradient descent (SGD)**: estimate the gradient from **one random row** per step. Very noisy, very cheap.
- **Mini-batch**: use a random batch of, say, 32–512 rows. The standard in deep learning: noise averages out, and batches suit GPUs.
- One pass through all the data is an **epoch**. Because steps are noisy, the learning rate is usually decreased over time, or an adaptive optimizer such as Adam is used.

\`\`\`pyrun
${GD}

rng = np.random.default_rng(42)
w, lr, batch = np.zeros(3), 0.05, 32
for epoch in range(20):
    order = rng.permutation(len(y))                    # shuffle each epoch
    for start in range(0, len(y), batch):
        idx = order[start:start + batch]
        Xb, yb = X[idx], y[idx]
        w = w - lr * 2 / len(idx) * Xb.T @ (Xb @ w - yb)
print('mini-batch SGD:', w.round(2))
print('closed form:   ', np.linalg.lstsq(X, y, rcond=None)[0].round(2))
\`\`\`

Close, but not exact: with a constant learning rate, SGD keeps jittering around the minimum. scikit-learn's \`SGDRegressor\` and \`SGDClassifier\` implement this for large datasets.

One more caution: MSE for a linear model is **convex** (a single bowl), so gradient descent with a sensible learning rate finds the global minimum. Neural network losses are not convex; there, gradient descent finds a good-enough low point, with no guarantee it is the lowest.

> **On the job:** You'll meet learning rates mostly as hyperparameters: gradient-boosting libraries (XGBoost, LightGBM) have a \`learning_rate\` that shrinks each new tree's contribution (smaller rate, more trees, usually better generalization), and neural networks are trained with SGD-type optimizers. Knowing what the knob does makes tuning much less of a guessing game.

> **Interview tip:** "Explain gradient descent" is one of the most common ML-concept questions for DS roles. A strong answer in 30 seconds: define a loss, compute its gradient (the direction of steepest increase), step the opposite way scaled by a learning rate, repeat until the loss stops improving; too big a rate diverges, too small is slow; scale features; SGD and mini-batches use samples of rows for speed. You are unlikely to be asked to derive it on a whiteboard in a product or analyst loop.

> **AI in practice:** Large language models are trained with exactly this loop (mini-batch gradient descent with an adaptive optimizer) on a cross-entropy loss, which is next lesson's topic, over billions of examples. The math you just ran is the same; only the scale differs.

## Common mistakes

- **Not scaling features**, then blaming the learning rate.
- **Judging convergence by a fixed iteration count** without looking at the loss curve.
- **Reporting standardized coefficients as if they were in original units.**
- **Not shuffling** between epochs in SGD (ordered data, e.g. sorted by date, biases the steps).
`,
    resources: [
      yt('StatQuest gradient descent step by step', 'StatQuest: gradient descent, step by step'),
      mlcc,
      { title: 'scikit-learn: stochastic gradient descent', url: 'https://scikit-learn.org/stable/modules/sgd.html', kind: 'docs' as const },
    ],
    practice: [
      {
        id: 'math-5-p1', type: 'python', concept: 'gradient-descent',
        prompt: 'Take **one** gradient descent step from `w = [0, 0, 0]` with learning rate **0.1**, using the gradient `(2/n) Xᵀ(Xw − y)` (X and y are set up in the starter). Store the new weight vector in `result`.',
        starter: GD + `

w = np.zeros(3)
result = None  # your code here
`,
        solution: GD + `

w = np.zeros(3)
grad = 2 / len(y) * X.T @ (X @ w - y)
result = w - 0.1 * grad`,
        orderMatters: true,
        hint: 'Compute `grad` with the formula, then `w - 0.1 * grad`.',
        explanation: 'About [6.16, 2.39, 2.14]. At w = 0 every prediction is 0, so the gradient is −(2/n)Xᵀy: the first entry is −2 × mean(y) (mean charges ≈ $30.8k), which is why the intercept moves first and fastest.',
      },
      {
        id: 'math-5-p2', type: 'python', concept: 'gradient-descent',
        prompt: 'Run gradient descent from zeros with learning rate **0.1** for **1,000 iterations**. Store the final weights in `result`; they should match `np.linalg.lstsq` to several decimals.',
        starter: GD + `

result = None  # your code here
`,
        solution: GD + `

w = np.zeros(3)
for _ in range(1000):
    w = w - 0.1 * 2 / len(y) * X.T @ (X @ w - y)
result = w`,
        tolerance: 1e-4,
        orderMatters: true,
        hint: 'Put the update `w = w - lr * grad` inside a `for _ in range(1000):` loop, recomputing the gradient each time.',
        explanation: 'About [30.81, 9.63, 7.90]: the same as the closed form. The intercept equals mean charges ($30.8k) because the standardized features have mean 0.',
      },
      {
        id: 'math-5-p3', type: 'python', concept: 'learning-rate',
        prompt: 'For each learning rate in `[0.001, 0.01, 0.1, 0.5]`, run **100** iterations of gradient descent from zeros and record the final MSE. Store a dict `{learning_rate: final_mse}` in `result` (float keys as given, unrounded MSE).',
        starter: GD + `

rates = [0.001, 0.01, 0.1, 0.5]
result = None  # your code here
`,
        solution: GD + `

rates = [0.001, 0.01, 0.1, 0.5]
result = {}
for lr in rates:
    w = np.zeros(3)
    for _ in range(100):
        w = w - lr * 2 / len(y) * X.T @ (X @ w - y)
    result[lr] = np.mean((X @ w - y) ** 2)`,
        tolerance: 1e-4,
        hint: 'Loop over the rates; inside, reset `w = np.zeros(3)` and run 100 updates; compute `np.mean((X @ w - y) ** 2)` at the end.',
        explanation: 'With 100 iterations, 0.001 is still far from the minimum (MSE ≈ 1,112), 0.01 is closer (≈ 375), and 0.1 and 0.5 have both reached the minimum (≈ 356.8). Too small a learning rate wastes compute; the minimum itself does not depend on the rate.',
      },
      {
        id: 'math-5-p4', type: 'mcq', concept: 'learning-rate',
        prompt: 'Your training loss goes 410, 1,250, 9,800, 81,000, … and then `inf`. What is the most likely fix?',
        choices: [
          'Lower the learning rate (and check that features are scaled)',
          'Raise the learning rate so it escapes faster',
          'Train for more iterations',
          'Switch the loss from MSE to MAE',
        ],
        answer: 0,
        explanation: 'A loss that grows geometrically is the signature of overshooting: each step lands farther up the other side of the valley. Lower the rate; unscaled features make this more likely because the steepest direction sets the maximum safe rate. More iterations only make it worse.',
      },
      {
        id: 'math-5-p5', type: 'python', concept: 'mini-batch-sgd',
        prompt: 'Write `minibatch_gd(X, y, lr=0.05, epochs=20, batch_size=32, seed=0)` that runs **mini-batch gradient descent** from zeros: each epoch, shuffle the row order with `np.random.default_rng(seed)`, then update on consecutive batches using the batch gradient `(2/b) Xbᵀ(Xb w − yb)`. Return the weights. (Graded by checking that the result is within $0.5k of the least-squares weights on the practice data.)',
        starter: `import numpy as np

def minibatch_gd(X, y, lr=0.05, epochs=20, batch_size=32, seed=0):
    rng = np.random.default_rng(seed)
    w = np.zeros(X.shape[1])
    # your code here
    return None
`,
        solution: `import numpy as np

def minibatch_gd(X, y, lr=0.05, epochs=20, batch_size=32, seed=0):
    rng = np.random.default_rng(seed)
    w = np.zeros(X.shape[1])
    for _ in range(epochs):
        order = rng.permutation(len(y))
        for start in range(0, len(y), batch_size):
            idx = order[start:start + batch_size]
            Xb, yb = X[idx], y[idx]
            w = w - lr * 2 / len(idx) * Xb.T @ (Xb @ w - yb)
    return w`,
        resultVar: '',
        check: GD + `
w_ls = np.linalg.lstsq(X, y, rcond=None)[0]
w = minibatch_gd(X, y)
assert w is not None, "minibatch_gd returned None: return the weight vector."
w = np.asarray(w, dtype=float)
assert w.shape == (3,), f"Return one weight per column of X (shape (3,)); got {w.shape}."
assert np.all(np.abs(w - w_ls) < 0.5), f"Weights {w.round(2)} are not within 0.5 of least squares {w_ls.round(2)}: check the update and the batch gradient."
w2 = minibatch_gd(X, y, lr=0.1, epochs=300, batch_size=500)
assert np.all(np.abs(w2 - w_ls) < 0.05), "With batch_size equal to n, mini-batch GD is ordinary batch GD and should land very close to least squares."`,
        hint: 'Two loops: over epochs (shuffle with `rng.permutation(len(y))`), then over `range(0, len(y), batch_size)` slices of the shuffled order. Divide the batch gradient by the batch length (the last batch can be smaller).',
        explanation: 'Each update sees only 32 rows, so it is cheap and noisy; 20 epochs is 320 updates. With batch_size = n it becomes ordinary gradient descent, and with batch_size = 1 it is pure SGD. Dividing by the actual batch length keeps the step size consistent for a short final batch.',
      },
    ],
    quiz: [
      {
        id: 'math-5-q1', type: 'mcq', concept: 'gradient-descent',
        prompt: 'Which update rule is gradient descent (η = learning rate)?',
        choices: ['w ← w − η·∇L(w)', 'w ← w + η·∇L(w)', 'w ← w − ∇L(w) / η', 'w ← η·w − ∇L(w)'],
        answer: 0,
        explanation: 'The gradient points uphill, so subtract it, scaled by the learning rate. Adding it is gradient **ascent** (used when maximizing, e.g. a log-likelihood directly). Dividing by η would make small learning rates take huge steps.',
      },
      {
        id: 'math-5-q2', type: 'numeric', concept: 'gradient-descent',
        prompt: 'L(w) = (w − 3)². Starting at w = 0 with learning rate 0.1, what is w after **one** gradient descent step?',
        answer: 0.6, tolerance: 0.001,
        explanation: 'L\'(w) = 2(w − 3) = −6 at w = 0. Update: 0 − 0.1 × (−6) = **0.6**. Each step here closes 20% of the remaining gap to 3 (the factor 1 − 2η = 0.8).',
      },
      {
        id: 'math-5-q3', type: 'python', concept: 'gradient-descent',
        prompt: 'Product: fit `projects = b + w·sessions` per user (counts of `create_project` and `session_start` events; all 1,500 users, 0 if none) by **gradient descent on standardized sessions** (`(s − s.mean()) / s.std()`, NumPy ddof = 0), learning rate 0.1, 500 iterations from zeros. Convert the slope back to **projects per session** (divide by the SD of sessions) and store it in `result` (unrounded).',
        starter: `import numpy as np
import pandas as pd

ev = pd.read_csv('events.csv')
counts = ev.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
s = counts['session_start'].to_numpy(dtype=float)
y = counts['create_project'].to_numpy(dtype=float)
result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd

ev = pd.read_csv('events.csv')
counts = ev.pivot_table(index='user_id', columns='event_name', values='event_id', aggfunc='count', fill_value=0)
s = counts['session_start'].to_numpy(dtype=float)
y = counts['create_project'].to_numpy(dtype=float)

z = (s - s.mean()) / s.std()
X = np.column_stack([np.ones(len(z)), z])
w = np.zeros(2)
for _ in range(500):
    w = w - 0.1 * 2 / len(y) * X.T @ (X @ w - y)
result = w[1] / s.std()`,
        tolerance: 1e-4,
        explanation: 'About 0.50 projects per session: the same slope the normal equation gave in math-2. Gradient descent and the closed form agree; the standardization only changes the path, not the destination.',
      },
      {
        id: 'math-5-q4', type: 'mcq', concept: 'learning-rate',
        prompt: 'After 10,000 iterations the loss is still falling slowly and steadily, with no oscillation. What is the most likely issue?',
        choices: [
          'The learning rate is too small (or the features are unscaled, which forces a small rate)',
          'The learning rate is too large',
          'The model has reached the global minimum',
          'The gradient formula has the wrong sign',
        ],
        answer: 0,
        explanation: 'Slow, smooth, steady improvement means tiny steps. Too large a rate shows up as oscillation or divergence; at the minimum the loss would be flat; a wrong sign would make the loss increase.',
      },
      {
        id: 'math-5-q5', type: 'multi', concept: 'mini-batch-sgd',
        prompt: 'Which statements about stochastic and mini-batch gradient descent are true? Select all that apply.',
        choices: [
          'Each update uses a random subset of rows, so it is cheaper but noisier than a full-batch update',
          'One epoch is one pass through the whole training set',
          'With a constant learning rate, the weights keep jittering around the minimum instead of settling exactly',
          'It always reaches a lower loss than the closed-form solution',
          'Rows should be shuffled between epochs',
        ],
        answers: [0, 1, 2, 4],
        explanation: 'Mini-batches trade exactness for speed and scale; an epoch is a full pass; constant-rate SGD hovers near the optimum (hence decaying rates or Adam); shuffling avoids biased sequences of updates. For linear regression, nothing beats the exact least-squares minimum on training loss.',
      },
      {
        id: 'math-5-q6', type: 'mcq', concept: 'feature-scaling',
        prompt: 'scikit-learn\'s `LogisticRegression` warns `ConvergenceWarning: lbfgs failed to converge` on a dataset with `income` (in dollars), `age` and several 0/1 flags. What should you try **first**?',
        choices: [
          'Standardize the numeric features (e.g. StandardScaler in a pipeline), then refit',
          'Ignore the warning: the coefficients are fine',
          'Remove the 0/1 flags',
          'Set max_iter=1 to speed it up',
        ],
        answer: 0,
        explanation: 'Wildly different scales make the loss surface a narrow valley, so the iterative solver needs many more steps. Scaling usually fixes it; raising `max_iter` is the second option. Ignoring it may leave you with unconverged coefficients.',
      },
      {
        id: 'math-5-q7', type: 'mcq', concept: 'convexity',
        prompt: 'Does gradient descent always find the best possible weights?',
        choices: [
          'For convex losses like MSE in linear regression or log loss in logistic regression, yes (with a suitable learning rate); for non-convex losses like neural networks, it finds a good low point with no guarantee it is the lowest',
          'Yes, for every model',
          'No, never: it only finds local minima',
          'Only if you use mini-batches',
        ],
        answer: 0,
        explanation: 'Convex losses have one bowl-shaped minimum, so any downhill path reaches it. Neural network losses have many valleys and saddle points; in practice the solutions SGD finds work well, but optimality is not guaranteed. Mini-batching does not change convexity.',
      },
    ],
    takeaways: [
      'Gradient descent: w ← w − η·∇L(w), repeated until the loss stops improving. It fits models with no closed form.',
      'Learning rate: too small crawls, too large oscillates or diverges. Read the loss curve; try rates on a log scale.',
      'Standardize features: it turns a narrow valley into a round bowl, allowing bigger steps and much faster convergence (and fixes many ConvergenceWarnings).',
      'SGD and mini-batch use random subsets of rows per step: cheaper and noisier; an epoch is a full pass. Convex losses (linear/logistic regression) have one minimum; neural nets don\'t.',
    ],
    tips: [
      'Plot the loss per iteration on a log scale whenever you train something iteratively: it tells you immediately whether the learning rate is sensible.',
      'When reporting coefficients from a model fitted on standardized data, say so ("per standard deviation of visits") or convert back to original units.',
    ],
    reflection: 'Explain gradient descent in 30 seconds as you would in an interview, including what goes wrong with a learning rate that is too large and why you scale features first.',
  },
  // ------------------------------------------------------------------
  {
    id: 'math-6',
    title: 'Loss functions and maximum likelihood',
    minutes: 35,
    objectives: [
      'Choose between MSE and MAE, knowing the best constant prediction under each (mean vs median) and how each treats outliers',
      'Compute log loss (cross-entropy) and explain why confident wrong predictions are punished so hard',
      'Find a maximum likelihood estimate for Bernoulli data with calculus and numerically, and connect it to log loss',
      'Explain why logistic regression is fitted by minimizing log loss, and read its likelihood output',
    ],
    body: `
## A loss function defines "good"

Every model you fit minimizes some average **loss**. Choosing the loss is choosing what "a good prediction" means, which makes it a business decision as much as a math one.

## MSE vs MAE

| | mean squared error | mean absolute error |
|---|---|---|
| formula | mean((y − ŷ)²) | mean(abs(y − ŷ)) |
| big errors | punished quadratically | punished linearly |
| outliers | very sensitive | robust |
| best constant prediction | the **mean** | the **median** |
| smooth? | yes (closed form, easy gradients) | kink at 0 |

That "best constant" row is worth seeing. Encounter charges in our data are strongly right-skewed (mean about $5,135, median about $1,739). Try every constant prediction and score it:

\`\`\`pyrun
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

y = pd.read_csv('encounters.csv')['total_charge'].to_numpy()
cs = np.linspace(0, 12000, 241)
mse = [np.mean((y - c) ** 2) for c in cs]
mae = [np.mean(np.abs(y - c)) for c in cs]

fig, axes = plt.subplots(1, 2, figsize=(9, 3.2))
axes[0].plot(cs, mse); axes[0].axvline(y.mean(), ls='--', color='crimson'); axes[0].set_title(f'MSE: minimized at the mean (\${y.mean():,.0f})')
axes[1].plot(cs, mae); axes[1].axvline(np.median(y), ls='--', color='crimson'); axes[1].set_title(f'MAE: minimized at the median (\${np.median(y):,.0f})')
for ax in axes: ax.set_xlabel('constant prediction ($)')
plt.show()
\`\`\`

Which should you use? If the business cares about **totals** (budgeting next year's claims cost, forecasting revenue), errors on big cases matter in proportion to their size and the mean is the right target: MSE. If you want the **typical** case and don't want a few catastrophic claims to drag every prediction up (estimating a "typical" visit cost to quote a patient), MAE or the median is better. RMSE (the square root of MSE) is reported because it is in the original units. Huber loss is a compromise: squared for small errors, absolute for large ones.

## Log loss for probabilities

For a yes/no outcome (readmitted, fraud, churned) a model outputs a probability p. The **log loss** (binary cross-entropy) for one prediction is:

\`\`\`text
loss = −[ y·ln(p) + (1 − y)·ln(1 − p) ]       so  y = 1: −ln(p)      y = 0: −ln(1 − p)
\`\`\`

\`\`\`pyrun
import numpy as np

print('Actual outcome y = 1 (the patient was readmitted)')
for p in [0.99, 0.9, 0.6, 0.5, 0.1, 0.01]:
    print(f"  predicted p = {p:<5}  log loss = {-np.log(p):.3f}")
\`\`\`

Being right with confidence costs almost nothing; hedging at 0.5 costs 0.69; being **confidently wrong** (p = 0.01 for something that happened) costs 4.6, and the penalty goes to infinity as p → 0. Log loss rewards **honest, calibrated probabilities**, which is exactly what a risk score used for decisions needs.

## Maximum likelihood: the coin flip

**Likelihood** turns the question around: given the data, how plausible is each parameter value? Flip a coin 10 times and see 7 heads. For a heads-probability p, the probability of that exact sequence is

\`\`\`text
L(p) = p⁷ (1 − p)³          log-likelihood:  ℓ(p) = 7·ln p + 3·ln(1 − p)
\`\`\`

The **maximum likelihood estimate (MLE)** is the p that makes the observed data most probable. Calculus: set the derivative to zero,

\`\`\`text
ℓ'(p) = 7/p − 3/(1 − p) = 0   →   7(1 − p) = 3p   →   p̂ = 7/10 = 0.7
\`\`\`

\`\`\`pyrun
import numpy as np
import matplotlib.pyplot as plt

heads, n = 7, 10
p = np.linspace(0.01, 0.99, 197)
loglik = heads * np.log(p) + (n - heads) * np.log(1 - p)

fig, ax = plt.subplots(figsize=(6, 3.2))
ax.plot(p, loglik)
ax.axvline(p[np.argmax(loglik)], ls='--', color='crimson')
ax.set_xlabel('p (probability of heads)'); ax.set_ylabel('log-likelihood')
ax.set_title(f'MLE: p = {p[np.argmax(loglik)]:.2f}')
plt.show()
\`\`\`

We work with the **log**-likelihood because products of many small probabilities underflow to 0 on a computer, sums are easier to differentiate, and the log doesn't move the maximum. In general, for k successes in n Bernoulli trials, the MLE is **k/n**: the sample proportion you've used since the stats track (the binomial lessons) now has a justification.

## Bernoulli likelihood = log loss

Now give every observation its own predicted probability pᵢ. The log-likelihood of all the 0/1 outcomes is

\`\`\`text
ℓ = Σ [ yᵢ·ln(pᵢ) + (1 − yᵢ)·ln(1 − pᵢ) ]
\`\`\`

which is exactly **minus n times the average log loss**. So **minimizing log loss = maximizing the Bernoulli likelihood**. On our inpatient stays (62 readmissions in 364), the best constant probability is the readmission rate:

\`\`\`pyrun
${INP}
from sklearn.metrics import log_loss

ps = np.linspace(0.01, 0.99, 981)
ll = [np.sum(y * np.log(p) + (1 - y) * np.log(1 - p)) for p in ps]
print('readmission rate       :', round(y.mean(), 4))
print('p maximizing likelihood:', round(ps[np.argmax(ll)], 4))
print('log loss of predicting the rate for everyone:', round(log_loss(y, np.full(len(y), y.mean())), 4))
\`\`\`

(The same logic says that **OLS is the MLE** when errors are normally distributed: maximizing a normal likelihood is minimizing squared error. Loss functions and likelihoods are two views of one idea.)

## Why logistic regression uses log loss

Logistic regression models \`p = σ(b + w·x)\`, with σ the S-shaped logistic function from math-4. It is fitted by **maximum likelihood**, i.e. by minimizing log loss, because:

1. **It matches the data-generating story**: each outcome is a Bernoulli draw with probability p.
2. **It's convex in the weights**, so gradient descent (or the quasi-Newton solvers scikit-learn and statsmodels use) finds the single best answer. MSE wrapped around a sigmoid is not convex.
3. **Strong gradients when confidently wrong**: with MSE the sigmoid flattens out and learning stalls exactly when the model is most wrong.
4. **Calibrated probabilities**: log loss is a *proper scoring rule*, minimized in expectation by reporting the true probability.

\`\`\`pyrun
${INP}
import statsmodels.formula.api as smf
from sklearn.metrics import log_loss

m = smf.logit('readmitted_30d ~ medicaid', data=inp).fit(disp=0)
print(m.params.round(3).to_dict(), ' p-value for medicaid:', round(m.pvalues['medicaid'], 3))
print('odds ratio for Medicaid:', np.exp(m.params['medicaid']).round(3))
print('log-likelihood:', round(m.llf, 3), ' = −n × log loss:', round(-len(y) * log_loss(y, m.predict(inp)), 3))
print('model log loss:', round(log_loss(y, m.predict(inp)), 4), ' vs baseline (constant rate):', round(log_loss(y, np.full(len(y), y.mean())), 4))
\`\`\`

statsmodels reports the maximized **log-likelihood** directly, and it equals −n × log loss. Medicaid stays have higher readmission odds in our data (odds ratio about 1.40), but the coefficient is **not statistically significant** (p ≈ 0.28) and the log loss barely improves on the constant baseline. That's consistent with the stats track's chi-square test of readmission × insurance type (p ≈ 0.675): a difference you can see in a table is not necessarily a signal. (scikit-learn's \`LogisticRegression\` fits the same model but adds an L2 penalty by default, so its coefficients are slightly shrunk; the ML track covers why.)

> **On the job:** Match the loss or metric to the decision. A bank's probability-of-default model is judged on calibration and log loss (or the Brier score) because predicted probabilities feed expected-loss calculations; a hospital's readmission risk score needs calibrated probabilities to size care-management programs; a product churn model that only ranks users for outreach can be judged on ranking metrics like AUC (ML track). For cost forecasts, MSE vs MAE is the "totals vs typical" choice.

> **Interview tip:** Common conceptual questions: "What is maximum likelihood?" (choose the parameters that make the observed data most probable; for a coin it gives k/n), "Why log loss rather than MSE for logistic regression?" (Bernoulli likelihood, convexity, calibrated probabilities), and "MAE or MSE when there are outliers?" (MAE is robust; MSE targets the mean). Product DS interviews ask these in words; deriving the logistic gradient is more of an ML-engineer question.

> **AI in practice:** Large language models are trained to minimize **cross-entropy**, the multi-class version of log loss, on predicting the next token. When a model's training loss is reported, it is usually this number, and "perplexity" is its exponential.

## Common mistakes

- **Computing log loss on hard 0/1 predictions** instead of probabilities (one confident miss gives an infinite loss; scikit-learn clips probabilities slightly to avoid infinity, but the number is meaningless).
- **Comparing log loss across datasets** with different base rates: compare against the constant-rate baseline on the same data.
- **Using MSE because it's the default** when the business question is about the typical case.
- **Saying "likelihood" when you mean "probability"**: probability is about outcomes given parameters; likelihood is about parameters given the observed outcomes.
`,
    resources: [
      yt('StatQuest maximum likelihood clearly explained', 'StatQuest: maximum likelihood, clearly explained'),
      yt('StatQuest logistic regression maximum likelihood', 'StatQuest: logistic regression and maximum likelihood'),
      mlcc,
    ],
    practice: [
      {
        id: 'math-6-p1', type: 'python', concept: 'mse-vs-mae',
        prompt: 'Using encounter `total_charge` as y, score two constant predictions, the **mean** and the **median** of y, under both losses. Store a dict with keys `\'mse_mean\'`, `\'mse_median\'`, `\'mae_mean\'`, `\'mae_median\'` (unrounded) in `result`.',
        starter: `import numpy as np
import pandas as pd

y = pd.read_csv('encounters.csv')['total_charge'].to_numpy()
result = None  # your code here
`,
        solution: `import numpy as np
import pandas as pd

y = pd.read_csv('encounters.csv')['total_charge'].to_numpy()
m, med = y.mean(), np.median(y)
result = {
    'mse_mean': np.mean((y - m) ** 2),
    'mse_median': np.mean((y - med) ** 2),
    'mae_mean': np.mean(np.abs(y - m)),
    'mae_median': np.mean(np.abs(y - med)),
}`,
        tolerance: 0.01,
        hint: 'Compute `m = y.mean()` and `med = np.median(y)`, then the four averages.',
        explanation: 'Each constant wins under its own loss: the mean has the lower MSE, the median the lower MAE. With skewed charges the gap is large, which is why "which loss?" is a real decision and not a technicality.',
      },
      {
        id: 'math-6-p2', type: 'numeric', concept: 'log-loss',
        prompt: 'A fraud model gives a transaction probability **p = 0.2** of being fraud, and it **was** fraud (y = 1). What is the log loss for this prediction (natural log, 3 decimals)?',
        answer: 1.609, tolerance: 0.002,
        explanation: 'For y = 1 the loss is −ln(p) = −ln(0.2) ≈ **1.609**. Had the model said 0.9, the loss would have been 0.105; had it said 0.01, 4.605.',
      },
      {
        id: 'math-6-p3', type: 'python', concept: 'maximum-likelihood',
        prompt: 'For the 364 inpatient stays, evaluate the Bernoulli **log-likelihood** `Σ[y·ln p + (1 − y)·ln(1 − p)]` on the grid `np.linspace(0.01, 0.99, 981)` and store the **p that maximizes it** in `result`.',
        starter: INP + `

ps = np.linspace(0.01, 0.99, 981)
result = None  # your code here
`,
        solution: INP + `

ps = np.linspace(0.01, 0.99, 981)
ll = np.array([np.sum(y * np.log(p) + (1 - y) * np.log(1 - p)) for p in ps])
result = ps[np.argmax(ll)]`,
        tolerance: 0.0005,
        hint: 'Compute the log-likelihood for each p (a loop or list comprehension), then `ps[np.argmax(ll)]`.',
        explanation: 'The grid maximum is 0.17, the grid point closest to the readmission rate 62/364 ≈ 0.1703. The numeric search agrees with the calculus result: the MLE of a Bernoulli probability is the sample proportion.',
      },
      {
        id: 'math-6-p4', type: 'python', concept: 'log-loss',
        prompt: 'Compute the **baseline log loss** for readmission: predict the overall readmission rate for every inpatient stay. Store the average log loss in `result` (unrounded). You may use the formula or `sklearn.metrics.log_loss`.',
        starter: INP + `

result = None  # your code here
`,
        solution: INP + `

p = y.mean()
result = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))`,
        hint: 'With p = y.mean(): `-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))`.',
        explanation: 'About 0.456. Any useful readmission model must beat this number on the same data: it is the "no information" benchmark, like predicting the mean for a regression. Log loss values only mean something relative to such a baseline.',
      },
      {
        id: 'math-6-p5', type: 'mcq', concept: 'logistic-regression',
        prompt: 'Why is logistic regression fitted by minimizing log loss rather than mean squared error on the predicted probabilities?',
        choices: [
          'Log loss is the negative Bernoulli log-likelihood: it is convex in the weights and rewards calibrated probabilities, while MSE through a sigmoid is non-convex and learns slowly from confident mistakes',
          'MSE cannot be computed for numbers between 0 and 1',
          'Log loss always gives higher accuracy',
          'Because scikit-learn does not support MSE',
        ],
        answer: 0,
        explanation: 'Maximum likelihood for 0/1 outcomes gives log loss directly, and it has the nice optimization and calibration properties. MSE can be computed on probabilities (that is the Brier score, a useful evaluation metric), and neither loss guarantees higher accuracy.',
      },
    ],
    quiz: [
      {
        id: 'math-6-q1', type: 'mcq', concept: 'mse-vs-mae',
        prompt: 'A finance team wants a model of next year\'s **total** claims cost for budgeting. A few patients generate enormous claims. Which training loss fits the goal better?',
        choices: [
          'MSE, because it targets the mean, and totals are mean × count, so large claims must count in proportion to their size',
          'MAE, because it ignores the large claims',
          'Log loss, because costs are skewed',
          'It makes no difference which loss you use',
        ],
        answer: 0,
        explanation: 'A budget needs the expected (mean) cost: the median would systematically underestimate total spend when costs are right-skewed. MAE is the right choice for a "typical case" question. Log loss is for probabilities, not dollar amounts.',
      },
      {
        id: 'math-6-q2', type: 'numeric', concept: 'maximum-likelihood',
        prompt: 'In an A/B test variant, **18 of 120** users converted. What is the maximum likelihood estimate of the conversion probability?',
        answer: 0.15, tolerance: 0.0005,
        explanation: 'For Bernoulli/binomial data the MLE is k/n = 18/120 = **0.15**. Setting the derivative of 18·ln p + 102·ln(1 − p) to zero gives the same answer.',
      },
      {
        id: 'math-6-q3', type: 'python', concept: 'logistic-regression',
        prompt: 'Fit `readmitted_30d ~ medicaid` on the inpatient stays with **statsmodels** `smf.logit` (`.fit(disp=0)`). Store the **odds ratio** for Medicaid, `exp(coefficient)`, in `result` (unrounded).',
        starter: INP + `
import statsmodels.formula.api as smf

result = None  # your code here
`,
        solution: INP + `
import statsmodels.formula.api as smf

m = smf.logit('readmitted_30d ~ medicaid', data=inp).fit(disp=0)
result = np.exp(m.params['medicaid'])`,
        tolerance: 1e-4,
        explanation: 'About 1.40: Medicaid stays have about 40% higher odds of readmission in our data. But the p-value is about 0.28, so this could easily be noise, the same conclusion as the stats track\'s chi-square test. With a single 0/1 predictor, the MLE odds ratio equals the odds ratio computed from the 2 × 2 table.',
      },
      {
        id: 'math-6-q4', type: 'python', concept: 'likelihood',
        prompt: 'For the same logistic model, compute the **average log loss** of its fitted probabilities (`m.predict(inp)`) and store **baseline log loss − model log loss** in `result` (unrounded), where the baseline predicts the overall readmission rate for every stay. A positive number means the model beats the baseline.',
        starter: INP + `
import statsmodels.formula.api as smf
from sklearn.metrics import log_loss

m = smf.logit('readmitted_30d ~ medicaid', data=inp).fit(disp=0)
result = None  # your code here
`,
        solution: INP + `
import statsmodels.formula.api as smf
from sklearn.metrics import log_loss

m = smf.logit('readmitted_30d ~ medicaid', data=inp).fit(disp=0)
model_ll = log_loss(y, m.predict(inp))
base_ll = log_loss(y, np.full(len(y), y.mean()))
result = base_ll - model_ll`,
        tolerance: 1e-5,
        explanation: 'About 0.0015: a tiny improvement over knowing nothing but the base rate. In-sample, adding a feature can never make the maximized likelihood worse, so a small positive gap is expected even from a useless feature; the likelihood-ratio test (or held-out data, in the ML track) tells you whether it is real.',
      },
      {
        id: 'math-6-q5', type: 'numeric', concept: 'log-loss',
        prompt: 'A churn model predicts **p = 0.99** that a user will churn, and the user **stays** (y = 0). What is the log loss for this prediction (natural log, 2 decimals)?',
        answer: 4.61, tolerance: 0.01,
        explanation: 'For y = 0 the loss is −ln(1 − p) = −ln(0.01) ≈ **4.61**. One confident miss like this costs as much as about 450 confident hits at p = 0.99 (each costing −ln 0.99 ≈ 0.01).',
      },
      {
        id: 'math-6-q6', type: 'multi', concept: 'maximum-likelihood',
        prompt: 'Which statements are true? Select all that apply.',
        choices: [
          'Maximizing the Bernoulli log-likelihood is the same as minimizing average log loss',
          'OLS regression is the maximum likelihood estimate when errors are normally distributed',
          'We maximize the log-likelihood instead of the likelihood because the log moves the location of the maximum to a better place',
          'The likelihood is a function of the parameters, with the observed data held fixed',
          'The MLE of a Bernoulli probability from k successes in n trials is k/n',
        ],
        answers: [0, 1, 3, 4],
        explanation: 'The log is monotonic, so it does **not** move the maximum: we use it because sums are easier to differentiate and avoid numerical underflow. The other statements are the core facts of this lesson.',
      },
      {
        id: 'math-6-q7', type: 'mcq', concept: 'loss-choice',
        prompt: 'A hospital will use a readmission model\'s predicted probabilities to estimate **how many** patients a care-management program will need to serve next month. Which property matters most?',
        choices: [
          'Calibration: among patients given 20% risk, about 20% should actually be readmitted, which log loss rewards',
          'High accuracy at a 0.5 threshold',
          'The lowest possible MAE on length of stay',
          'The model should output only 0 or 1',
        ],
        answer: 0,
        explanation: 'Summing predicted probabilities estimates the expected count only if they are calibrated. With a 17% base rate, a model can reach about 83% accuracy by predicting "no" for everyone and still be useless for capacity planning. Hard 0/1 outputs throw away the information you need.',
      },
    ],
    takeaways: [
      'MSE targets the mean and punishes big errors; MAE targets the median and is robust to outliers. Choose based on whether totals or the typical case matter.',
      'Log loss = −[y ln p + (1 − y) ln(1 − p)]: tiny for confident correct predictions, huge for confident wrong ones; it rewards calibrated probabilities.',
      'Maximum likelihood picks the parameters that make the observed data most probable; for Bernoulli data the MLE is k/n, and maximizing the likelihood = minimizing log loss.',
      'Logistic regression is fitted by maximum likelihood (log loss): it is convex and gives calibrated probabilities. Always compare log loss with the constant-rate baseline.',
    ],
    tips: [
      'Before choosing a loss or metric, ask "what decision will these predictions drive?" and write that sentence down.',
      'Report a model\'s log loss next to the baseline log loss (predicting the base rate); the raw number alone means little.',
    ],
    reflection: 'Explain maximum likelihood using the coin-flip example, then explain how the same idea leads to log loss for a readmission model.',
  },
];
