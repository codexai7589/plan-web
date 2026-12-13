import numpy as np
import pytest

import probability as Pr


def test_bayes():
    np.testing.assert_allclose(Pr.posterior([0.5, 0.5], [0.8, 0.2]), [0.8, 0.2])
    np.testing.assert_allclose(Pr.posterior([0.9, 0.1], [0.1, 0.9]), [0.5, 0.5])
    assert Pr.p_disease_given_positive(0.01, 0.99, 0.99) == pytest.approx(0.5)
    assert Pr.p_disease_given_positive(0.001, 0.99, 0.95) == pytest.approx(0.0194, abs=1e-4)


def test_bayes_by_simulation():
    rng = np.random.default_rng(0)
    n = 400_000
    sick = rng.random(n) < 0.02
    pos = np.where(sick, rng.random(n) < 0.9, rng.random(n) < 0.05)
    assert Pr.p_disease_given_positive(0.02, 0.9, 0.95) == pytest.approx(sick[pos].mean(), abs=0.01)


def test_inverse_cdf_sampling():
    rng = np.random.default_rng(1)
    x = Pr.sample_exponential(2.0, 200_000, rng)
    assert x.min() >= 0 and x.mean() == pytest.approx(0.5, abs=0.005) and x.var() == pytest.approx(0.25, abs=0.01)
    p = np.array([0.1, 0.6, 0.3])
    s = Pr.sample_categorical(p, 100_000, np.random.default_rng(2))
    assert s.min() >= 0 and s.max() <= 2
    np.testing.assert_allclose(np.bincount(s) / len(s), p, atol=0.01)
    u = np.random.default_rng(3).random(5)
    np.testing.assert_array_equal(Pr.sample_categorical(p, 5, np.random.default_rng(3)), np.searchsorted(np.cumsum(p), u, side="right"))


def test_mle():
    x = np.array([1.0, 2.0, 3.0, 6.0])
    assert Pr.mle_gaussian(x) == pytest.approx((3.0, 3.5))
    np.testing.assert_allclose(Pr.mle_categorical([0, 2, 2, 1, 2], 4), [0.2, 0.2, 0.6, 0.0])


def test_nll_connections():
    rng = np.random.default_rng(4)
    x = rng.normal(1.0, 2.0, 1000)
    mu, var = Pr.mle_gaussian(x)
    assert Pr.gaussian_nll(x, mu, var) < Pr.gaussian_nll(x, mu + 0.1, var)   # the MLE minimizes the NLL
    assert Pr.gaussian_nll(x, mu, var) < Pr.gaussian_nll(x, mu, var * 1.2)
    # with var fixed, NLL = MSE / (2 var) + const
    c = Pr.gaussian_nll(x, 0.0, 1.0) - np.mean(x ** 2) / 2
    assert Pr.gaussian_nll(x, 0.5, 1.0) == pytest.approx(np.mean((x - 0.5) ** 2) / 2 + c)
    y = np.array([1, 0, 1, 1])
    assert Pr.bernoulli_nll(y, [0.9, 0.2, 0.7, 0.6]) == pytest.approx(-np.mean(np.log([0.9, 0.8, 0.7, 0.6])))
    assert np.isfinite(Pr.bernoulli_nll([1, 0], [0.0, 1.0]))


def test_mc_and_covariance():
    rng = np.random.default_rng(5)
    s = rng.uniform(0, 1, 40_000)
    m, hw = Pr.mc_estimate(lambda u: u ** 2, s)
    assert abs(m - 1 / 3) < 2 * hw and hw == pytest.approx(1.96 * np.std(s ** 2, ddof=1) / 200)
    X = rng.multivariate_normal([0, 0], [[2.0, 0.8], [0.8, 1.0]], 50_000)
    np.testing.assert_allclose(Pr.covariance(X), np.cov(X.T), atol=1e-12)
    np.testing.assert_allclose(Pr.covariance(X), [[2.0, 0.8], [0.8, 1.0]], atol=0.05)


def test_clt():
    rng = np.random.default_rng(6)
    means = Pr.sample_means(lambda r, n: r.exponential(1.0, n), 50, 4000, rng)
    assert len(means) == 4000
    assert means.mean() == pytest.approx(1.0, abs=0.01) and means.var() == pytest.approx(1 / 50, rel=0.1)
    z = (means - 1) / np.sqrt(1 / 50)
    assert np.mean(np.abs(z) < 1.96) == pytest.approx(0.95, abs=0.015)   # close to normal already at n = 50


def test_depth_mvn_conditional():
    mu = np.array([1.0, -1.0, 0.5])
    S = np.array([[2.0, 0.6, 0.3], [0.6, 1.0, 0.2], [0.3, 0.2, 1.5]])
    m, c = Pr.mvn_conditional(mu, S, [1], [0.0])
    np.testing.assert_allclose(m, [1 + 0.6, 0.5 + 0.2])
    np.testing.assert_allclose(c, [[2 - 0.36, 0.3 - 0.12], [0.3 - 0.12, 1.5 - 0.04]])
    rng = np.random.default_rng(7)
    X = rng.multivariate_normal(mu, S, 400_000)
    near = np.abs(X[:, 2] - 1.0) < 0.02
    m2, c2 = Pr.mvn_conditional(mu, S, [2], [1.0])
    np.testing.assert_allclose(X[near][:, :2].mean(0), m2, atol=0.08)   # ~4800 samples in the slice: SE ≈ 0.02


def test_depth_markov_stationary():
    P = np.array([[0.9, 0.1], [0.5, 0.5]])
    np.testing.assert_allclose(Pr.markov_stationary(P), [5 / 6, 1 / 6])
    P3 = np.random.default_rng(8).random((4, 4))
    P3 /= P3.sum(1, keepdims=True)
    pi = Pr.markov_stationary(P3)
    np.testing.assert_allclose(pi @ P3, pi, atol=1e-12)
    np.testing.assert_allclose(np.linalg.matrix_power(P3, 200)[0], pi, atol=1e-10)
