import numpy as np
import pytest

import rl


def test_discounted_returns():
    r = np.array([1.0, 1.0, 1.0, 1.0])
    d = np.array([0, 1, 0, 0])
    g = rl.discounted_returns(r, d, 0.5)
    assert np.allclose(g, [1.5, 1.0, 1.5, 1.0])


def test_gae_lambda_one_equals_mc_minus_value():
    r = np.array([1.0, 0.0, 2.0])
    v = np.array([0.5, 0.2, 0.1])
    adv, ret = rl.compute_gae(r, v, np.zeros(3), last_value=0.0, gamma=0.9, lam=1.0)
    mc = np.array([1 + 0.9 * 0 + 0.81 * 2, 0 + 0.9 * 2, 2.0])
    assert np.allclose(adv, mc - v) and np.allclose(ret, mc)


def test_gae_lambda_zero_is_td():
    r = np.array([1.0, 0.0, 2.0])
    v = np.array([0.5, 0.2, 0.1])
    adv, _ = rl.compute_gae(r, v, np.zeros(3), last_value=0.4, gamma=0.9, lam=0.0)
    assert np.allclose(adv, [1 + 0.9 * 0.2 - 0.5, 0.9 * 0.1 - 0.2, 2 + 0.9 * 0.4 - 0.1])


def test_gae_handcomputed_with_done():
    r = np.array([1.0, 2.0, 3.0])
    v = np.array([0.5, 1.0, 1.5])
    d = np.array([0, 1, 0])
    adv, ret = rl.compute_gae(r, v, d, last_value=2.0, gamma=0.9, lam=0.8)
    assert np.allclose(adv, [2.12, 1.0, 3.3])
    assert np.allclose(ret, [2.62, 2.0, 4.8])


def test_normalize():
    a = rl.normalize_advantages(np.array([1.0, 2.0, 3.0, 4.0]))
    assert np.isclose(a.mean(), 0) and np.isclose(a.std(), 1, atol=1e-6)


def test_ppo_clip_loss():
    logp_old = np.log(np.array([0.5, 0.5, 0.5, 0.5]))
    logp_new = np.log(np.array([0.8, 0.3, 0.55, 0.5]))
    adv = np.array([1.0, -1.0, 1.0, 2.0])
    loss, cf = rl.ppo_clip_loss(logp_new, logp_old, adv, 0.2)
    # ratios 1.6, 0.6, 1.1, 1.0 -> terms min(1.6,1.2)=1.2, min(-0.6,-0.8)=-0.8, 1.1, 2.0
    assert loss == pytest.approx(-(1.2 - 0.8 + 1.1 + 2.0) / 4)
    assert cf == pytest.approx(0.5)
