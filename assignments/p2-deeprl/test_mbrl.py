import numpy as np

import mbrl as M
from envs import PointMass


def random_data(env, n, rng, noise=0.01):
    S = rng.uniform(-1, 1, (n, 2))
    A = rng.uniform(-1, 1, (n, 1))
    S2 = env.dynamics(S, A) + noise * rng.normal(size=(n, 2))
    return S, A, S2


def test_fit_recovers_the_dynamics():
    env, rng = PointMass(), np.random.default_rng(0)
    A_hat, B_hat = M.fit_linear_dynamics(*random_data(env, 500, rng))
    np.testing.assert_allclose(A_hat, env.A, atol=0.01)
    np.testing.assert_allclose(B_hat, env.B, atol=0.01)


def test_sequence_cost():
    env = PointMass()
    f = M.linear_model(env.A, env.B)
    acts = np.zeros((3, 4, 1)); acts[1] = 1.0
    c = M.sequence_cost(f, env.cost, np.array([2.0, 0.0]), acts)
    assert c.shape == (3,) and c[0] == c[2] == 16.0          # stays at x=2: 4 per step
    s, ref = np.array([2.0, 0.0]), 0.0
    for _ in range(4):
        ref += env.cost(s, np.array([1.0])); s = env.dynamics(s, np.array([1.0]))
    assert np.isclose(c[1], ref)


def test_cem_beats_random_shooting_with_the_same_budget():
    env = PointMass()
    f = M.linear_model(env.A, env.B)
    s0 = np.array([2.0, 0.0])
    rs, ce = [], []
    for seed in range(5):
        rng = np.random.default_rng(seed)
        a = M.random_shooting(f, env.cost, s0, 20, 1, 500, -5, 5, rng)
        b = M.cem(f, env.cost, s0, 20, 1, rng, n=100, n_elite=10, iters=5, init_std=3.0, low=-5, high=5)
        rs.append(M.sequence_cost(f, env.cost, s0, a[None])[0])
        ce.append(M.sequence_cost(f, env.cost, s0, b[None])[0])
    assert np.mean(ce) < np.mean(rs)


def test_mpc_with_a_learned_model_drives_to_the_origin():
    env, rng = PointMass(noise_sd=0.01), np.random.default_rng(1)
    f = M.linear_model(*M.fit_linear_dynamics(*random_data(env, 300, rng)))
    planner = lambda s: M.cem(f, env.cost, s, 15, 1, rng, n=100, n_elite=10, iters=4, init_std=3.0, low=-5, high=5)
    total, states = M.mpc(env, planner, 60, rng)
    assert states.shape == (61, 2)
    assert abs(states[-1, 0]) < 0.3
    assert total < 0.5 * 60 * 4.0                             # doing nothing costs 4 per step


def test_ensemble_disagrees_away_from_the_data():
    env, rng = PointMass(), np.random.default_rng(2)
    models = M.fit_ensemble(*random_data(env, 200, rng, noise=0.1), 5, rng)
    assert len(models) == 5
    d = M.disagreement(models, np.array([[0.0, 0.0], [20.0, 20.0]]), np.array([[0.0], [20.0]]))
    assert d[1] > 50 * d[0]
