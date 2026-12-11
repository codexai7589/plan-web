import math
from fractions import Fraction

import numpy as np
import pytest

import evalstats as S


def test_mean_and_se_small_example():
    m, se = S.mean_and_se([1, 0, 1, 1, 0])
    assert math.isclose(m, 0.6)
    assert math.isclose(se, math.sqrt(0.3 / 5))  # sample variance 0.3, n = 5


def test_ci95_covers_the_truth_95_percent_of_the_time():
    rng = np.random.default_rng(0)
    p, n, trials = 0.7, 200, 2000
    hits = 0
    for _ in range(trials):
        lo, hi = S.ci95(rng.random(n) < p)
        hits += lo <= p <= hi
    assert 0.93 <= hits / trials <= 0.97


def test_bootstrap_agrees_with_the_normal_interval():
    x = np.random.default_rng(1).normal(0.5, 1.0, 2000)
    lo, hi = S.ci95(x)
    blo, bhi = S.bootstrap_ci(x, n_boot=4000, seed=0)
    half = (hi - lo) / 2
    assert abs(blo - lo) < 0.1 * half and abs(bhi - hi) < 0.1 * half
    assert S.bootstrap_ci(x, n_boot=500, seed=3) == S.bootstrap_ci(x, n_boot=500, seed=3)  # reproducible
    mlo, mhi = S.bootstrap_ci(x, stat=np.median, n_boot=2000)
    assert mlo < np.median(x) < mhi


def test_paired_interval_is_much_tighter_on_correlated_scores():
    rng = np.random.default_rng(2)
    n = 1000
    difficulty = rng.normal(0, 2, n)                       # shared by both models
    u = rng.random(n)                                      # shared luck, so the scores are correlated
    a = (u < 1 / (1 + np.exp(-(difficulty + 0.2)))).astype(float)
    b = (u < 1 / (1 + np.exp(-difficulty))).astype(float)
    pm, plo, phi = S.paired_diff_ci(a, b)
    um, ulo, uhi = S.unpaired_diff_ci(a, b)
    assert math.isclose(pm, a.mean() - b.mean()) and math.isclose(um, pm)
    assert (phi - plo) < 0.5 * (uhi - ulo)
    assert plo > 0                                         # paired: model a is significantly better
    assert ulo < 0                                         # unpaired: the same data looks like a tie


@pytest.mark.parametrize("n,c,k", [(10, 3, 1), (10, 3, 2), (10, 3, 5), (20, 1, 10), (5, 5, 3), (7, 0, 3), (12, 9, 4)])
def test_pass_at_k_matches_the_combinatorial_formula(n, c, k):
    exact = 1 - Fraction(math.comb(n - c, k), math.comb(n, k))
    assert math.isclose(S.pass_at_k(n, c, k), float(exact), rel_tol=1e-12, abs_tol=1e-15)


def test_pass_at_k_properties():
    assert math.isclose(S.pass_at_k(200, 37, 1), 37 / 200)  # pass@1 is the accuracy
    assert S.pass_at_k(200, 0, 100) == 0.0
    assert S.pass_at_k(10, 8, 3) == 1.0                     # n - c < k: some draw must be correct
    # no overflow for big n: C(1000, 100) has 140 digits
    exact = 1 - Fraction(math.comb(997, 100), math.comb(1000, 100))
    assert math.isclose(S.pass_at_k(1000, 3, 100), float(exact), rel_tol=1e-12)
    vals = [S.pass_at_k(100, 5, k) for k in range(1, 50)]
    assert all(x < y for x, y in zip(vals, vals[1:]))       # more tries never hurt


def test_clustered_se():
    rng = np.random.default_rng(3)
    x = (rng.random(300) < 0.6).astype(float)
    # one question per cluster: the plain SE (ddof = 0)
    assert math.isclose(S.clustered_se(x, np.arange(300)), x.std() / math.sqrt(300))
    # every question copied 5 times inside its own cluster: still 100 independent facts
    base = (rng.random(100) < 0.6).astype(float)
    rep, clusters = np.repeat(base, 5), np.repeat(np.arange(100), 5)
    cse = S.clustered_se(rep, clusters)
    assert math.isclose(cse, base.std() / math.sqrt(100))
    naive = rep.std() / math.sqrt(500)
    assert math.isclose(cse / naive, math.sqrt(5))          # the naive SE is too small by sqrt(5)
    # cluster labels can be anything hashable-sortable, e.g. strings
    assert math.isclose(S.clustered_se(rep, clusters.astype(str)), cse)


def test_n_for_se():
    assert S.n_for_se(0.5, 0.01) == 2500   # ±1 point of SE at 50% accuracy needs 2,500 questions
    assert S.n_for_se(0.9, 0.01) == 900
    assert S.n_for_se(0.5, 0.02) == 625
