"""Math kit 4: optimization as math. Gradient descent, momentum and Adam as update rules,
exponential moving averages, Newton's method, line search, and what the condition number does.

Weeks 4 and 10. The tests run everything on quadratics f(x) = ½ xᵀHx - bᵀx, where the answers are known.
"""
import numpy as np


def gd(grad, x0, lr, steps):
    """Plain gradient descent x <- x - lr * grad(x). Returns all iterates as an array (steps + 1, d),
    starting with x0."""
    raise NotImplementedError


def momentum_step(x, v, g, lr, beta):
    """Heavy-ball momentum, PyTorch convention: v = beta * v + g; x = x - lr * v. Returns (x, v)."""
    raise NotImplementedError


def adam_step(x, m, v, g, t, lr=1e-3, b1=0.9, b2=0.999, eps=1e-8):
    """One Adam step at step t (1-based): m = b1 m + (1 - b1) g; v = b2 v + (1 - b2) g²;
    m_hat = m / (1 - b1^t); v_hat = v / (1 - b2^t); x = x - lr m_hat / (sqrt(v_hat) + eps).
    Returns (x, m, v)."""
    raise NotImplementedError


def ema_weights(beta, t):
    """Weights of g_1..g_t inside the EMA m_t = beta m_{t-1} + (1 - beta) g_t with m_0 = 0:
    w_i = (1 - beta) beta^(t - i). They sum to 1 - beta^t, which is why Adam divides by it."""
    raise NotImplementedError


def newton(grad, hess, x0, steps):
    """Newton's method x <- x - H(x)⁻¹ ∇f(x) (np.linalg.solve). Returns the iterates (steps + 1, d)."""
    raise NotImplementedError


def quadratic_lr_facts(H):
    """For f = ½ xᵀHx with H symmetric positive definite, eigenvalues λ_min..λ_max:
    returns (max_lr, best_lr, kappa) = (2/λ_max, 2/(λ_min + λ_max), λ_max/λ_min).
    GD converges iff 0 < lr < max_lr; best_lr minimizes the worst-case contraction (κ-1)/(κ+1)."""
    raise NotImplementedError


def backtracking(f, grad, x, d, alpha0=1.0, rho=0.5, c=1e-4):
    """Armijo backtracking: start at alpha = alpha0 and multiply by rho until
    f(x + alpha d) <= f(x) + c alpha ∇f(x)·d. Returns alpha (d must be a descent direction)."""
    raise NotImplementedError


def steps_to_tol(H, b, x0, lr, tol, max_steps=100_000):
    """Run GD on f = ½ xᵀHx - bᵀx from x0 and return the number of steps until ||x - x*|| < tol
    (x* = H⁻¹ b), or max_steps if it never gets there."""
    raise NotImplementedError
