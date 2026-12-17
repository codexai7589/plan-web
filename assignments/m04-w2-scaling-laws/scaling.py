"""M4 W2: scaling-law math (Kaplan et al. 2020; Hoffmann et al. 2022, "Chinchilla"). NumPy only.

N = parameters, D = training tokens, C = training compute in FLOPs.
Chinchilla's parametric fit (their Approach 3, eq. 10):  L(N, D) = E + A / N**alpha + B / D**beta
with E = 1.69, A = 406.4, B = 410.7, alpha = 0.34, beta = 0.28.
"""
import numpy as np

CHINCHILLA = dict(E=1.69, A=406.4, B=410.7, alpha=0.34, beta=0.28)


def train_flops(n_params, n_tokens):
    """C ≈ 6·N·D: 2 FLOPs per parameter per token forward, 4 backward."""
    raise NotImplementedError


def fit_power_law(x, y):
    """Fit y = a * x**b by least squares on (log x, log y). -> (a, b).
    (A power law is a straight line on log-log axes: log y = log a + b log x.)"""
    raise NotImplementedError


def chinchilla_loss(N, D, E=1.69, A=406.4, B=410.7, alpha=0.34, beta=0.28):
    """L(N, D) = E + A / N**alpha + B / D**beta. Works on scalars and arrays."""
    raise NotImplementedError


def compute_optimal(C, E=1.69, A=406.4, B=410.7, alpha=0.34, beta=0.28):
    """Minimise chinchilla_loss(N, D) subject to 6·N·D = C, in closed form. -> (N_opt, D_opt).

    Substitute D = C / (6N), set dL/dN = 0:
      N_opt = G * (C/6)**(beta / (alpha + beta)),   D_opt = (C/6)**(alpha / (alpha + beta)) / G,
      G = (alpha*A / (beta*B)) ** (1 / (alpha + beta))."""
    raise NotImplementedError


def optimal_exponents(alpha=0.34, beta=0.28):
    """-> (a, b) with N_opt ∝ C**a and D_opt ∝ C**b. Chinchilla reports a ≈ 0.46, b ≈ 0.54 for this fit
    (and a ≈ b ≈ 0.5 from their other two approaches); Kaplan et al. had a ≈ 0.73."""
    raise NotImplementedError


def isoflop_minimum(n_params, losses):
    """IsoFLOP analysis: for runs that all used the same compute, fit a parabola to loss against
    log(N) and return the N at its vertex (the compute-optimal model size for that budget)."""
    raise NotImplementedError


def tokens_per_param(n_params, n_tokens):
    """D / N. Chinchilla (70B params, 1.4T tokens) trained at 20 tokens per parameter."""
    raise NotImplementedError
