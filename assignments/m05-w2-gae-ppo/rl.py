"""M5: RL building blocks (NumPy). Time-major 1-D arrays of length T."""
import numpy as np


def discounted_returns(rewards, dones, gamma):
    """G_t = r_t + gamma * G_{t+1} * (1 - done_t). dones[t] = 1 means the episode ended AFTER step t.
    Bootstrap value after the last step is 0. -> (T,)."""
    raise NotImplementedError


def compute_gae(rewards, values, dones, last_value, gamma, lam):
    """values[t] = V(s_t); last_value = V(s_T) for bootstrapping the final step.
    delta_t = r_t + gamma * V(s_{t+1}) * (1 - done_t) - V(s_t)
    A_t = delta_t + gamma * lam * (1 - done_t) * A_{t+1}
    -> (advantages (T,), returns (T,) = advantages + values)."""
    raise NotImplementedError


def normalize_advantages(adv, eps=1e-8):
    raise NotImplementedError


def ppo_clip_loss(logp_new, logp_old, adv, clip_eps=0.2):
    """Negative clipped surrogate, averaged: -mean(min(r * A, clip(r, 1-eps, 1+eps) * A)),
    r = exp(logp_new - logp_old). -> (loss float, clip_fraction float)."""
    raise NotImplementedError
