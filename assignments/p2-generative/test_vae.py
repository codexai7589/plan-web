import numpy as np
import pytest

import vae as V

rng = np.random.default_rng(0)


def test_reparameterize_moments():
    mu, logvar = np.array([[1.0, -2.0]]), np.array([[np.log(4.0), np.log(0.25)]])
    z = V.reparameterize(mu, logvar, rng.normal(size=(200_000, 2)))
    np.testing.assert_allclose(z.mean(0), [1.0, -2.0], atol=0.02)
    np.testing.assert_allclose(z.std(0), [2.0, 0.5], atol=0.01)


def test_gaussian_logpdf():
    assert V.gaussian_logpdf(np.zeros((1, 1)), np.zeros((1, 1)), np.zeros((1, 1)))[0] == pytest.approx(-0.5 * np.log(2 * np.pi))
    z, mu, lv = rng.normal(size=(3, 4)), rng.normal(size=(3, 4)), rng.normal(size=(3, 4))
    ref = np.sum(-0.5 * np.log(2 * np.pi * np.exp(lv)) - (z - mu) ** 2 / (2 * np.exp(lv)), axis=1)
    np.testing.assert_allclose(V.gaussian_logpdf(z, mu, lv), ref)


def test_kl_closed_form_vs_monte_carlo():
    mu, lv = np.array([[0.5, -1.0]]), np.array([[0.3, -0.7]])
    kl = V.kl_to_standard_normal(mu, lv)
    assert kl.shape == (1,) and kl[0] > 0
    z = V.reparameterize(mu, lv, rng.normal(size=(400_000, 2)))
    mc = np.mean(V.gaussian_logpdf(z, mu, lv) - V.gaussian_logpdf(z, 0 * z, 0 * z))
    assert kl[0] == pytest.approx(mc, abs=0.01)
    assert V.kl_to_standard_normal(np.zeros((2, 3)), np.zeros((2, 3))) == pytest.approx([0, 0])
    np.testing.assert_allclose(V.kl_gaussians(mu, lv, np.zeros_like(mu), np.zeros_like(lv)), kl)
    assert V.kl_gaussians(mu, lv, mu + 1, lv - 0.5)[0] > 0


def test_bernoulli_log_lik_stable():
    x = np.array([[1.0, 0.0, 1.0]])
    l = np.array([[2.0, -1.0, 0.0]])
    p = 1 / (1 + np.exp(-l))
    ref = np.sum(x * np.log(p) + (1 - x) * np.log(1 - p))
    assert V.bernoulli_log_lik(x, l)[0] == pytest.approx(ref)
    big = V.bernoulli_log_lik(np.array([[1.0, 0.0]]), np.array([[1000.0, -1000.0]]))
    assert np.isfinite(big[0]) and big[0] == pytest.approx(0.0)
    assert V.bernoulli_log_lik(np.array([[0.0]]), np.array([[1000.0]]))[0] == pytest.approx(-1000.0)


def test_elbo_and_beta():
    x = (rng.random((4, 6)) > 0.5).astype(float)
    logits, mu, lv = rng.normal(size=(4, 6)), rng.normal(size=(4, 2)), rng.normal(size=(4, 2))
    e1, e4 = V.elbo(x, logits, mu, lv), V.elbo(x, logits, mu, lv, beta=4.0)
    np.testing.assert_allclose(e1 - e4, 3 * V.kl_to_standard_normal(mu, lv))


def test_log_mean_exp():
    a = np.array([[1000.0, 1000.0], [1000.0, 998.0]])
    out = V.log_mean_exp(a, axis=0)
    assert np.all(np.isfinite(out))
    np.testing.assert_allclose(out, [1000.0, 1000.0 + np.log((1 + np.exp(-2)) / 2)])
    b = rng.normal(size=(5, 3))
    np.testing.assert_allclose(V.log_mean_exp(b, axis=1), np.log(np.mean(np.exp(b), axis=1)))


def test_elbo_gap_and_iwae_on_a_linear_gaussian_model():
    # p(z) = N(0, 1), p(x|z) = N(z, s²)  =>  p(x) = N(0, 1 + s²) and p(z|x) = N(x/(1+s²), s²/(1+s²))
    s2, x = 0.5, np.array([1.3, -0.4])
    log_px = -0.5 * (np.log(2 * np.pi * (1 + s2)) + x ** 2 / (1 + s2))
    def bound(q_mu, q_lv, S):
        z = V.reparameterize(q_mu[None, :, None], q_lv[None, :, None], rng.normal(size=(S, 2, 1)))
        lp = V.gaussian_logpdf(z, 0 * z, 0 * z) + V.gaussian_logpdf(x[None, :, None], z, np.full_like(z, np.log(s2)))
        lq = V.gaussian_logpdf(z, q_mu[None, :, None] + 0 * z, q_lv[None, :, None] + 0 * z)
        return lp, lq
    # the exact posterior closes the gap: every importance weight equals p(x)
    lp, lq = bound(x / (1 + s2), np.full(2, np.log(s2 / (1 + s2))), 5)
    np.testing.assert_allclose(lp - lq, np.broadcast_to(log_px, (5, 2)), atol=1e-10)
    # a poor q: the ELBO (S = 1, averaged) is below log p(x); IWAE with many samples gets close
    lp, lq = bound(np.zeros(2), np.zeros(2), 20000)
    elbo = np.mean(lp - lq, axis=0)
    assert np.all(elbo < log_px - 0.05)
    iw = V.iwae_bound(lp, lq)
    assert np.all(iw > elbo) and np.allclose(iw, log_px, atol=0.02)
