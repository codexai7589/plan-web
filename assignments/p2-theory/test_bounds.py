import math

import numpy as np
import pytest

import bounds as B


def test_sample_complexity():
    assert B.hoeffding_n(0.05, 0.05) == 738
    assert B.hoeffding_bound(B.hoeffding_n(0.05, 0.05), 0.05) <= 0.05
    # for a [0,1] variable with var 0.25 and small delta, Hoeffding needs far fewer samples than Chebyshev
    n_cheb = math.ceil(0.25 / (0.05 ** 2 * 0.001))
    assert B.hoeffding_n(0.05, 0.001) < n_cheb / 10
    assert B.chebyshev_bound(0.25, n_cheb, 0.05) <= 0.001


def test_finite_class_grows_with_log_M():
    e1, e2 = B.finite_class_bound(10, 1000, 0.05), B.finite_class_bound(10 ** 6, 1000, 0.05)
    assert e2 < 3 * e1                                         # a million times more hypotheses, < 3x the gap
    assert B.finite_class_bound(10, 4000, 0.05) == pytest.approx(e1 / 2)


def test_rademacher_finite_class():
    rng = np.random.default_rng(0)
    one = np.ones((1, 50))
    assert abs(B.rademacher_finite(one, 4000, rng)) < 0.01   # a single hypothesis cannot fit noise
    rich = rng.choice([-1.0, 1.0], (256, 50))
    r = B.rademacher_finite(rich, 2000, rng)
    assert 0.1 < r <= B.massart_bound(rich)
    signs = np.array(np.meshgrid(*[[-1.0, 1.0]] * 8)).reshape(8, -1).T     # all 2^8 labelings
    assert B.rademacher_finite(signs, 200, rng) == pytest.approx(1.0)      # shatters: fits any noise


def test_rademacher_linear_matches_bound_and_shrinks():
    rng = np.random.default_rng(1)
    rs = []
    for n in [100, 400, 1600]:
        X = rng.normal(size=(n, 5))
        mc, bd = B.rademacher_linear(X, 1.0, 500, rng), B.rademacher_linear_bound(X, 1.0)
        assert 0.8 * bd < mc <= bd
        rs.append(mc)
    assert rs[0] / rs[1] == pytest.approx(2, rel=0.1) and rs[1] / rs[2] == pytest.approx(2, rel=0.1)   # 1/sqrt(n)
    g = B.rademacher_generalization_bound(0.1, 0.02, 1000, 0.05)
    assert g == pytest.approx(0.1 + 0.04 + math.sqrt(math.log(20) / 2000))
