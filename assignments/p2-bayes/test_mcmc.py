import numpy as np
import pytest

import mcmc as M

# a banana: x0 ~ N(0, 1), x1 | x0 ~ N(x0², 0.5²)   =>  E[x1] = 1, Var[x1] = 2 + 0.25
banana = lambda x: -0.5 * x[0] ** 2 - 0.5 * (x[1] - x[0] ** 2) ** 2 / 0.25
banana_grad = lambda x: np.array([-x[0] + 2 * x[0] * (x[1] - x[0] ** 2) / 0.25, -(x[1] - x[0] ** 2) / 0.25])


def test_metropolis_on_a_gaussian():
    s, acc = M.metropolis(lambda x: -0.5 * x @ x, [3.0, -3.0], 40000, 1.0, np.random.default_rng(0))
    assert s.shape == (40000, 2) and 0.3 < acc < 0.7
    np.testing.assert_allclose(s[2000:].mean(0), 0, atol=0.06)
    np.testing.assert_allclose(s[2000:].var(0), 1, atol=0.08)


def test_metropolis_rng_order():
    rng = np.random.default_rng(5)
    s, _ = M.metropolis(lambda x: -0.5 * x @ x, [0.0], 1, 0.5, np.random.default_rng(5))
    prop = 0.5 * rng.normal(size=1)
    u = rng.random()
    expected = prop if np.log(u) < -0.5 * prop @ prop else np.zeros(1)
    np.testing.assert_allclose(s[0], expected)


def test_leapfrog_is_reversible_and_conserves_energy():
    x0, p0 = np.array([0.5, 1.0]), np.array([0.3, -0.7])
    x1, p1 = M.leapfrog(x0, p0, banana_grad, 0.01, 50)
    xb, pb = M.leapfrog(x1, -p1, banana_grad, 0.01, 50)
    np.testing.assert_allclose(xb, x0, atol=1e-10)
    np.testing.assert_allclose(-pb, p0, atol=1e-10)
    H = lambda x, p: -banana(x) + 0.5 * p @ p
    assert abs(H(x1, p1) - H(x0, p0)) < 1e-2
    xg, pg = M.leapfrog([1.0], [0.0], lambda x: -x, 0.1, 1)     # one step on a unit Gaussian, by hand
    np.testing.assert_allclose(xg, [1 - 0.005])
    np.testing.assert_allclose(pg, [-0.05 - 0.05 * 0.995])


def test_hmc_on_the_banana_beats_metropolis():
    h, acc_h = M.hmc(banana, banana_grad, [0.0, 0.0], 6000, 0.1, 15, np.random.default_rng(1))
    m, acc_m = M.metropolis(banana, [0.0, 0.0], 6000, 0.5, np.random.default_rng(2))
    assert acc_h > 0.6
    assert h[500:, 1].mean() == pytest.approx(1.0, abs=0.15)
    assert h[500:, 0].var() == pytest.approx(1.0, abs=0.2)
    assert M.ess(h[500:, 1]) > 3 * M.ess(m[500:, 1])         # same number of draws, far more information


def test_gibbs():
    s = M.gibbs_bivariate_normal(0.8, 50000, np.random.default_rng(3))
    assert np.corrcoef(s[1000:].T)[0, 1] == pytest.approx(0.8, abs=0.02)
    np.testing.assert_allclose(s[1000:].var(0), 1, atol=0.05)


def test_autocorrelation_and_ess():
    rng = np.random.default_rng(4)
    iid = rng.normal(size=20000)
    assert M.autocorr(iid, 3)[0] == pytest.approx(1.0)
    assert M.ess(iid) == pytest.approx(20000, rel=0.1)
    phi, x = 0.9, np.zeros(200000)
    e = rng.normal(size=200000)
    for t in range(1, len(x)):
        x[t] = phi * x[t - 1] + e[t]
    np.testing.assert_allclose(M.autocorr(x, 3), phi ** np.arange(4), atol=0.01)
    assert M.ess(x) == pytest.approx(200000 * (1 - phi) / (1 + phi), rel=0.15)
