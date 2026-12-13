import numpy as np
import pytest

import offline as O
from envs import GridWorld

MEANS = np.array([0.3, 0.5, 0.6, 0.7])


def mean_regret(fn, *args, runs=20):
    return np.mean([fn(MEANS, 2000, *args, np.random.default_rng(s))[-1] for s in range(runs)])


def test_regret_curves():
    r = O.ucb1(MEANS, 50, np.random.default_rng(0))
    assert r.shape == (50,) and np.all(np.diff(r) >= 0)
    np.testing.assert_allclose(r[:4], np.cumsum(0.7 - MEANS))        # each arm once, in order
    ucb, ts = mean_regret(O.ucb1), mean_regret(O.thompson)
    eps = mean_regret(O.eps_greedy, 0.1)
    assert ts < ucb and ts < eps                                       # Thompson wins on Bernoulli arms
    assert eps > 2000 * 0.1 * 0.75 * MEANS.mean() * 0.5               # ε-greedy pays a linear exploration tax


def logged_dataset(env, n_episodes, rng):
    """A cautious logging policy: right/down only, so 'up' and 'left' never appear in the data."""
    data = []
    for _ in range(n_episodes):
        s = env.reset(rng)
        for _ in range(30):
            a = int(rng.choice([1, 2]))
            s2, c, done = env.step(s, a, rng)
            data.append((s, a, -c, s2, float(done)))
            s = s2
            if done:
                break
    return data


def test_cql_is_conservative_about_unseen_actions():
    env, rng = GridWorld(4), np.random.default_rng(1)
    data = logged_dataset(env, 30, rng)
    naive = O.offline_q(data, 16, 4, 0.9, q_init=5.0)
    cql = O.offline_q(data, 16, 4, 0.9, cql_alpha=1.0, q_init=5.0)
    seen = [s for s, *_ in data]
    unseen_actions = [0, 3]
    # naive: unseen actions keep their optimistic initial value and beat every logged action
    assert np.mean(naive[seen][:, unseen_actions].max(1) > naive[seen][:, [1, 2]].max(1)) > 0.9
    # CQL: the greedy action is always one the data actually tried
    assert np.all(np.isin(cql[seen].argmax(1), [1, 2]))


def test_expectile_and_awr():
    np.testing.assert_allclose(O.expectile_loss(np.array([1.0, -1.0]), 0.9), [0.9, 0.1])
    x = np.random.default_rng(2).normal(size=20000)
    assert O.expectile(x, 0.5) == pytest.approx(x.mean(), abs=1e-9)
    assert O.expectile(x, 0.9) > 0.5 and O.expectile(x, 0.99) > O.expectile(x, 0.9)   # tau -> 1 approaches the max
    np.testing.assert_allclose(O.awr_weights(np.array([0.0, 1.0, 100.0]), 1.0), [1.0, np.e, 20.0])
