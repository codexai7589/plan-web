"""Phase 2, week 61: imitation learning. Behavior cloning copies the expert on the expert's states; when
the learner drifts into states the expert never visited, its errors compound. DAgger fixes this by
asking the expert to label the states the learner actually visits. Tabular policies: an int array
policy[s]. Environments come from envs.py (reset(rng) -> s; step(s, a, rng) -> (s2, cost, done)).
"""
import numpy as np


def fit_tabular_policy(states, actions, n_states, n_actions):
    """Majority vote per state: policy[s] = the most frequent label for s (ties -> the lowest action, as
    np.argmax over np.bincount does); states never seen get action 0."""
    raise NotImplementedError


def rollout(env, policy, horizon, rng):
    """One episode: s = env.reset(rng); up to horizon steps of: record s, a = policy[s],
    (s, c, done) = env.step(s, a, rng), add c, stop if done. Returns (visited states as an int array, total cost)."""
    raise NotImplementedError


def behavior_cloning(env, expert, n_demos, horizon, rng):
    """Roll out the expert policy n_demos times, label every visited state with expert[s], fit."""
    raise NotImplementedError


def dagger(env, expert, n_iters, n_rollouts, horizon, rng):
    """DAgger: start with n_rollouts expert rollouts (labelled by the expert) and fit. Then n_iters times:
    roll out the CURRENT policy n_rollouts times, label every visited state with expert[s], add them to the
    dataset (aggregate, never discard) and refit on everything. Returns the final policy."""
    raise NotImplementedError


def evaluate(env, policy, horizon, n, rng):
    """Mean total cost over n rollouts."""
    raise NotImplementedError
