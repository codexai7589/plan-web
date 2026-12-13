import numpy as np
import pytest

import score as S

rng = np.random.default_rng(0)
W = np.array([0.3, 0.7])
MU = np.array([[-2.0, 0.0], [2.0, 1.0]])


def num_grad_logp(logp, x, h=1e-5):
    return np.stack([(logp(x + h * e) - logp(x - h * e)) / (2 * h) for e in np.eye(x.shape[1])], axis=1)


def gmm_logp(x, var):
    d2 = np.sum((x[:, None] - MU[None]) ** 2, -1)
    return np.log(np.sum(W[None] * np.exp(-d2 / (2 * var)), 1))


def test_scores():
    x = rng.normal(size=(5, 2))
    np.testing.assert_allclose(S.gaussian_score(x, 1.0, 2.0), -(x - 1) / 2)
    np.testing.assert_allclose(S.gmm_score(x, W, MU, 0.5), num_grad_logp(lambda v: gmm_logp(v, 0.5), x), atol=1e-6)
    far = np.array([[300.0, 300.0]])
    assert np.all(np.isfinite(S.gmm_score(far, W, MU, 0.5)))


def test_dsm_optimum_is_the_noisy_score():
    # data N(0, 1) in 1-D, noise σ: the noisy marginal is N(0, 1 + σ²), whose score -x̃/(1 + σ²) minimizes DSM
    sigma = 0.5
    x = rng.normal(size=(200_000, 1))
    xn = x + sigma * rng.normal(size=x.shape)
    best = S.dsm_loss(-xn / (1 + sigma ** 2), x, xn, sigma)
    for k in (0.8, 1.2):
        assert S.dsm_loss(-k * xn / (1 + sigma ** 2), x, xn, sigma) > best
    np.testing.assert_allclose(S.dsm_target(np.zeros((1, 2)), np.ones((1, 2)), 2.0), [[-0.25, -0.25]])


def test_langevin_samples_the_mixture():
    x = S.langevin(lambda v: S.gmm_score(v, W, MU, 0.5), rng.normal(size=(4000, 2)) * 3, 0.01, 1500, np.random.default_rng(1))
    right = x[:, 0] > 0
    # inside each mode Langevin is right...
    np.testing.assert_allclose(x[right].mean(0), MU[1], atol=0.1)
    np.testing.assert_allclose(x[~right].mean(0), MU[0], atol=0.1)
    assert x[right][:, 0].var() == pytest.approx(0.5, rel=0.15)
    # ...but chains rarely cross between modes, so the mode weights stay wherever they started (not 0.3/0.7).
    # That is the problem annealed Langevin solves (next test).
    assert abs(right.mean() - 0.7) > 0.05


def test_annealed_langevin():
    sigmas = np.geomspace(3.0, 0.1, 8)
    score = lambda v, s: S.gmm_score(v, W, MU, 0.5 + s ** 2)     # the exact score of the data blurred by σ
    x = S.annealed_langevin(score, sigmas, rng.normal(size=(3000, 2)) * 3, 2e-3, 100, np.random.default_rng(2))
    assert (x[:, 0] > 0).mean() == pytest.approx(0.7, abs=0.05)


def test_vp_sde_marginal_and_euler_maruyama():
    a, s = S.vp_marginal(0.0)
    assert (a, s) == pytest.approx((1.0, 0.0))
    a1, s1 = S.vp_marginal(1.0)
    assert a1 < 0.01 and s1 == pytest.approx(1.0, abs=1e-4) and a1 ** 2 + s1 ** 2 == pytest.approx(1.0)
    # simulate the VP SDE dx = -½ β(t) x dt + sqrt(β(t)) dW and compare with the closed-form marginal at t = 0.5
    beta = lambda t: 0.1 + t * 19.9
    ts = np.linspace(0, 0.5, 2001)
    x0 = np.full((20000, 1), 2.0)
    xt = S.euler_maruyama(lambda x, t: -0.5 * beta(t) * x, lambda t: np.sqrt(beta(t)), x0, ts, np.random.default_rng(3))
    a, s = S.vp_marginal(0.5)
    assert xt.mean() == pytest.approx(2 * a, abs=0.02) and xt.std() == pytest.approx(s, abs=0.02)


def test_flow_matching():
    x0, x1 = rng.normal(size=(3, 2)), rng.normal(size=(3, 2))
    xt, u = S.cfm_pair(x0, x1, np.array([[0.0], [0.5], [1.0]]))
    np.testing.assert_allclose(xt, [x0[0], (x0[1] + x1[1]) / 2, x1[2]])
    np.testing.assert_allclose(u, x1 - x0)
    # the exact marginal velocity for N(0, I) -> point mass at c on straight paths: v(x, t) = (c - x) / (1 - t)
    c = np.array([3.0, -1.0])
    out = S.euler_sample(lambda x, t: (c - x) / (1 - t), rng.normal(size=(100, 2)), 50)
    np.testing.assert_allclose(out, np.broadcast_to(c, (100, 2)), atol=1e-9)
