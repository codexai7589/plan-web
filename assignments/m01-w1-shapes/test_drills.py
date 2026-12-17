import numpy as np
import pytest

import drills as d

rng = np.random.default_rng(0)


def test_outer():
    a, b = rng.normal(size=4), rng.normal(size=3)
    out = d.outer(a, b)
    assert out.shape == (4, 3)
    for i in range(4):
        for j in range(3):
            assert np.isclose(out[i, j], a[i] * b[j])


def test_batch_matmul():
    A, B = rng.normal(size=(2, 3, 4)), rng.normal(size=(2, 4, 5))
    out = d.batch_matmul(A, B)
    assert out.shape == (2, 3, 5)
    for i in range(2):
        assert np.allclose(out[i], np.dot(A[i], B[i]))


def test_project():
    x, W = rng.normal(size=(2, 5, 8)), rng.normal(size=(8, 3))
    out = d.project(x, W)
    assert out.shape == (2, 5, 3)
    assert np.allclose(out[1, 2], sum(x[1, 2, c] * W[c] for c in range(8)))


def test_row_normalize():
    X = rng.uniform(0.1, 1, size=(5, 4))
    out = d.row_normalize(X)
    assert out.shape == X.shape
    assert np.allclose(out.sum(axis=1), 1)
    assert np.allclose(out[0] * X[0].sum(), X[0])


def test_center_columns():
    X = rng.normal(3, 2, size=(10, 4))
    out = d.center_columns(X)
    assert out.shape == X.shape and np.allclose(out.mean(axis=0), 0)


def test_pairwise_sq_dists():
    X, Y = rng.normal(size=(4, 3)), rng.normal(size=(6, 3))
    out = d.pairwise_sq_dists(X, Y)
    assert out.shape == (4, 6)
    for i in range(4):
        for j in range(6):
            assert np.isclose(out[i, j], ((X[i] - Y[j]) ** 2).sum())


def test_split_merge_heads():
    x = rng.normal(size=(2, 5, 12))
    s = d.split_heads(x, 3)
    assert s.shape == (2, 3, 5, 4)
    assert np.allclose(s[1, 2, 3], x[1, 3, 8:12])
    m = d.merge_heads(s)
    assert m.shape == (2, 5, 12) and np.allclose(m, x)


def test_causal_mask():
    m = d.causal_mask(4)
    assert m.shape == (4, 4) and m.dtype == bool
    for i in range(4):
        for j in range(4):
            assert m[i, j] == (j > i)


def test_gather_targets():
    logits = rng.normal(size=(5, 7))
    idx = np.array([0, 6, 3, 3, 1])
    out = d.gather_targets(logits, idx)
    assert out.shape == (5,)
    assert np.allclose(out, [logits[i, idx[i]] for i in range(5)])


def test_one_hot():
    out = d.one_hot(np.array([2, 0, 1]), 4)
    assert out.shape == (3, 4)
    assert np.array_equal(out, [[0, 0, 1, 0], [1, 0, 0, 0], [0, 1, 0, 0]])


def test_batched_dot_and_bilinear():
    a, b = rng.normal(size=(6, 3)), rng.normal(size=(6, 3))
    out = d.batched_dot(a, b)
    assert out.shape == (6,) and np.allclose(out, [np.dot(a[i], b[i]) for i in range(6)])
    x, W, y = rng.normal(size=(4, 3)), rng.normal(size=(3, 5)), rng.normal(size=(4, 5))
    out = d.bilinear(x, W, y)
    assert out.shape == (4,) and np.allclose(out, [x[i].dot(W).dot(y[i]) for i in range(4)])


def test_attention_shapes():
    q, k = rng.normal(size=(2, 3, 4, 8)), rng.normal(size=(2, 3, 6, 8))
    s = d.attention_scores(q, k)
    assert s.shape == (2, 3, 4, 6)
    assert np.isclose(s[1, 2, 3, 5], np.dot(q[1, 2, 3], k[1, 2, 5]))
    w, v = rng.normal(size=(2, 4, 6)), rng.normal(size=(2, 6, 5))
    o = d.weighted_sum(w, v)
    assert o.shape == (2, 4, 5)
    assert np.allclose(o[0, 1], sum(w[0, 1, s_] * v[0, s_] for s_ in range(6)))


def test_add_bias():
    x, b = rng.normal(size=(2, 3, 4)), rng.normal(size=4)
    out = d.add_bias(x, b)
    assert out.shape == x.shape and np.allclose(out[1, 2], x[1, 2] + b)


def test_cosine_sim_matrix():
    X = rng.normal(size=(5, 3))
    S = d.cosine_sim_matrix(X)
    assert S.shape == (5, 5) and np.allclose(np.diag(S), 1)
    assert np.isclose(S[1, 3], X[1].dot(X[3]) / np.sqrt(X[1].dot(X[1]) * X[3].dot(X[3])))


def test_trace_and_diag():
    A, B = rng.normal(size=(4, 6)), rng.normal(size=(6, 4))
    full = np.dot(A, B)
    assert np.isclose(d.trace_of_product(A, B), sum(full[i, i] for i in range(4)))
    dg = d.diag_of_product(A, B)
    assert dg.shape == (4,) and np.allclose(dg, [full[i, i] for i in range(4)])


def test_sliding_windows():
    x = np.arange(7)
    out = d.sliding_windows(x, 3)
    assert out.shape == (5, 3)
    assert np.array_equal(out[0], [0, 1, 2]) and np.array_equal(out[4], [4, 5, 6])


def test_predict_and_mse():
    X = rng.normal(size=(10, 3))
    w = rng.normal(size=(3, 1))
    y_hat = d.predict(X, w, 0.5)
    assert y_hat.shape == (10, 1)
    assert np.isclose(y_hat[2, 0], sum(X[2, j] * w[j, 0] for j in range(3)) + 0.5)
    y = np.array([[1.0], [2.0], [3.0]])
    assert np.isclose(d.mse(y, np.array([[1.0], [2.0], [5.0]])), 4 / 3)


def test_predict_rejects_wrong_w_shape():
    """Break-it check: a (1, D) weight must NOT silently produce an (N, 1) prediction."""
    X = rng.normal(size=(10, 3))
    with pytest.raises(Exception):
        out = d.predict(X, rng.normal(size=(1, 3)), 0.0)
        assert out.shape == (10, 1)
