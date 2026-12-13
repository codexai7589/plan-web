import numpy as np
import pytest

import gan as G


def num_d(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def test_losses_from_logits():
    l = np.array([2.0, -1.0, 0.5])
    s = 1 / (1 + np.exp(-l))
    assert G.bce_with_logits(l, 1) == pytest.approx(-np.mean(np.log(s)))
    assert G.bce_with_logits(l, 0) == pytest.approx(-np.mean(np.log(1 - s)))
    assert np.isfinite(G.bce_with_logits(np.array([1000.0, -1000.0]), 1))
    assert G.d_loss(np.array([3.0]), np.array([-3.0])) == pytest.approx(2 * G.softplus(-3.0))
    assert G.softplus(np.array([1000.0]))[0] == pytest.approx(1000.0)


def test_saturating_vs_nonsaturating_gradients():
    # early in training D rejects the fakes: logits around -8
    g_mm = abs(num_d(lambda v: G.g_loss_minimax(np.array([v])), -8.0))
    g_ns = abs(num_d(lambda v: G.g_loss_nonsaturating(np.array([v])), -8.0))
    assert g_mm < 1e-3 < 0.9 < g_ns          # minimax: no signal; non-saturating: a gradient of ≈ 1
    assert G.g_loss_minimax(np.array([0.0])) == pytest.approx(-np.log(2))


def test_optimal_discriminator_and_js():
    p = np.array([0.5, 0.3, 0.2, 0.0])
    q = np.array([0.1, 0.2, 0.3, 0.4])
    D = G.optimal_discriminator(p, q)
    np.testing.assert_allclose(D, [5 / 6, 0.6, 0.4, 0.0])
    # Goodfellow et al., Theorem 1: V(D*, G) = 2 JS(p_data || p_g) - log 4
    assert G.gan_value(p, q, D) == pytest.approx(2 * G.js_divergence(p, q) - np.log(4))
    # D* beats any other discriminator
    rng = np.random.default_rng(0)
    for _ in range(20):
        other = np.clip(D + 0.1 * rng.normal(size=4), 1e-3, 1 - 1e-3)
        assert G.gan_value(p, q, other) <= G.gan_value(p, q, D) + 1e-12
    assert G.gan_value(p, p, G.optimal_discriminator(p, p + 1e-12)) == pytest.approx(-np.log(4), abs=1e-9)
    assert G.js_divergence([1, 0], [0, 1]) == pytest.approx(np.log(2))   # disjoint supports: JS is stuck at log 2


def test_wgan_gp_pieces():
    real, fake = np.ones((3, 2)), np.zeros((3, 2))
    alpha = np.array([[0.0], [0.5], [1.0]])
    np.testing.assert_allclose(G.interpolate(real, fake, alpha), [[0, 0], [0.5, 0.5], [1, 1]])
    assert G.gradient_penalty(np.array([[3.0, 4.0], [0.6, 0.8]])) == pytest.approx((4 ** 2 + 0) / 2)
    assert G.wgan_critic_loss(np.array([2.0, 4.0]), np.array([1.0])) == pytest.approx(-2.0)
