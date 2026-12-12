"""M2 W3 applied track: classical ML from scratch (NumPy).

Trees, forests and boosting; the metrics for imbalanced problems; cross-validation; SMOTE; and the
two statistical tests interviewers ask about. Gradient-boosted trees are still the baseline to beat on
tabular data, and many ML-engineer loops start with exactly these questions.
Labels are integers 0..K-1 (binary metrics use 0/1).
"""
import math

import numpy as np


# ------------------------------------------------------------------ impurity + splits
def gini(y):
    """1 - sum_k p_k^2 over the classes present in y. Empty -> 0.0."""
    raise NotImplementedError


def entropy(y):
    """-sum_k p_k log2 p_k over the classes present. Empty -> 0.0."""
    raise NotImplementedError


def best_split(X, y, criterion="gini", features=None, min_leaf=1):
    """Exhaustive search over `features` (default: all columns) and thresholds t = midpoints between
    consecutive distinct sorted values of that feature; left = X[:, f] <= t.
    gain = imp(y) - n_left/n * imp(y_left) - n_right/n * imp(y_right), imp = gini or entropy.
    Skip splits that leave fewer than min_leaf samples on a side.
    -> (feature, threshold, gain) with the largest gain (ties: first found, scanning features in the
    given order and thresholds ascending), or None when no split has gain > 1e-12."""
    raise NotImplementedError


# ------------------------------------------------------------------ models
class DecisionTree:
    """CART classifier. A node is {"leaf": class} or {"f": feature, "t": threshold, "left": node,
    "right": node}. A leaf predicts the majority class (ties: smaller class). Stop when depth ==
    max_depth, fewer than min_samples_split samples, the node is pure, or best_split returns None.
    max_features: if set, each node searches only rng.choice(d, max_features, replace=False) features,
    rng = np.random.default_rng(seed) created in fit."""

    def __init__(self, max_depth=None, min_samples_split=2, criterion="gini", max_features=None, seed=0):
        raise NotImplementedError

    def fit(self, X, y):
        raise NotImplementedError

    def _build(self, X, y, depth):
        """Recursively build the node for samples (X, y) at this depth."""
        raise NotImplementedError

    def predict(self, X):
        raise NotImplementedError


class RandomForest:
    """Bagging + random feature subsets. rng = np.random.default_rng(seed). Tree i: bootstrap rows
    rng.integers(0, n, n); DecisionTree(max_depth, max_features=max(1, int(sqrt(d))), seed=seed * 1000 + i).
    predict: majority vote over the trees (ties: smaller class)."""

    def __init__(self, n_trees=25, max_depth=None, seed=0):
        raise NotImplementedError

    def fit(self, X, y):
        raise NotImplementedError

    def predict(self, X):
        raise NotImplementedError


def fit_stump(X, r):
    """Regression stump on residuals r: the (feature, threshold) split, threshold = midpoint between
    consecutive distinct values, that minimizes the total squared error when each side predicts its mean.
    -> (feature, threshold, left_value, right_value). Use sorted prefix sums: O(n log n) per feature."""
    raise NotImplementedError


class GradientBoostingRegressor:
    """Least-squares gradient boosting with stumps. Start at the mean of y; each round fit_stump on the
    residuals y - F and add lr * stump. self.history[i] = training MSE after round i (non-increasing)."""

    def __init__(self, n_rounds=100, lr=0.1):
        raise NotImplementedError

    def fit(self, X, y):
        raise NotImplementedError

    def predict(self, X):
        raise NotImplementedError


# ------------------------------------------------------------------ metrics
def confusion(y, yhat):
    """Binary labels -> (tp, fp, fn, tn)."""
    raise NotImplementedError


def precision_recall_f1(y, yhat):
    """-> (precision, recall, f1); any 0/0 is 0.0."""
    raise NotImplementedError


def roc_auc(y, scores):
    """P(score of a random positive > score of a random negative), ties counting 1/2: the Mann-Whitney
    statistic from average ranks, O(n log n) (no loop over pairs)."""
    raise NotImplementedError


def average_precision(y, scores):
    """Area under the precision-recall curve as a step sum: sort by score descending (assume no ties);
    AP = mean over the positives of precision at their rank. The metric to report on imbalanced data,
    where ROC-AUC looks good even when precision is poor."""
    raise NotImplementedError


# ------------------------------------------------------------------ data + validation
def kfold_indices(n, k, seed=0):
    """perm = np.random.default_rng(seed).permutation(n); folds = np.array_split(perm, k).
    -> list of (train_idx, val_idx); every index is in exactly one val fold."""
    raise NotImplementedError


def smote(X_min, n_new, k=5, seed=0):
    """SMOTE: synthesize minority samples on segments between neighbours. rng = np.random.default_rng(seed).
    For each new sample: i = rng.integers(len(X_min)); j = one of i's k nearest OTHER minority points,
    chosen with rng.integers(k) among them sorted by distance; lam = rng.random();
    new = X_min[i] + lam * (X_min[j] - X_min[i]). -> (n_new, d) array."""
    raise NotImplementedError


# ------------------------------------------------------------------ tests of significance
def welch_t(a, b):
    """Welch's t-test (unequal variances): t = (mean_a - mean_b) / sqrt(va/na + vb/nb) with sample
    variances (ddof=1); dof (Welch-Satterthwaite) = (va/na + vb/nb)^2 / ((va/na)^2/(na-1) + (vb/nb)^2/(nb-1)).
    -> (t, dof)."""
    raise NotImplementedError


def chi2_independence(table):
    """Chi-square test of independence for an R x C table of counts: expected = row_total * col_total /
    total; stat = sum (obs - exp)^2 / exp; dof = (R - 1)(C - 1). -> (stat, dof, expected)."""
    raise NotImplementedError
