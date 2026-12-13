"""Phase 2, week 65: maximum-entropy RL. The soft value is a log-sum-exp, the optimal policy is a softmax of
Q / alpha, and the soft Bellman backup adds an entropy bonus. Discrete SAC uses exactly these; continuous SAC
adds a tanh-squashed Gaussian, an automatic temperature and Polyak-averaged target networks.
"""
import numpy as np


def soft_value(q, alpha):
    """V(s) = alpha * logsumexp(Q(s, ·) / alpha) over the last axis, computed stably (subtract the max)."""
    raise NotImplementedError


def soft_policy(q, alpha):
    """pi(a|s) = softmax(Q(s, ·) / alpha) over the last axis."""
    raise NotImplementedError


def soft_bellman_target(r, done, q_next, alpha, gamma):
    """Discrete SAC target with the expectation over the policy instead of a sample:
    r + gamma * (1 - done) * sum_a pi(a|s2) (Q(s2, a) - alpha log pi(a|s2)), pi = soft_policy(q_next, alpha)."""
    raise NotImplementedError


def soft_value_iteration(P, R, gamma, alpha, tol=1e-10):
    """Soft Q*: repeat Q = R + gamma * P @ soft_value(Q, alpha) until the max change is < tol."""
    raise NotImplementedError


def policy_entropy(pi):
    """Entropy (nats) of each row of pi."""
    raise NotImplementedError


def tanh_gaussian_logprob(u, mu, log_std):
    """log pi(a) for a = tanh(u), u ~ N(mu, exp(log_std)²), per dimension then summed over the last axis:
    log N(u) - log(1 - tanh(u)²), with the stable form log(1 - tanh² u) = 2 (log 2 - u - softplus(-2u))."""
    raise NotImplementedError


def temperature_loss(log_alpha, logp, target_entropy):
    """SAC's automatic temperature: mean(-exp(log_alpha) * (logp + target_entropy)). Its gradient pushes
    alpha up when the policy's entropy (-logp) is below the target and down when above."""
    raise NotImplementedError


def polyak(target, online, tau):
    """Soft target update: (1 - tau) * target + tau * online, for each array in the two lists."""
    raise NotImplementedError
