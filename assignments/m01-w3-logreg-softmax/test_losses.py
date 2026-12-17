import math

import numpy as np

import losses as L

rng = np.random.default_rng(0)


def naive_softmax(z):
    e = np.exp(z)
    return e / e.sum(-1, keepdims=True)


def test_sigmoid():
    x = np.array([-3.0, 0.0, 2.0])
    assert np.allclose(L.sigmoid(x), [1 / (1 + math.exp(3)), 0.5, 1 / (1 + math.exp(-2))])
    with np.errstate(over="raise", invalid="raise"):
        out = L.sigmoid(np.array([-1000.0, 1000.0]))
    assert np.allclose(out, [0.0, 1.0])


def test_logsumexp_and_softmax_small():
    z = rng.normal(size=(4, 5))
    assert np.allclose(L.logsumexp(z), np.log(np.exp(z).sum(-1)))
    assert L.logsumexp(z, keepdims=True).shape == (4, 1)
    assert np.allclose(L.softmax(z), naive_softmax(z))
    assert np.allclose(L.log_softmax(z), np.log(naive_softmax(z)))


def test_softmax_is_stable():
    z = np.array([[1e4, 1e4 - 1, 1e4 - 2], [-1e4, 0.0, 1e4]])
    p = L.softmax(z)
    assert np.all(np.isfinite(p))
    assert np.allclose(p[0], naive_softmax(np.array([2.0, 1.0, 0.0])))
    assert np.allclose(p.sum(-1), 1)
    assert np.all(np.isfinite(L.log_softmax(z)))


def test_cross_entropy_value():
    logits = np.array([[2.0, 1.0, 0.1], [0.5, 2.5, 0.3]])
    t = np.array([0, 1])
    p = naive_softmax(logits)
    assert np.isclose(L.cross_entropy(logits, t), -(math.log(p[0, 0]) + math.log(p[1, 1])) / 2)
    assert np.isfinite(L.cross_entropy(logits * 1e4, t))


def test_cross_entropy_grad_finite_difference():
    logits = rng.normal(size=(3, 4))
    t = np.array([1, 0, 3])
    g = L.cross_entropy_grad(logits, t)
    assert g.shape == (3, 4)
    h = 1e-6
    for i in range(3):
        for j in range(4):
            e = np.zeros_like(logits); e[i, j] = h
            fd = (L.cross_entropy(logits + e, t) - L.cross_entropy(logits - e, t)) / (2 * h)
            assert np.isclose(g[i, j], fd, atol=1e-7)
    assert np.allclose(g.sum(-1), 0)


def test_bce_with_logits():
    z = np.array([-2.0, 0.0, 3.0])
    y = np.array([0.0, 1.0, 1.0])
    s = 1 / (1 + np.exp(-z))
    ref = -np.mean(y * np.log(s) + (1 - y) * np.log(1 - s))
    assert np.isclose(L.binary_cross_entropy_with_logits(z, y), ref)
    assert np.isfinite(L.binary_cross_entropy_with_logits(np.array([1000.0, -1000.0]), np.array([0.0, 1.0])))


def test_entropy_kl():
    p = np.array([0.5, 0.5, 0.0])
    q = np.array([0.25, 0.25, 0.5])
    assert np.isclose(L.entropy(p), math.log(2))
    assert np.isclose(L.kl_divergence(p, q), math.log(2))
    assert np.isclose(L.kl_divergence(q, q), 0)


def test_softmax_regression_learns():
    n = 300
    centers = np.array([[0, 3], [3, 0], [-3, -3]])
    y = rng.integers(0, 3, size=n)
    X = centers[y] + rng.normal(size=(n, 2))
    W, b, losses = L.train_softmax_regression(X, y, 3, lr=0.5, steps=300)
    assert W.shape == (2, 3) and b.shape == (3,)
    acc = ((X.dot(W) + b).argmax(1) == y).mean()
    assert losses[-1] < losses[0] and acc > 0.9
