"""Phase 2, week 51: normalizing flows. Exact log-likelihood through the change-of-variables formula:
log p(x) = log p_z(f⁻¹(x)) + log |det ∂f⁻¹/∂x|. A RealNVP affine coupling layer keeps the Jacobian
triangular, so the log-determinant is a sum.

s_fn and t_fn are any functions from (batch, d) to (batch, d) (in practice small MLPs); a mask is a 0/1
vector of length d: the entries with mask = 1 pass through unchanged and condition the others.
"""
import numpy as np


def standard_normal_logpdf(z):
    """Per-row log N(z; 0, I) = -½ sum(z² + log 2π)."""
    raise NotImplementedError


def coupling_forward(x, mask, s_fn, t_fn):
    """Affine coupling, z -> x direction (sampling): xm = x * mask; s = s_fn(xm) * (1 - mask);
    t = t_fn(xm) * (1 - mask); y = xm + (1 - mask) * (x * exp(s) + t).
    Returns (y, logdet) with logdet = per-row sum of s."""
    raise NotImplementedError


def coupling_inverse(y, mask, s_fn, t_fn):
    """Inverse of coupling_forward: ym = y * mask (= xm); x = ym + (1 - mask) * (y - t) * exp(-s),
    with s, t computed from ym exactly as in the forward pass."""
    raise NotImplementedError


def flow_sample(z, layers):
    """Push base samples z through the layers in order. layers = list of (mask, s_fn, t_fn).
    Returns (x, total_logdet) with total_logdet the per-row sum of every layer's logdet."""
    raise NotImplementedError


def flow_log_prob(x, layers):
    """Exact per-row log p(x): invert the layers from last to first, and for each layer add the forward
    logdet evaluated at the inverted point; then log p(x) = standard_normal_logpdf(z) - sum of logdets."""
    raise NotImplementedError


def planar_forward(z, w, u, b):
    """Planar flow f(z) = z + u tanh(w·z + b) (w, u vectors of length d, b a scalar).
    Returns (f(z), logdet) with logdet = log |1 + u·ψ|, ψ = (1 - tanh²(w·z + b)) w (per row)."""
    raise NotImplementedError
