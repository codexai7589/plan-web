"""M6 W4: error bars for evals (Evan Miller, "Adding Error Bars to Evals", 2024; Chen et al. 2021 for pass@k).

Every function takes per-question scores: a 1-D array with one number per question (0/1 for accuracy,
or a partial score). An eval result without an error bar is not a result.
"""
import math

import numpy as np

Z95 = 1.959963984540054  # the 97.5% quantile of the standard normal


def mean_and_se(x):
    """-> (mean, standard error of the mean) using the sample standard deviation (ddof=1)."""
    raise NotImplementedError


def ci95(x):
    """-> (low, high): the normal-approximation 95% interval mean ± Z95 · SE."""
    raise NotImplementedError


def bootstrap_ci(x, stat=np.mean, n_boot=10_000, alpha=0.05, seed=0):
    """Percentile bootstrap: resample the questions with replacement n_boot times (one
    np.random.default_rng(seed).integers call), compute stat(resamples, axis=1), and return the
    alpha/2 and 1 - alpha/2 quantiles as (low, high)."""
    raise NotImplementedError


def paired_diff_ci(a, b):
    """Two models scored on the SAME questions. -> (mean of a - b, low, high) at 95%,
    from the standard error of the per-question differences."""
    raise NotImplementedError


def unpaired_diff_ci(a, b):
    """The same comparison if the two score lists were independent: SE = sqrt(SE_a² + SE_b²).
    -> (mean(a) - mean(b), low, high) at 95%."""
    raise NotImplementedError


def pass_at_k(n, c, k):
    """Unbiased pass@k from n samples with c correct (Codex paper): 1 - C(n - c, k) / C(n, k),
    computed as 1 - Π_{i = n-c+1}^{n} (1 - k / i) so it never overflows. 1.0 when n - c < k."""
    raise NotImplementedError


def clustered_se(x, clusters):
    """SE of the mean when questions come in clusters (several questions about one passage) and
    are correlated inside a cluster: sqrt(Σ_c (Σ_{i in c} (x_i - mean))²) / n.
    With one question per cluster it is the plain SE with ddof=0."""
    raise NotImplementedError


def n_for_se(p, se):
    """Questions needed for a standard error of `se` on an accuracy near p: ceil(p (1 - p) / se²)."""
    raise NotImplementedError
