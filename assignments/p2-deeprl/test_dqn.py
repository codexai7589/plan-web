import numpy as np
import pytest

import dqn as D
from envs import chain_mdp


def test_replay_buffer_is_circular():
    buf = D.ReplayBuffer(3, 2)
    for i in range(5):
        buf.add([i, i], i % 2, float(i), [i + 1, i + 1], i == 4)
    assert len(buf) == 3
    assert sorted(buf.r.tolist()) == [2.0, 3.0, 4.0]       # the oldest two were overwritten
    s, a, r, s2, d = buf.sample(64, np.random.default_rng(0))
    assert s.shape == (64, 2) and set(r.tolist()) <= {2.0, 3.0, 4.0}
    np.testing.assert_allclose(s2[:, 0], s[:, 0] + 1)
    np.testing.assert_allclose(d, (r == 4.0).astype(float))


def test_targets():
    r, done = np.array([1.0, 0.0]), np.array([0.0, 1.0])
    qt = np.array([[1.0, 3.0], [5.0, 2.0]])
    qo = np.array([[2.0, 1.0], [0.0, 9.0]])
    np.testing.assert_allclose(D.td_targets(r, done, qt, 0.9), [1 + 0.9 * 3, 0.0])
    np.testing.assert_allclose(D.double_dqn_targets(r, done, qo, qt, 0.9), [1 + 0.9 * 1, 0.0])


def test_exploration_and_huber():
    assert D.linear_epsilon(0, 1.0, 0.05, 100) == 1.0
    assert D.linear_epsilon(50, 1.0, 0.05, 100) == pytest.approx(0.525)
    assert D.linear_epsilon(1000, 1.0, 0.05, 100) == 0.05
    assert D.epsilon_greedy(np.array([0.0, 2.0, 1.0]), 0.0, np.random.default_rng(0)) == 1
    acts = [D.epsilon_greedy(np.array([0.0, 2.0, 1.0]), 1.0, np.random.default_rng(i)) for i in range(300)]
    assert set(acts) == {0, 1, 2}
    np.testing.assert_allclose(D.huber(np.array([0.5, -2.0, 3.0])), [0.125, 1.5, 2.5])


def test_value_iteration_and_q_learning():
    P, R = chain_mdp(5, slip=0.1)
    Q = D.value_iteration(P, R, 0.9)
    np.testing.assert_allclose(Q, R + 0.9 * P @ Q.max(1), atol=1e-8)   # the Bellman optimality equation holds
    assert np.all(Q.argmax(1) == 1)                                       # always go right
    Ql = D.q_learning(P, R, 0.9, 60000, 0.1, 0.3, np.random.default_rng(1))
    assert np.all(Ql.argmax(1) == 1)
    np.testing.assert_allclose(Ql.max(1), Q.max(1), rtol=0.15)


def test_max_overestimates_and_double_does_not():
    single, double = D.max_bias(10, 1.0, 5, 3000, np.random.default_rng(2))
    assert single > 0.6                     # E[max of 10 noisy zeros] ≈ 1.54 σ/√5 ≈ 0.69
    assert abs(double) < 0.03
