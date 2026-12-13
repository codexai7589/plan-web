import math

import numpy as np
import pytest

import stats as St


def test_normal_helpers():
    assert St.norm_cdf(0) == 0.5
    assert St.norm_ppf(0.975) == pytest.approx(1.959963984540054, rel=1e-9)
    assert St.norm_ppf(0.8) == pytest.approx(0.8416212335729143, rel=1e-9)


def test_mean_ci_coverage():
    rng = np.random.default_rng(0)
    hits = 0
    for _ in range(3000):
        lo, hi = St.mean_ci(rng.normal(3.0, 2.0, 200))
        hits += lo <= 3.0 <= hi
    assert hits / 3000 == pytest.approx(0.95, abs=0.012)


def test_bootstrap():
    rng = np.random.default_rng(1)
    x = rng.exponential(1.0, 200)
    lo, hi = St.bootstrap_ci(x, np.mean, 2000, 0.05, np.random.default_rng(2))
    mlo, mhi = St.mean_ci(x)
    assert lo < x.mean() < hi
    assert abs(lo - mlo) < 0.05 and abs(hi - mhi) < 0.05            # agrees with the normal CI for the mean
    lo_m, hi_m = St.bootstrap_ci(x, np.median, 2000, 0.05, np.random.default_rng(3))   # works for any statistic
    assert lo_m < np.median(x) < hi_m
    r = np.random.default_rng(4)
    first = np.mean(x[r.integers(0, 200, 200)])
    lo1, hi1 = St.bootstrap_ci(x, np.mean, 1, 0.05, np.random.default_rng(4))
    assert lo1 == pytest.approx(first) and hi1 == pytest.approx(first)


def test_permutation_test():
    rng = np.random.default_rng(5)
    a, b = rng.normal(0, 1, 30), rng.normal(0, 1, 30)
    assert St.permutation_test(a, b, 999, np.random.default_rng(6)) > 0.05
    c = rng.normal(1.0, 1, 30)
    p = St.permutation_test(a, c, 999, np.random.default_rng(7))
    assert p == pytest.approx(1 / 1000) or p < 0.01
    assert St.permutation_test([1.0, 2.0], [1.0, 2.0], 99, np.random.default_rng(8)) == 1.0


def test_welch():
    a = np.array([1.0, 2.0, 3.0, 4.0])
    b = np.array([2.0, 4.0, 6.0, 8.0, 10.0])
    t, df = St.welch_t(a, b)
    sa, sb = a.var(ddof=1) / 4, b.var(ddof=1) / 5
    assert t == pytest.approx((2.5 - 6.0) / math.sqrt(sa + sb))
    assert df == pytest.approx((sa + sb) ** 2 / (sa ** 2 / 3 + sb ** 2 / 4))


def test_power_and_sample_size():
    assert St.sample_size_two_means(0.5, 1.0) == 63                 # the textbook "medium effect" answer
    assert St.sample_size_two_means(0.25, 1.0) == 252                # half the effect: about 4x the users
    rng = np.random.default_rng(9)
    n, reject = 63, 0
    for _ in range(3000):
        a, b = rng.normal(0, 1, n), rng.normal(0.5, 1, n)
        z = (b.mean() - a.mean()) / math.sqrt(2 / n)
        reject += abs(z) > 1.96
    assert reject / 3000 == pytest.approx(0.8, abs=0.03)              # the power you asked for


def test_multiple_comparisons():
    p = np.array([0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216])
    np.testing.assert_array_equal(St.bonferroni(p), [True] + [False] * 9)
    np.testing.assert_array_equal(St.benjamini_hochberg(p), [True, True] + [False] * 8)
    shuffled = np.array([0.04, 0.001, 0.03, 0.9, 0.02])
    np.testing.assert_array_equal(St.benjamini_hochberg(shuffled), [True, True, True, False, True])
    assert not St.benjamini_hochberg([0.5, 0.6]).any()


def test_kfold():
    folds = St.kfold_indices(10, 3, np.random.default_rng(10))
    assert len(folds) == 3
    vals = np.concatenate([v for _, v in folds])
    assert sorted(vals.tolist()) == list(range(10))                    # validation folds partition the data
    for tr, va in folds:
        assert set(tr) | set(va) == set(range(10)) and not set(tr) & set(va)
    assert [len(v) for _, v in folds] == [4, 3, 3]


def test_bias_variance_tradeoff():
    b1, v1 = St.poly_bias_variance(1, 30, 300, 0.3, np.random.default_rng(11))
    b3, v3 = St.poly_bias_variance(3, 30, 300, 0.3, np.random.default_rng(11))
    b9, v9 = St.poly_bias_variance(9, 30, 300, 0.3, np.random.default_rng(11))
    assert b1 > 10 * b3 and b1 > 10 * b9       # too simple: high bias
    assert v9 > 10 * v3 and v9 > 10 * v1       # too flexible: high variance
    assert b3 + v3 < b1 + v1 and b3 + v3 < b9 + v9
