"""Math kit 5: statistics for ML engineers. Estimators and their error bars, the bootstrap, tests,
power, multiple comparisons, cross-validation and the bias-variance decomposition.

Weeks 5, 35 and 45: the vocabulary of "is this improvement real?".
"""
import math

import numpy as np


def norm_cdf(z):
    """Standard normal CDF: 0.5 * erfc(-z / sqrt(2)) (math.erfc)."""
    raise NotImplementedError


def norm_ppf(p):
    """Inverse standard normal CDF for 0 < p < 1 by bisection on [-12, 12] (200 halvings)."""
    raise NotImplementedError


def mean_ci(x, conf=0.95):
    """Normal-approximation CI for the mean: mean ± z * std(ddof=1)/sqrt(n), z = norm_ppf((1+conf)/2).
    Returns (low, high)."""
    raise NotImplementedError


def bootstrap_ci(x, stat, n_boot, alpha, rng):
    """Percentile bootstrap CI: n_boot resamples of x with replacement (rng.integers(0, n, n) each), the
    statistic of each, then (quantile alpha/2, quantile 1 - alpha/2) via np.quantile. Returns (low, high)."""
    raise NotImplementedError


def permutation_test(a, b, n_perm, rng):
    """Two-sided permutation test for a difference in means. Pool a and b; n_perm times shuffle the pool
    (rng.permutation) and split it into sizes len(a), len(b). p = (1 + #{|perm diff| >= |observed diff|}) / (1 + n_perm)."""
    raise NotImplementedError


def welch_t(a, b):
    """Welch's t statistic and Welch-Satterthwaite degrees of freedom for mean(a) - mean(b), with
    unbiased variances: t = (ma - mb) / sqrt(va/na + vb/nb),
    df = (va/na + vb/nb)² / ((va/na)²/(na-1) + (vb/nb)²/(nb-1)). Returns (t, df)."""
    raise NotImplementedError


def sample_size_two_means(delta, sigma, alpha=0.05, power=0.8):
    """Per-group n to detect a mean difference delta with a two-sided z-test:
    n = ceil(2 * ((z_{1-alpha/2} + z_{power}) * sigma / delta)²)."""
    raise NotImplementedError


def bonferroni(pvals, alpha=0.05):
    """Reject H0_i iff p_i <= alpha / m. Returns a boolean array."""
    raise NotImplementedError


def benjamini_hochberg(pvals, alpha=0.05):
    """Benjamini-Hochberg at FDR alpha: sort the p-values, find the largest k with p_(k) <= k alpha / m,
    reject the k smallest. Returns a boolean array in the original order."""
    raise NotImplementedError


def kfold_indices(n, k, rng):
    """k-fold split: perm = rng.permutation(n), folds = np.array_split(perm, k); returns a list of
    (train_idx, val_idx) where val_idx is one fold and train_idx the rest concatenated (in fold order)."""
    raise NotImplementedError


def poly_bias_variance(degree, n_train, reps, noise_sd, rng, n_test=50):
    """Bias-variance by simulation for polynomial regression of f(x) = sin(2πx) on [0, 1].
    x_test = np.linspace(0, 1, n_test). For each of reps datasets: x = rng.uniform(0, 1, n_train),
    y = f(x) + rng.normal(0, noise_sd, n_train), fit np.polyfit(x, y, degree), predict on x_test.
    Returns (bias², variance) averaged over x_test: bias² = mean((mean prediction - f)²),
    variance = mean(var over datasets of the predictions)."""
    raise NotImplementedError
