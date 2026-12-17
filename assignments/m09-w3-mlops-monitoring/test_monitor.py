import math

import numpy as np
import pytest

import monitor as M


def test_normal_cdf_and_ppf():
    assert math.isclose(M.norm_cdf(0.0), 0.5)
    assert math.isclose(M.norm_cdf(1.959963984540054), 0.975, rel_tol=1e-12)
    assert math.isclose(M.norm_ppf(0.975), 1.959963984540054, rel_tol=1e-9)
    assert math.isclose(M.norm_ppf(0.8), 0.8416212335729143, rel_tol=1e-9)
    for p in (0.001, 0.3, 0.999):
        assert math.isclose(M.norm_cdf(M.norm_ppf(p)), p, rel_tol=1e-9)


# ------------------------------------------------------------------ drift
def test_psi_thresholds():
    rng = np.random.default_rng(0)
    ref = rng.normal(0, 1, 5000)
    assert M.psi(ref, rng.normal(0, 1, 5000)) < 0.02
    assert 0.15 < M.psi(ref, rng.normal(0.5, 1, 5000)) < 0.35
    assert M.psi(ref, rng.normal(1, 1, 5000)) > 0.6
    assert M.psi(ref, ref) == 0.0


def test_psi_hand_example():
    exp = np.arange(10.0)                                    # deciles: one value per bin
    act = np.array([0.0] * 5 + [9.0] * 5)                    # half in the first bin, half in the last
    e, a = np.full(10, 0.1), np.array([0.5] + [1e-4] * 8 + [0.5])
    assert math.isclose(M.psi(exp, act), float(np.sum((a - e) * np.log(a / e))), rel_tol=1e-12)


def test_ks_statistic_and_pvalue():
    assert M.ks_statistic([1, 2, 3], [1, 2, 3]) == 0.0
    assert M.ks_statistic([1, 2, 3], [4, 5, 6]) == 1.0
    assert math.isclose(M.ks_statistic([1, 2, 3, 4], [3, 4, 5, 6]), 0.5)
    rng = np.random.default_rng(0)
    a = rng.normal(0, 1, 1000)
    same, shifted = rng.normal(0, 1, 800), rng.normal(0.3, 1, 800)
    assert M.ks_pvalue(M.ks_statistic(a, same), 1000, 800) > 0.05        # not significant at 5%
    assert M.ks_pvalue(M.ks_statistic(a, shifted), 1000, 800) < 1e-3
    assert M.ks_pvalue(0.0, 100, 100) == 1.0


def test_chi2_homogeneity():
    stat, dof = M.chi2_stat([30, 10], [20, 20])
    assert dof == 1 and math.isclose(stat, 5.333333333333333)     # 2x2 table by hand: expected 25/15
    stat, dof = M.chi2_stat([10, 0, 5], [20, 0, 10])
    assert dof == 1 and math.isclose(stat, 0.0, abs_tol=1e-12)    # same mix; the empty category is dropped


def test_page_hinkley_finds_a_mean_shift():
    for seed in range(5):
        r = np.random.default_rng(seed)
        xs = np.concatenate([r.normal(0, 1, 300), r.normal(2, 1, 300)])
        t = M.page_hinkley(xs, delta=0.005, threshold=50)
        assert 300 <= t <= 345
        assert M.page_hinkley(r.normal(0, 1, 300), delta=0.005, threshold=50) is None
    assert M.page_hinkley([0.0] * 10 + [100.0], delta=0.0, threshold=50) == 10


# ------------------------------------------------------------------ calibration
@pytest.fixture(scope="module")
def calibrated():
    rng = np.random.default_rng(0)
    z = rng.normal(0, 1.5, (20000, 5))
    p = M.softmax(z)
    y = (p.cumsum(1) > rng.random((20000, 1))).argmax(1)   # labels drawn from the model's own probabilities
    return z, y


def test_ece_and_nll_basics(calibrated):
    z, y = calibrated
    assert M.ece(M.softmax(z), y) < 0.02
    assert M.ece(M.softmax(3 * z), y) > 0.15                 # 3x the logits: overconfident
    assert M.ece(np.array([[1.0, 0.0]] * 4), np.array([0, 0, 0, 1])) == pytest.approx(0.25)
    assert math.isclose(M.nll(np.zeros((3, 4)), np.array([0, 1, 2])), math.log(4))


def test_temperature_scaling_fixes_overconfidence(calibrated):
    z, y = calibrated
    T = M.fit_temperature(3 * z, y)
    assert 2.7 < T < 3.3
    fixed = M.softmax(3 * z / T)
    assert M.ece(fixed, y) < 0.02
    assert (fixed.argmax(1) == z.argmax(1)).all()            # accuracy is unchanged
    assert M.nll(3 * z, y, T) < M.nll(3 * z, y, 1.0)


# ------------------------------------------------------------------ experiments + rollout
def test_ab_test_math():
    assert M.sample_size_per_arm(0.10, 0.12) == 3841
    assert M.sample_size_per_arm(0.10, 0.11) > 3.5 * M.sample_size_per_arm(0.10, 0.12)   # half the effect: ~4x users
    z, p = M.two_proportion_z(100, 1000, 130, 1000)
    pool = 230 / 2000
    assert math.isclose(z, 0.03 / math.sqrt(pool * (1 - pool) * 2 / 1000))
    assert math.isclose(p, math.erfc(abs(z) / math.sqrt(2))) and 0.03 < p < 0.04


@pytest.mark.parametrize("args,decision", [
    ((50, 10000, 52, 2000), "rollback"),        # 0.5% -> 2.6% errors
    ((50, 10000, 11, 2000), "promote"),         # 0.5% -> 0.55%: noise
    ((50, 10000, 5, 500), "wait"),              # not enough canary traffic yet
    ((5000, 1_000_000, 5300, 1_000_000), "promote"),   # significant but only +0.03 points
])
def test_canary_decision(args, decision):
    assert M.canary_decision(*args) == decision
