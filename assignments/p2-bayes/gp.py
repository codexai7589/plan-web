"""Phase 2, week 57: Gaussian-process regression with a Cholesky solve, and hyperparameters by the
marginal likelihood (Rasmussen & Williams, ch. 2 and 5). Inputs are (n, d) arrays.
"""
import math

import numpy as np


def rbf_kernel(A, B, lengthscale=1.0, variance=1.0):
    """k(a, b) = variance * exp(-||a - b||² / (2 lengthscale²)) for all pairs: shape (len(A), len(B))."""
    raise NotImplementedError


def gp_posterior(X, y, Xs, lengthscale, variance, noise):
    """Posterior mean and covariance at Xs. K = k(X, X) + noise I = L Lᵀ (np.linalg.cholesky);
    alpha = Lᵀ \\ (L \\ y); mean = k(Xs, X) alpha; V = L \\ k(X, Xs); cov = k(Xs, Xs) - Vᵀ V.
    (Triangular solves may use np.linalg.solve.) Returns (mean, cov)."""
    raise NotImplementedError


def gp_log_marginal(X, y, lengthscale, variance, noise):
    """log p(y | X) = -½ yᵀ K⁻¹ y - sum(log diag L) - n/2 log 2π, with K = k(X, X) + noise I = L Lᵀ.
    The first term rewards fit, the second penalizes complexity."""
    raise NotImplementedError


def sample_prior(Xs, lengthscale, variance, n, rng, jitter=1e-8):
    """n functions from the GP prior at Xs: L = cholesky(k(Xs, Xs) + jitter I); return (L @ Z).T with
    Z = rng.normal(size=(len(Xs), n)). Shape (n, len(Xs))."""
    raise NotImplementedError


def fit_lengthscale(X, y, grid, variance, noise):
    """The lengthscale in grid with the highest gp_log_marginal."""
    raise NotImplementedError
