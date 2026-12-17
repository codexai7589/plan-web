"""Phase 2, week 56: conjugate Bayesian inference. Beta-Bernoulli (and Thompson sampling with it), the
Gaussian mean, and Bayesian linear regression with its predictive variance and evidence (Bishop ch. 3).
Prior w ~ N(0, α⁻¹ I); noise precision β (y = x·w + ε, ε ~ N(0, β⁻¹)).
"""
import math

import numpy as np


def beta_bernoulli_update(a, b, x):
    """Posterior Beta(a + #ones, b + #zeros) after 0/1 observations x. Returns (a, b)."""
    raise NotImplementedError


def thompson_bandit(true_p, n_steps, rng):
    """Beta(1, 1)-Bernoulli Thompson sampling on a bandit with success probabilities true_p.
    Each step: theta = rng.beta(a, b) (vectors over arms), pull argmax theta, reward = rng.random() < p,
    update that arm. Returns (pulls per arm, cumulative regret array of length n_steps), where the regret
    of a step is max(true_p) - true_p[arm]."""
    raise NotImplementedError


def gaussian_mean_posterior(x, sigma2, mu0, tau2):
    """Posterior of a Gaussian mean with known variance sigma2 and prior N(mu0, tau2):
    precision = 1/tau2 + n/sigma2; mean = (mu0/tau2 + sum(x)/sigma2) / precision. Returns (mean, var)."""
    raise NotImplementedError


def blr_posterior(X, y, alpha, beta):
    """Posterior N(m, S) over weights: S = (α I + β XᵀX)⁻¹, m = β S Xᵀ y. Returns (m, S)."""
    raise NotImplementedError


def blr_predictive(Xs, m, S, beta):
    """Predictive N(mean, var) at rows of Xs: mean = Xs m; var = 1/β + rowwise xᵀ S x. Returns (mean, var)."""
    raise NotImplementedError


def blr_log_evidence(X, y, alpha, beta):
    """log p(y | X, α, β) (Bishop eq. 3.86): with A = α I + β XᵀX, m = β A⁻¹ Xᵀy and
    E(m) = β/2 ||y - X m||² + α/2 m·m:
    M/2 log α + N/2 log β - E(m) - ½ log det A - N/2 log 2π   (N rows, M columns)."""
    raise NotImplementedError
