import math

import numpy as np
import pytest

import gp as G

rng = np.random.default_rng(0)


def test_rbf_kernel():
    A = np.array([[0.0], [1.0]])
    K = G.rbf_kernel(A, A, lengthscale=1.0, variance=2.0)
    np.testing.assert_allclose(K, [[2.0, 2 * math.exp(-0.5)], [2 * math.exp(-0.5), 2.0]])
    X = rng.normal(size=(20, 3))
    assert np.linalg.eigvalsh(G.rbf_kernel(X, X, 0.7)).min() > -1e-10       # positive semidefinite


def test_posterior_interpolates_and_reverts_to_the_prior():
    X = np.array([[-1.0], [0.0], [1.5]])
    y = np.array([0.3, -0.2, 1.0])
    mean, cov = G.gp_posterior(X, y, X, 1.0, 1.0, 1e-8)
    np.testing.assert_allclose(mean, y, atol=1e-5)
    np.testing.assert_allclose(np.diag(cov), 0, atol=1e-5)
    far_mean, far_cov = G.gp_posterior(X, y, np.array([[50.0]]), 1.0, 1.0, 1e-8)
    assert abs(far_mean[0]) < 1e-6 and far_cov[0, 0] == pytest.approx(1.0)


def test_posterior_matches_the_textbook_formula():
    X, Xs = rng.normal(size=(8, 2)), rng.normal(size=(4, 2))
    y = rng.normal(size=8)
    K = G.rbf_kernel(X, X, 0.8, 1.5) + 0.1 * np.eye(8)
    Ks = G.rbf_kernel(Xs, X, 0.8, 1.5)
    mean, cov = G.gp_posterior(X, y, Xs, 0.8, 1.5, 0.1)
    np.testing.assert_allclose(mean, Ks @ np.linalg.solve(K, y), atol=1e-10)
    np.testing.assert_allclose(cov, G.rbf_kernel(Xs, Xs, 0.8, 1.5) - Ks @ np.linalg.solve(K, Ks.T), atol=1e-10)


def test_log_marginal():
    X, y = rng.normal(size=(10, 1)), rng.normal(size=10)
    K = G.rbf_kernel(X, X, 0.5, 1.0) + 0.2 * np.eye(10)
    ref = -0.5 * y @ np.linalg.solve(K, y) - 0.5 * np.linalg.slogdet(K)[1] - 5 * math.log(2 * math.pi)
    assert G.gp_log_marginal(X, y, 0.5, 1.0, 0.2) == pytest.approx(ref)


def test_prior_samples_have_the_kernel_covariance():
    Xs = np.array([[0.0], [0.5], [3.0]])
    f = G.sample_prior(Xs, 1.0, 1.0, 50000, np.random.default_rng(1))
    assert f.shape == (50000, 3)
    np.testing.assert_allclose(np.cov(f.T), G.rbf_kernel(Xs, Xs, 1.0, 1.0), atol=0.02)


def test_marginal_likelihood_recovers_the_lengthscale():
    X = np.linspace(0, 10, 60)[:, None]
    f = G.sample_prior(X, 1.5, 1.0, 1, np.random.default_rng(2))[0]
    y = f + rng.normal(0, 0.1, 60)
    best = G.fit_lengthscale(X, y, [0.2, 0.5, 1.0, 1.5, 3.0, 6.0], 1.0, 0.01)
    assert best in (1.0, 1.5, 3.0)
