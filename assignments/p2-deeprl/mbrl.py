"""Phase 2, week 63: model-based RL. Fit a dynamics model from random transitions, then plan with it:
random shooting and the cross-entropy method (CEM) inside model-predictive control (MPC), plus a bootstrap
ensemble whose disagreement tells you where the model should not be trusted.
A model is a function dynamics(s, a) -> s2 that works on batches: s (..., ds), a (..., da).
"""
import numpy as np


def fit_linear_dynamics(S, A, S2):
    """Least squares for s2 ≈ A_hat s + B_hat a: solve [S A] W ≈ S2 with np.linalg.lstsq (rcond=None);
    A_hat = W[:ds].T, B_hat = W[ds:].T. Returns (A_hat, B_hat)."""
    raise NotImplementedError


def linear_model(A_hat, B_hat):
    """Returns dynamics(s, a) = s @ A_hat.T + a @ B_hat.T."""
    raise NotImplementedError


def sequence_cost(dynamics, cost, s0, actions):
    """Total predicted cost of action sequences. actions (N, H, da); start every sequence at s0 (ds,);
    for t in range(H): add cost(s, a_t), then s = dynamics(s, a_t). Returns (N,)."""
    raise NotImplementedError


def random_shooting(dynamics, cost, s0, horizon, act_dim, n, low, high, rng):
    """Sample n sequences rng.uniform(low, high, (n, horizon, act_dim)); return the cheapest one (horizon, act_dim)."""
    raise NotImplementedError


def cem(dynamics, cost, s0, horizon, act_dim, rng, n=100, n_elite=10, iters=5, init_std=1.0, low=-np.inf, high=np.inf):
    """Cross-entropy method: mean = zeros (horizon, act_dim), std = init_std. Each iteration sample
    mean + std * rng.normal(size=(n, horizon, act_dim)), clip to [low, high], keep the n_elite cheapest,
    set mean and std to their mean and std (axis 0). Returns the final mean (horizon, act_dim)."""
    raise NotImplementedError


def mpc(env, planner, n_steps, rng):
    """Model-predictive control: s = env.reset(rng); each step plan = planner(s), apply only plan[0],
    (s, c, done) = env.step(s, plan[0], rng), add c. Re-plan every step. Returns (total cost, states (n_steps+1, ds))."""
    raise NotImplementedError


def fit_ensemble(S, A, S2, k, rng):
    """k bootstrap models: each fits fit_linear_dynamics on rows idx = rng.integers(0, len(S), len(S)).
    Returns a list of (A_hat, B_hat)."""
    raise NotImplementedError


def disagreement(models, s, a):
    """Epistemic uncertainty proxy: the variance of the models' predictions across the ensemble, averaged over
    state dimensions. s (N, ds), a (N, da) -> (N,)."""
    raise NotImplementedError
