import numpy as np
import pytest

import sac as S
from envs import chain_mdp


def test_soft_value_and_policy():
    q = np.array([[1.0, 2.0, 3.0], [1000.0, 1000.0, 0.0]])
    v = S.soft_value(q, 1.0)
    assert v[0] == pytest.approx(np.log(np.exp(1) + np.exp(2) + np.exp(3)))
    assert v[1] == pytest.approx(1000 + np.log(2))                    # stable at large Q
    assert np.all(v >= q.max(1))                                       # soft max >= hard max
    np.testing.assert_allclose(S.soft_value(q, 1e-3), q.max(1), atol=1e-2)   # alpha -> 0 is the hard max
    pi = S.soft_policy(q, 1.0)
    np.testing.assert_allclose(pi.sum(1), 1)
    np.testing.assert_allclose(pi[1], [0.5, 0.5, 0.0], atol=1e-12)
    # V = E_pi[Q] + alpha H(pi)
    np.testing.assert_allclose(v, (pi * q).sum(1) + S.policy_entropy(pi), rtol=1e-9)


def test_soft_bellman_target_equals_soft_value():
    q_next = np.array([[0.5, -1.0], [2.0, 2.5]])
    t = S.soft_bellman_target(np.array([1.0, 0.0]), np.array([0.0, 1.0]), q_next, 0.5, 0.9)
    np.testing.assert_allclose(t, [1 + 0.9 * S.soft_value(q_next[0], 0.5), 0.0])


def test_temperature_sweep():
    P, R = chain_mdp(5, slip=0.1)
    ents = []
    for alpha in [0.01, 0.1, 1.0]:
        Q = S.soft_value_iteration(P, R, 0.9, alpha)
        np.testing.assert_allclose(Q, R + 0.9 * P @ S.soft_value(Q, alpha), atol=1e-8)
        ents.append(S.policy_entropy(S.soft_policy(Q, alpha)).mean())
    assert ents[0] < ents[1] < ents[2]                                  # more temperature, more entropy
    assert ents[0] < 0.05 and ents[2] > 0.5


def test_tanh_gaussian_logprob_matches_a_histogram():
    rng = np.random.default_rng(0)
    mu, log_std = np.array([0.3]), np.array([np.log(0.8)])
    u = mu + 0.8 * rng.normal(size=(400000, 1))
    a = np.tanh(u)[:, 0]
    hist, edges = np.histogram(a, bins=40, range=(-0.95, 0.95), density=False)
    centers = 0.5 * (edges[1:] + edges[:-1])
    dens = hist / (len(a) * (edges[1] - edges[0]))
    model = np.exp(S.tanh_gaussian_logprob(np.arctanh(centers)[:, None], mu, log_std))
    np.testing.assert_allclose(dens, model, rtol=0.06)
    big = S.tanh_gaussian_logprob(np.array([[30.0]]), np.array([30.0]), np.array([0.0]))
    assert np.isfinite(big[0])                                          # the naive log(1 - tanh²) would be -inf


def test_temperature_loss_and_polyak():
    logp = np.array([-0.2, -0.4])                                       # entropy 0.3 < target 1.0
    eps = 1e-6
    g = (S.temperature_loss(eps, logp, 1.0) - S.temperature_loss(-eps, logp, 1.0)) / (2 * eps)
    assert g < 0                                                         # descent raises alpha
    assert S.temperature_loss(0.0, logp, 1.0) == pytest.approx(-0.7)
    t = S.polyak([np.zeros(2), np.ones(1)], [np.ones(2), np.zeros(1)], 0.1)
    np.testing.assert_allclose(t[0], [0.1, 0.1]); np.testing.assert_allclose(t[1], [0.9])
