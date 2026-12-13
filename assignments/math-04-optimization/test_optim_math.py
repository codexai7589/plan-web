import numpy as np
import pytest

import optim_math as O

H = np.array([[1.0, 0.0], [0.0, 10.0]])      # the long narrow valley: kappa = 10
b = np.array([1.0, -2.0])
xstar = np.linalg.solve(H, b)
grad = lambda x: H @ x - b
f = lambda x: 0.5 * x @ H @ x - b @ x


def test_gd_converges_and_diverges():
    xs = O.gd(grad, [0.0, 0.0], 0.1, 300)
    assert xs.shape == (301, 2) and np.allclose(xs[0], 0)
    np.testing.assert_allclose(xs[-1], xstar, atol=1e-8)
    max_lr, best_lr, kappa = O.quadratic_lr_facts(H)
    assert (max_lr, best_lr, kappa) == pytest.approx((0.2, 2 / 11, 10.0))
    assert np.linalg.norm(O.gd(grad, [0.0, 0.0], 0.21, 200)[-1]) > 1e3    # just above 2/λ_max: blows up
    assert np.linalg.norm(O.gd(grad, [0.0, 0.0], 0.19, 2000)[-1] - xstar) < 1e-6


def test_momentum_step_matches_formula():
    x, v = np.array([1.0, 1.0]), np.zeros(2)
    x1, v1 = O.momentum_step(x, v, np.array([0.5, -1.0]), 0.1, 0.9)
    np.testing.assert_allclose(v1, [0.5, -1.0])
    np.testing.assert_allclose(x1, [0.95, 1.1])
    x2, v2 = O.momentum_step(x1, v1, np.array([1.0, 1.0]), 0.1, 0.9)
    np.testing.assert_allclose(v2, [1.45, 0.1])
    np.testing.assert_allclose(x2, [0.805, 1.09])


def test_momentum_beats_gd_on_the_valley():
    x, v = np.zeros(2), np.zeros(2)
    for _ in range(60):
        x, v = O.momentum_step(x, v, grad(x), 0.05, 0.8)
    gd60 = O.gd(grad, [0.0, 0.0], 0.05, 60)[-1]
    assert np.linalg.norm(x - xstar) < 0.1 * np.linalg.norm(gd60 - xstar)


def test_adam_step_and_scale_invariance():
    x, m, v = np.array([0.0]), np.zeros(1), np.zeros(1)
    x1, m1, v1 = O.adam_step(x, m, v, np.array([2.0]), 1, lr=0.1)
    np.testing.assert_allclose(m1, [0.2])
    np.testing.assert_allclose(v1, [0.004])
    np.testing.assert_allclose(x1, [-0.1], atol=1e-6)          # first step ≈ lr * sign(g)
    for scale in (1e-4, 1.0, 1e4):                            # the step size does not depend on the gradient's scale
        x1, _, _ = O.adam_step(np.zeros(1), np.zeros(1), np.zeros(1), np.array([scale]), 1, lr=0.01)
        assert x1[0] == pytest.approx(-0.01, rel=1e-3)


def test_adam_minimizes_the_quadratic():
    x, m, v = np.zeros(2), np.zeros(2), np.zeros(2)
    for t in range(1, 3001):
        x, m, v = O.adam_step(x, m, v, grad(x), t, lr=0.01)
    np.testing.assert_allclose(x, xstar, atol=1e-3)


def test_ema_bias():
    w = O.ema_weights(0.9, 5)
    np.testing.assert_allclose(w, 0.1 * 0.9 ** np.array([4, 3, 2, 1, 0]))
    assert w.sum() == pytest.approx(1 - 0.9 ** 5)
    assert O.ema_weights(0.999, 10).sum() == pytest.approx(1 - 0.999 ** 10)    # tiny early on: bias toward 0


def test_newton_one_step_on_a_quadratic():
    xs = O.newton(grad, lambda x: H, [5.0, 5.0], 1)
    np.testing.assert_allclose(xs[-1], xstar, atol=1e-12)
    g = lambda x: np.array([4 * x[0] ** 3 - 4])                 # f = x⁴ - 4x, minimum at x = 1
    h = lambda x: np.array([[12 * x[0] ** 2]])
    np.testing.assert_allclose(O.newton(g, h, [2.0], 8)[-1], [1.0], atol=1e-10)


def test_backtracking_armijo():
    x = np.array([3.0, 3.0])
    d = -grad(x)
    a = O.backtracking(f, grad, x, d)
    assert f(x + a * d) <= f(x) + 1e-4 * a * grad(x) @ d
    assert a < 1.0 and f(x + 2 * a * d) > f(x) + 1e-4 * 2 * a * grad(x) @ d   # the step before was rejected


def test_condition_number_costs_steps():
    easy, hard = np.diag([1.0, 2.0]), np.diag([1.0, 100.0])
    n_easy = O.steps_to_tol(easy, np.ones(2), np.zeros(2), O.quadratic_lr_facts(easy)[1], 1e-6)
    n_hard = O.steps_to_tol(hard, np.ones(2), np.zeros(2), O.quadratic_lr_facts(hard)[1], 1e-6)
    assert n_hard > 20 * n_easy
