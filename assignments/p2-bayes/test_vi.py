import math

import numpy as np
import pytest

import vi as V


def test_kl_1d():
    assert V.kl_gaussian_1d(0, 1, 0, 1) == 0.0
    assert V.kl_gaussian_1d(1, 1, 0, 1) == pytest.approx(0.5)
    assert V.kl_gaussian_1d(0, 1, 0, 4) == pytest.approx(0.5 * (math.log(4) + 0.25 - 1))


def test_mean_field_is_overconfident():
    Sigma = np.array([[1.0, 0.9], [0.9, 1.0]])
    Lam = np.linalg.inv(Sigma)
    m, v = V.cavi_gaussian([1.0, -1.0], Lam, 100)
    np.testing.assert_allclose(m, [1.0, -1.0], atol=1e-8)          # the mean is exact
    np.testing.assert_allclose(v, 1 / np.diag(Lam))
    assert np.all(v < np.diag(Sigma)) and v[0] == pytest.approx(0.19)   # but the variance shrinks 5x
    m1, _ = V.cavi_gaussian([1.0, -1.0], Lam, 1)
    np.testing.assert_allclose(m1, [1.9, -0.19])                   # one sweep from m = 0, by hand


def test_cavi_gmm_blei_example():
    rng = np.random.default_rng(0)
    true = np.array([-4.0, 0.0, 5.0])
    x = np.concatenate([rng.normal(mu, 1, 200) for mu in true])
    m, s2, phi, elbos = V.cavi_gmm(x, 3, 10.0, 60, np.random.default_rng(1))
    assert len(elbos) == 60
    assert np.all(np.diff(elbos) > -1e-6)                          # coordinate ascent never decreases the ELBO
    np.testing.assert_allclose(np.sort(m), true, atol=0.25)
    np.testing.assert_allclose(phi.sum(1), 1)
    assert np.all(s2 < 0.01)
    np.testing.assert_allclose(s2, 1 / (1 / 10.0 + phi.sum(0)))


def test_elbo_bounds_the_evidence():
    # target: an unnormalized N(2, 0.5²) with log Z known
    logZ = math.log(math.sqrt(2 * math.pi) * 0.5)
    logp = lambda z: -0.5 * ((z[:, 0] - 2) / 0.5) ** 2
    eps = np.random.default_rng(2).normal(size=(200000, 1))
    assert V.elbo_diag(logp, np.array([2.0]), np.array([math.log(0.5)]), eps) == pytest.approx(logZ, abs=1e-2)
    assert V.elbo_diag(logp, np.array([1.0]), np.array([0.0]), eps) < logZ - 0.5


def test_advi_recovers_the_mean_field_solution():
    Sigma = np.array([[1.0, 0.6], [0.6, 2.0]])
    Lam, mu = np.linalg.inv(Sigma), np.array([1.0, -2.0])
    m, log_s = V.advi(lambda Z: -(Z - mu) @ Lam, 2, 3000, 0.01, 16, np.random.default_rng(3))
    np.testing.assert_allclose(m, mu, atol=0.05)
    np.testing.assert_allclose(np.exp(2 * log_s), 1 / np.diag(Lam), rtol=0.1)


def test_bayesian_logistic_regression():
    rng = np.random.default_rng(4)
    X = np.c_[np.ones(200), rng.normal(size=(200, 2))]
    w_true = np.array([0.5, 2.0, -1.0])
    y = (rng.random(200) < 1 / (1 + np.exp(-X @ w_true))).astype(float)
    g = V.logreg_grad_logp(X, y, 10.0)
    W = rng.normal(size=(3, 3))
    P = 1 / (1 + np.exp(-(W @ X.T)))
    np.testing.assert_allclose(g(W)[1], X.T @ (y - P[1]) - W[1] / 10.0)
    m, log_s = V.advi(g, 3, 4000, 0.002, 8, np.random.default_rng(5))
    assert np.all(np.abs(m - w_true) < 3 * np.exp(log_s) + 0.3)
    acc = np.mean((X @ m > 0) == (y == 1))
    assert acc > 0.75 and np.all(np.exp(log_s) < 0.5)
