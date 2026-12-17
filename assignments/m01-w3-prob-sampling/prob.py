"""M1 W3 applied track: probability, sampling and EM (NumPy only).

The maths behind every loss you derive this week, plus the sampling and estimation questions that
show up in quiz-style interview rounds. Every function takes an explicit `rng`
(np.random.Generator) when it needs randomness, so results are reproducible.
"""
import math

import numpy as np


# ---------- estimation ----------

def gaussian_mle(x):
    """Maximum-likelihood (mu, var) of a 1-D Gaussian. The MLE variance divides by n, not n - 1."""
    raise NotImplementedError


def normal_posterior(x, sigma2, mu0, tau2):
    """Posterior over the mean of N(mu, sigma2) with known sigma2 and prior mu ~ N(mu0, tau2).

    Returns (post_mean, post_var). Precisions add: 1/post_var = 1/tau2 + n/sigma2, and the posterior
    mean is the precision-weighted average of mu0 and the sample mean (this is MAP = posterior mean).
    """
    raise NotImplementedError


def beta_binomial(a, b, heads, tails):
    """Beta(a, b) prior on a coin's bias, updated with the counts.

    Returns a dict with the posterior parameters "a" and "b", the posterior "mean", the "map"
    (mode; only defined when both posterior parameters exceed 1, else None) and the "mle"
    heads / (heads + tails) (None with no data).
    """
    raise NotImplementedError


# ---------- sampling ----------

def sample_exponential(lam, n, rng):
    """n draws from Exponential(rate=lam) by inverse-transform sampling of rng.random(n).

    The CDF is F(x) = 1 - exp(-lam x), so x = -log(1 - u) / lam.
    """
    raise NotImplementedError


def rejection_sample(target_pdf, proposal_sample, proposal_pdf, M, n, rng):
    """Draw n samples from target_pdf by rejection sampling.

    proposal_sample(k, rng) returns k proposal draws; M must satisfy target_pdf(x) <= M *
    proposal_pdf(x) everywhere. Accept x with probability target_pdf(x) / (M proposal_pdf(x)).
    Returns (samples, acceptance_rate). The expected acceptance rate is 1/M.
    """
    raise NotImplementedError


def importance_estimate(f, target_logpdf, proposal_sample, proposal_logpdf, n, rng, self_normalized=False):
    """Estimate E_p[f(X)] with samples from a proposal q.

    Weights w = p(x) / q(x) are computed in log space. Plain IS returns mean(w f); the
    self-normalized version returns sum(w f) / sum(w), which works when p is known only up to a
    constant. Returns (estimate, weights).
    """
    raise NotImplementedError


def effective_sample_size(w):
    """Kish's effective sample size (sum w)^2 / sum w^2: n for equal weights, ~1 when one weight dominates."""
    raise NotImplementedError


def reservoir_sample(stream, k, rng):
    """Uniform sample of k items from an iterable of unknown length, in one pass and O(k) memory.

    Algorithm R: keep the first k; for the i-th item (0-based, i >= k) draw j uniformly in
    [0, i] and replace slot j if j < k. Every item ends up in the sample with probability k/n.
    Returns a list (shorter than k if the stream is shorter).
    """
    raise NotImplementedError


def bootstrap_ci(x, stat, n_boot, alpha, rng):
    """Percentile bootstrap (1 - alpha) confidence interval for stat(x): resample x with replacement
    n_boot times, compute stat on each, return the alpha/2 and 1 - alpha/2 quantiles as (lo, hi)."""
    raise NotImplementedError


# ---------- information theory ----------

def entropy(p):
    """Shannon entropy in nats of a discrete distribution (0 log 0 = 0)."""
    raise NotImplementedError


def mutual_information(joint):
    """I(X; Y) in nats from a joint probability table (rows = x, cols = y).

    I = sum p(x,y) log(p(x,y) / (p(x) p(y))) = H(X) + H(Y) - H(X, Y).
    """
    raise NotImplementedError


def kl_gaussian(mu1, s1, mu2, s2):
    """KL(N(mu1, s1^2) || N(mu2, s2^2)) in closed form (s = standard deviation):
    log(s2/s1) + (s1^2 + (mu1 - mu2)^2) / (2 s2^2) - 1/2."""
    raise NotImplementedError


def kl_monte_carlo(mu1, s1, mu2, s2, n, rng):
    """Monte Carlo estimate of the same KL: average log p(x) - log q(x) over x ~ p."""
    raise NotImplementedError


# ---------- EM ----------

def gmm_em(x, k, iters, rng):
    """Fit a 1-D Gaussian mixture with k components by expectation-maximization.

    Initialize the means at k distinct random data points, the variances at var(x) and the weights at
    1/k. E-step: responsibilities r[i, j] proportional to w_j N(x_i | mu_j, var_j), computed in log
    space. M-step: weighted MLE of each component. Returns (weights, means, variances, loglik) where
    loglik is the list of the data log-likelihood before each M-step (it must never decrease).
    """
    raise NotImplementedError
