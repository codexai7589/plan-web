import numpy as np
import pytest

import flows as F

rng = np.random.default_rng(0)
W1, W2 = rng.normal(size=(2, 2)) * 0.5, rng.normal(size=(2, 2)) * 0.5
s_fn = lambda h: np.tanh(h @ W1)
t_fn = lambda h: h @ W2 + 0.3
layers = [(np.array([1.0, 0.0]), s_fn, t_fn), (np.array([0.0, 1.0]), s_fn, t_fn), (np.array([1.0, 0.0]), lambda h: 0.5 * np.sin(h @ W2), t_fn)]


def num_logdet(f, x, h=1e-6):
    J = np.stack([(f(x + h * e) - f(x - h * e)) / (2 * h) for e in np.eye(len(x))], axis=1)
    return np.log(abs(np.linalg.det(J)))


def test_standard_normal():
    assert F.standard_normal_logpdf(np.zeros((1, 2)))[0] == pytest.approx(-np.log(2 * np.pi))


def test_coupling_is_invertible_and_masked():
    x = rng.normal(size=(5, 2))
    m = np.array([1.0, 0.0])
    y, ld = F.coupling_forward(x, m, s_fn, t_fn)
    np.testing.assert_allclose(y[:, 0], x[:, 0])                         # the masked half passes through
    np.testing.assert_allclose(F.coupling_inverse(y, m, s_fn, t_fn), x, atol=1e-12)
    for i in range(5):
        f = lambda v: F.coupling_forward(v[None], m, s_fn, t_fn)[0][0]
        assert ld[i] == pytest.approx(num_logdet(f, x[i]), abs=1e-6)    # triangular Jacobian: log det = sum of s


def test_flow_log_prob_matches_change_of_variables():
    z = rng.normal(size=(6, 2))
    x, ld = F.flow_sample(z, layers)
    np.testing.assert_allclose(F.flow_log_prob(x, layers), F.standard_normal_logpdf(z) - ld, atol=1e-10)
    for i in range(3):
        inv = lambda v: _invert(v)
        assert F.flow_log_prob(x[i:i + 1], layers)[0] == pytest.approx(F.standard_normal_logpdf(_invert(x[i])[None])[0] + num_logdet(_invert, x[i]), abs=1e-5)


def _invert(v):
    v = v[None]
    for m, s, t in reversed(layers):
        v = F.coupling_inverse(v, m, s, t)
    return v[0]


def test_density_integrates_to_one():
    g = np.linspace(-9, 9, 361)
    X, Y = np.meshgrid(g, g)
    pts = np.stack([X.ravel(), Y.ravel()], 1)
    mass = np.exp(F.flow_log_prob(pts, layers)).sum() * (g[1] - g[0]) ** 2
    assert mass == pytest.approx(1.0, abs=0.01)


def test_planar_flow():
    w, u, b = np.array([1.0, -0.5]), np.array([0.3, 0.8]), 0.2
    z = rng.normal(size=(4, 2))
    fz, ld = F.planar_forward(z, w, u, b)
    np.testing.assert_allclose(fz, z + np.tanh(z @ w + b)[:, None] * u)
    for i in range(4):
        assert ld[i] == pytest.approx(num_logdet(lambda v: F.planar_forward(v[None], w, u, b)[0][0], z[i]), abs=1e-6)
