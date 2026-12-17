import numpy as np
import pytest

import linalg as L

rng = np.random.default_rng(0)


def test_matmul_two_ways():
    A, B = rng.normal(size=(4, 3)), rng.normal(size=(3, 5))
    np.testing.assert_allclose(L.matmul_dots(A, B), A @ B, atol=1e-12)
    np.testing.assert_allclose(L.matmul_outer(A, B), A @ B, atol=1e-12)
    with pytest.raises(ValueError):
        L.matmul_dots(A, A)
    with pytest.raises(ValueError):
        L.matmul_outer(B, B)


def test_hand_example():
    A = [[1, 2, 3], [4, 5, 6]]
    B = [[1, 0], [0, 1], [1, 1]]
    np.testing.assert_allclose(L.matmul_dots(A, B), [[4, 5], [10, 11]])


def test_projections():
    a, b = np.array([1.0, 1.0]), np.array([2.0, 0.0])
    np.testing.assert_allclose(L.project_onto_line(b, a), [1.0, 1.0])
    A = rng.normal(size=(6, 2))
    b = rng.normal(size=6)
    p = L.project_onto_columns(b, A)
    np.testing.assert_allclose(A.T @ (b - p), 0, atol=1e-10)      # the error is orthogonal to the column space
    np.testing.assert_allclose(L.project_onto_columns(p, A), p, atol=1e-10)  # projecting twice changes nothing


def test_gram_schmidt():
    A = rng.normal(size=(7, 4))
    Q, R = L.gram_schmidt(A)
    np.testing.assert_allclose(Q.T @ Q, np.eye(4), atol=1e-10)
    np.testing.assert_allclose(Q @ R, A, atol=1e-10)
    assert np.allclose(R, np.triu(R)) and np.all(np.diag(R) > 0)
    Qn, Rn = np.linalg.qr(A)
    s = np.sign(np.diag(Rn))
    np.testing.assert_allclose(R, s[:, None] * Rn, atol=1e-10)


def test_least_squares_three_ways():
    X = rng.normal(size=(50, 3))
    y = X @ np.array([1.0, -2.0, 0.5]) + 0.01 * rng.normal(size=50)
    ref = np.linalg.lstsq(X, y, rcond=None)[0]
    np.testing.assert_allclose(L.lstsq_normal(X, y), ref, atol=1e-10)
    np.testing.assert_allclose(L.lstsq_qr(X, y), ref, atol=1e-10)
    R = np.triu(rng.normal(size=(4, 4))) + 4 * np.eye(4)
    b = rng.normal(size=4)
    np.testing.assert_allclose(L.back_substitute(R, b), np.linalg.solve(R, b), atol=1e-12)


def test_least_squares_residual_is_orthogonal():
    X = rng.normal(size=(40, 5))
    y = rng.normal(size=40)
    w = L.lstsq_qr(X, y)
    np.testing.assert_allclose(X.T @ (y - X @ w), 0, atol=1e-10)   # the normal equations, from QR


def test_determinant():
    for n in (1, 2, 3, 6):
        A = rng.normal(size=(n, n))
        assert np.isclose(L.det_by_elimination(A), np.linalg.det(A))
    assert L.det_by_elimination([[0, 1], [1, 0]]) == pytest.approx(-1.0)   # needs a row swap
    assert L.det_by_elimination([[1, 2], [2, 4]]) == 0.0


def test_power_iteration():
    M = rng.normal(size=(5, 5))
    S = M @ M.T                                   # symmetric PSD
    lam, v = L.power_iteration(S)
    w, V = np.linalg.eigh(S)
    assert lam == pytest.approx(w[-1], rel=1e-8)
    ref = V[:, -1] * np.sign(V[np.argmax(np.abs(V[:, -1])), -1])
    np.testing.assert_allclose(v, ref, atol=1e-6)


def test_lowrank_eckart_young():
    A = rng.normal(size=(8, 6))
    s = np.linalg.svd(A, compute_uv=False)
    for k in (1, 3, 6):
        Ak = L.lowrank(A, k)
        assert np.linalg.matrix_rank(Ak) == k
        assert np.linalg.norm(A - Ak) == pytest.approx(np.sqrt(np.sum(s[k:] ** 2)), abs=1e-10)
        if k < 6:
            assert np.linalg.norm(A - Ak, 2) == pytest.approx(s[k], rel=1e-10)


def test_depth_pinv_and_condition():
    A = rng.normal(size=(6, 3))
    np.testing.assert_allclose(L.pinv_svd(A), np.linalg.pinv(A), atol=1e-10)
    S = np.array([[1.0, 2.0], [2.0, 4.0]])        # rank 1: the tiny singular value must be dropped
    np.testing.assert_allclose(L.pinv_svd(S), np.linalg.pinv(S), atol=1e-10)
    assert L.condition_number(np.diag([10.0, 1.0, 0.1])) == pytest.approx(100.0)
    X = np.vander(np.linspace(0, 1, 30), 9, increasing=True)
    assert L.condition_number(X.T @ X) == pytest.approx(L.condition_number(X) ** 2, rel=1e-3)
