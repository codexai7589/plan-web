import numpy as np
import pytest

import linreg as L


def make_data(n=200, d=3, noise=0.1, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n, d))
    w_true = np.array([[2.0], [-1.0], [0.5]])[:d]
    y = X.dot(w_true) + 0.7 + noise * rng.normal(size=(n, 1))
    return X, y


def reference(X, y):
    Xb = np.hstack([X, np.ones((len(X), 1))])
    sol = np.linalg.lstsq(Xb, y, rcond=None)[0]
    return sol[:-1], float(sol[-1, 0])


def test_predict_mse_shapes():
    X, y = make_data()
    w = np.zeros((3, 1))
    assert L.predict(X, w, 0.0).shape == (200, 1)
    assert np.isclose(L.mse(np.array([[1.0], [3.0]]), np.array([[2.0], [1.0]])), 2.5)


def test_grad_matches_finite_differences():
    X, y = make_data(n=20)
    rng = np.random.default_rng(1)
    w, b = rng.normal(size=(3, 1)), 0.3
    dw, db = L.grad(X, y, w, b)
    assert dw.shape == (3, 1)
    h = 1e-6
    for i in range(3):
        e = np.zeros_like(w); e[i] = h
        fd = (L.mse(y, X.dot(w + e) + b) - L.mse(y, X.dot(w - e) + b)) / (2 * h)
        assert np.isclose(dw[i, 0], fd, rtol=1e-5, atol=1e-8)
    fd_b = (L.mse(y, X.dot(w) + b + h) - L.mse(y, X.dot(w) + b - h)) / (2 * h)
    assert np.isclose(db, fd_b, rtol=1e-5)


def test_numerical_grad():
    f = lambda v: float((v ** 3).sum())
    v = np.array([[1.0, -2.0], [0.5, 3.0]])
    assert np.allclose(L.numerical_grad(f, v), 3 * v ** 2, rtol=1e-5)


@pytest.mark.parametrize("fit", ["gd", "minibatch"])
def test_fitters_converge(fit):
    X, y = make_data()
    w_ref, b_ref = reference(X, y)
    if fit == "gd":
        w, b, losses = L.fit_gd(X, y, lr=0.1, steps=2000)
    else:
        w, b, losses = L.fit_minibatch(X, y, lr=0.05, epochs=300, batch_size=32)
    assert losses[-1] < losses[0]
    assert np.allclose(w, w_ref, atol=1e-2) and abs(b - b_ref) < 1e-2


def test_sgd_gets_close():
    X, y = make_data()
    w_ref, _ = reference(X, y)
    w, b, losses = L.fit_sgd(X, y, lr=0.01, epochs=30)
    assert np.allclose(w, w_ref, atol=0.05)


def test_closed_forms():
    X, y = make_data()
    w_ref, b_ref = reference(X, y)
    for fit in (L.fit_normal_equation, L.fit_lstsq):
        w, b = fit(X, y)
        assert w.shape == (3, 1)
        assert np.allclose(w, w_ref, atol=1e-8) and abs(b - b_ref) < 1e-8


def test_lstsq_handles_collinear_features():
    X, y = make_data()
    Xc = np.hstack([X, X[:, :1]])  # duplicated column
    w, b = L.fit_lstsq(Xc, y)
    assert np.allclose(L.predict(Xc, w, b), L.predict(X, *reference(X, y)), atol=1e-6)


def test_standardize():
    X, _ = make_data()
    X = X * np.array([1.0, 10.0, 100.0]) + 5
    Xs, mu, sd = L.standardize(X)
    assert np.allclose(Xs.mean(0), 0) and np.allclose(Xs.std(0), 1)
    Xs2, _, _ = L.standardize(X[:10], mu, sd)
    assert np.allclose(Xs2, Xs[:10])
    Xconst = np.ones((5, 2))
    assert np.all(np.isfinite(L.standardize(Xconst)[0]))


def test_r2():
    y = np.array([[1.0], [2.0], [3.0]])
    assert np.isclose(L.r2_score(y, np.array([[1.0], [2.0], [2.0]])), 0.5)
    assert np.isclose(L.r2_score(y, y), 1.0)
