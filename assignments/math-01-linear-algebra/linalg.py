"""Math kit 1: linear algebra you can compute by hand and in NumPy.

Weeks 1, 9 and 77. Each function is one idea from the week's math block: matmul two ways, projections,
Gram-Schmidt (QR), least squares, determinants by elimination, eigenvectors by power iteration and the
best rank-k approximation. Use plain NumPy; the tests compare you with np.linalg.
Do not call the np.linalg function that a test compares you against (no np.linalg.qr inside
gram_schmidt, no np.linalg.det inside det_by_elimination, ...).
"""
import numpy as np


# ------------------------------------------------------------------ matmul two ways
def matmul_dots(A, B):
    """C[i, j] = dot(row i of A, column j of B). Two Python loops over i and j, each entry one np.dot.
    A is (m, n), B is (n, p); raise ValueError if the inner sizes differ."""
    raise NotImplementedError


def matmul_outer(A, B):
    """C = sum over k of outer(column k of A, row k of B): a sum of n rank-1 matrices (np.outer).
    Raise ValueError if the inner sizes differ."""
    raise NotImplementedError


# ------------------------------------------------------------------ projections
def project_onto_line(b, a):
    """Projection of vector b onto the line spanned by a: (a·b / a·a) a."""
    raise NotImplementedError


def project_onto_columns(b, A):
    """Projection of b onto the column space of A (full column rank): p = A x_hat where
    (AᵀA) x_hat = Aᵀb (solve with np.linalg.solve, no explicit inverse). Returns p."""
    raise NotImplementedError


# ------------------------------------------------------------------ Gram-Schmidt and least squares
def gram_schmidt(A):
    """QR by (modified) Gram-Schmidt for A (m, n) with full column rank, m >= n.
    Returns Q (m, n) with orthonormal columns and R (n, n) upper-triangular with a positive diagonal,
    so that A = Q R. For column j: start from v = A[:, j]; for each earlier q_i, R[i, j] = q_i · v and
    v -= R[i, j] q_i; then R[j, j] = ||v|| and q_j = v / R[j, j]."""
    raise NotImplementedError


def back_substitute(R, b):
    """Solve R x = b for upper-triangular R (n, n) with a nonzero diagonal, from the last row up."""
    raise NotImplementedError


def lstsq_normal(X, y):
    """Least squares w minimizing ||Xw - y||² via the normal equations XᵀX w = Xᵀy (np.linalg.solve)."""
    raise NotImplementedError


def lstsq_qr(X, y):
    """Least squares via your QR: X = QR, then solve R w = Qᵀy with back_substitute.
    Better conditioned than the normal equations (cond(XᵀX) = cond(X)²)."""
    raise NotImplementedError


# ------------------------------------------------------------------ determinants, eigenvalues, SVD
def det_by_elimination(A):
    """Determinant by Gaussian elimination with partial pivoting: reduce to upper-triangular U, swapping in
    the row with the largest |pivot| at each step; det = (-1)^(number of swaps) * prod(diag(U)).
    Return 0.0 if a pivot is exactly 0 (singular)."""
    raise NotImplementedError


def power_iteration(A, iters=1000, seed=0):
    """Dominant eigenpair of a symmetric matrix A by power iteration.
    Start from v = default_rng(seed).normal(size=n), normalize; repeat iters times: v = A v / ||A v||.
    Return (lam, v) with lam = vᵀ A v (Rayleigh quotient) and the sign of v fixed so that its entry of
    largest absolute value is positive."""
    raise NotImplementedError


def lowrank(A, k):
    """Best rank-k approximation of A in the Frobenius and spectral norms (Eckart-Young):
    keep the top k singular triplets of np.linalg.svd(A, full_matrices=False). Returns A_k (same shape)."""
    raise NotImplementedError


# ------------------------------------------------------------------ depth (week 77)
def pinv_svd(A, rcond=1e-12):
    """Moore-Penrose pseudoinverse from the SVD: V diag(1/s) Uᵀ, treating singular values
    s <= rcond * max(s) as zero (their reciprocal is set to 0)."""
    raise NotImplementedError


def condition_number(A):
    """2-norm condition number: largest singular value / smallest singular value (np.linalg.svd)."""
    raise NotImplementedError
