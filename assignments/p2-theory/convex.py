"""Phase 2, week 69: convex sets, functions and problems (Boyd, EE364A lectures 1–4). Check convexity
numerically (second-order condition and Jensen), project onto the two sets you meet most in ML (the
probability simplex and a norm ball), run projected gradient descent, and solve a tiny LP by enumerating vertices.
"""
import itertools

import numpy as np


def is_psd(M, tol=1e-9):
    """True if the symmetric part of M has all eigenvalues >= -tol (use np.linalg.eigvalsh)."""
    raise NotImplementedError


def numerical_hessian(f, x, h=1e-4):
    """Central-difference Hessian: H[i, j] = (f(x+h e_i+h e_j) - f(x+h e_i-h e_j) - f(x-h e_i+h e_j) + f(x-h e_i-h e_j)) / (4h²)."""
    raise NotImplementedError


def is_convex_on_samples(f, dim, rng, n=100, scale=2.0, tol=1e-4):
    """Second-order check at n random points x = scale * rng.normal(size=dim): True if the numerical Hessian is
    PSD (tolerance tol) at every one. Can prove non-convexity, never convexity."""
    raise NotImplementedError


def jensen_gap(f, xs):
    """mean_i f(x_i) - f(mean_i x_i); >= 0 for every convex f. xs (n, dim)."""
    raise NotImplementedError


def project_simplex(v):
    """Euclidean projection onto {x >= 0, sum x = 1} (sort-based, Duchi et al. 2008): sort u descending,
    rho = the largest j (1-based) with u_j - (cumsum(u)_j - 1) / j > 0, theta = (cumsum(u)_rho - 1) / rho,
    return max(v - theta, 0)."""
    raise NotImplementedError


def project_ball(v, r=1.0):
    """Euclidean projection onto {||x||_2 <= r}: v unchanged inside, else rescaled to the boundary."""
    raise NotImplementedError


def projected_gd(grad, project, x0, lr, n_steps):
    """x = project(x - lr * grad(x)) for n_steps, starting from project(x0). Returns x."""
    raise NotImplementedError


def lp_by_vertices(c, A, b, tol=1e-9):
    """min c·x s.t. A x <= b in n dimensions (assumed bounded with a vertex): try every set of n constraints,
    solve them as equalities (skip singular ones), keep points with A x <= b + tol, return the cheapest
    (x, value)."""
    raise NotImplementedError
