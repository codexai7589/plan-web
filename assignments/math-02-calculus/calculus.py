"""Math kit 2: calculus and matrix calculus for backprop.

Weeks 2 and 6. Numerical derivatives to check yourself, then the backward pass of every layer you
build in units 1-2, derived for whole matrices at once. Shapes in the docstrings are the contract.
"""
import numpy as np


# ------------------------------------------------------------------ numerical derivatives
def num_grad(f, x, h=1e-5):
    """Central-difference gradient of a scalar function f at x (an array of any shape):
    g[i] = (f(x + h e_i) - f(x - h e_i)) / (2h). Returns an array shaped like x (float64).
    Do not modify the caller's x (work on a float64 copy)."""
    raise NotImplementedError


def num_jacobian(f, x, h=1e-5):
    """Central-difference Jacobian of a vector function f: R^n -> R^m at a 1-D x. Returns J with shape
    (m, n), J[:, j] = (f(x + h e_j) - f(x - h e_j)) / (2h)."""
    raise NotImplementedError


def rel_error(a, b):
    """max |a - b| / max(1e-12, |a| + |b|), elementwise, as a float. The gradient-check metric."""
    raise NotImplementedError


# ------------------------------------------------------------------ scalar calculus
def sigmoid(z):
    """1 / (1 + exp(-z)), computed without overflow for large |z| (use exp(-|z|))."""
    raise NotImplementedError


def sigmoid_grad(z):
    """dσ/dz = σ(z) (1 - σ(z))."""
    raise NotImplementedError


def taylor2(f0, g, H, dx):
    """Second-order Taylor model f(x0 + dx) ≈ f0 + g·dx + ½ dxᵀ H dx (g gradient, H Hessian at x0)."""
    raise NotImplementedError


def hvp_fd(grad_f, x, v, h=1e-5):
    """Hessian-vector product without the Hessian: (∇f(x + h v) - ∇f(x - h v)) / (2h)."""
    raise NotImplementedError


# ------------------------------------------------------------------ backward passes (vector-Jacobian products)
def linear_backward(X, W, dY):
    """Backward of Y = X @ W + b with X (B, d_in), W (d_in, d_out), upstream dY (B, d_out).
    From dY = dX·W + X·dW: returns (dX, dW, db) = (dY Wᵀ, Xᵀ dY, dY summed over the batch)."""
    raise NotImplementedError


def relu_backward(X, dY):
    """Backward of Y = max(X, 0): dX = dY where X > 0, else 0."""
    raise NotImplementedError


def softmax(Z):
    """Row-wise softmax of logits Z (B, K), stable (subtract the row max)."""
    raise NotImplementedError


def softmax_ce(Z, y):
    """Mean cross-entropy of logits Z (B, K) against integer labels y (B,), via log-sum-exp:
    mean over rows of logsumexp(Z_row) - Z_row[y]. Must not overflow for logits like 1000."""
    raise NotImplementedError


def softmax_ce_backward(Z, y):
    """d(mean CE)/dZ = (softmax(Z) - onehot(y)) / B."""
    raise NotImplementedError


def mse_grad(X, y, w, b):
    """Gradient of MSE(w, b) = mean((X w + b - y)²) for X (N, d), w (d,): returns (dw, db) with
    dw = (2/N) Xᵀ r, db = (2/N) sum(r), r = X w + b - y."""
    raise NotImplementedError


def layernorm_backward(x, gamma, dy, eps=1e-5):
    """Backward of y = gamma * (x - mean) / sqrt(var + eps) over the last axis (x (B, D), biased var).
    Returns (dx, dgamma). With xhat the normalized x and rstd = 1/sqrt(var + eps):
    dxhat = dy * gamma; dx = rstd * (dxhat - mean(dxhat) - xhat * mean(dxhat * xhat)) (means over D);
    dgamma = sum over the batch of dy * xhat."""
    raise NotImplementedError
