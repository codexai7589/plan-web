"""Phase 2, week 58: Markov chain Monte Carlo. Random-walk Metropolis, Hamiltonian Monte Carlo with a
leapfrog integrator, Gibbs sampling, and the effective sample size that tells you how many independent
draws your chain is worth. logp is an unnormalized log-density of a 1-D array x.
"""
import numpy as np


def metropolis(logp, x0, n, step, rng):
    """Random-walk Metropolis. Each iteration: prop = x + step * rng.normal(size=d); then u = rng.random();
    accept if log(u) < logp(prop) - logp(x). Record x after every iteration (accepted or not).
    Returns (samples of shape (n, d), acceptance rate)."""
    raise NotImplementedError


def leapfrog(x, p, grad_logp, step, L):
    """L leapfrog steps for H(x, p) = -logp(x) + ½ p·p: a half step of p (p += ½ step ∇logp(x)), then L
    times: x += step p, and p += step ∇logp(x) except after the last x update, where p gets a final half
    step instead. Returns (x, p). Volume-preserving and reversible."""
    raise NotImplementedError


def hmc(logp, grad_logp, x0, n, step, L, rng):
    """Hamiltonian Monte Carlo. Each iteration: p0 = rng.normal(size=d); (x1, p1) = leapfrog(x, p0, ...);
    H = -logp + ½ p·p; then u = rng.random(); accept if log(u) < H(x, p0) - H(x1, p1). Record x every
    iteration. Returns (samples (n, d), acceptance rate)."""
    raise NotImplementedError


def gibbs_bivariate_normal(rho, n, rng):
    """Gibbs sampler for a standard bivariate normal with correlation rho, starting at (0, 0): each
    iteration x = rho y + sqrt(1 - rho²) rng.normal(), then y = rho x + sqrt(1 - rho²) rng.normal().
    Returns samples (n, 2)."""
    raise NotImplementedError


def autocorr(chain, max_lag):
    """Autocorrelations ρ_0..ρ_max_lag of a 1-D chain: ρ_k = sum_t (x_t - x̄)(x_{t+k} - x̄) / sum_t (x_t - x̄)²."""
    raise NotImplementedError


def ess(chain, max_lag=1000):
    """Effective sample size N / (1 + 2 sum_{k>=1} ρ_k), summing until the first negative ρ_k (excluded)
    or max_lag."""
    raise NotImplementedError
