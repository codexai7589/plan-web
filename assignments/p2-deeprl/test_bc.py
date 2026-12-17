import numpy as np
import pytest

import bc
from envs import GridWorld


def test_fit_tabular_policy():
    pol = bc.fit_tabular_policy([0, 0, 0, 2, 2], [1, 1, 3, 2, 0], 4, 4)
    np.testing.assert_array_equal(pol, [1, 0, 0, 0])       # majority, tie -> lowest, unseen -> 0


def test_rollout_follows_the_policy():
    env = GridWorld(3)
    visited, cost = bc.rollout(env, env.expert(), 50, np.random.default_rng(0))
    np.testing.assert_array_equal(visited, [0, 1, 2, 5])   # right, right, down, down
    assert cost == 4.0
    stuck, c = bc.rollout(env, np.zeros(9, dtype=int), 10, np.random.default_rng(0))
    assert len(stuck) == 10 and c == 10.0                 # "up" from the start never reaches the goal


def test_bc_compounds_errors_and_dagger_fixes_them():
    env = GridWorld(8, slip=0.3)
    rng = np.random.default_rng(1)
    expert = env.expert()
    pol_bc = bc.behavior_cloning(env, expert, 2, 100, rng)
    pol_dg = bc.dagger(env, expert, 8, 2, 100, rng)
    c_exp = bc.evaluate(env, expert, 100, 300, np.random.default_rng(2))
    c_bc = bc.evaluate(env, pol_bc, 100, 300, np.random.default_rng(2))
    c_dg = bc.evaluate(env, pol_dg, 100, 300, np.random.default_rng(2))
    assert c_bc > c_dg + 1.5                               # BC drifts into states it never saw
    assert c_dg < c_exp * 1.1                              # DAgger is almost as good as the expert
    seen_bc = (pol_bc == expert).mean()
    assert (pol_dg == expert).mean() > seen_bc             # it labels more of the states the learner visits
