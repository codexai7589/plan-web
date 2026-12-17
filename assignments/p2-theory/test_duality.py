import numpy as np
import pytest

import duality as D
from convex import lp_by_vertices

A_LP = np.array([[1.0, 2.0], [3.0, 1.0], [-1.0, 0.0], [0.0, -1.0]])
B_LP = np.array([4.0, 6.0, 0.0, 0.0])
C_LP = np.array([-1.0, -1.0])


def test_lp_dual_closes_the_gap():
    x, val = lp_by_vertices(C_LP, A_LP, B_LP)
    lam = D.lp_dual_from_vertex(x, C_LP, A_LP, B_LP)
    np.testing.assert_allclose(lam, [0.4, 0.2, 0, 0], atol=1e-12)
    assert np.all(lam >= 0)
    np.testing.assert_allclose(A_LP.T @ lam + C_LP, 0, atol=1e-12)          # dual feasible
    assert D.duality_gap(x, lam, C_LP, B_LP) == pytest.approx(0, abs=1e-12)
    # weak duality: any feasible primal point and any feasible dual point
    assert D.duality_gap(np.array([0.5, 0.5]), lam, C_LP, B_LP) > 0


def test_kkt_residuals():
    # min (x-2)² s.t. x <= 1: optimum x = 1, λ = 2
    r = D.kkt_residuals(np.array([2 * (1 - 2.0)]), np.array([[1.0]]), np.array([0.0]), np.array([2.0]))
    np.testing.assert_allclose(r, [0, 0, 0, 0])
    bad = D.kkt_residuals(np.array([2 * (0.5 - 2.0)]), np.array([[1.0]]), np.array([-0.5]), np.array([2.0]))
    assert bad[0] > 0 and bad[3] == pytest.approx(1.0)


def test_newton_converges_quadratically():
    f = lambda x: np.sum(np.exp(x)) + 0.5 * x @ x - x[0]
    g = lambda x: np.exp(x) + x - np.array([1.0, 0.0])
    h = lambda x: np.diag(np.exp(x) + 1)
    x, it = D.newton_backtracking(f, g, h, np.array([5.0, -3.0]))
    np.testing.assert_allclose(g(x), 0, atol=1e-8)
    assert it < 15
    xq, itq = D.newton_backtracking(lambda x: 0.5 * x @ x, lambda x: x, lambda x: np.eye(2), np.array([4.0, 1.0]))
    assert itq == 1                                                          # one step on a quadratic


def test_equality_qp():
    P, q = np.eye(2), np.array([-2.0, -2.0])
    x, nu = D.qp_eq_kkt(P, q, np.array([[1.0, 1.0]]), np.array([1.0]))
    np.testing.assert_allclose(x, [0.5, 0.5]); np.testing.assert_allclose(nu, [1.5])


def test_barrier_matches_kkt_and_the_lp():
    P, q = np.eye(2), np.array([-2.0, -2.0])
    A = np.array([[1.0, 1.0], [-1.0, 0.0], [0.0, -1.0]]); b = np.array([1.0, 0.0, 0.0])
    x, lam = D.barrier_qp(P, q, A, b, np.array([0.2, 0.2]))
    np.testing.assert_allclose(x, [0.5, 0.5], atol=1e-6)
    np.testing.assert_allclose(lam, [1.5, 0, 0], atol=1e-6)                 # the same multiplier as the KKT solve
    r = D.kkt_residuals(P @ x + q, A, A @ x - b, lam)
    assert max(r) < 1e-6
    xl, _ = D.barrier_qp(np.zeros((2, 2)), C_LP, A_LP, B_LP, np.array([0.5, 0.5]))   # the LP, a second way
    np.testing.assert_allclose(xl, [1.6, 1.2], atol=1e-6)
