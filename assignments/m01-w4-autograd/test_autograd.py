import math

import numpy as np
import pytest

from tensor import Tensor, unbroadcast
from value import Value

rng = np.random.default_rng(0)


def test_value_simple():
    a, b = Value(2.0), Value(-3.0)
    c = a * b + a ** 2
    c.backward()
    assert math.isclose(c.data, -2.0)
    assert math.isclose(a.grad, -3.0 + 4.0) and math.isclose(b.grad, 2.0)


def test_value_reused_node_accumulates():
    a = Value(3.0)
    b = a + a
    b.backward()
    assert math.isclose(a.grad, 2.0)


def f_scalar(x, y, z, lib):
    t = (x * y + z) / (x - 4.5)
    return (t.tanh() if lib == "v" else math.tanh(t)) * (y.exp() if lib == "v" else math.exp(y)) + (
        (x * z).relu() if lib == "v" else max(0.0, x * z)) ** 2


def test_value_against_finite_differences():
    vals = [1.3, -0.4, 2.2]
    xs = [Value(v) for v in vals]
    out = f_scalar(*xs, "v")
    out.backward()
    h = 1e-6
    for i in range(3):
        up = list(vals); dn = list(vals)
        up[i] += h; dn[i] -= h
        fd = (f_scalar(*up, "f") - f_scalar(*dn, "f")) / (2 * h)
        assert math.isclose(xs[i].grad, fd, rel_tol=1e-5, abs_tol=1e-7)


def test_unbroadcast():
    g = np.ones((4, 3))
    assert np.allclose(unbroadcast(g, (3,)), [4, 4, 4])
    assert np.allclose(unbroadcast(g, (4, 1)), [[3]] * 4)
    assert unbroadcast(g, (4, 3)).shape == (4, 3)


def numgrad(f, arr, h=1e-6):
    g = np.zeros_like(arr)
    it = np.nditer(arr, flags=["multi_index"])
    for _ in it:
        i = it.multi_index
        old = arr[i]
        arr[i] = old + h; fp = f()
        arr[i] = old - h; fm = f()
        arr[i] = old
        g[i] = (fp - fm) / (2 * h)
    return g


def test_tensor_mlp_gradients():
    X = rng.normal(size=(5, 4))
    W1, b1 = rng.normal(size=(4, 6)), rng.normal(size=(6,))
    W2, b2 = rng.normal(size=(6, 3)), rng.normal(size=(3,))
    y = np.array([0, 2, 1, 1, 0])

    def forward(arrs):
        tX, tW1, tb1, tW2, tb2 = [Tensor(a) for a in arrs]
        h = (tX @ tW1 + tb1).relu()
        logits = h @ tW2 + tb2
        loss = logits.softmax_cross_entropy(y)
        return loss, (tX, tW1, tb1, tW2, tb2)

    arrs = [X, W1, b1, W2, b2]
    loss, ts = forward(arrs)
    loss.backward()
    for k, a in enumerate(arrs):
        fd = numgrad(lambda: float(forward(arrs)[0].data), a)
        assert ts[k].grad.shape == a.shape
        assert np.allclose(ts[k].grad, fd, atol=1e-6), f"grad mismatch for input {k}"


def test_tensor_mul_sum_mean():
    a, b = rng.normal(size=(3, 4)), rng.normal(size=(1, 4))
    ta, tb = Tensor(a), Tensor(b)
    out = (ta * tb).mean()
    out.backward()
    assert np.allclose(ta.grad, np.broadcast_to(b, (3, 4)) / 12)
    assert np.allclose(tb.grad, a.sum(0, keepdims=True) / 12)
    ta2 = Tensor(a)
    s = ta2.sum()
    s.backward()
    assert np.allclose(ta2.grad, 1.0)


def test_softmax_ce_stable():
    t = Tensor(np.array([[1e4, 0.0, -1e4]]))
    loss = t.softmax_cross_entropy(np.array([0]))
    loss.backward()
    assert np.isfinite(loss.data) and np.all(np.isfinite(t.grad))
