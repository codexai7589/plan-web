"""M1 W3: numerically stable losses (NumPy). logits (B, V), targets (B,) ints."""
import numpy as np


def sigmoid(x):
    """Stable for large |x| (no overflow warnings for x = +-1000)."""
    raise NotImplementedError


def logsumexp(x, axis=-1, keepdims=False):
    """log(sum(exp(x))) along axis using the max-subtraction trick."""
    raise NotImplementedError


def softmax(logits, axis=-1):
    """Stable softmax."""
    raise NotImplementedError


def log_softmax(logits, axis=-1):
    """logits - logsumexp(logits). Never compute log(softmax(.))."""
    raise NotImplementedError


def cross_entropy(logits, targets):
    """Mean negative log-likelihood of targets under softmax(logits). -> float."""
    raise NotImplementedError


def cross_entropy_grad(logits, targets):
    """d cross_entropy / d logits -> (B, V)."""
    raise NotImplementedError


def binary_cross_entropy_with_logits(z, y):
    """z (N,) logits, y (N,) in {0,1}. Mean BCE computed from logits (stable). -> float."""
    raise NotImplementedError


def entropy(p, axis=-1):
    """H(p) = -sum p log p (treat 0 log 0 = 0)."""
    raise NotImplementedError


def kl_divergence(p, q, axis=-1):
    """KL(p || q) = sum p log(p / q) (treat 0 log 0 = 0)."""
    raise NotImplementedError


def train_softmax_regression(X, y, n_classes, lr=0.5, steps=500, reg=0.0):
    """Full-batch GD on mean CE (+ reg * ||W||^2 / 2). X (N, D), y (N,).
    -> (W (D, K), b (K,), losses list)."""
    raise NotImplementedError
