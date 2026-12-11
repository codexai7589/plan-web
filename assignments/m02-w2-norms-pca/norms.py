"""M2 W2: normalization layers, PCA, k-means."""
import numpy as np
import torch


def batchnorm_forward(x, gamma, beta, running_mean, running_var, momentum=0.1, eps=1e-5, train=True):
    """x (N, D), gamma/beta (D,). Train: normalize with batch mean and *biased* batch var, and update
    running stats like PyTorch: running = (1 - momentum) * running + momentum * batch_stat, where the
    running var uses the *unbiased* batch variance. Eval: use running stats.
    -> (out (N, D), cache, new_running_mean, new_running_var)."""
    raise NotImplementedError


def batchnorm_backward(dout, cache):
    """-> (dx (N, D), dgamma (D,), dbeta (D,)). Train mode only."""
    raise NotImplementedError


def layer_norm(x, weight, bias, eps=1e-5):
    """torch: normalize over the last dim. x (..., C), weight/bias (C,)."""
    raise NotImplementedError


def rms_norm(x, weight, eps=1e-6):
    """torch: x / sqrt(mean(x^2, last dim) + eps) * weight."""
    raise NotImplementedError


def pca(X, k):
    """Via SVD of the centered data. -> (components (k, D) unit rows, explained_variance_ratio (k,),
    projected (N, k))."""
    raise NotImplementedError


def kmeans(X, k, iters=50, seed=0):
    """Lloyd's algorithm with k-means++ init. -> (centroids (k, D), labels (N,))."""
    raise NotImplementedError
