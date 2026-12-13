import numpy as np
import pytest

import calculus as C

rng = np.random.default_rng(0)


def test_num_grad_and_jacobian():
    f = lambda v: v[0] ** 2 * v[1] + np.sin(v[1])
    x = np.array([1.5, -0.3])
    np.testing.assert_allclose(C.num_grad(f, x), [2 * 1.5 * -0.3, 1.5 ** 2 + np.cos(-0.3)], atol=1e-8)
    x0 = x.copy()
    C.num_grad(f, x)
    np.testing.assert_array_equal(x, x0)                     # the input is not modified
    M = rng.normal(size=(2, 3, 4))
    np.testing.assert_allclose(C.num_grad(lambda A: np.sum(A ** 2), M), 2 * M, atol=1e-7)
    g = lambda v: np.array([v[0] * v[1], np.exp(v[0]), v[1] ** 3])
    np.testing.assert_allclose(C.num_jacobian(g, [1.0, 2.0]), [[2, 1], [np.e, 0], [0, 12]], atol=1e-6)


def test_rel_error():
    assert C.rel_error([1.0, 2.0], [1.0, 2.0]) == 0.0
    assert C.rel_error([1.0], [1.1]) == pytest.approx(0.1 / 2.1)


def test_sigmoid_stable_and_grad():
    z = np.array([-1000.0, -2.0, 0.0, 3.0, 1000.0])
    s = C.sigmoid(z)
    assert np.all(np.isfinite(s)) and s[0] == 0.0 and s[-1] == 1.0 and s[2] == 0.5
    zz = np.linspace(-4, 4, 9)
    np.testing.assert_allclose(C.sigmoid_grad(zz), C.num_grad(lambda v: np.sum(C.sigmoid(v)), zz), atol=1e-8)


def test_taylor_and_hvp():
    f = lambda v: np.exp(v[0]) + v[0] * v[1] ** 2
    grad = lambda v: np.array([np.exp(v[0]) + v[1] ** 2, 2 * v[0] * v[1]])
    x0 = np.array([0.2, 0.5])
    H = np.array([[np.exp(0.2), 2 * 0.5], [2 * 0.5, 2 * 0.2]])
    dx = np.array([1e-2, -2e-2])
    assert abs(C.taylor2(f(x0), grad(x0), H, dx) - f(x0 + dx)) < 1e-5
    v = np.array([0.3, -1.0])
    np.testing.assert_allclose(C.hvp_fd(grad, x0, v), H @ v, atol=1e-7)


def test_linear_and_relu_backward():
    X, W, b = rng.normal(size=(5, 4)), rng.normal(size=(4, 3)), rng.normal(size=3)
    dY = rng.normal(size=(5, 3))
    loss = lambda X_, W_, b_: np.sum((X_ @ W_ + b_) * dY)     # its gradient is exactly the VJP with dY
    dX, dW, db = C.linear_backward(X, W, dY)
    np.testing.assert_allclose(dX, C.num_grad(lambda A: loss(A, W, b), X), atol=1e-7)
    np.testing.assert_allclose(dW, C.num_grad(lambda A: loss(X, A, b), W), atol=1e-7)
    np.testing.assert_allclose(db, C.num_grad(lambda A: loss(X, W, A), b), atol=1e-7)
    Xr = rng.normal(size=(6, 2))
    np.testing.assert_allclose(C.relu_backward(Xr, np.ones_like(Xr)), (Xr > 0).astype(float))


def test_softmax_cross_entropy():
    Z, y = rng.normal(size=(6, 4)), rng.integers(0, 4, 6)
    np.testing.assert_allclose(C.softmax(Z).sum(axis=1), 1.0)
    ref = -np.mean(np.log(np.exp(Z) / np.exp(Z).sum(1, keepdims=True))[np.arange(6), y])
    assert C.softmax_ce(Z, y) == pytest.approx(ref)
    assert np.isfinite(C.softmax_ce(np.array([[1000.0, 0.0, -1000.0]]), np.array([2])))
    np.testing.assert_allclose(C.softmax_ce_backward(Z, y), C.num_grad(lambda A: C.softmax_ce(A, y), Z), atol=1e-8)


def test_mse_grad():
    X, y, w, b = rng.normal(size=(20, 3)), rng.normal(size=20), rng.normal(size=3), 0.7
    mse = lambda w_, b_: np.mean((X @ w_ + b_ - y) ** 2)
    dw, db = C.mse_grad(X, y, w, b)
    np.testing.assert_allclose(dw, C.num_grad(lambda v: mse(v, b), w), atol=1e-7)
    assert db == pytest.approx(C.num_grad(lambda v: mse(w, v[0]), np.array([b]))[0], abs=1e-7)


def test_layernorm_backward():
    x, gamma, dy = rng.normal(size=(4, 6)), rng.normal(size=6), rng.normal(size=(4, 6))
    def ln(x_, g_):
        mu, var = x_.mean(1, keepdims=True), x_.var(1, keepdims=True)
        return g_ * (x_ - mu) / np.sqrt(var + 1e-5)
    dx, dg = C.layernorm_backward(x, gamma, dy)
    np.testing.assert_allclose(dx, C.num_grad(lambda A: np.sum(ln(A, gamma) * dy), x), atol=1e-6)
    np.testing.assert_allclose(dg, C.num_grad(lambda A: np.sum(ln(x, A) * dy), gamma), atol=1e-6)
