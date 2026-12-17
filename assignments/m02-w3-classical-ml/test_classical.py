import itertools
import math

import numpy as np
import pytest

import classical as C


def dataset(n, seed, flip=0.15):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n, 6))
    y = ((X[:, 0] + X[:, 1] ** 2 - 0.5 * X[:, 2]) > 0.8).astype(int)   # features 3-5 are noise
    noise = rng.random(n) < flip
    y[noise] = 1 - y[noise]
    return X, y


def test_impurity():
    y = np.array([0, 0, 1, 1])
    assert C.gini(y) == 0.5 and C.entropy(y) == 1.0
    assert C.gini(np.array([2, 2, 2])) == 0.0 and C.entropy(np.array([2, 2, 2])) == 0.0
    assert math.isclose(C.gini(np.array([0, 1, 2])), 2 / 3)
    assert math.isclose(C.entropy(np.array([0, 1, 2, 2])), 1.5)
    assert C.gini(np.array([], dtype=int)) == 0.0


def test_best_split_hand_example():
    X = np.array([[1.0, 5.0], [2.0, 5.0], [3.0, 5.0], [4.0, 5.0]])
    y = np.array([0, 0, 1, 1])
    assert C.best_split(X, y) == (0, 2.5, 0.5)
    assert C.best_split(X, y, criterion="entropy") == (0, 2.5, 1.0)
    assert C.best_split(X[:, 1:], y) is None                      # a constant feature cannot split
    assert C.best_split(X, y, min_leaf=3) is None
    assert C.best_split(X, np.array([1, 1, 1, 1])) is None        # pure: no gain


def test_tree_memorizes_and_depth_limits():
    X, y = dataset(200, 0)
    full = C.DecisionTree().fit(X, y)
    assert (full.predict(X) == y).mean() == 1.0                   # an unlimited tree memorizes the noise
    stump = C.DecisionTree(max_depth=1).fit(X, y)
    f, t, _ = C.best_split(X, y)
    pred = stump.predict(X)
    assert len(np.unique(pred[X[:, f] <= t])) == 1 and len(np.unique(pred[X[:, f] > t])) == 1


def test_forest_beats_a_single_overfit_tree():
    Xtr, ytr = dataset(400, 0)
    Xte, yte = dataset(1000, 1, flip=0.0)
    tree = (C.DecisionTree().fit(Xtr, ytr).predict(Xte) == yte).mean()
    forest = (C.RandomForest(15).fit(Xtr, ytr).predict(Xte) == yte).mean()
    assert forest >= 0.8 and forest > tree + 0.05


def test_gradient_boosting():
    rng = np.random.default_rng(2)
    X = rng.uniform(-2, 2, (400, 3))
    y = np.sin(2 * X[:, 0]) + 0.5 * X[:, 1] ** 2 + rng.normal(0, 0.1, 400)
    Xt = rng.uniform(-2, 2, (400, 3))
    yt = np.sin(2 * Xt[:, 0]) + 0.5 * Xt[:, 1] ** 2
    g = C.GradientBoostingRegressor(200, 0.1).fit(X, y)
    assert all(a >= b - 1e-12 for a, b in zip(g.history, g.history[1:]))
    assert 1 - np.mean((g.predict(Xt) - yt) ** 2) / yt.var() > 0.9   # R^2 on fresh data


def test_fit_stump_is_optimal():
    X = np.array([[1.0], [2.0], [3.0], [10.0]])
    r = np.array([1.0, 1.0, 1.0, 5.0])
    assert C.fit_stump(X, r) == (0, 6.5, 1.0, 5.0)


def test_binary_metrics():
    y, yhat = [1, 1, 1, 0, 0, 0, 0, 1], [1, 0, 1, 1, 0, 0, 0, 0]
    assert C.confusion(y, yhat) == (2, 1, 2, 3)
    p, r, f = C.precision_recall_f1(y, yhat)
    assert math.isclose(p, 2 / 3) and math.isclose(r, 0.5) and math.isclose(f, 4 / 7)
    assert C.precision_recall_f1([0, 0], [0, 0]) == (0.0, 0.0, 0.0)


def test_roc_auc_matches_pair_counting():
    rng = np.random.default_rng(0)
    y = rng.integers(0, 2, 300)
    s = np.round(rng.normal(size=300) + y, 1)                      # rounding makes many ties
    pos, neg = s[y == 1], s[y == 0]
    pairs = np.mean([(a > b) + 0.5 * (a == b) for a, b in itertools.product(pos, neg)])
    assert math.isclose(C.roc_auc(y, s), pairs, rel_tol=1e-12)
    assert C.roc_auc([0, 0, 1, 1], [0.1, 0.2, 0.8, 0.9]) == 1.0 and C.roc_auc([0, 1], [0.5, 0.5]) == 0.5


def test_average_precision_on_imbalanced_data():
    assert math.isclose(C.average_precision([1, 0, 1, 0, 1], [0.9, 0.8, 0.7, 0.6, 0.5]), (1 + 2 / 3 + 3 / 5) / 3)
    rng = np.random.default_rng(1)
    y = (rng.random(5000) < 0.02).astype(int)                      # 2% positives
    s = rng.normal(size=5000) + 2.0 * y
    assert C.roc_auc(y, s) > 0.9 and C.average_precision(y, s) < 0.5   # ROC looks great; PR tells the truth


def test_kfold_partitions():
    folds = C.kfold_indices(103, 5, seed=0)
    vals = np.concatenate([v for _, v in folds])
    assert sorted(vals.tolist()) == list(range(103))
    assert {len(v) for _, v in folds} == {20, 21}
    for tr, v in folds:
        assert len(set(tr) & set(v)) == 0 and len(tr) + len(v) == 103


def test_smote():
    rng = np.random.default_rng(0)
    X = rng.normal(size=(20, 3))
    new = C.smote(X, 50, k=3, seed=1)
    assert new.shape == (50, 3)
    d2 = ((X[:, None] - X[None]) ** 2).sum(-1)
    np.fill_diagonal(d2, np.inf)
    nn = np.argsort(d2, axis=1)[:, :3]
    for p in new:                                                   # on a segment to one of 3 nearest neighbours
        ok = False
        for i in range(20):
            for j in nn[i]:
                seg = X[j] - X[i]
                lam = (p - X[i]) @ seg / (seg @ seg)
                ok |= 0 <= lam <= 1 and np.allclose(X[i] + lam * seg, p)
        assert ok


def test_welch_and_chi2():
    t, dof = C.welch_t([1, 2, 3, 4], [2, 4, 6, 8, 10])
    se = math.sqrt((5 / 3) / 4 + 10 / 5)
    assert math.isclose(t, (2.5 - 6) / se) and math.isclose(dof, se ** 4 / ((5 / 12) ** 2 / 3 + 2.0 ** 2 / 4))
    stat, dof, exp = C.chi2_independence([[10, 20], [30, 40]])
    np.testing.assert_allclose(exp, [[12, 18], [28, 42]])
    assert dof == 1 and math.isclose(stat, 4 / 12 + 4 / 18 + 4 / 28 + 4 / 42)
