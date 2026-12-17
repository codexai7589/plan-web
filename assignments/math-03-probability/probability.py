"""Math kit 3: probability, from Bayes' rule to maximum likelihood and the CLT.

Weeks 3, 15 and 77. Every loss you train with is a negative log-likelihood; every eval number has
sampling noise. These functions are the probability you need to see both.
"""
import math

import numpy as np


# ------------------------------------------------------------------ Bayes' rule
def posterior(prior, likelihood):
    """Discrete Bayes' rule: posterior ∝ prior * likelihood, normalized to sum to 1 (1-D arrays)."""
    raise NotImplementedError


def p_disease_given_positive(prevalence, sensitivity, specificity):
    """P(disease | positive test) = sens * prev / (sens * prev + (1 - spec) * (1 - prev))."""
    raise NotImplementedError


# ------------------------------------------------------------------ sampling by the inverse CDF
def sample_exponential(lam, n, rng):
    """n samples of Exponential(rate lam) by the inverse CDF: x = -ln(1 - u) / lam, u = rng.random(n)."""
    raise NotImplementedError


def sample_categorical(p, n, rng):
    """n samples from a categorical p by the inverse CDF: u = rng.random(n); the sample is the first index
    whose cumulative probability exceeds u: np.searchsorted(np.cumsum(p), u, side="right")."""
    raise NotImplementedError


# ------------------------------------------------------------------ maximum likelihood
def mle_gaussian(x):
    """MLE of a Gaussian: (mean, variance) with the biased variance (divide by n)."""
    raise NotImplementedError


def mle_categorical(x, K):
    """MLE of a categorical over 0..K-1 from integer samples: the empirical frequencies (length K)."""
    raise NotImplementedError


def gaussian_nll(x, mu, var):
    """Mean negative log-likelihood of x under N(mu, var): mean of ½ log(2π var) + (x - mu)² / (2 var).
    With var fixed this is MSE / (2 var) + a constant: why MSE is a Gaussian likelihood."""
    raise NotImplementedError


def bernoulli_nll(y, p):
    """Mean negative log-likelihood of 0/1 labels y under probabilities p (binary cross-entropy),
    with p clipped to [1e-12, 1 - 1e-12]."""
    raise NotImplementedError


# ------------------------------------------------------------------ expectation, covariance, the CLT
def mc_estimate(f, samples):
    """Monte Carlo estimate of E[f(X)] from samples, with a 95% confidence half-width:
    returns (mean, 1.96 * std(ddof=1) / sqrt(n))."""
    raise NotImplementedError


def covariance(X):
    """Unbiased sample covariance of the rows of X (n, d): (X - mean)ᵀ (X - mean) / (n - 1)."""
    raise NotImplementedError


def sample_means(sampler, n, reps, rng):
    """CLT experiment: reps sample means, each of n draws: sampler(rng, n) returns n draws.
    Returns an array of length reps. Their variance should be close to Var(X) / n."""
    raise NotImplementedError


# ------------------------------------------------------------------ depth (week 77)
def mvn_conditional(mu, Sigma, obs_idx, x_obs):
    """Condition a multivariate normal N(mu, Sigma) on x[obs_idx] = x_obs. With a = the other indices
    (in increasing order) and b = obs_idx: mean = mu_a + Σ_ab Σ_bb⁻¹ (x_obs - mu_b),
    cov = Σ_aa - Σ_ab Σ_bb⁻¹ Σ_ba (use np.linalg.solve). Returns (mean, cov)."""
    raise NotImplementedError


def markov_stationary(P):
    """Stationary distribution π of a row-stochastic transition matrix P (π P = π, sum π = 1): the
    eigenvector of Pᵀ for eigenvalue 1 (np.linalg.eig), real part, normalized to sum to 1."""
    raise NotImplementedError
