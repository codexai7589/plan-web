import numpy as np
import pytest

import convex as C


def test_psd_and_hessian():
    assert C.is_psd(np.array([[2.0, 1.0], [1.0, 2.0]]))
    assert not C.is_psd(np.array([[1.0, 2.0], [2.0, 1.0]]))
    f = lambda x: x[0] ** 2 + 3 * x[0] * x[1] + 5 * x[1] ** 2
    np.testing.assert_allclose(C.numerical_hessian(f, np.array([0.3, -1.0])), [[2, 3], [3, 10]], atol=1e-5)


def test_convexity_checks():
    rng = np.random.default_rng(0)
    lse = lambda x: np.log(np.sum(np.exp(x)))
    assert C.is_convex_on_samples(lse, 3, rng)                                   # log-sum-exp is convex
    assert C.is_convex_on_samples(lambda x: np.sum(np.abs(x) ** 3), 2, rng)
    assert not C.is_convex_on_samples(lambda x: np.sin(x[0]) + x[1] ** 2, 2, rng)
    assert not C.is_convex_on_samples(lambda x: x[0] * x[1], 2, rng)             # a saddle
    xs = rng.normal(size=(50, 3))
    assert C.jensen_gap(lse, xs) >= 0
    assert C.jensen_gap(lambda x: -np.sum(x ** 2), xs) < 0


def test_projections():
    rng = np.random.default_rng(1)
    for _ in range(20):
        v = 3 * rng.normal(size=6)
        p = C.project_simplex(v)
        assert np.all(p >= 0) and p.sum() == pytest.approx(1)
        for _ in range(20):                                    # it is the closest point of the simplex
            q = rng.dirichlet(np.ones(6))
            assert np.linalg.norm(v - p) <= np.linalg.norm(v - q) + 1e-12
    np.testing.assert_allclose(C.project_simplex(np.array([0.2, 0.3, 0.5])), [0.2, 0.3, 0.5])
    np.testing.assert_allclose(C.project_ball(np.array([3.0, 4.0]), 1.0), [0.6, 0.8])
    np.testing.assert_allclose(C.project_ball(np.array([0.3, 0.4]), 1.0), [0.3, 0.4])


def test_projected_gd():
    target = np.array([0.9, 0.5, -0.2])
    grad = lambda x: x - target                                # nearest point of the simplex to target
    x = C.projected_gd(grad, C.project_simplex, np.zeros(3), 0.5, 200)
    np.testing.assert_allclose(x, C.project_simplex(target), atol=1e-8)
    np.testing.assert_allclose(x, [0.7, 0.3, 0.0], atol=1e-8)
    y = C.projected_gd(lambda x: x - np.array([3.0, 4.0]), lambda v: C.project_ball(v, 2.0), np.zeros(2), 0.3, 200)
    np.testing.assert_allclose(y, [1.2, 1.6], atol=1e-8)


def test_lp_by_vertices():
    # max x + y s.t. x + 2y <= 4, 3x + y <= 6, x, y >= 0  ->  min -(x + y)
    A = np.array([[1.0, 2.0], [3.0, 1.0], [-1.0, 0.0], [0.0, -1.0]])
    b = np.array([4.0, 6.0, 0.0, 0.0])
    x, val = C.lp_by_vertices(np.array([-1.0, -1.0]), A, b)
    np.testing.assert_allclose(x, [1.6, 1.2])
    assert val == pytest.approx(-2.8)
