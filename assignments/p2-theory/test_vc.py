import math

import numpy as np
import pytest

import vc


def test_dichotomies_and_growth():
    assert vc.ray_labelings([3.0, 1.0, 2.0]) == {(1, 1, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)}
    for n in range(1, 8):
        assert vc.growth_function(vc.ray_labelings, n) == n + 1
        assert vc.growth_function(vc.interval_labelings, n) == math.comb(n + 1, 2) + 1


def test_vc_dimension_and_sauer():
    assert vc.vc_dimension(vc.ray_labelings) == 1
    assert vc.vc_dimension(vc.interval_labelings) == 2
    assert vc.sauer_bound(1, 5) == 6 and vc.sauer_bound(2, 5) == 16
    for n in range(1, 9):                                    # Sauer is tight for both classes
        assert vc.growth_function(vc.interval_labelings, n) <= vc.sauer_bound(2, n)
    assert vc.sauer_bound(3, 30) < 2 ** 30 / 100             # polynomial, not exponential


def test_vc_bound():
    assert vc.vc_bound(1000, 3, 0.1) > vc.vc_bound(10000, 3, 0.1)
    n = vc.vc_sample_size(3, 0.1, 0.1)
    assert 29000 < n < 30000                                 # LFD's worked example: about 29,300
    assert vc.vc_bound(n, 3, 0.1) == pytest.approx(0.1, rel=1e-3)
    gpt = vc.vc_bound(10 ** 10, 10 ** 8, 0.05)               # 100M parameters, 10B tokens
    assert np.isfinite(gpt) and gpt > 1                      # vacuous: the bound says nothing


def test_hoeffding_holds_for_one_coin_but_not_the_min_of_many():
    rng = np.random.default_rng(0)
    for n in [10, 100]:
        rate, bound = vc.hoeffding_violation_rate(0.5, n, 0.1, 20000, rng)
        assert rate <= bound
    first, rand, mn = vc.coin_experiment(1000, 10, 300, np.random.default_rng(1))
    assert abs(first.mean() - 0.5) < 0.03 and abs(rand.mean() - 0.5) < 0.03
    assert mn.mean() < 0.06                                  # picking the best of 1000 coins: selection bias
    assert np.mean(np.abs(mn - 0.5) > 0.3) > 2 * np.exp(-2 * 0.3 ** 2 * 10)
