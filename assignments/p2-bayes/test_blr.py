import math

import numpy as np
import pytest

import blr as B

rng = np.random.default_rng(0)


def mvn_logpdf(y, C):
    return -0.5 * (y @ np.linalg.solve(C, y) + np.linalg.slogdet(C)[1] + len(y) * math.log(2 * math.pi))


def test_beta_bernoulli():
    assert B.beta_bernoulli_update(1, 1, [1, 0, 1, 1]) == (4, 2)
    assert B.beta_bernoulli_update(2, 3, []) == (2, 3)


def test_thompson_finds_the_best_arm():
    pulls, regret = B.thompson_bandit([0.3, 0.5, 0.7], 3000, np.random.default_rng(1))
    assert pulls.sum() == 3000 and pulls[2] > 0.85 * 3000
    assert len(regret) == 3000 and regret[-1] < 60          # logarithmic regret, not linear (linear would be ~600)
    assert np.all(np.diff(regret) >= 0)


def test_gaussian_mean_posterior():
    m, v = B.gaussian_mean_posterior([], 1.0, 2.0, 0.5)
    assert (m, v) == pytest.approx((2.0, 0.5))
    x = rng.normal(3.0, 1.0, 1000)
    m, v = B.gaussian_mean_posterior(x, 1.0, 0.0, 100.0)
    assert m == pytest.approx(x.mean(), abs=1e-3) and v == pytest.approx(1 / (0.01 + 1000))


def test_blr_posterior_and_predictive():
    X = np.c_[np.ones(30), rng.uniform(-1, 1, 30)]
    w = np.array([0.5, -1.5])
    y = X @ w + rng.normal(0, 0.2, 30)
    m, S = B.blr_posterior(X, y, alpha=1e-6, beta=25.0)
    np.testing.assert_allclose(m, np.linalg.lstsq(X, y, rcond=None)[0], atol=1e-5)   # weak prior → least squares
    m2, S2 = B.blr_posterior(X, y, alpha=100.0, beta=25.0)
    assert np.linalg.norm(m2) < np.linalg.norm(m)                                   # strong prior → shrinkage (ridge)
    Xs = np.c_[np.ones(3), [0.0, 1.0, 5.0]]
    mean, var = B.blr_predictive(Xs, m, S, 25.0)
    np.testing.assert_allclose(mean, Xs @ m)
    epistemic = var - 1 / 25.0                                                      # total = noise + parameter uncertainty
    assert np.all(epistemic > 0) and epistemic[2] > 10 * epistemic[0]              # which grows away from the data


def test_evidence_matches_the_marginal_likelihood():
    X = rng.normal(size=(12, 3))
    y = rng.normal(size=12)
    alpha, beta = 2.0, 5.0
    C = X @ X.T / alpha + np.eye(12) / beta                                         # y ~ N(0, X Xᵀ/α + I/β)
    assert B.blr_log_evidence(X, y, alpha, beta) == pytest.approx(mvn_logpdf(y, C))


def test_evidence_picks_the_right_polynomial_degree():
    x = np.linspace(-1, 1, 25)
    y = 1 - 2 * x + 3 * x ** 3 + rng.normal(0, 0.1, 25)
    ev = [B.blr_log_evidence(np.vander(x, d + 1, increasing=True), y, 0.1, 100.0) for d in range(9)]
    assert int(np.argmax(ev)) == 3                                                  # Occam's razor, automatically
